"""GTX 10 series route: 620 -> 580 and every way back (SteamOS shape). Fake root, stand-in tools; nothing real is touched."""
import os, re, subprocess, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PAY = "home/deck/.local/share/steamos-egpu-buddy/packaging"
STUBS = {
    "id": "echo 0", "sleep": ":", "sync": ":", "systemctl": "exit 0", "df": 'printf "h\\nx 1 1 99999 1 /\\n"', "lspci": "echo '0000:06:00.0 0300: 10de:1b06'", "fuser": "exit 1",
    "pgrep": 'cat "$R/gs.pid"', "journalctl": ":", "steamos-readonly": ":", "systemd-sysext": ":", "modinfo": 'cat "$R/installed"',
    # the card is a GTX 10: only 580 answers
    "nvidia-smi": 'case "$*" in *driver_version*) v=$(cat "$R/installed"); [ "$v" = 580.196.11 ] && [ ! -e "$R/dead" ] && echo "$v";; esac',
}
TOOL = """#!/bin/bash
v=$(sed -n 's/^pkgver=//p' "$(dirname "$0")/PKGBUILD"); echo "$v $*" >> "$R/log"
case "$1" in --status) exit 0;; --remove) exit 0;; --activate) echo $v > "$R/installed";; *) [ ! -e "$R/nobuild" ] || exit 1; echo $v > "$R/installed";; esac"""


class Gtx10(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); self.r = r = Path(t.name)
        for n, b in STUBS.items(): self.w("bin/" + n, "#!/bin/bash\n" + b, True)
        for d, v in (("nvidia-open-egpu-620", "620.73.04"), ("nvidia-legacy-580", "580.196.11")):
            self.w(f"{PAY}/{d}/PKGBUILD", f"pkgver={v}"); self.w(f"{PAY}/{d}/install-steamos-sysext.sh", TOOL, True)
        for d in ("run", "sys", "var/log"): (r / d).mkdir(parents=True)
        s = re.sub(r"(?<![\w.$}/*\"])/(?=(?:etc|run|sys|home|var|usr/local)/)", f"{r}/", (ROOT / "system/usr/local/sbin/egpu-driver-trial").read_text())
        left = [l for l in s.splitlines() if not l.lstrip().startswith("#") and re.search(r"[=\s\"'<>]/(?:etc|run|var|home|sys)/", l)]
        assert not left, f"real system paths left in the test copy: {left}"
        self.w("usr/local/sbin/egpu-driver-trial", s, True)
        for n in ("egpu-gamemode-detach", "egpu-snapshot", "egpu-panel"): self.w("usr/local/sbin/" + n, "#!/bin/bash", True)
        self.w("usr/local/sbin/egpu-reattach", '#!/bin/bash\necho "attach $(cat "$R/installed")" >> "$R/log"', True)
        self.w("usr/local/sbin/egpu-game-running", "#!/bin/bash\nexit 1", True)
        self.w("usr/local/sbin/egpu-detect", """#!/bin/bash
[ "$1" = --driver-fit ] || { echo generic; exit; }
c=$(cat "$R/card"); i=$(cat "$R/installed"); case "$c:$i" in GTX*:620*) echo "needs-580 $c";; GTX*) echo "ok $c";; RTX*:580*) echo needs-main;; *) echo ok;; esac""", True)
        gs = subprocess.Popen(["/usr/bin/sleep", "60"], env={"OUTPUT_CONNECTOR": "HDMI-A-1,eDP-1"}); self.addCleanup(gs.wait); self.addCleanup(gs.kill)
        self.w("gs.pid", str(gs.pid)); self.w("installed", "620.73.04"); self.w("card", "GTX 1080 Ti")
        self.w("etc/nv-egpu-buddy/driver-dir", "nvidia-open-egpu-620"); self.w("var/lib/nvegpu/gtx10-seen", "GTX 1080 Ti")

    def w(self, name, text, x=False):
        p = self.r / name; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(text + "\n")
        if x: p.chmod(0o755)

    def go(self, *a):
        p = subprocess.run([str(self.r / "usr/local/sbin/egpu-driver-trial"), *a], capture_output=True, text=True, timeout=60,
                           env={"PATH": f"{self.r}/bin:/usr/bin:/bin", "R": str(self.r), "HOME": str(self.r)})
        self.out = p.stdout + p.stderr; return p.returncode

    def rd(self, n): return (self.r / n).read_text().strip()
    def state(self): return dict(l.split("=", 1) for l in self.rd("var/lib/nvegpu/driver-trial").splitlines())
    def now(self): return self.rd("etc/nv-egpu-buddy/driver-dir"), self.rd("installed"), self.state()["state"]

    def test_switch_kept_then_back(self):
        self.assertEqual(self.go("start-580"), 0, self.out); self.assertEqual(self.now(), ("nvidia-legacy-580", "580.196.11", "kept"))
        self.assertFalse((self.r / "var/lib/nvegpu/gtx10-seen").exists())
        self.w("card", "RTX 5060 Ti"); self.assertEqual(self.go("revert"), 0, self.out); self.assertEqual(self.now(), ("nvidia-open-egpu-620", "620.73.04", "reverted"))

    def test_build_fails(self):
        self.w("nobuild", ""); self.assertEqual(self.go("start-580"), 6, self.out); self.assertEqual(self.now(), ("nvidia-open-egpu-620", "620.73.04", "reverted"))
        self.assertNotIn("attach 620", self.rd("log")); self.assertIn("does not run the card", self.state()["message"])

    def test_card_does_not_come_up(self):
        self.w("dead", ""); self.assertEqual(self.go("start-580"), 7, self.out); self.assertEqual(self.now(), ("nvidia-open-egpu-620", "620.73.04", "reverted"))
        self.assertNotIn("attach 620", self.rd("log"))

    def test_restart_in_the_middle(self):
        self.w("installed", "580.196.11"); self.w("var/lib/nvegpu/driver-trial", "state=attempting\nolddir=nvidia-open-egpu-620\nnewdir=nvidia-legacy-580\nstarted=1")
        self.assertEqual(self.go("boot"), 0, self.out); self.assertEqual(self.now(), ("nvidia-open-egpu-620", "620.73.04", "reverted"))

    def test_only_for_its_cards(self):
        self.w("installed", "620.70.06")   # an older 620 build: its update is not offered to a card it cannot run
        self.assertEqual(self.go("start"), 2); self.assertIn("does not run on the main driver", self.out); self.w("installed", "620.73.04")
        self.w("card", "RTX 5060 Ti"); self.assertEqual(self.go("start-580"), 2); self.assertIn("only for those", self.out)
        self.assertEqual(self.rd("installed"), "620.73.04"); self.assertFalse((self.r / "var/lib/nvegpu/driver-trial").exists())


