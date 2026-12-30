"""Desktop attach decision of egpu-generic (AMD / Intel): log out only when KWin is not drawing on the eGPU. No real logout."""
from pathlib import Path
import os
import subprocess
import tempfile
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "system/usr/local/sbin/egpu-generic"


class DesktopAttach(unittest.TestCase):
    def decision(self, system="bazzite", install="amd", track="egpu-buddy", status="connected", devices="/dev/dri/card12:/dev/dri/card2",
                 nodes=None, fd="/dev/dri/card12", **overrides):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for name, value in {"etc/os-release": "ID=" + system, "etc/nv-egpu-buddy/gpu-vendor": install,
                                "etc/nv-egpu-buddy/track": track, "sys/class/drm/card12-DP-8/status": status}.items():
                (root / name).parent.mkdir(parents=True, exist_ok=True)
                (root / name).write_text(value + "\n")
            (root / "sys/class/drm/card12/device/drm/renderD129").mkdir(parents=True)
            (root / "proc/77/fd").mkdir(parents=True)
            os.symlink(fd, root / "proc/77/fd/9")
            env = ["A=1"] + ([f"KWIN_DRM_DEVICES={devices}"] if devices else []) + ([f"KWIN_RENDER_NODES={nodes}"] if nodes else [])
            (root / "proc/77/environ").write_text("\0".join(env) + "\0")
            source = SOURCE.read_text()
            helpers = source[source.index("render_of(){"):].split("\n", 1)[0] + "\n"
            start = source.index("kwin_renders_on(){")
            helpers += source[start:source.index("# The NVIDIA path's dock bring-up", start)]
            start = source.index("  # boot / login screen: no session to move")
            block = helpers + source[start:source.index("  touch $MOVED; set_boot_vga", start)]
            for prefix in ("/sys/", "/etc/", "/proc/"):
                block = block.replace(prefix, tmp + prefix)
            script = "set -u\npgrep() { echo 77; }\nlog() { echo skipped; }\n" + block + "echo logout\n"
            run = dict(PATH="/usr/bin:/bin", U="1000", UN="deck", card="card12", out="DP-8", vendor="amd", verb="attach", manual="0", force="")
            return subprocess.check_output(["bash", "-c", script], env=run | overrides, text=True).strip()

    def test_monitor_returns(self):
        for system in ("bazzite", "cachyos", "steamos"):
            for vendor in ("amd", "intel"):
                self.assertEqual(self.decision(system=system, vendor=vendor), "skipped")
        self.assertEqual(self.decision(devices="/dev/dri/card12"), "skipped")
        self.assertEqual(self.decision(nodes="/dev/dri/renderD129"), "skipped")

    def test_logout_still_needed(self):
        for case in (dict(manual="1"), dict(force="--force"), dict(verb="bringup"), dict(status="disconnected"),
                     dict(install="nvidia"), dict(track="nv-gpu-buddy"), dict(devices=""), dict(devices="/dev/dri/card120"),
                     dict(devices="/dev/dri/card2:/dev/dri/card12"), dict(nodes="/dev/dri/renderD128"),
                     dict(fd="/dev/dri/card12 (deleted)"), dict(fd="/dev/dri/card2")):
            with self.subTest(case=case):
                self.assertEqual(self.decision(**case), "logout")


if __name__ == "__main__":
    unittest.main()
