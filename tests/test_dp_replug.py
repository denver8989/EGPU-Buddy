"""The software replug of a DisplayPort monitor (nv-egpu-buddy-privileged dp-replug), with a simulated desktop."""
from pathlib import Path
import re
import subprocess
import tempfile
import threading
import time
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "system/usr/local/sbin/nv-egpu-buddy-privileged"


class Replug(unittest.TestCase):
    def run_it(self, slow=(), never=False):
        """slow: how long the desktop takes for each change it notices, in order (0.1 s when the list is used up)."""
        tmp = tempfile.TemporaryDirectory(); self.addCleanup(tmp.cleanup); r = Path(tmp.name)
        c = r / "card0-DP-8"; c.mkdir(); (r / "card0/device").mkdir(parents=True)
        (r / "card0/device/vendor").write_text("0x10de")
        for n, v in (("status", "connected"), ("enabled", "enabled"), ("dpms", "On")): (c / n).write_text(v + "\n")
        body = re.search(r"\n  dp-replug\)\n(.*?)\n    ;;", SOURCE.read_text(), re.S)[1].replace("/sys/class/drm", str(r))
        (r / "s").write_text('set -euo pipefail\ndie(){ echo "$1"; exit 1; }\nlogger(){ shift 2; echo "$*"; }\nset -- card0-DP-8\n' + body)
        stop = threading.Event(); delays = list(slow)
        def desktop():
            on = True
            while not stop.wait(0.02):
                st = (c / "status").read_text().strip()
                if not st: continue
                if st == "detect" and not (r / "card0/uevent").exists(): continue
                want = st != "off"
                if want == on or (want and never): continue
                stop.wait(delays.pop(0) if delays else 0.1)
                on = want; (c / "enabled").write_text("enabled" if on else "disabled")
        t = threading.Thread(target=desktop); t.start(); t0 = time.monotonic()
        try: p = subprocess.run(["bash", str(r / "s")], capture_output=True, text=True, timeout=40)
        finally: stop.set(); t.join()
        self.assertEqual((c / "status").read_text().strip(), "detect", "the port must never stay switched off")
        return p, time.monotonic() - t0

    def test_quick_desktop_one_try(self):
        p, sec = self.run_it()
        self.assertEqual(p.returncode, 0, p.stdout + p.stderr); self.assertNotIn("try 2", p.stdout); self.assertLess(sec, 3)

    def test_busy_desktop_is_waited_for(self):
        p, _ = self.run_it(slow=(2.5, 2))
        self.assertEqual(p.returncode, 0); self.assertIn("dropped it=1, lit again=1", p.stdout); self.assertNotIn("try 2", p.stdout)

    def test_too_slow_goes_once_more(self):
        p, _ = self.run_it(slow=(3.5, 5.3))
        self.assertEqual(p.returncode, 0, p.stdout + p.stderr); self.assertIn("try 2: desktop dropped it=1, lit again=1", p.stdout)

    def test_missed_removal_goes_once_more(self):
        p, _ = self.run_it(slow=(6,))
        self.assertEqual(p.returncode, 0, p.stdout + p.stderr); self.assertIn("try 1: desktop dropped it=0", p.stdout); self.assertIn("try 2", p.stdout)

    def test_never_lit_ends_with_an_error(self):
        p, sec = self.run_it(never=True)
        self.assertEqual(p.returncode, 1); self.assertIn("still dark", p.stdout); self.assertLess(sec, 25)


if __name__ == "__main__":
    unittest.main()
