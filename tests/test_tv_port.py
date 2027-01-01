#!/usr/bin/env python3
"""egpu-screen: a paired TV whose cable moved to another HDMI port. Stand-in TV; nothing real is touched."""
import importlib.machinery, importlib.util, json, tempfile, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]

class Port(unittest.TestCase):
    def setUp(self):
        ld = importlib.machinery.SourceFileLoader("es", str(ROOT / "system/usr/local/sbin/egpu-screen"))
        m = self.m = importlib.util.module_from_spec(importlib.util.spec_from_loader("es", ld)); ld.exec_module(m)
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); m.NET = t.name + "/net.json"
        self.base = bytes(range(128)); self.shown, self.conn, self.calls = "HDMI_4", {"HDMI_3": False, "HDMI_4": True}, []
        self.node(4); m.glob.glob, g = (lambda p: [t.name + "/edid"] if p.endswith("/edid") else []), m.glob.glob
        self.addCleanup(setattr, m.glob, "glob", g); self.t = t.name; self.node(4); self.pair("HDMI_3")
        def webos(ip, uri, payload=None, **k):
            self.calls.append((uri, payload))
            if self.shown is None: return None, None
            if uri == m.FOREGROUND: return None, {"appId": "com.webos.app." + self.shown.lower().replace("_", "")}
            return None, {"devices": [{"id": i, "connected": c} for i, c in self.conn.items()]}
        m.webos = webos
    def node(self, port):
        b = bytearray(128); b[0], b[2] = 2, 4 + 2 + 6
        b[4:6] = bytes([0x41, 0x10]); b[6:12] = bytes([0x65, 3, 0x0c, 0, port << 4, 0])
        if hasattr(self, "t"): Path(self.t, "edid").write_bytes(self.base + bytes(b))
    def pair(self, i): Path(self.m.NET).write_text(json.dumps({"enabled": True, "x": 1, "tvs": {self.base.hex(): {"ip": "i", "mac": "", "key": "k", "input": i}}}))
    def saved(self): d = json.loads(Path(self.m.NET).read_text()); self.assertEqual(d["x"], 1); return d["tvs"][self.base.hex()]
    def state(self): return self.m.read("HDMI-A-1", None, self.base)[0]

    def test_moved_cable(self):
        self.assertEqual(self.state(), "in-use"); self.assertEqual(self.saved(), {"ip": "i", "mac": "", "key": "k", "input": "HDMI_4"})
        self.shown = "HDMI_1"; self.assertEqual(self.state(), "other-input")
    def test_wrong_address_from_a_switch(self):   # the saved port is right and the TV says so
        self.node(1); self.shown, self.conn = "HDMI_3", {"HDMI_1": True, "HDMI_3": True}; self.assertEqual(self.state(), "in-use")
        self.conn = {"HDMI_1": False, "HDMI_3": True}; self.assertEqual(self.state(), "in-use"); self.assertEqual(self.saved()["input"], "HDMI_3")
    def test_unchanged_cases_ask_nothing_more(self):
        self.pair("HDMI_4"); self.assertEqual(self.state(), "in-use"); self.assertEqual(len(self.calls), 1)
        self.node(0); self.pair("HDMI_3"); self.assertEqual(self.state(), "other-input"); self.assertEqual(len(self.calls), 2)
        self.shown = None; self.node(4); self.assertEqual(self.state(), "off"); self.assertEqual(self.saved()["input"], "HDMI_3")
    def test_switching_the_tv_to_us(self):
        self.m._net_wake(self.m._net(self.base), True); self.assertIn(("ssap://tv/switchInput", {"inputId": "HDMI_4"}), self.calls)
if __name__ == "__main__": unittest.main()
