"""The desktop app's Support report window: issue link, phone link, the saved file (stand-ins, nothing privileged runs)."""
import importlib.util
import os
from pathlib import Path
import pwd
import re
import subprocess
import tempfile
import unittest
from unittest import mock
from urllib.error import HTTPError
from urllib.parse import parse_qs, urlsplit
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]


def load(path, name):
    spec = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return m


class Report(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); self.home = Path(t.name)
        d = self.home / ".local/share/steamos-egpu-buddy/decky-plugin/egpu-buddy"; d.mkdir(parents=True)
        (d / "main.py").symlink_to(ROOT / "decky-plugin/egpu-buddy/main.py")
        self.env = mock.patch.dict(os.environ, HOME=str(self.home), EGPU_REPORT_USER=pwd.getpwuid(os.getuid()).pw_name)
        self.env.start(); self.addCleanup(self.env.stop)
        self.srv = load(ROOT / "desktop-app/egpu-buddy-server.py", "srv")
        self.file = self.home / "egpu-buddy-report-K7M2QX.txt"
        self.file.write_text("EGPU Buddy support report\n\n## Versions\nplugin 1\n" + "long line & more\n" * 200 + "\n## Game Mode gamescope\nSECRETLOG\n")
        self.calls = []
        self.rc = {}
        def sh(cmd, t=6):
            self.calls.append(cmd)
            return self.rc.get(cmd[0], (0, str(self.file), "") if cmd[0] == "sudo" else (0, "", ""))
        self.srv.sh = sh

    def act(self, a): return self.srv.action({"action": a})

    def test_nothing_before_a_report(self):
        for a in ("report-show", "report-share"):
            self.assertFalse(self.act(a)["ok"])
        self.assertEqual(self.calls, [])

    def test_issue_link(self):
        r = self.act("report")
        self.assertEqual((r["ok"], r["code"], r["file"]), (True, "K7M2QX", self.file.name))
        u = urlsplit(r["url"]); q = parse_qs(u.query)
        self.assertEqual(u.path, "/denver8989/EGPU-Buddy/issues/new")
        self.assertEqual(q["title"], ["Support report K7M2QX"])
        self.assertIn("plugin 1", q["body"][0]); self.assertIn("attach " + self.file.name, q["body"][0])
        self.assertNotIn("SECRETLOG", r["url"]); self.assertLess(len(r["url"]), 1000)

    def test_one_long_line_still_ends(self):
        m = self.srv.plugin_code()
        self.assertIn("What%20went%20wrong", m._issue_url("ABC", "x" * 5000))

    def test_without_the_plugin_code(self):
        (self.home / ".local/share/steamos-egpu-buddy/decky-plugin/egpu-buddy/main.py").unlink()
        r = self.act("report")
        self.assertTrue(r["ok"]); self.assertTrue(r["url"].endswith("title=Support%20report%20K7M2QX"))
        self.assertFalse(self.act("report-share")["ok"])

    def test_failed_report_says_so(self):
        self.rc["sudo"] = (1, "", "sudo: a password is required")
        r = self.act("report"); self.assertFalse(r["ok"]); self.assertIn("password", r["error"])

    def test_show_falls_back_to_the_folder(self):
        self.act("report"); self.assertTrue(self.act("report-show")["ok"]); self.assertEqual(self.calls[-1][0], "busctl")
        self.rc["busctl"] = (1, "", "no such name")
        self.assertTrue(self.act("report-show")["ok"]); self.assertEqual(self.calls[-1], ["xdg-open", str(self.home)])

    def test_phone_link_serves_only_this_file(self):
        self.act("report"); r = self.act("report-share")
        if not r["ok"]: self.skipTest(r["message"])   # no network on this machine
        self.addCleanup(lambda: self.srv.plugin_code()._SHARE["srv"].shutdown())
        self.assertEqual(urlopen(r["url"], timeout=5).read(), self.file.read_bytes())
        for bad in (r["url"].rsplit("/", 2)[0] + "/", re.sub(r"/[^/]+/(?=egpu)", "/wrong/", r["url"])):
            with self.assertRaises(HTTPError): urlopen(bad, timeout=5)

    def test_installers_ship_the_qr_code_and_drop_the_icon(self):
        for f in ("install.sh", "install-nv-gpu-buddy.sh"):
            t = (ROOT / f).read_text(); self.assertIn("qrcode.js", t)
            line = next(l for l in t.splitlines() if '"$f" = egpu-buddy-report' in l)
            desk = self.home / "Desktop"; desk.mkdir(exist_ok=True)
            for n in ("egpu-buddy", "egpu-buddy-report"): (desk / f"{n}.desktop").write_text("x")
            subprocess.run(["bash", "-euc", f"for f in egpu-buddy egpu-buddy-report; do\n{line}\ndone"], env={"PATH": os.environ["PATH"], "USER_HOME": str(self.home)}, check=False)
            self.assertEqual([p.name for p in desk.iterdir()], ["egpu-buddy.desktop"])


if __name__ == "__main__":
    unittest.main()
