"""AMD / Intel installs: startup settings are written only when the user agreed (egpu-kernel-cmdline, GitHub #19)."""
from pathlib import Path
import subprocess
import tempfile
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "system/usr/local/sbin/egpu-kernel-cmdline"
PCI = "pci=realloc=on"
OLDS = (PCI + ",hpmemsize=512M,hpmemprefsize=16G", PCI + ",hpmemsize=512M")   # up to 0.7.342 (GitHub #25)
REST = "pcie_aspm=off thunderbolt.host_reset=0 thunderbolt.clx=0 iommu=pt pcie_ports=native"
FULL = f"{PCI},noaer {REST}"


class Choice(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); self.r = r = Path(t.name)
        for d in ("b", "etc/nv-egpu-buddy", "etc/default", "proc", "etc/kernel", "boot/loader/entries"): (r / d).mkdir(parents=True, exist_ok=True)
        src = SOURCE.read_text()
        for a in ("/proc/cmdline", "/proc/cpuinfo", "/etc/os-release", "/etc/nv-egpu-buddy", "/etc/default", "/etc/sdboot-manage.conf", "/etc/kernel/cmdline", "/sys/bus/pci/devices"):
            src = src.replace(a, str(r) + a)
        src = src.replace("/boot/efi", "/none").replace("/efi", "/none").replace("/none", str(r) + "/none")
        src = src.replace("/boot/grub", str(r) + "/boot/grub").replace("/boot/loader", str(r) + "/boot/loader").replace("find /boot", f"find {r}/boot").replace("} /boot ", f"}} {r}/boot ")
        (r / "h").write_text(src)
        self.tool("id", "echo 0"); self.tool("uname", "echo 7.4.0-cachyos"); (r / "proc/cpuinfo").write_text("vendor_id : AuthenticAMD\n")
        self.choice = r / "etc/nv-egpu-buddy/kernel-choice"

    def tool(self, name, body):
        f = self.r / "b" / name; f.write_text("#!/bin/bash\n" + body + "\n"); f.chmod(0o755)

    def system(self, kind, args, vendor="amd"):
        self.kind = kind; (self.r / "proc/cmdline").write_text(f"root=UUID=x {args}\n")
        (self.r / "etc/nv-egpu-buddy/gpu-vendor").write_text(vendor + "\n")
        (self.r / "etc/os-release").write_text("ID=%s\n" % ("bazzite" if kind == "ostree" else "cachyos"))
        if kind == "ostree":   # deletes first, then appends, like rpm-ostree
            self.cfg = self.r / "kargs"; self.cfg.write_text(f"root=UUID=x {args}\n")
            self.tool("rpm-ostree", f'''F={self.cfg}; shift; [ $# = 0 ] && {{ cat $F; exit; }}; l=" $(cat $F) "
for a in "$@"; do case "$a" in --delete-if-present=*) v=${{a#*=}}; l=${{l/ $v / }};; esac; done
for a in "$@"; do case "$a" in --append-if-missing=*) v=${{a#*=}}; case "$l" in *" $v "*) ;; *) l="$l$v ";; esac;; esac; done; echo $l > $F''')
        elif kind == "limine":
            self.cfg = self.r / "etc/default/limine"; self.cfg.write_text(f'KERNEL_CMDLINE[default]+="root=UUID=x {args}"\n')
            self.tool("limine-update", f'''echo "cmdline: $(sed -n 's/^KERNEL_CMDLINE.default.+*="\\(.*\\)"$/\\1/p' {self.cfg} | tr '\\n' ' ')" > {self.r}/boot/limine.conf''')
            subprocess.run([self.r / "b/limine-update"], check=True)
        elif kind == "grub":
            self.cfg = self.r / "etc/default/grub"; self.cfg.write_text(f'GRUB_CMDLINE_LINUX_DEFAULT="{args}"\n')
            self.tool("grub-mkconfig", "exit 0")
        elif kind == "sdboot":
            self.cfg = self.r / "boot/loader/entries/a.conf"; self.cfg.write_text(f"title x\noptions root=UUID=x {args}\n")

    def go(self, *a, rc=0):
        p = subprocess.run(["bash", str(self.r / "h"), *a], env={"PATH": f"{self.r}/b:/usr/bin:/bin"}, capture_output=True, text=True)
        if rc is not None: self.assertEqual(p.returncode, rc, p.stdout + p.stderr)
        self.assertNotRegex(p.stderr, "unbound|syntax|not found")
        return p.stdout

    def args(self):
        f = self.r / "boot/limine.conf" if self.kind == "limine" else self.cfg
        return f.read_text().replace('"', " ").split()

    def state(self): return dict(l.split(None, 1) for l in self.go("--choices").splitlines())

    KINDS = ("ostree", "limine", "grub", "sdboot")

    def each(self):
        for k in self.KINDS:
            with self.subTest(k):
                self.setUp(); yield k

    def test_update_writes_nothing_unasked(self):   # the setup of issue #19
        for k in self.each():
            self.system(k, f"quiet {PCI} thunderbolt.host_reset=0 pcie_ports=native"); before = self.args()
            self.go("--adopt")
            self.assertEqual(self.state(), {"pci": "yes", "noaer": "ask", "pcie_aspm=off": "ask", "thunderbolt.host_reset=0": "yes",
                                            "thunderbolt.clx=0": "ask", "iommu=pt": "ask", "pcie_ports=native": "yes"})
            self.go("--written"); self.go("--check"); self.go("--pending", rc=1)
            self.go("--apply", rc=None)
            self.assertEqual(sorted(self.args()), sorted(before))

    def test_old_line_is_accepted_and_cleaned_by_the_next_write(self):
        for vendor in ("nvidia", "amd"):
            for old in OLDS:
                for k in self.each():
                    modeset = "nvidia-drm.modeset=1 " if vendor == "nvidia" else ""
                    blacklist = " rd.driver.blacklist=nouveau modprobe.blacklist=nouveau" if vendor == "nvidia" and k == "ostree" else ""
                    self.system(k, f"quiet {modeset}{old},noaer {REST}{blacklist}", vendor)
                    if vendor == "amd": self.go("--adopt"); self.assertEqual(set(self.state().values()), {"yes"})
                    self.go("--check"); self.go("--written"); self.go("--pending", rc=1)   # no reboot, no rewrite
                    if k == "sdboot": continue
                    self.go("--apply", rc=None); a = self.args()
                    self.assertEqual([x for x in a if x.startswith("pci=")], [PCI + ",noaer"]); self.assertIn("quiet", a)
                    self.go("--written"); self.go("--check")

    def test_old_line_switched_off(self):
        for old in OLDS:
            for k in self.each():
                self.system(k, f"quiet {old},noaer {REST}"); self.go("--adopt"); self.go("--choose", "-pci", "-noaer")
                self.assertEqual([x for x in self.args() if x.startswith("pci=")], []); self.assertIn("quiet", self.args())

    def test_own_pci_line_is_not_taken_for_ours(self):   # the short line of ours is also how a user's own may begin
        for own in (PCI + ",noats", PCI + ",hpmemsize=1G", PCI + ",noats,noaer"):
            for k in self.each():
                self.system(k, "quiet " + own); self.go("--adopt"); self.assertEqual(self.state()["pci"], "ask")
                self.go("--choose", "-pci", "+thunderbolt.clx=0"); self.assertIn(own, self.args())

    def test_choose_some(self):
        for k in self.each():
            self.system(k, f"quiet {PCI} thunderbolt.host_reset=0 pcie_ports=native"); self.go("--adopt")
            self.go("--choose", "+thunderbolt.clx=0", "+noaer", "-pcie_aspm=off", "-iommu=pt")
            a = self.args()
            self.assertIn(PCI + ",noaer", a); self.assertNotIn(PCI, a); self.assertIn("thunderbolt.clx=0", a); self.assertIn("quiet", a)
            self.assertNotIn("pcie_aspm=off", a); self.assertNotIn("iommu=pt", a); self.assertEqual(self.state()["iommu=pt"], "no")
            self.go("--pending"); self.go("--adopt"); self.assertNotIn("ask", self.state().values())

    def test_switch_off_later(self):
        for k in self.each():
            self.system(k, "quiet " + FULL); self.go("--adopt"); self.assertEqual(set(self.state().values()), {"yes"})
            self.go("--choose", "-iommu=pt", "-noaer"); a = self.args()
            self.assertNotIn("iommu=pt", a); self.assertIn(PCI, a); self.assertIn("pcie_aspm=off", a); self.assertIn("quiet", a)

    def test_own_values_stay(self):
        own = "pci=noats pcie_aspm=force iommu=soft"
        for k in self.each():
            self.system(k, own); self.go("--adopt")
            self.go("--choose", "-pci", "+noaer", "-pcie_aspm=off", "-iommu=pt", "+thunderbolt.clx=0")
            for t in own.split() + ["thunderbolt.clx=0"]: self.assertIn(t, self.args())

    def test_lost_after_a_system_update_comes_back(self):
        for k in self.each():
            self.system(k, "quiet " + FULL); self.go("--adopt"); self.go("--choose", "-iommu=pt")
            self.system(k, "quiet"); self.go("--written", rc=1); self.go("--apply"); a = self.args()
            self.assertIn("thunderbolt.clx=0", a); self.assertNotIn("iommu=pt", a)

    def test_first_install_and_all_off(self):
        for k in self.each():
            self.system(k, "quiet"); self.assertEqual(self.go("--choices"), ""); self.go("--apply")
            for t in FULL.split(): self.assertIn(t, self.args())
            self.go("--adopt"); ids = list(self.state()); self.go("--choose", *["-" + i for i in ids], rc=None)
            self.assertEqual([t for t in self.args() if t in FULL.split() or t.startswith("pci=")], [])
            self.go("--check")

    def test_nvidia_never_reads_it(self):
        for k in self.each():
            self.choice.write_text("-iommu=pt\n"); self.system(k, "quiet", vendor="nvidia")
            self.assertEqual(self.go("--choices"), ""); self.go("--choose", "-iommu=pt"); self.go("--adopt")
            self.assertEqual(self.choice.read_text(), "-iommu=pt\n"); self.go("--apply")
            for t in FULL.split() + ["nvidia-drm.modeset=1"]: self.assertIn(t, self.args())

    def test_systemd_boot_entries(self):   # one folder is enough; the Easy Anti-Cheat entry keeps its own setting
        for vendor in ("nvidia", "amd"):
            for where in ("boot", "none"):
                with self.subTest(vendor + where):
                    self.setUp(); self.system("sdboot", "quiet", vendor=vendor); d = self.r / where / "loader/entries"
                    if where != "boot": d.mkdir(parents=True); self.cfg.rename(d / "a.conf"); self.cfg = d / "a.conf"
                    eac = d / "eac.conf"; eac.write_text("title EAC\noptions root=UUID=x iommu.passthrough=0 quiet\n")
                    win = d / "win.conf"; win.write_text("title Windows\nefi /EFI/w.efi\n")
                    self.go("--written", rc=1); self.go("--apply"); self.go("--written")
                    for t in FULL.split(): self.assertIn(t, self.args())
                    self.assertNotIn("iommu=pt", eac.read_text()); self.assertIn("iommu.passthrough=0", eac.read_text()); self.assertIn("pcie_aspm=off", eac.read_text())
                    self.assertEqual(win.read_text(), "title Windows\nefi /EFI/w.efi\n"); self.assertEqual(len(list(d.glob("*.conf"))), 3)
                    self.go("--apply", rc=None); self.assertEqual(self.args().count("iommu=pt"), 1); self.assertEqual(len(list(d.glob("*.conf"))), 3)

    BLOCK = ("amd_iommu=off", "iommu.passthrough=0")

    def test_iommu_pt_ruled_out(self):   # not asked, not written, not missing: first install, update and later
        for by in self.BLOCK:
            for k in self.each():
                self.system(k, "quiet " + by); self.go("--apply"); a = self.args()
                self.assertNotIn("iommu=pt", a); self.assertIn(by, a); self.assertIn("thunderbolt.clx=0", a); self.go("--written")
                self.go("--adopt"); s = self.state(); self.assertEqual(s.pop("iommu=pt"), "blocked " + by); self.assertEqual(set(s.values()), {"yes"})
                self.system(k, f"quiet {by} " + FULL.replace("iommu=pt ", "")); self.go("--check")
                self.system(k, "quiet"); self.assertEqual(self.state()["iommu=pt"], "ask")   # the setting is gone: asked again

    def test_steamos(self):   # Legion Go S: amd_iommu=off in SteamOS's own file, ours in the drop-in
        self.system("grub", "quiet amd_iommu=off"); self.tool("steamos-readonly", "exit 0"); d = self.r / "etc/default/grub.d/egpu-buddy.cfg"
        own = self.cfg.read_text(); self.go("--apply", rc=None)
        self.assertIn("thunderbolt.clx=0", d.read_text()); self.assertNotIn("iommu=pt", d.read_text()); self.assertEqual(self.cfg.read_text(), own)
        self.choice.write_text("+pcie_ports=native\n"); self.assertEqual(self.state()["iommu=pt"], "blocked amd_iommu=off")
        self.assertEqual(self.state()["thunderbolt.clx=0"], "ask")

    def test_agreed_then_ruled_out(self):
        for by in self.BLOCK:
            for k in self.each():
                self.system(k, "quiet " + FULL); self.go("--adopt"); self.system(k, f"quiet {by} " + FULL)
                self.assertEqual(self.state()["iommu=pt"], "yes")   # active: it can still be switched off
                self.go("--choose", "-iommu=pt"); self.assertNotIn("iommu=pt", self.args()); self.assertIn(by, self.args())
                self.choice.write_text("+iommu=pt\n+thunderbolt.clx=0\n"); self.system(k, f"quiet iommu=soft {by}"); self.go("--apply")
                for t in ("iommu=soft", by, "thunderbolt.clx=0"): self.assertIn(t, self.args())
                self.assertNotIn("iommu=pt", self.args())

    def test_iommu_pt_unaffected(self):   # amd_iommu= means nothing on an Intel processor; CachyOS's EAC boot; NVIDIA installs
        for k in self.each():
            (self.r / "proc/cpuinfo").write_text("vendor_id : GenuineIntel\n"); self.system(k, "amd_iommu=off"); self.go("--apply"); self.assertIn("iommu=pt", self.args())
        for k in ("limine", "grub", "sdboot"):
            self.setUp(); self.system(k, "quiet"); self.tool("uname", "echo 7.4.0-cachyos-eac")
            (self.r / "proc/cmdline").write_text("root=UUID=x iommu.passthrough=0\n"); self.go("--apply"); self.assertIn("iommu=pt", self.args())
        for by in self.BLOCK:
            for k in ("ostree", "limine", "grub"):
                self.setUp(); self.system(k, by, vendor="nvidia"); self.go("--apply"); self.assertIn("iommu=pt", self.args())

    def test_bad_names(self):
        self.system("ostree", "quiet"); self.go("--adopt")
        for bad in ("+init=/bin/sh", "iommu=pt", "+"): self.go("--choose", bad, rc=2)


if __name__ == "__main__":
    unittest.main()
