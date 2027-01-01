"""Bazzite: which driver is built, the switch 615 -> 620 / beta and every way back. Fake root, stand-in tools; nothing real is touched."""
import hashlib, os, re, subprocess, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
K = "7.3.9-test.fc45.x86_64"
V = {"615": "615.78.08", "620": "620.85.02", "beta": "621.73.07"}
STUBS = {
    "id": 'echo 0', "uname": f'echo {K}', "sleep": ":", "sync": ":", "ldconfig": ":", "busctl": ":", "systemctl": "exit 0", "mokutil": "echo disabled",
    "rpm": 'case "$*" in *nvidia-driver*) exit 1;; esac; exit 0', "df": 'printf "h\\nx 1 1 99999 1 /\\n"', "lspci": "echo '0000:64:00.0 0300: 10de:2f18'",
    "pgrep": 'cat "$R/gs.pid"', "journalctl": ":", "nvidia-smi": 'case "$*" in *driver_version*) [ -e "$R/dead-$(modinfo -F version nvidia)" ] || modinfo -F version nvidia;; esac',
    "curl": 'while [ $# -gt 1 ]; do [ "$1" = -o ] && o=$2; shift; done; printf src > "$o"',
    # merged = the link was there at the last refresh
    "systemd-sysext": 'case $1 in refresh) if [ -L "$R/etc/extensions/egpu-nvidia" ]; then touch "$R/merged"; else rm -f "$R/merged"; fi;; status) [ -e "$R/merged" ] && echo egpu-nvidia;; esac; exit 0',
    "modinfo": 'e="$R/var/lib/nvegpu/bazzite/ext"; [ -e "$R/merged" ] || exit 1; case "$*" in *-n*) echo "$e/usr/lib/modules/' + K + '/extra/nvidia/nvidia.ko.xz";; *version*) cat "$e/usr/lib/modules/' + K + '/extra/nvidia/nvidia.ko.xz";; esac',
    "depmod": 'mkdir -p "$2/usr/lib/modules/$3"; echo extra/nvidia/nvidia.ko.xz: > "$2/usr/lib/modules/$3/modules.dep"',
    "podman": '''echo x >> "$R/podman.log"; for a; do case $a in *:/w) w=${a%:/w};; *:/p:ro) p=${a%:/p:ro};; esac; done
v=$(sed -n 's/^pkgver=//p' "$p/PKGBUILD"); [ ! -e "$R/nobuild-$v" ] || exit 1
mkdir -p "$w/out/''' + K + '''" "$w/out/userspace/usr/lib64"; echo $v > "$w/out/''' + K + '''/nvidia.ko.xz"; echo $v > "$w/out/userspace/.version"''',
}


