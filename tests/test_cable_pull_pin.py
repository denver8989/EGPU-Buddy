"""NVIDIA eGPU pulled on the desktop: the desktop login pin goes once the desktop is back, or Return to Gaming Mode loops."""
from pathlib import Path
import subprocess
import tempfile
import unittest

S = (Path(__file__).resolve().parents[1] / "system/usr/local/sbin/egpu-surprise-recover").read_text()
BLOCK = S[S.index("  pin_done(){"):]
BLOCK = BLOCK[:BLOCK.index("\n  fi\n") + 6].replace("/usr/local/sbin/egpu-dm-session", "dm")


def released(ally=0, steamos=1, os_id="steamos", kwin=1, back=0, boot_desktop=0):
    with tempfile.TemporaryDirectory() as d:
        (Path(d) / "os").write_text(f"ID={os_id}\n")
        if boot_desktop:
            (Path(d) / "boot").touch()
        mock = f"""U=1000; XGA={ally}; log(){{ :; }}; dm(){{ echo "$1" >&3; }}
command(){{ [ {steamos} = 1 ]; }}; pgrep(){{ [ {kwin} = 1 ]; }}
lspci(){{ [ {back} = 0 ] || echo "0000:09:00.0 0300: 10de:2d04"; }}
"""
        block = BLOCK.replace("/etc/os-release", d + "/os").replace("/etc/nv-egpu-buddy/boot-desktop", d + "/boot")
        p = subprocess.run(["bash", "-c", "exec 3>&1\n" + mock + block], capture_output=True, text=True)
        assert not p.stderr, p.stderr
        return p.stdout.strip() == "unpin"


class CablePullPin(unittest.TestCase):
    def test_released(self):
        self.assertTrue(released())
        self.assertTrue(released(ally=1))
        self.assertTrue(released(ally=1, back=1))   # unchanged on the ROG Ally

    def test_kept(self):
        for case in ({"back": 1}, {"kwin": 0}, {"boot_desktop": 1}, {"steamos": 0, "os_id": "cachyos"}, {"os_id": "bazzite"}):
            with self.subTest(case=case):
                self.assertFalse(released(**case))


if __name__ == "__main__":
    unittest.main()
