"""Simulate Buddy's desktop relogin and the user's later logout without touching SDDM."""
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
GENERIC = (ROOT / "system/usr/local/sbin/egpu-generic").read_text()
HOOK = (ROOT / "user/.config/plasma-workspace/shutdown/egpu-buddy-return-to-game.sh").read_text()


class PlasmaLogin(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.pin = "etc/sddm.conf.d/zzz-egpu-buddy-session.conf"
        self.pci = "sys/bus/pci/devices/0000:09:00.0/"
        self.write(self.pin, "Session=plasma.desktop")
        self.write("etc/nv-egpu-buddy/gpu-vendor", "amd")
        self.write("run/nvegpu/generic-attached", "0000:09:00.0")
        self.write(self.pci + "vendor", "0x1002")
        self.write(self.pci + "config", b"\x02\x10")
        self.helpers = GENERIC[GENERIC.index("steamos_plasma_pin(){"):GENERIC.index("pin_plasma(){")]

    def write(self, name, data):
        p = self.root / name
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(data if isinstance(data, bytes) else (data + "\n").encode())

    def run_script(self, script, session="42", steam=True, rc=0, **env):
        for path in ("/etc/", "/run/", "/sys/", "/usr/lib/steamos/"):
            script = script.replace(path, str(self.root) + path)
        mocks = """
command(){ if [ "$2" = steamos-readonly ]; then test "$STEAM" = 1; else builtin command "$@"; fi; }
loginctl(){ echo 41; }
pgrep(){ return 1; }
logger(){ :; }
timeout(){ echo "$*" >> calls; }
unpin_session(){ echo unpin >> calls; }
"""
        calls = self.root / "calls"
        calls.write_text("")
        result = subprocess.run(["bash", "-c", mocks + script], cwd=self.root,
                                env=dict(PATH="/usr/bin:/bin", XDG_SESSION_ID=session, STEAM=str(int(steam)),
                                         ST=str(self.root / "run/nvegpu"), **env))
        self.assertEqual(result.returncode, rc)
        return calls.read_text().strip()

    def attach(self, steam=True):
        start = GENERIC.index("  if steamos_plasma_pin; then")
        self.run_script(self.helpers + GENERIC[start:GENERIC.index("  # eGPU first", start)], steam=steam)

    def test_only_later_logout_releases_pin(self):
        self.attach()
        self.assertFalse(self.run_script(HOOK, "41"))
        self.assertFalse(self.run_script(HOOK, ""))
        expected = "5 sudo -n /usr/local/sbin/nv-egpu-buddy-privileged session-fallback game"
        self.assertEqual(self.run_script(HOOK), expected)
        self.write(self.pci + "vendor", "0x8086")
        self.write(self.pci + "config", b"\x86\x80")
        self.assertEqual(self.run_script(HOOK), expected)

    def test_protect_recovery_and_policy(self):
        self.assertFalse(self.run_script(HOOK))
        self.attach()
        for name, value in [("run/nvegpu/gm-detach-pending", "1"), ("etc/nv-egpu-buddy/boot-desktop", ""),
                            ("etc/nv-egpu-buddy/track", "nv-gpu-buddy"), (self.pin, "Session=gamescope.desktop"),
                            (self.pci + "config", b"\xff\xff"), ("run/nvegpu/generic-attached", "../invalid")]:
            with self.subTest(name=name):
                p = self.root / name
                old = p.read_bytes() if p.exists() else None
                self.write(name, value)
                self.assertFalse(self.run_script(HOOK))
                if old is None:
                    p.unlink()
                else:
                    p.write_bytes(old)
        (self.root / (self.pci + "vendor")).unlink()
        self.assertFalse(self.run_script(HOOK))

    def test_nvidia_still_uses_live_nvidia_device(self):
        self.write("etc/nv-egpu-buddy/gpu-vendor", "nvidia")
        self.assertFalse(self.run_script(HOOK))
        self.write(self.pci + "vendor", "0x10de")
        self.write(self.pci + "class", "0x030000")
        self.write(self.pci + "config", b"\xde\x10")
        self.assertIn("session-fallback game", self.run_script(HOOK))

    def test_steam_only(self):
        self.attach(steam=False)
        self.assertFalse((self.root / "run/nvegpu/generic-attach-session").exists())
        self.assertFalse(self.run_script(HOOK, steam=False))

    def test_detach_cleanup_after_game_mode_attach(self):
        start = GENERIC.index("  finish_detach(){")
        block = GENERIC[start:GENERIC.index("  if game_mode; then", start)]
        block = block.replace("/usr/local/sbin/egpu-cec-release", "true")
        script = self.helpers + """
as_deck(){ :; }
pgrep(){ echo "$k"; }
U=1000; PENDING=pending; DMODE=mode; modes=
""" + block + 'exit "$RESULT"'
        for code in (0, 5, 6, 7):
            self.assertEqual(self.run_script(script, K0="31", k="32", RESULT=str(code), rc=code), "unpin")
        for old, new in [("", ""), ("31", ""), ("31", "31")]:
            self.assertFalse(self.run_script(script, K0=old, k=new, RESULT="0"))
        self.assertFalse(self.run_script(script, steam=False, K0="31", k="32", RESULT="0"))
        self.write("etc/nv-egpu-buddy/boot-desktop", "")
        self.assertFalse(self.run_script(script, K0="31", k="32", RESULT="0"))

    def recovery(self, scenario="", steam=True):
        start = GENERIC.index("release_recovered_desktop(){")
        block = GENERIC[start:GENERIC.index("audio(){", start)]
        script = self.helpers + block + """
U=1000; MARK=attached; PENDING=pending; ticks=0
sleep(){ ((++ticks)); }
pgrep(){
  if [ "${!#}" = plasmashell ]; then [ "$CASE" != noshell ]; return; fi
  if [ "$ticks" -lt 3 ]; then echo 31; else echo 32; fi
}
igpu_card(){ echo card2; }
readlink(){
  if [ "$CASE" != wrong ]; then echo /dev/dri/card2; fi
  if [ "$ticks" -lt 3 ] || [ "$CASE" = stale ]; then echo '/dev/dri/card0 (deleted)'; fi
}
game_mode(){ [ "$CASE" = game ]; }
egpu_find(){ [ "$CASE" = reattached ]; }
flock(){
  if [ "$1" = -u ]; then echo unlock >> calls; return; fi
  if [ "$CASE" = raced ]; then touch attached; fi
  [ "$CASE" != busy ]
}
unpin_session(){ echo "unpin $ticks" >> calls; }
release_recovered_desktop
"""
        return self.run_script(script, CASE=scenario, steam=steam)

    def test_cable_pull_waits_for_panel_desktop(self):
        self.assertEqual(self.recovery(), "unlock\nunpin 4")
        self.assertFalse(self.recovery(steam=False))
        self.write("etc/nv-egpu-buddy/boot-desktop", "")
        self.assertFalse(self.recovery())

    def test_cable_pull_preserves_newer_pin(self):
        for case in ("noshell", "wrong", "stale", "game", "reattached", "busy", "raced"):
            with self.subTest(case=case):
                self.assertEqual(self.recovery(case), "unlock")
