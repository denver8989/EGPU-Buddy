"""Desktop Safe Detach with the session stopped. Run: python3 tests/test_desktop_detach.py (stand-ins only; no GPU, no root)."""
import os, re, shutil, subprocess, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SBIN = ROOT / "system/usr/local/sbin"
UI = ROOT / "user/.local/bin/egpu-safe-detach-ui"
REAL = "flock tee bash sh basename cat cp cut date env grep head ls mkdir readlink rm sed seq sort stat tail touch tr awk wc dirname timeout true tac".split()


class Fixture(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup)
        self.r = Path(t.name); self.bin = self.r / "bin"; self.bin.mkdir(); self.calls = self.r / "calls"; self.calls.touch()
        for n in REAL: (self.bin / n).symlink_to(shutil.which(n))
        for n in "chown sleep sync modprobe lsmod fuser logger notify-send pactl amixer mountpoint mount sudo_".split(): self.stub(n, "")
        self.stub("id", "echo 0")
        self.stub("runuser", 'shift 3; exec "$@"')
        self.stub("lspci", '[ -e "$R/gpu" ] && echo "0000:03:00.0 0300: 10de:2d04"; exit 0')
        self.stub("kwin_wayland", 'echo "kwin $(cat "$R/kwin")"')
        self.stub("pgrep", 'case "$*" in *steam*) [ -e "$R/steam" ];; *kwin_wayland*) echo 77;; *) exit 1;; esac')
        self.stub("systemctl", 'echo "systemctl $*" >> "$R/calls"; case "$*" in *"is-active"*sddm*) [ -e "$R/sddm" ];; *"stop display-manager"*) touch "$R/stopped";; *"start display-manager"*) rm "$R/stopped"; [ -e "$R/run/user/1000/nv-egpu-buddy/detach-handoff-active" ] && echo LOCK-LEFT >> "$R/calls"; true;; esac')
        self.stub("systemd-run", 'echo "systemd-run $*" >> "$R/calls"')
        self.stub("sudo", 'echo "sudo $*" >> "$R/calls"')
        (self.r / "kwin").write_text("6.8.4"); (self.r / "gpu").touch()
        self.w("etc/os-release", "ID=cachyos\n")
        s = "usr/local/sbin/"
        self.w(s + "egpu-detect", '#!/bin/sh\ncat "$R/device" 2>/dev/null || echo legion-go-2\n')
        for n in ("egpu-dm-session", "egpu-notify", "egpu-panel", "egpu-snapshot", "nv-egpu-buddy-privileged"):
            self.w(s + n, f'#!/bin/sh\necho "{n} $*" >> "$R/calls"\n')
        self.w(s + "egpu-safe-detach", '''#!/bin/sh
echo "helper $* stopped=$([ -e "$R/stopped" ] && echo yes || echo no) lock=$([ -e "$R/run/user/1000/nv-egpu-buddy/detach-handoff-active" ] && echo yes || echo no)" >> "$R/calls"
[ "$1" = --teardown-only ] || exit 0
[ -e "$R/teardown-fails" ] && { echo "      /dev/nvidia* still held by: game(9) -- ABORTING before removal"; exit 5; }
rm -f "$R/gpu"''')
        self.w("home/deck/.local/bin/egpu-post-detach-recovery", '#!/bin/sh\necho "recovery $*" >> "$R/calls"\n')
        (self.r / "var/log").mkdir(parents=True); (self.r / "run/user/1000").mkdir(parents=True)

    def stub(self, n, body):
        f = self.bin / n; f.write_text("#!/bin/bash\n" + body + "\n"); f.chmod(0o755)

    def w(self, p, body):
        f = self.r / p; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(body); f.chmod(0o755)

    def run_script(self, src, *args):
        body = re.sub(r"(?<![\w.}])/(sys|etc|usr|var|run|home|proc|dev/(?:nvidia|dri|snd))(?=[/\w])", lambda m: str(self.r) + m[0], src.read_text())
        f = self.r / "script"; f.write_text(body); f.chmod(0o755)
        p = subprocess.run([str(self.bin / "bash"), str(f), *args], capture_output=True, text=True, timeout=60,
                           env={"R": str(self.r), "PATH": str(self.bin), "XDG_RUNTIME_DIR": str(self.r / "run/user/1000"), "HOME": str(self.r / "home/deck"), "LC_ALL": "C"})
        self.p = p; return p.returncode, self.calls.read_text()


