import hashlib
import runpy
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch


class LegacyCleanup(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name)
        self.old = root / "old/sbin/test"
        self.new = root / "new/sbin/test"
        for p in (self.old, self.new):
            p.parent.mkdir(parents=True)
            p.write_bytes(b"stock")
        (self.new.parent / "nv-egpu-buddy-privileged").touch()
        manifest = root / "manifest"
        manifest.write_text(hashlib.sha256(b"stock").hexdigest() + "  sbin/test\n")
        g = runpy.run_path(str(Path(__file__).resolve().parents[1] / "system/usr/local/sbin/egpu-legacy-cleanup"))
        self.scan, self.remove = g["scan"], g["remove"]
        self.calls = []
        self.scan.__globals__.update(OLD=root / "old", NEW=root / "new", MANIFEST=manifest,
                                     trusted=lambda p: p.is_file() and not p.is_symlink(),
                                     readonly=lambda action: self.calls.append(action) or "enabled")

    def test_selective(self):
        backup = self.old.with_suffix(".bak-egpu-buddy-20260101-123456")
        backup.write_bytes(b"custom")
        link = self.old.with_suffix(".bak-egpu-buddy-20260101-123457")
        link.symlink_to(self.old)
        report, files = self.scan()
        self.assertEqual((report["count"], report["skipped"]), (1, 2))
        self.assertFalse(self.calls)
        self.remove(report["token"])
        self.assertFalse(self.old.exists())
        self.assertTrue(link.is_symlink())
        self.assertEqual(backup.read_bytes(), b"custom")
        self.assertEqual(self.new.read_bytes(), b"stock")
        self.assertEqual(self.calls, ["status", "disable", "enable", "status"])

    def test_changed(self):
        token = self.scan()[0]["token"]
        self.old.write_bytes(b"custom")
        with self.assertRaises(RuntimeError):
            self.remove(token)
        self.assertFalse(self.calls)

    def test_missing_replacement(self):
        self.new.unlink()
        self.assertFalse(self.scan()[1])

    def test_restore_on_failure(self):
        token = self.scan()[0]["token"]
        with patch.object(Path, "unlink", side_effect=PermissionError), self.assertRaises(PermissionError):
            self.remove(token)
        self.assertEqual(self.calls, ["status", "disable", "enable", "status"])


if __name__ == "__main__":
    unittest.main()
