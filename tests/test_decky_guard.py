"""The guard that updates Decky when a Steam update stops its interface: when it acts, with which release, and when not."""
import json
import re
import types
import unittest
from pathlib import Path

SRC = (Path(__file__).resolve().parents[1] / "decky-plugin/egpu-buddy/main.py").read_text()
CODE = SRC[SRC.index("def _decky_watchdog_tick"):SRC.index("def _settings():")]
RELS = [{"tag_name": "v4.0.1-pre1", "prerelease": True}, {"tag_name": "v4.0.0", "prerelease": False}, {"tag_name": "v3.3.1", "prerelease": False}]


class Guard(unittest.TestCase):
    def setUp(self):
        self.now = 1e9; self.saved = {}; self.jobs = []; self.asked = 0
        self.st = {"gm": True, "game": False, "beta": False, "have": "v3.3.1", "net": True, "ui": False}
        def get(*_):
            self.asked += 1
            if not self.st["net"]: raise OSError("offline")
            return json.dumps(RELS).encode()
        self.e = {"os": types.SimpleNamespace(path=types.SimpleNamespace(exists=lambda p: True)), "json": json, "USER_HOME": "", "DECKY_REPAIR": "fix",
                  "time": types.SimpleNamespace(time=lambda: self.now), "_started": self.now, "_gamescope_running": lambda: self.st["gm"], "_proc_running": lambda n: True,
                  "_game_running": lambda: self.st["game"], "_settings": lambda: dict(self.saved), "_save_settings": lambda d: setattr(self, "saved", dict(d)),
                  "_read": lambda p: self.st["have"], "_decky_wants_prerelease": lambda: self.st["beta"], "_get": get, "_spawn_root_job": lambda n, c: self.jobs.append(c),
                  "_vt": lambda v: tuple(int(x) for x in re.findall(r"\d+", v or "0")[:3]) or (0,),
                  "decky": types.SimpleNamespace(logger=types.SimpleNamespace(info=lambda m: None)),
                  "_decky_ui": {"seen": 0.0, "gs_since": 0.0, "missed": 0, "tick": 0.0, "asked": 0.0}}
        exec(CODE, self.e)

    def run_min(self, n):
        for _ in range(n):
            self.now += 60
            if self.st["ui"]: self.e["_decky_ui"]["seen"] = self.now - 3
            self.e["_decky_watchdog_tick"]()

    def test_stable_steam_gets_stable_decky_within_3_minutes(self):
        self.run_min(2); self.assertEqual(self.jobs, [])
        self.run_min(1); self.assertEqual(self.jobs, [["fix", "--stable"]])
        self.assertNotIn("decky_prerelease_by_us", self.saved)
        self.run_min(600); self.assertEqual(len(self.jobs), 1, "the same release once a day")

    def test_beta_steam_gets_the_prerelease(self):
        self.st["beta"] = True; self.run_min(3)
        self.assertEqual(self.jobs, [["fix"]]); self.assertEqual(self.saved["decky_prerelease_by_us"], "v4.0.1-pre1")

    def test_loading_interface_is_left_alone_and_a_later_break_is_seen(self):
        self.st["ui"] = True; self.run_min(60); self.assertEqual((self.jobs, self.asked), ([], 0))
        self.now += 8 * 3600; self.run_min(1)   # a night asleep
        self.st["ui"] = False; self.run_min(3); self.assertEqual(self.jobs, [["fix", "--stable"]])

    def test_not_during_a_game_nor_on_the_desktop(self):
        self.st["game"] = True; self.run_min(30); self.assertEqual(self.jobs, [])
        self.st.update(game=False, gm=False); self.run_min(30); self.assertEqual(self.jobs, [])
        self.st["gm"] = True; self.run_min(3); self.assertEqual(len(self.jobs), 1)

    def test_never_older_never_the_same_and_offline_tries_again(self):
        for have in ("v4.0.0", "v4.1.0-pre1"):
            self.setUp(); self.st["have"] = have; self.run_min(60); self.assertEqual(self.jobs, [], have); self.assertLessEqual(self.asked, 2)
        self.setUp(); self.st["net"] = False; self.run_min(5); self.st["net"] = True; self.run_min(6); self.assertEqual(len(self.jobs), 1)

    def test_our_prerelease_goes_back_to_stable(self):
        self.st.update(ui=True, have="v4.0.1-pre1"); self.saved = {"decky_prerelease_by_us": "v4.0.1-pre1"}
        self.run_min(20); self.assertEqual(self.jobs, [["fix", "--stable"]])


if __name__ == "__main__":
    unittest.main()