class Detach(Fixture):
    def detach(self): return self.run_script(SBIN / "egpu-desktop-detach", "--run", "wayland")
    def state(self): return (self.r / "run/nvegpu/gm-status.json").read_text()

    def test_success_order(self):
        (self.r / "steam").touch(); rc, c = self.detach()
        self.assertEqual(rc, 0, c + self.p.stderr); self.assertIn("SAFE_COMPLETE", self.state())
        order = ["egpu-dm-session pin plasma", "helper --prep stopped=no", "stop display-manager", "helper --teardown-only stopped=yes lock=yes",
                 "helper --restore", "unset-environment WAYLAND_DISPLAY WAYLAND_SOCKET DISPLAY", "start wireplumber", "start display-manager",
                 "egpu-dm-session unpin", "recovery recover", "egpu-notify Safe to unplug", "--on-active=8"]
        at = [c.find(x) for x in order]; self.assertNotIn(-1, at, c); self.assertEqual(at, sorted(at), c)
        self.assertNotIn("LOCK-LEFT", c); self.assertFalse((self.r / "stopped").exists())

    def test_failure_brings_the_desktop_back(self):
        (self.r / "teardown-fails").touch(); rc, c = self.detach()
        self.assertEqual(rc, 7, c); self.assertIn("DO_NOT_UNPLUG", self.state())
        self.assertFalse((self.r / "stopped").exists(), "login manager left stopped")
        self.assertLess(c.find("helper --restore"), c.find("start display-manager"))
        self.assertLess(c.find("unset-environment WAYLAND_DISPLAY"), c.find("start display-manager"))
        self.assertIn("egpu-dm-session unpin", c); self.assertNotIn("Safe to unplug", c)
        self.assertIn("still held by: game(9)", (self.r / "var/log/egpu-gamemode.log").read_text())
        self.assertFalse((self.r / "run/user/1000/nv-egpu-buddy/detach-handoff-active").exists())

    def test_steam_not_started_when_it_was_not_running(self):
        self.assertNotIn("on-active", self.detach()[1])

    def test_older_kwin_refused_bazzite_and_ally_kept(self):
        (self.r / "kwin").write_text("6.7.5"); self.assertEqual(self.detach()[0], 2)
        self.assertNotIn("stop display-manager", self.calls.read_text())
        self.w("etc/os-release", "ID=bazzite\n"); self.assertEqual(self.detach()[0], 0)

    def test_ally_steam_left_to_the_session(self):
        (self.r / "device").write_text("rog-ally\n"); (self.r / "steam").touch()
        rc, c = self.detach(); self.assertEqual(rc, 0); self.assertNotIn("on-active", c)


class Route(Fixture):
    """Which way the desktop button goes."""
    def ui(self, kwin, device="generic", osid="cachyos", sddm=False):
        (self.r / "kwin").write_text(kwin); (self.r / "device").write_text(device + "\n"); self.w("etc/os-release", f"ID={osid}\n")
        if sddm: (self.r / "sddm").touch()
        self.calls.write_text(""); c = self.run_script(UI)[1]
        return "egpu-desktop-detach wayland" in c

    def test_routes(self):
        for v in ("6.8.0", "6.8.4", "6.10.1", "7.0.0"): self.assertTrue(self.ui(v), v)
        for v in ("6.7.5", "6.4.3", "5.27.11", ""): self.assertFalse(self.ui(v), v)
        self.assertTrue(self.ui("6.8.4", sddm=True)); self.assertFalse(self.ui("6.7.5", sddm=True))
        self.assertTrue(self.ui("6.4.3", osid="bazzite", sddm=True)); self.assertTrue(self.ui("6.4.3", device="rog-ally", sddm=True))


class Files(unittest.TestCase):
    def test_compositor_never_inherits_a_display(self):
        t = (ROOT / "user/.config/systemd/user/plasma-kwin_wayland.service.d/05-egpu-buddy-display.conf").read_text()
        self.assertRegex(t, r"(?m)^\[Service\]\nUnsetEnvironment=WAYLAND_DISPLAY WAYLAND_SOCKET DISPLAY$")

    def test_no_attach_while_detaching(self):
        t = (SBIN / "egpu-hotplug-mount.sh").read_text()
        self.assertRegex(t, r"(?m)^systemctl list-units --no-legend --state=active 'egpu-desktop-detach-\*'")


if __name__ == "__main__": unittest.main()
