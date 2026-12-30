"""SteamOS / CachyOS Game Mode, AMD / Intel eGPU without a monitor: gamescope is told to use the handheld's card."""
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SESSION = ROOT / "user/.local/bin/nv-egpu-gamescope-session"
SHIM = ROOT / "user/.local/lib/nv-egpu-buddy/gamescope-shim/gamescope"


class NoMonitor(unittest.TestCase):
    def named(self, install="amd", handheld=("0x1002", "0x15bf"), **env):
        with tempfile.TemporaryDirectory() as tmp:
            for name, value in {"etc/nv-egpu-buddy/gpu-vendor": install, "sys/class/drm/card1-eDP-1/status": "connected",
                                "sys/class/drm/card1/device/vendor": handheld[0], "sys/class/drm/card1/device/device": handheld[1]}.items():
                (Path(tmp) / name).parent.mkdir(parents=True, exist_ok=True)
                (Path(tmp) / name).write_text(value + "\n")
            source = SESSION.read_text()
            start = source.index("  # AMD / Intel install, eGPU connected but no monitor on it")
            block = source[start:source.index('  if [ "$detach_mode" = 1 ]; then', start)]
            for prefix in ("/sys/", "/etc/"):
                block = block.replace(prefix, tmp + prefix)
            run = dict(PATH="/usr/bin:/bin", PANEL="eDP-1", SHIM_DIR="/shim", detach_mode="0", gen_card="card0", gen_vendor="amd", gen_bdf="x")
            return subprocess.check_output(["bash", "-c", "set -euo pipefail\nlog() { :; }\n" + block +
                                            'echo "${NV_EGPU_GAMESCOPE_GENERIC_VK:-none} ${PATH%%:*}"'], env=run | env, text=True).strip()

    def test_named(self):
        self.assertEqual(self.named(), "1002:15bf /shim")
        self.assertEqual(self.named(handheld=("0x8086", "0x64a0"), gen_vendor="intel"), "8086:64a0 /shim")

    def test_everything_else_unchanged(self):
        for case in (dict(install="nvidia"), dict(gen_card=""), dict(gen_vendor="nvidia"), dict(detach_mode="1"),
                     dict(GAMESCOPE_KEEP_CONNECTOR="eDP-1")):
            with self.subTest(case=case):
                self.assertEqual(self.named(**case), "none /usr/bin")

    def test_shim_adds_only_the_card(self):
        with tempfile.TemporaryDirectory() as tmp:
            fake = Path(tmp) / "gamescope"
            fake.write_text('#!/bin/bash\necho "$@"\n'); fake.chmod(0o755)
            script = SHIM.read_text().replace("/usr/bin/gamescope", str(fake))
            out = subprocess.check_output(["bash", "-c", script, "gamescope", "-O", "*,eDP-1", "--steam"], text=True,
                                          env=dict(PATH="/usr/bin:/bin", HOME=tmp, NV_EGPU_GAMESCOPE_GENERIC_VK="1002:15bf"))
            self.assertEqual(out.strip(), "--prefer-vk-device 1002:15bf -O *,eDP-1 --steam")


if __name__ == "__main__":
    unittest.main()
