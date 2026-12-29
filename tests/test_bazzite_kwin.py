"""Run with python3 tests/test_bazzite_kwin.py. No host GPU or systemd required."""
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
ROUTE = Path(".config/plasma-workspace/env/00-egpu-free-nvidia-modeset.sh")
GENERATOR = ROOT / "packaging/bazzite/egpu-kwin-env"
DRM = "KWIN_DRM_DEVICES"
RENDER = "KWIN_RENDER_NODES"


class KWinRouting(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.home = self.root / "home"
        self.runtime = self.root / "run"
        self.runtime.mkdir()
        self.out = self.runtime / "egpu-kwin.env"
        self.detach = self.runtime / "egpu-detach-mode"
        self.bin = self.root / "bin"
        self.bin.mkdir()
        # Explicit allowlist. No host Steam, pkill, sudo or systemctl in PATH.
        for name in "bash basename cat date grep head id ls mv paste printf readlink sed sort tr".split():
            (self.bin / name).symlink_to(shutil.which(name))
        for name in ("pgrep", "pkill", "systemctl", "sudo", "logger"):
            (self.bin / name).symlink_to("/bin/false")
        self.env = dict(HOME=str(self.home), XDG_RUNTIME_DIR=str(self.runtime),
                        EGPU_KWIN_STAGE_WAIT="0", PATH=str(self.bin), LC_ALL="C")
        self.generator = self.root / "generator"
        for src, dst in [(ROOT / "user" / ROUTE, self.home / ROUTE),
                         (GENERATOR, self.generator)]:
            # Redirect the actual scripts' absolute lookups into the fixture.
            body = src.read_text()
            body = re.sub(r"/(?:sys|etc|usr|var|run/user)/",
                          lambda match: str(self.root) + match[0], body)
            dst.parent.mkdir(parents=True, exist_ok=True)
            dst.write_text(body)
        self.platform("bazzite", "amd")

    def write(self, name, value):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(value + "\n")

    def platform(self, os_id, vendor):
        self.write("etc/os-release", "ID=" + os_id)
        self.write("etc/nv-egpu-buddy/gpu-vendor", vendor)

    def gpu(self, bdf, vendor, card, render, port, connected=True):
        dev = self.root / "sys/bus/pci/devices" / bdf
        self.write(dev / "vendor", vendor)
        self.write(dev / "class", "0x030000")
        node = dev / "drm" / card
        node.mkdir(parents=True)
        (node / "device").symlink_to(dev)
        (dev / "drm" / render).mkdir()
        drm = self.root / "sys/class/drm"
        drm.mkdir(parents=True, exist_ok=True)
        (drm / card).symlink_to(node)
        connector = drm / (card + "-" + port)
        self.write(connector / "status", "connected" if connected else "disconnected")
        self.write(connector / "modes", "1920x1080")
        (connector / "device").symlink_to(node)

    def host(self, vendor="0x1002"):
        self.gpu("0000:c3:00.0", vendor, "card2", "renderD133", "eDP-1")

    def dock(self, vendor="0x1002", connected=True):
        self.gpu("0000:09:00.0", vendor, "card7", "renderD141", "DP-8", connected)

    def generate(self, **overrides):
        # systemd passes the previous EnvironmentFile to ExecStartPre.
        previous = self.out.read_text().splitlines() if self.out.exists() else []
        env = self.env | dict(line.split("=", 1) for line in previous) | overrides
        subprocess.run(["/bin/bash", self.generator], env=env, check=True, timeout=5)
        return dict(line.split("=", 1) for line in self.out.read_text().splitlines())

    def cycle(self, host_vendor):
        self.host(host_vendor)
        self.dock()
        self.detach.touch()
        internal = self.generate()
        self.assertEqual(internal[DRM], "/dev/dri/card2")
        self.assertEqual(internal[RENDER], "/dev/dri/renderD133")
        self.detach.unlink()
        for _ in range(2):
            external = self.generate()
            self.assertEqual(external[DRM], "/dev/dri/card7:/dev/dri/card2")
            self.assertNotIn(RENDER, external)

    def test_amd_reattach(self):
        self.cycle("0x1002")

    def test_intel_host_reattach(self):
        self.cycle("0x8086")

    def test_no_dock(self):
        self.host()
        self.assertEqual(self.generate(), {})

    def test_dock_removed(self):
        self.host()
        self.out.write_text(DRM + "=/dev/dri/card7:/dev/dri/card2\n" +
                            RENDER + "=/dev/dri/renderD141\n")
        self.assertEqual(self.generate(), {})

    def test_no_previous_file_keeps_manual_route(self):
        self.host()
        route = {DRM: "/dev/dri/card2", RENDER: "/dev/dri/renderD133"}
        self.assertEqual(self.generate(**route), route)

    def test_disconnected_monitor(self):
        self.host()
        self.dock(connected=False)
        self.assertEqual(self.generate(), {})

    def test_renumbered_dock(self):
        self.host()
        self.dock()
        self.out.write_text(DRM + "=/dev/dri/card0:/dev/dri/card1\n" +
                            RENDER + "=/dev/dri/renderD128\n")
        result = self.generate()
        self.assertEqual(result[DRM], "/dev/dri/card7:/dev/dri/card2")
        self.assertNotIn(RENDER, result)

    def test_explicit_override(self):
        self.host()
        self.dock()
        self.out.write_text(RENDER + "=/dev/dri/renderD133\n")
        self.assertEqual(self.generate(KWIN_RENDER_NODES="/dev/dri/renderD141")[RENDER],
                         "/dev/dri/renderD141")

    def test_bazzite_nvidia(self):
        self.platform("bazzite", "nvidia")
        self.host()
        self.dock("0x10de")
        self.write("usr/share/vulkan/icd.d/nvidia_icd.json", "{}")
        self.write("usr/share/glvnd/egl_vendor.d/10_nvidia.json", "{}")
        self.detach.touch()
        self.assertEqual(self.generate()[RENDER], "/dev/dri/renderD133")
        self.detach.unlink()
        result = self.generate()
        self.assertEqual(result[RENDER], "/dev/dri/renderD141")
        self.assertEqual(result["__GLX_VENDOR_LIBRARY_NAME"], "nvidia")

    def nvidia(self, connected):
        self.platform("bazzite", "nvidia")
        self.host()
        self.dock("0x10de", connected)
        for name in ("vulkan/icd.d/nvidia_icd.json", "vulkan/icd.d/radeon_icd.x86_64.json",
                     "glvnd/egl_vendor.d/10_nvidia.json"):
            self.write("usr/share/" + name, "{}")

    EGPU_ONLY = {DRM: "/dev/dri/card7", RENDER: "/dev/dri/renderD141", "__GLX_VENDOR_LIBRARY_NAME": "nvidia"}

    def test_nvidia_without_monitor_uses_handheld(self):
        # The leftover comes from the user session, then also from the file; the monitor returning restores the eGPU.
        self.nvidia(connected=False)
        for _ in range(2):
            result = self.generate(**self.EGPU_ONLY)
            self.assertEqual((result[DRM], result[RENDER]), ("/dev/dri/card2", "/dev/dri/renderD133"))
            self.assertEqual(result["__GLX_VENDOR_LIBRARY_NAME"], "mesa")
            self.assertIn("radeon", result["VK_DRIVER_FILES"])
        self.write("sys/class/drm/card7-DP-8/status", "connected")
        result = self.generate()
        self.assertEqual((result[DRM], result[RENDER]), ("/dev/dri/card7", "/dev/dri/renderD141"))
        self.assertEqual(result["__GLX_VENDOR_LIBRARY_NAME"], "nvidia")
        self.assertIn("nvidia", result["VK_DRIVER_FILES"])

    def test_nvidia_first_login_without_monitor_is_unchanged(self):
        self.nvidia(connected=False)
        self.assertEqual(self.generate(), {})

    def test_built_in_nvidia_track_is_unchanged(self):
        self.nvidia(connected=False)
        self.write("etc/nv-egpu-buddy/track", "nv-gpu-buddy")
        self.assertEqual(self.generate(**self.EGPU_ONLY)[DRM], "/dev/dri/card7")

    def test_nv_track_keeps_previous_pin(self):
        self.platform("bazzite", "amd")
        self.host()
        self.dock()
        self.write("etc/nv-egpu-buddy/track", "nv-gpu-buddy")
        self.out.write_text(RENDER + "=/dev/dri/renderD133\n")
        self.assertEqual(self.generate()[RENDER], "/dev/dri/renderD133")

    def test_other_platforms_keep_inherited_values(self):
        # Force the generator to run even where install.sh would skip it.
        for system, vendor in [("steamos", "amd"), ("cachyos", "nvidia"),
                               ("bazzite", "nvidia"), ("bazzite", "")]:
            with self.subTest(system=system, vendor=vendor):
                self.platform(system, vendor)
                self.out.write_text(RENDER + "=/dev/dri/renderD133\n")
                self.assertEqual(self.generate()[RENDER], "/dev/dri/renderD133")

    def test_crash_leftover_on_steamos_and_cachyos(self):
        # Plasma sources the script there; a crashed desktop leaves the detach pin in the user session.
        session = self.root / "session"
        fake = self.bin / "systemctl"
        fake.unlink()
        fake.write_text('#!/bin/bash\n[ "$2" = show-environment ] && exec cat "%s"\n'
                        '[ "$2" = unset-environment ] && sed -i "/^$3=/d" "%s"\n' % (session, session))
        fake.chmod(0o755)
        self.host()
        self.dock()
        env = self.env | {"XDG_CURRENT_DESKTOP": "KDE"}
        script = '. "$1"; echo "$KWIN_DRM_DEVICES"'
        for system, vendor, pin, kept in [("steamos", "amd", "renderD133", False), ("cachyos", "amd", "renderD133", False),
                                          ("cachyos", "amd", "renderD141", True), ("bazzite", "amd", "renderD133", True),
                                          ("cachyos", "nvidia", "renderD133", True)]:
            with self.subTest(system=system, vendor=vendor, pin=pin):
                self.platform(system, vendor)
                session.write_text(RENDER + "=/dev/dri/" + pin + "\nOTHER=1\n")
                out = subprocess.run(["/bin/bash", "-c", script, "_", self.home / ROUTE], env=env, timeout=5,
                                     capture_output=True, text=True).stdout
                self.assertEqual(RENDER in session.read_text(), kept)
                self.assertIn("OTHER=1", session.read_text())
                if vendor == "amd":
                    self.assertIn("/dev/dri/card7:/dev/dri/card2", out)


if __name__ == "__main__":
    unittest.main()
