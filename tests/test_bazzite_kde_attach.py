"""Exercise the desktop attach decision without calling the real logout service."""
from pathlib import Path
import subprocess
import tempfile
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "system/usr/local/sbin/egpu-generic"


class DesktopAttach(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        self.files = {
            "etc/os-release": "ID=bazzite",
            "etc/nv-egpu-buddy/gpu-vendor": "amd",
            "etc/nv-egpu-buddy/track": "egpu-buddy",
            "sys/class/dmi/id/product_name": "83N6",
            "sys/class/drm/card12/device/vendor": "0x1002",
            "sys/class/drm/card12/device/device": "0x7590",
            "sys/class/drm/card12/device/removable": "removable",
            "sys/class/drm/card12-DP-8/status": "connected",
        }
        for name, value in self.files.items():
            path = self.root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(value + "\n")

    def decision(self, **overrides):
        source = SOURCE.read_text()
        start = source.index("  # boot / login screen: no session to move")
        end = source.index("  touch $MOVED; set_boot_vga", start)
        block = source[start:end]
        for prefix in ("/sys/", "/etc/"):
            block = block.replace(prefix, str(self.root) + prefix)
        script = """
set -eu
pgrep() { return 0; }
log() { echo skipped; }
as_deck() {
    echo "KWIN_DRM_DEVICES=$route"
    echo "OpenGL renderer string: $renderer"
    return "$query_status"
}
""" + block + "echo logout\n"
        env = dict(PATH="/usr/bin:/bin", UN="deck", card="card12", out="DP-8",
                   vendor="amd", verb="attach", manual="0", force="", query_status="0",
                   route="/dev/dri/card12:/dev/dri/card2",
                   renderer="AMD Radeon RX 9060 XT (radeonsi, gfx1200)")
        env.update(overrides)
        return subprocess.check_output(["bash", "-c", script], env=env, text=True).strip()

    def test_return_without_moved_marker(self):
        self.assertEqual(self.decision(), "skipped")
        self.assertEqual(self.decision(route="/dev/dri/card12"), "skipped")

    def test_keep_existing_decision(self):
        for case in (dict(manual="1"), dict(force="--force"), dict(verb="bringup"),
                     dict(vendor="intel"), dict(query_status="1"), dict(route=""),
                     dict(route="/dev/dri/card120"), dict(route="/dev/dri/card2:/dev/dri/card12"),
                     dict(renderer="AMD Radeon Graphics (radeonsi, gfx1103)")):
            with self.subTest(case=case):
                self.assertEqual(self.decision(**case), "logout")

    def test_scope(self):
        for name, value in self.files.items():
            with self.subTest(name=name):
                path = self.root / name
                path.write_text("nv-gpu-buddy\n" if name.endswith("/track") else "other\n")
                self.assertEqual(self.decision(), "logout")
                path.write_text(value + "\n")


if __name__ == "__main__":
    unittest.main()
