#!/usr/bin/env python3
"""egpu-hdmi-link: when it reconnects, when it must not, and that it can never loop. Stand-in screen; nothing real is touched."""
import importlib.machinery, importlib.util, os, tempfile, unittest
from pathlib import Path
F = str(Path(__file__).resolve().parents[1] / "system/usr/local/sbin/egpu-hdmi-link")
def load():
    ld = importlib.machinery.SourceFileLoader("hl", F); m = importlib.util.module_from_spec(importlib.util.spec_from_loader("hl", ld)); ld.exec_module(m); return m
K60, K120 = 594000, 1186810

class Link(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); self.m = load()
        self.m.TRIED = t.name + "/x/tried"; self.m.LOG = t.name + "/log"; self.n = 0; self.clock = 0
    def go(self, screen, busy=lambda s: False, fixes=True):
        self.fixed = False
        def rec(): self.n += 1; self.fixed = fixes; return True
        def sl(t): self.clock += t
        return self.m.watch(link=lambda: screen(self), busy=lambda: busy(self), reconnect=rec, sleep=sl)
    def s(self, rate, khz=K120, on=True, sink=6): return {"rate": rate, "sink": sink, "khz": khz, "on": on, "id": "tv"}

    def test_measured(self):   # the owner's TV: garbled at 9 and 18 Gbps, clean at 40
        t = self.m.too_slow
        self.assertTrue(t(1, 6, K60)); self.assertTrue(t(2, 6, K120)); self.assertFalse(t(5, 6, K120))
        self.assertFalse(t(0, 6, K60)); self.assertFalse(t(3, 3, K120)); self.assertFalse(t(6, 6, 2376000)); self.assertFalse(t(2, 6, 148500))
    def test_reconnects_once_and_recovers(self):
        self.assertIn("fine", self.go(lambda s: self.s(5 if s.fixed else 2))); self.assertEqual(self.n, 1); self.assertFalse(os.path.exists(self.m.TRIED))
    def test_never_loops(self):
        for _ in range(5): self.assertIn("left alone", self.go(lambda s: self.s(2), fixes=False))
        self.assertEqual(self.n, 1)
        self.go(lambda s: self.s(5)); self.go(lambda s: self.s(5 if s.fixed else 2)); self.assertEqual(self.n, 2)   # a good link seen: one more try
    def test_waits_for_tv_and_game(self):
        self.go(lambda s: self.s(5 if s.fixed else 1, K60, on=s.clock > 300)); self.assertEqual(self.n, 1); self.assertGreater(self.clock, 320)
        self.n = self.clock = 0; self.go(lambda s: self.s(5 if s.fixed else 2), busy=lambda s: s.clock < 600); self.assertEqual(self.n, 1); self.assertGreaterEqual(self.clock, 600)
        self.n = self.clock = 0; self.assertIn("30 minutes", self.go(lambda s: self.s(2), busy=lambda s: True)); self.assertEqual(self.n, 0); self.assertEqual(self.clock, 1800)
        self.assertIn("30 minutes", self.go(lambda s: self.s(1, on=False))); self.assertEqual(self.n, 0)
    def test_others_untouched(self):
        self.assertIn("no HDMI", self.go(lambda s: None)); self.assertIn("fine", self.go(lambda s: self.s(6))); self.assertEqual(self.n, 0)
if __name__ == "__main__": unittest.main()
