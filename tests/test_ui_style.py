"""The plugin's look (new / classic): who is asked, who gets which, and that the answer is kept."""
import asyncio
import sys
import tempfile
import types
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.modules.setdefault("decky", types.SimpleNamespace(logger=types.SimpleNamespace(info=print, error=print, warning=print), DECKY_USER_HOME="/tmp", DECKY_PLUGIN_DIR=str(ROOT)))


class Look(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory(); self.addCleanup(tmp.cleanup)
        self.version = Path(tmp.name) / "version"
        self.saved = {}
        src = (ROOT / "decky-plugin/egpu-buddy/main.py").read_text()
        body = src[src.index("    async def get_ui_style"):src.index("    async def get_mod_maniac")]
        self.setup_state = {"busy": False}
        env = {"_settings": lambda: dict(self.saved), "_save_settings": self.save, "VERSION_FILE": str(self.version), "_setup": self.setup_state,
               "_read": lambda p: Path(p).read_text().strip() if Path(p).exists() else ""}
        exec("class P:\n" + body, env); self.p = env["P"]()

    def save(self, d): self.saved = dict(d)
    def get(self): return asyncio.run(self.p.get_ui_style())
    def put(self, v): return asyncio.run(self.p.set_ui_style(v))

    def test_first_install_starts_new_and_is_never_asked(self):
        self.assertEqual(self.get(), {"style": "new", "ask": False})
        self.version.write_text("0.7.400")
        self.assertEqual(self.get(), {"style": "new", "ask": False})

    def test_existing_install_keeps_classic_until_answered(self):
        self.version.write_text("0.7.332")
        self.assertEqual(self.get(), {"style": "classic", "ask": True})
        self.setup_state["busy"] = True
        self.assertFalse(self.get()["ask"], "not while an install runs")
        self.setup_state["busy"] = False
        for v in ("new", "classic"):
            self.assertTrue(self.put(v)["ok"]); self.assertEqual(self.get(), {"style": v, "ask": False})

    def test_other_settings_stay_and_bad_values_are_refused(self):
        self.version.write_text("0.7.332"); self.saved = {"auto_update": True, "ui_style": "odd"}
        self.assertEqual(self.get(), {"style": "classic", "ask": True})
        self.assertFalse(self.put("other")["ok"]); self.put("new")
        self.assertEqual(self.saved, {"auto_update": True, "ui_style": "new"})


if __name__ == "__main__":
    unittest.main()
