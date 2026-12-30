"""Exercise the actual helper in a temporary Bazzite/rpm-ostree fixture."""
from pathlib import Path
import subprocess
import tempfile
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "system/usr/local/sbin/egpu-kernel-cmdline"
PT = "iommu=pt"
DMA = "iommu.passthrough=0"


class KernelArgs(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        source = SOURCE.read_text()
        self.args = source.split('WANT="')[1].split('"')[0].replace(PT, "")
        self.blacklist = " rd.driver.blacklist=nouveau modprobe.blacklist=nouveau"
        for path in ("/proc/cmdline", "/etc/os-release", "/etc/nv-egpu-buddy",
                     "/sys/bus/pci/devices"):
            source = source.replace(path, str(self.root / Path(path).name))
        (self.root / "helper").write_text(source)
        (self.root / "nv-egpu-buddy").mkdir()
        for name, body in {"id": "echo 0", "rpm-ostree":
                           'if [ "$#" = 1 ]; then cat config; else echo "$@"; fi'}.items():
            f = self.root / name
            f.write_text("#!/bin/sh\n" + body + "\n")
            f.chmod(0o755)

    def invoke(self, mode, vendor="amd", os_id="bazzite", running=DMA, config=DMA, track=""):
        (self.root / "nv-egpu-buddy/gpu-vendor").write_text(vendor)
        (self.root / "nv-egpu-buddy/track").write_text(track)
        (self.root / "os-release").write_text("ID=" + os_id)
        base = self.args + (self.blacklist if os_id == "bazzite" else "")
        (self.root / "cmdline").write_text(base + " " + running)
        (self.root / "config").write_text(base + " " + config)
        return subprocess.run(["bash", "helper", mode, "--dry-run"], cwd=self.root, text=True,
                              env={"PATH": f"{self.root}:/usr/bin:/bin"}, capture_output=True)

    def test_selfheal(self):
        for mode in ("--check", "--written", "--apply"):
            p = self.invoke(mode)
            self.assertEqual(p.returncode, 0, p.stdout + p.stderr)
            self.assertNotIn(PT, p.stdout)
        self.assertIn("--append-if-missing=pcie_aspm=off", self.invoke("--apply").stdout)

    def test_staged(self):
        self.assertEqual(self.invoke("--pending", running="").returncode, 0)
        self.assertEqual(self.invoke("--written", config="").returncode, 1)
        self.assertNotIn(PT, self.invoke("--apply", running="").stdout)

    def test_existing_arguments_are_not_removed(self):
        both = DMA + " " + PT
        p = self.invoke("--apply", config=both)
        self.assertEqual(p.returncode, 0)
        self.assertNotIn(PT, p.stdout)
        self.assertNotIn(DMA, p.stdout)
        self.assertIn("--append-if-missing=" + PT, self.invoke("--apply", config="iommu.passthrough=1").stdout)

    def test_empty_config(self):
        (self.root / "rpm-ostree").write_text("#!/bin/sh\nexit 0\n")
        p = self.invoke("--apply")
        self.assertEqual(p.returncode, 1)
        self.assertNotIn("would run", p.stdout)

    def test_unreadable_config(self):
        (self.root / "rpm-ostree").write_text("#!/bin/sh\nexit 1\n")
        self.assertEqual(self.invoke("--apply").returncode, 1)

    def test_running_and_staged_policies_do_not_leak(self):
        self.assertEqual(self.invoke("--written", running=DMA, config="").returncode, 1)
        self.assertEqual(self.invoke("--pending", running=DMA, config=PT).returncode, 1)
        self.assertEqual(self.invoke("--pending", running="", config=DMA).returncode, 0)
        self.assertEqual(self.invoke("--written", config="x" + PT).returncode, 1)
        self.assertIn("--append-if-missing=" + PT, self.invoke("--apply", config="").stdout)

    def test_partial_read_failure_must_not_write(self):
        (self.root / "rpm-ostree").write_text("#!/bin/sh\ncat config\nexit 1\n")
        for mode in ("--apply", "--written"):
            result = self.invoke(mode)
            self.assertEqual(result.returncode, 1)
            self.assertNotIn("would run", result.stdout)

    def test_other_paths(self):
        for case in (dict(vendor="nvidia"), dict(vendor=""), dict(os_id="steamos"),
                     dict(os_id="cachyos"), dict(track="nv-gpu-buddy"),
                     dict(config=""), dict(config="x" + DMA), dict(config=DMA + "1")):
            with self.subTest(case=case):
                self.assertIn("--append-if-missing=" + PT, self.invoke("--apply", **case).stdout)
        self.assertEqual(self.invoke("--check", vendor="nvidia").returncode, 1)
        self.assertEqual(self.invoke("--check", vendor="nvidia", running=PT).returncode, 0)


if __name__ == "__main__":
    unittest.main()
