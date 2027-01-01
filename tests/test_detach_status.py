"""Safe Detach may finish and the GPU return between two Decky polls."""
import asyncio
import fcntl
import subprocess
import json
from pathlib import Path
import runpy
import tempfile
import unittest
from unittest.mock import Mock, mock_open, patch


class DetachStatus(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / "gm-status.json"
        self.plugin = runpy.run_path(str(Path(__file__).resolve().parents[1] / "decky-plugin/egpu-buddy/main.py"))["Plugin"]()
        self.g = self.plugin.get_status.__globals__
        self.g.update(GM_STATUS=str(self.path), _track=lambda: False, _settings=dict,
                      _eac_evidence=list, _INTEL_HOST=False, _sh=Mock())
        self.safe = {"state": "SAFE_COMPLETE", "message": "Safe to unplug the cable."}
        self.path.write_text(json.dumps(self.safe))

    def settle(self, bdf="", dock=True):
        return self.g["_settle_detach_status"](self.safe, bdf, dock)

    def test_attach_without_observed_unplug(self):
        self.assertEqual(self.settle("0000:03:00.0")["state"], "ATTACHED")
        self.assertEqual(json.loads(self.path.read_text())["state"], "ATTACHED")

    def test_valid_until_unplug(self):
        self.assertEqual(self.settle(), self.safe)
        self.assertEqual(self.settle(dock=False)["state"], "IDLE")

    def test_new_operation_during_probe(self):
        for state in ("DETACHING", "DO_NOT_UNPLUG", "FAILED", "SWITCHING"):
            current = {"state": state}
            self.path.write_text(json.dumps(current))
            self.assertEqual(self.settle(), current)
            self.assertEqual(self.settle(dock=False), current)
            self.assertEqual(self.settle("0000:03:00.0"), current)
            self.assertEqual(json.loads(self.path.read_text()), current)

    def test_busy_writer_suppresses_stale_permission(self):
        with self.path.open() as writer:
            fcntl.flock(writer, fcntl.LOCK_EX)
            self.assertEqual(self.settle(), {})
            self.assertEqual(self.settle("0000:03:00.0"), {})
            self.assertEqual(json.loads(self.path.read_text()), self.safe)

    def test_operation_after_last_read(self):
        script = Path(__file__).resolve().parents[1] / "system/usr/local/sbin/egpu-generic"
        command = script.read_text().split("status(){ ", 1)[1].split(";", 1)[0]
        load = json.load
        for state in ("DETACHING", "DO_NOT_UNPLUG", "FAILED"):
            self.path.write_text(json.dumps(self.safe))
            args = [str(self.path.parent), state, "new"]

            def race(f):
                snapshot = load(f)
                probe = command.replace("flock ", "flock -n ")
                result = subprocess.run(["bash", "-c", "ST=$0; " + probe, *args], timeout=3)
                self.assertEqual(result.returncode, 1)
                return snapshot

            with patch("json.load", side_effect=race) as read:
                self.assertEqual(self.settle("0000:03:00.0")["state"], "ATTACHED")
            read.assert_called_once()
            subprocess.run(["bash", "-c", "ST=$0; " + command, *args], timeout=3, check=True)
            self.assertEqual(json.loads(self.path.read_text())["state"], state)

    def test_builtin_nvidia(self):
        self.g["_track"] = lambda: True
        self.assertEqual(self.settle("0000:03:00.0"), self.safe)

    def test_delayed_notice(self):
        safe = "Safe to unplug the eGPU."
        self.g["_read"] = lambda *args: ""
        for vendor in ("amd", "intel", "nvidia", ""):
            with self.subTest(vendor=vendor):
                self.g["_gpu_bdf"] = lambda: "0000:03:00.0" if vendor == "nvidia" else ""
                self.g["_generic_egpu"] = lambda: ["0000:03:00.0", vendor, ""] if vendor in ("amd", "intel") else None
                for text, expected in ((safe, "" if vendor else safe), ("Do not unplug.", "Do not unplug.")):
                    with patch("builtins.open", mock_open(read_data=text)), patch("os.remove") as remove:
                        self.assertEqual(asyncio.run(self.plugin.pop_notice()), expected)
                        remove.assert_called_once_with("/run/nvegpu/notice")
