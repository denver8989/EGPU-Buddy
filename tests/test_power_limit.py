"""The power limit range is the card's own: read from its driver, no fixed numbers of ours."""
from pathlib import Path
import re
import subprocess
import unittest

ROOT = Path(__file__).resolve().parents[1]
PRIV = (ROOT / "system/usr/local/sbin/nv-egpu-buddy-privileged").read_text()
VERB = PRIV[PRIV.index("  set-gpu-power-limit)\n") + len("  set-gpu-power-limit)\n"):]
VERB = VERB[:VERB.index("    ;;\n")]
MOCK = """set -euo pipefail
GPU=0000:06:00.0; die(){ echo "$1"; exit "${2:-1}"; }; require_gpu_alive(){ :; }
nvidia-smi(){ [ "$1 $2" = "-i $GPU" ] || { echo "wrong card: $*"; exit 9; }
  case "$3" in --query*) echo "$RANGE" ;; -pl) echo "set $4" ;; esac; }
"""


def ask(watts, low, high):
    p = subprocess.run(["bash", "-c", MOCK + VERB, "x", str(watts)], capture_output=True, text=True,
                       env={"PATH": "/usr/bin:/bin", "RANGE": f"{low}, {high}"})
    return p.returncode, p.stdout.strip()


class PowerLimit(unittest.TestCase):
    def test_card_range(self):
        for low, high in (("125.00", "358.00"), ("60.00", "90.00"), ("150.00", "600.00"), ("100.50", "357.60")):
            lo, hi = int(-(-float(low) // 1)), int(float(high))
            for w in (lo, hi):
                self.assertEqual(ask(w, low, high), (0, f"set {w}"))
            for w in (lo - 1, hi + 1):
                rc, out = ask(w, low, high)
                self.assertEqual(rc, 2)
                self.assertIn(f"from {low} to {high} W", out)

    def test_no_range_or_bad_number(self):
        self.assertIn("does not take a power limit", ask(200, "[N/A]", "[N/A]")[1])
        for w in ("", "0", "-5", "2e2", "200;id", "99999"):
            self.assertEqual(ask(w, "100.00", "300.00")[0], 2)

    def test_no_fixed_watts_in_the_apps(self):
        for f in ("decky-plugin/egpu-buddy/src/index.tsx", "desktop-app/egpu-buddy.qml", "desktop-app/index.html"):
            for line in (ROOT / f).read_text().splitlines():
                if re.search(r'power[.]m(in|ax)_limit"\]|id: pl;|id="pl"', line):
                    self.assertNotRegex(line, r"\b(100|320)\b(?!%)", f)


if __name__ == "__main__":
    unittest.main()