class Driver(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); self.r = r = Path(t.name)
        for n, b in STUBS.items(): self.w("bin/" + n, "#!/bin/bash\n" + b, True)
        lib, pay = "usr/local/lib/egpu-buddy/bazzite", "home/deck/.local/share/steamos-egpu-buddy/packaging"
        sha = hashlib.sha256(b"src").hexdigest()
        self.beta = f"{r}/var/lib/nvegpu/driver-beta/nvidia-open-egpu-621.73.07"
        for d, v in [(f"{b}/nvidia-open-egpu-{n}", V[n]) for b in (lib, pay) for n in ("615", "620")] + [
                (os.path.relpath(self.beta, r), V["beta"]), ("home/deck/.local/state/egpu-buddy/driver-recipes/nvidia-open-egpu-621.73.07", V["beta"])]:
            self.w(d + "/PKGBUILD", f"pkgver={v}\nsha256sums=('{sha}'"); self.w(d + "/LAB-RECIPE.json", "{}")
        self.w(f"{lib}/fetch-kernel-devel.py", "import sys; open(sys.argv[2], 'w').write('x')")
        self.w("etc/os-release", "ID=bazzite\nVERSION_ID=45"); self.w(f"usr/lib/modules/{K}/modules.order", ""); (r / "run").mkdir(); (r / "sys").mkdir(); (r / "var/log").mkdir()
        self.w("bin/getent", f"#!/bin/bash\necho deck:x:1000:1000::{r}/home/deck:/bin/bash", True)
        for src, dst in [("packaging/bazzite/egpu-bazzite-driver", "egpu-bazzite-driver"), ("system/usr/local/sbin/egpu-driver-trial", "egpu-driver-trial")]:
            s = re.sub(r"(?<![\w.$}/*\"])/(?=(?:etc|run|sys|home|var|usr/local|usr/lib/modules)/)", f"{r}/", (ROOT / src).read_text())
            s = s.replace('"/usr/lib/modules', f'"{r}/usr/lib/modules').replace('chown -R root:root "$bd.new"', ":")
            s = re.sub(r"case \"\$p\" in \S+/var/lib", f'case "$p" in {r}/var/lib', s)
            left = [l for l in s.splitlines() if not l.lstrip().startswith("#") and re.search(r"[=\s\"'<>]/(?:etc|run|var|home|sys)/", l)]
            assert not left, f"real system paths left in the test copy: {left}"
            self.w("usr/local/sbin/" + dst, s, True)
        for n in ("egpu-gamemode-detach", "egpu-reattach", "egpu-snapshot", "egpu-panel"): self.w("usr/local/sbin/" + n, "#!/bin/bash", True)
        self.w("usr/local/sbin/egpu-game-running", "#!/bin/bash\nexit 1", True); self.w("usr/local/sbin/egpu-detect", "#!/bin/bash\necho generic", True)
        gs = subprocess.Popen(["/usr/bin/sleep", "60"], env={"OUTPUT_CONNECTOR": "HDMI-A-1,eDP-1"}); self.addCleanup(gs.wait); self.addCleanup(gs.kill)
        self.w("gs.pid", str(gs.pid))

    def w(self, name, text, x=False):
        p = self.r / name; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(text + "\n")
        if x: p.chmod(0o755)

    def run_(self, tool, *a, **env):
        p = subprocess.run([str(self.r / "usr/local/sbin" / tool), *a], capture_output=True, text=True, timeout=60,
                           env={"PATH": f"{self.r}/bin:/usr/bin:/bin", "R": str(self.r), "HOME": str(self.r)} | env)
        self.out = p.stdout + p.stderr; return p.returncode

    def ext(self): return (self.r / "var/lib/nvegpu/bazzite/ext/.egpu-version").read_text().split()[0]
    def sel(self):
        p = self.r / "etc/nv-egpu-buddy/driver-dir"; return p.read_text().strip() if p.exists() else ""
    def state(self): return dict(l.split("=", 1) for l in (self.r / "var/lib/nvegpu/driver-trial").read_text().splitlines())
    def on615(self): self.assertEqual(self.run_("egpu-bazzite-driver", "--build"), 0, self.out); self.assertEqual(self.ext(), V["615"])
    def live(self): return subprocess.run([self.r / "bin/modinfo", "-F", "version", "nvidia"], capture_output=True, text=True, env={"R": str(self.r), "PATH": "/usr/bin"}).stdout.strip()

    def test_choice(self):
        for sel, want in [("", "615"), ("nvidia-open-egpu-615", "615"), ("nvidia-open-egpu-620", "620"), (self.beta, "beta"), ("/gone/beta", "620")]:
            if sel: self.w("etc/nv-egpu-buddy/driver-dir", sel)
            self.run_("egpu-bazzite-driver", "--status"); self.assertIn(f"patched driver: {V[want]} ", self.out)

    def test_switch_kept(self):
        self.on615(); self.assertEqual(self.run_("egpu-driver-trial", "start"), 0, self.out)
        self.assertEqual((self.ext(), self.live(), self.sel(), self.state()["state"]), (V["620"], V["620"], "nvidia-open-egpu-620", "kept"))
        self.assertEqual(self.run_("egpu-driver-trial", "start-beta"), 0, self.out)
        self.assertEqual((self.live(), self.sel(), self.state()["state"]), (V["beta"], self.beta, "kept"))
        (self.r / "podman.log").unlink(); self.run_("egpu-driver-trial", "revert")   # back to the main driver, offline
        self.assertEqual((self.live(), self.sel(), self.state()["state"]), (V["620"], "nvidia-open-egpu-620", "reverted")); self.assertFalse((self.r / "podman.log").exists())

    def newer_main(self):   # an EGPU Buddy update brings a newer main driver into the same folder; nothing is installed yet
        for b in ("usr/local/lib/egpu-buddy/bazzite", "home/deck/.local/share/steamos-egpu-buddy/packaging"):
            p = self.r / b / "nvidia-open-egpu-620/PKGBUILD"; p.write_text(p.read_text().replace(V["620"], "620.99.01"))

    def test_way_back_after_the_main_driver_moved_on(self):
        self.on615(); self.run_("egpu-driver-trial", "start"); self.assertEqual(self.run_("egpu-driver-trial", "start-beta"), 0, self.out)
        self.newer_main(); self.run_("egpu-driver-trial", "revert")
        self.assertEqual((self.live(), self.sel(), self.state()["state"]), (V["620"], "nvidia-open-egpu-620", "reverted"), self.out)

    def test_beta_fails_on_an_older_main_driver(self):
        self.on615(); self.run_("egpu-driver-trial", "start"); self.newer_main(); self.w("dead-" + V["beta"], "")
        self.assertEqual(self.run_("egpu-driver-trial", "start-beta"), 7, self.out); self.assertEqual((self.live(), self.state()["state"]), (V["620"], "reverted"), self.out)

    def test_new_driver_does_not_come_up(self):
        self.on615(); self.w("dead-" + V["620"], ""); self.assertEqual(self.run_("egpu-driver-trial", "start"), 7, self.out)
        self.assertEqual((self.live(), self.sel(), self.state()["state"]), (V["615"], "nvidia-open-egpu-615", "reverted"))

    def test_build_fails(self):
        self.on615(); self.w("nobuild-" + V["620"], ""); self.assertEqual(self.run_("egpu-driver-trial", "start"), 6, self.out)
        self.assertEqual((self.live(), self.state()["state"]), (V["615"], "reverted"))

    def test_not_built_yet_changes_nothing(self):
        self.assertEqual(self.run_("egpu-driver-trial", "start"), 4); self.assertEqual(self.state()["state"], "failed"); self.assertIn("Nothing was changed", self.state()["message"])

    def test_restart_in_the_middle(self):
        self.on615(); self.assertEqual(self.run_("egpu-bazzite-driver", "--save"), 0, self.out)
        self.assertEqual(self.run_("egpu-bazzite-driver", "--build", EGPU_DRIVER_DIR="nvidia-open-egpu-620"), 0, self.out); self.assertEqual(self.live(), V["620"])
        self.w("var/lib/nvegpu/driver-trial", "state=attempting\nolddir=nvidia-open-egpu-615\nnewdir=nvidia-open-egpu-620")
        self.run_("egpu-bazzite-driver", "--guard"); self.assertFalse((self.r / "etc/extensions/egpu-nvidia").is_symlink()); (self.r / "merged").unlink()
        (self.r / "podman.log").unlink(); self.run_("egpu-driver-trial", "boot")
        self.assertEqual((self.live(), self.state()["state"]), (V["615"], "reverted"), self.out); self.assertFalse((self.r / "podman.log").exists())

    def test_staged_build_of_another_driver_is_not_used(self):
        self.on615(); self.w("var/lib/nvegpu/bazzite/ext.staged/.egpu-version", f"{V['620']} {K} full")
        self.run_("egpu-bazzite-driver", "--guard"); self.assertEqual(self.ext(), V["615"]); self.assertTrue((self.r / "etc/extensions/egpu-nvidia").is_symlink())


class Checksums(unittest.TestCase):
    def test_every_download_is_pinned(self):
        """the recipes' own checksum lists, read the way build-userspace.sh does: no source without a real checksum"""
        for n in ("615", "620"):
            for u in ("nvidia-utils", "lib32-nvidia-utils"):
                f = ROOT / f"packaging/nvidia-open-egpu-{n}/userspace/{u}/PKGBUILD"
                out = subprocess.run(["bash", "-c", 'CARCH=x86_64; . "$1"; a=("${source[@]}"); s=("${sha512sums[@]}"); t=("${sha256sums[@]}"); while [ ${#t[@]} -lt ${#a[@]} ]; do t+=(SKIP); done; '
                                      'a+=("${source_x86_64[@]}"); s+=("${sha512sums_x86_64[@]}"); t+=("${sha256sums_x86_64[@]}"); for i in "${!a[@]}"; do echo "${s[$i]:-SKIP} ${t[$i]:-SKIP}"; done', "_", str(f)], capture_output=True, text=True).stdout
                self.assertTrue(out); self.assertNotIn("SKIP SKIP", out, f"{n} {u}")


if __name__ == "__main__":
    unittest.main()