class InstallerSearch(unittest.TestCase):
    """install.sh looks for an earlier GTX 10 attempt in the kernel log, under the installer's own shell options: with
    nothing found the install must go on (0.7.334 stopped there on every other NVIDIA machine)."""
    MSG = "NVRM: The NVIDIA GPU 0000:06:00.0 (PCI ID: 10de:1b06)\nNVRM: installed in this system is not supported by open"

    def search(self, log, rc):
        s = (ROOT / "install.sh").read_text(); opts = re.search(r"^set -.*$", s, re.M).group(0)
        blk = s[s.index('if [ "$GPU_VENDOR" != amd ] && [ ! -e /var/lib/nvegpu/gtx10-checked ]'):s.index("# ---- gamescope built on the device (only when")]
        with tempfile.TemporaryDirectory() as t:
            blk = blk.replace("/var/lib/nvegpu", t + "/nv").replace("/etc/nv-egpu-buddy", t + "/etc")
            p = Path(t, "sudo"); p.write_text(f"#!/bin/bash\n[ \"$1\" = journalctl ] && {{ printf '%s' '{log}'; exit {rc}; }}\nexec \"$@\"\n"); p.chmod(0o755)
            r = subprocess.run(["bash", "-c", f'{opts}; GPU_VENDOR=nvidia; ROOT="{ROOT}"; say(){{ :; }}\n{blk}\necho END'], capture_output=True, text=True,
                               env={"PATH": f"{t}:/usr/bin:/bin", "HOME": t})
            self.assertEqual((r.returncode, r.stdout.strip()[-3:]), (0, "END"), r.stderr); self.assertTrue(Path(t, "nv/gtx10-checked").exists())
            seen = Path(t, "nv/gtx10-seen"); return seen.read_text().strip() if seen.exists() else ""

    def test_nothing_found(self): self.assertEqual(self.search("", 1), "")
    def test_found(self): self.assertEqual(self.search(self.MSG, 0), "GTX 1080 Ti")


if __name__ == "__main__":
    unittest.main()
