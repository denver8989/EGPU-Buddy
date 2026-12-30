"""Bazzite's NVIDIA Game Mode hook (egpu-session-env) and the plugin's log reader. No real GPU, sudo or session."""
import ast, os, re, subprocess, tempfile, time, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HOOK = ROOT / "packaging/bazzite/egpu-session-env"
BDF = "0000:64:00.0"


class Hook(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); self.r = Path(t.name)
        for n, b in [("sudo", 'echo "$*" >> "$HOME/sudo.log"'), ("sleep", ":"), ("logger", ":"), ("systemctl", ":"), ("pgrep", "exit 1")]:
            self.w("bin/" + n, "#!/bin/bash\n" + b, True)
        self.w(".local/bin/egpu-nvidia-tweaks", "#!/bin/bash\n[ \"$1\" = env ] && echo \"export LD_PRELOAD='/x/\\$LIB/libegpu-nvt.so'\"", True)
        self.w("sys/class/drm/card0-eDP-1/status", "connected")
        self.w("sys/class/drm/card0/device/vendor", "0x8086")
        self.w("usr/share/vulkan/icd.d/intel_icd.x86_64.json", "")
        self.w("usr/share/vulkan/icd.d/nvidia_icd.x86_64.json", "")
        self.script = re.sub(r"/(?:etc|tmp|run|var|sys|usr/share)/", lambda m: t.name + m[0], HOOK.read_text())
        self.script = self.script.replace("@GAMESCOPE@", "/usr/bin/gamescope")

    def w(self, name, text, x=False):
        p = self.r / name; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(text + "\n")
        if x: p.chmod(0o755)

    def egpu(self, status="connected"):
        d = f"sys/bus/pci/devices/{BDF}/"
        for k, v in [("vendor", "0x10de"), ("device", "0x2d04"), ("class", "0x030000"), ("drm/card1/dev", "")]: self.w(d + k, v)
        (self.r / "drivers/nvidia").mkdir(parents=True, exist_ok=True)
        (self.r / d / "driver").symlink_to(self.r / "drivers/nvidia")
        self.w("sys/class/drm/card1-HDMI-A-1/status", status)

    def run_hook(self):
        env = dict(PATH=f"{self.r}/bin:/usr/bin:/bin", HOME=str(self.r), XDG_RUNTIME_DIR=str(self.r))
        # the child's environment = what gamescope and the games would get; LD_PRELOAD is printed by bash itself
        out = subprocess.run(["bash", "-c", "set -a\n" + self.script + '\nset +a\nwait\necho "${OUTPUT_CONNECTOR:-}|${LD_PRELOAD:-}|$(type -t _egpu_bz_nvt)"'],
                             env=env, text=True, capture_output=True, timeout=20).stdout.strip().splitlines()[-1]
        log = self.r / "sudo.log"
        return out, log.read_text() if log.exists() else ""

    def test_egpu_screen(self):
        self.egpu(); out, sudo = self.run_hook()
        self.assertEqual(out, "HDMI-A-1,eDP-1|/x/$LIB/libegpu-nvt.so|"); self.assertIn("panel-off", sudo)

    def test_handheld_screen_games_on_egpu(self):
        self.egpu("disconnected"); out, sudo = self.run_hook()
        self.assertEqual(out, "eDP-1|/x/$LIB/libegpu-nvt.so|"); self.assertNotIn("panel-off", sudo); self.assertIn("panel-on", sudo)

    def test_no_egpu(self):
        out, sudo = self.run_hook()
        self.assertEqual(out, "*,eDP-1||"); self.assertNotIn("panel", sudo)

    def test_step_back_lights_the_panel(self):
        self.egpu(); self.w("tmp/chimeraos-short-session-tracker", "1\n2\n3\n4"); self.w("run/nvegpu/panel-brightness.intel_backlight", "300")
        self.w("egpu-route", "none"); out, sudo = self.run_hook()
        self.assertEqual(out, "*,eDP-1||"); self.assertIn("panel-on", sudo); self.assertNotIn("panel-off", sudo)

    def test_settings_never_saved(self):
        self.w(".local/bin/egpu-nvidia-tweaks", "#!/bin/bash", True); self.egpu(); out, _ = self.run_hook()
        self.assertEqual(out, "HDMI-A-1,eDP-1||")


class Reader(unittest.TestCase):
    def test_broken_character_in_a_log(self):
        tree = ast.parse((ROOT / "decky-plugin/egpu-buddy/main.py").read_text())
        fn = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name in ("_read", "_sh")]
        ns = {"os": os, "subprocess": subprocess}; exec(compile(ast.Module(fn, []), "main.py", "exec"), ns)
        with tempfile.NamedTemporaryFile() as f:
            f.write(b"ok \xc2(end\n"); f.flush()
            self.assertEqual(ns["_read"](f.name), "ok \ufffd(end")
            self.assertEqual(ns["_sh"](["cat", f.name])[1], "ok \ufffd(end")


if __name__ == "__main__":
    unittest.main()
