"""One screen at a time on an AMD / Intel eGPU desktop (egpu-screen watch), with a simulated KDE."""
from importlib.machinery import SourceFileLoader
from importlib.util import module_from_spec, spec_from_loader
from pathlib import Path
import unittest

LOADER = SourceFileLoader("egpu_screen", str(Path(__file__).resolve().parents[1] / "system/usr/local/sbin/egpu-screen"))


class OneScreen(unittest.TestCase):
    def setUp(self):
        import sys
        sys.dont_write_bytecode = True
        self.m = m = module_from_spec(spec_from_loader("egpu_screen", LOADER))
        LOADER.exec_module(m)
        self.ports, self.on, self.calls = ["DP-8"], {"DP-8"}, []
        self.asked = 0
        class Glob:   # the kernel's on / off state follows KDE here
            glob = staticmethod(lambda p: ["x"])
        m.glob, m.open = Glob, lambda *_: type("F", (), {"read": lambda s: " ".join(sorted(self.on))})()
        m.time = type("T", (), {"sleep": staticmethod(lambda s: None)})
        m._amd_screens = lambda: sorted(self.ports)
        m._kde_on = self.kde
        m.only = self.only
        self.w = m.OneScreen("DP-8")
        self.w.step()

    def kde(self):
        self.asked += 1
        return set(self.on)

    def only(self, conn):
        self.calls.append(conn); self.on = {conn}; return "only " + conn

    def state(self, ports, on):
        self.ports, self.on = ports, set(on); self.w.step(); self.w.step()

    def test_same_monitor(self):
        self.state([], ["eDP-1"]); self.assertEqual(self.calls, [])      # the handheld screen stays while there is no monitor
        self.state(["DP-8"], ["DP-8"]); self.assertEqual(self.calls, []) # KDE restored one screen: nothing to change
        self.state([], ["eDP-1"]); self.state(["DP-8"], ["DP-8", "eDP-1"])
        self.assertEqual(self.calls, ["DP-8"])

    def test_other_monitor(self):
        self.state([], ["eDP-1"]); self.state(["HDMI-A-1"], ["HDMI-A-1", "eDP-1"])
        self.assertEqual(self.calls, ["HDMI-A-1"])

    def test_monitor_ignored_by_kde(self):
        self.state([], ["eDP-1"]); self.state(["DP-8"], ["eDP-1"])
        self.assertEqual(self.calls, ["DP-8"])

    def test_user_turned_on_both(self):
        self.state(["DP-8"], ["DP-8", "eDP-1"]); self.assertEqual(self.calls, [])
        self.state([], ["eDP-1"]); self.state(["DP-8"], ["DP-8", "eDP-1"])
        self.assertEqual(self.calls, [])                                 # never fought
        self.state(["DP-8"], ["DP-8"])                                   # back to one in KDE: the rule is on again
        self.state([], ["eDP-1"]); self.state(["DP-8"], ["DP-8", "eDP-1"])
        self.assertEqual(self.calls, ["DP-8"])

    def test_second_monitor_in_use(self):
        self.state(["DP-8", "HDMI-A-1"], ["DP-8"]); self.state(["DP-8", "HDMI-A-1"], ["HDMI-A-1"])
        self.state(["HDMI-A-1"], ["HDMI-A-1"]); self.state(["DP-8", "HDMI-A-1"], ["DP-8", "HDMI-A-1"])
        self.assertEqual(self.calls, ["HDMI-A-1"])                       # the one that was in use, not the first

    def test_idle_costs_nothing(self):
        asked = self.asked
        for _ in range(50):
            self.w.step()
        self.assertEqual(self.asked, asked)

    def test_kde_not_answering(self):
        self.state([], ["eDP-1"]); self.m._kde_on = lambda: None
        self.state(["DP-8"], ["DP-8", "eDP-1"]); self.assertEqual(self.calls, [])
        self.m._kde_on = self.kde; self.w.step(); self.assertEqual(self.calls, ["DP-8"])


if __name__ == "__main__":
    unittest.main()
