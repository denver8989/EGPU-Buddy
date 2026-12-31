"""AMD and Intel Gamescope with isolated sysfs and stub launchers."""
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]


class AmdGamescope(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.config = self.root / "etc/nv-egpu-buddy"
        self.config.mkdir(parents=True)
        (self.config / "gpu-vendor").write_text("amd")
        (self.root / "etc/os-release").write_text('ID="steamos"\n')
        drm = self.root / "sys/class/drm"
        for card in ("card2", "card7"):
            d = drm / card / "device"
            d.mkdir(parents=True)
            (d / "vendor").write_text("0x1002")
            (d / "uevent").write_text("DRIVER=amdgpu")
        (drm / "card7/device/removable").write_text("removable")
        (drm / "card2-eDP-2").mkdir()
        (drm / "card2-eDP-2/status").write_text("connected")

    def test_pair(self):
        helper = self.root / "probe.py"
        code = (ROOT / "system/usr/local/sbin/egpu-crtc-off.py").read_text()
        helper.write_text(code.replace("/etc/", str(self.root)+"/etc/").replace("/sys/", str(self.root)+"/sys/"))
        def eligible():
            return subprocess.run(["python3", "-I", str(helper), "--amd-pair", "dock", "card7"]).returncode == 0
        for distro in ("steamos", "cachyos", "bazzite", "fedora"):
            with self.subTest(distro=distro):
                (self.root / "etc/os-release").write_text("ID=" + distro)
                self.assertTrue(eligible())
        (self.config / "track").write_text("nv-gpu-buddy")
        self.assertFalse(eligible())

    def test_wrapper(self):
        wrapper = (ROOT / "user/.local/bin/nv-egpu-gamescope-session").read_text()
        start = wrapper.index('if [ -n "$drm_watch_card" ]')
        self.assertGreater(start, wrapper.index("--print-env"))
        self.assertGreater(start, wrapper.index("timeout 20"))
        code = wrapper[start:wrapper.index('exec "$stock_session"', start)]
        stub = self.root / "stub"
        stub.write_text('#!/bin/bash\ncase "$*" in *--amd-pair*) exit 0;; *) echo "$*";; esac\n')
        stub.chmod(0o755)
        for name in ("python3", "systemd-run", "timeout"):
            code = code.replace("/usr/bin/"+name, str(stub))
        code = code.replace("/etc/", str(self.root)+"/etc/")
        def run(port, handheld="0", device="1002:73bf", card="card7"):
            return subprocess.check_output(["bash", "-euc", code+"\nwait"],
                env=dict(PATH="/usr/bin:/bin", drm_watch_card=card, PANEL="eDP-2", OUTPUT_CONNECTOR=port,
                         INVOCATION_ID="a"*32, NV_EGPU_GAMESCOPE_GENERIC_VK=device,
                         NV_EGPU_GAMESCOPE_HANDHELD_GPU=handheld), text=True, timeout=4)
        self.assertFalse(run("DP-1", card=""))
        self.assertIn("--amd-session", run("DP-1,*,eDP-2"))
        self.assertIn("--amd-external", run("eDP-2", "1"))
        self.assertFalse(run("DP-1,eDP-2", "1"))
        self.assertIn("--amd-session", run("DP-1", device="8086:e20b"))
        self.assertIn("--amd-external", run("eDP-2", "1", "8086:e20b"))
        for device in ("10de:1234", "8086:", "1002:"):
            self.assertFalse(run("DP-1", device=device))
        (self.config / "track").write_text("nv-gpu-buddy")
        self.assertFalse(run("DP-1"))
        (self.config / "track").unlink()
        (self.config / "gpu-vendor").write_text("nvidia")
        self.assertFalse(run("DP-1"))

    def test_startup_wait(self):
        wrapper = (ROOT / "user/.local/bin/nv-egpu-gamescope-session").read_text()
        functions = wrapper[wrapper.index("gen_bdf=; gen_vendor="):wrapper.index("\negpu_card=\nigpu_card=")]
        decision = wrapper[wrapper.index('if [ -e "${XDG_RUNTIME_DIR', wrapper.index("# A Safe Detach restarts")):]
        decision = decision.split("\nfi\n", 1)[0] + "\nfi\n"

        def isolated(code):
            for prefix in ("/etc/", "/sys/", "/dev/dri/", "/run/", "/usr/local/sbin/"):
                code = code.replace(prefix, str(self.root) + prefix)
            return code

        sbin = self.root / "usr/local/sbin"
        sbin.mkdir(parents=True)
        helper = "egpu-crtc-off.py"
        (sbin / helper).write_text(isolated((ROOT / "system/usr/local/sbin" / helper).read_text()))
        detect = sbin / "egpu-detect"
        detect.write_text('#!/bin/bash\necho "0000:01:00.0 $VENDOR card7"\n')
        detect.chmod(0o755)
        drm = self.root / "sys/class/drm"
        status = drm / "card7-DP-8/status"
        status.parent.mkdir()
        status.write_text("connected")
        node = self.root / "dev/dri/card7"
        node.parent.mkdir(parents=True)
        node.touch()
        code = isolated(functions + """
log(){ echo "$*"; }
refresh_egpu_state(){ echo refresh; }
wait_for_egpu_native_ready(){ echo wait; return 1; }
""" + decision) + """
[[ -z $gen_card && -z $gen_vendor && -z $gen_outputs && -z $gen_bdf ]]
"""

        def run(vendor="amd", pci=""):
            return subprocess.check_output(["bash", "-euo", "pipefail", "-c", code], timeout=4,
                env=dict(PATH="/usr/bin:/bin", HOME=str(self.root), VENDOR=vendor, EGPU_PCI=pci,
                         XDG_RUNTIME_DIR=str(self.root)), text=True).splitlines()

        wait = ["wait", "refresh"]
        self.assertEqual(run(), ["DRM: dock output ready, skipping NVIDIA wait", "refresh"])
        self.assertEqual(run(pci="0000:02:00.0"), wait)
        for vendor in ("other", "nvidia"):
            self.assertEqual(run(vendor), wait)
        for file, value in [(status, "disconnected"),
                            (self.config / "gpu-vendor", "nvidia"), (drm / "card2/device/vendor", "0x8086"),
                            (drm / "card7/device/removable", "fixed")]:
            with self.subTest(path=file):
                original = file.read_text()
                file.write_text(value)
                self.assertEqual(run(), wait)
                file.write_text(original)
        (drm / "card7/device/vendor").write_text("0x8086")
        (drm / "card7/device/uevent").write_text("DRIVER=xe")
        self.assertEqual(run("intel"), ["DRM: dock output ready, skipping NVIDIA wait", "refresh"])
        (drm / "card2/device/vendor").write_text("0x8086")
        (drm / "card2/device/uevent").write_text("DRIVER=i915")
        self.assertEqual(run("intel"), ["DRM: dock output ready, skipping NVIDIA wait", "refresh"])
        for marker in ("egpu-detach-mode", "run/nvegpu/gm-detach-pending"):
            path = self.root / marker
            path.parent.mkdir(parents=True, exist_ok=True)
            path.touch()
            self.assertIn("Safe Detach", run()[0])
            path.unlink()
        (self.config / "track").write_text("nv-gpu-buddy")
        self.assertEqual(run(), wait)
        (self.config / "track").unlink()
        node.unlink()
        self.assertEqual(run(), wait)
        node.touch()
        detect.write_text("#!/bin/bash\nexit 1\n")
        self.assertEqual(run(), wait)


if __name__ == "__main__":
    unittest.main()
