"""Replay monitor and dock hotplugs, with and without sleep, without running systemd or touching hardware."""
from pathlib import Path
import subprocess
import tempfile
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "system/usr/local/sbin/egpu-generic"


class ResumeAttach(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.env = dict(PATH="/usr/bin:/bin", GPU="amd", PCI="0000:09:00.0", PID="77",
                        OUTPUTS="DP-8", TRACK="egpu-buddy", GAME="0")
        for d in ("state", "sys/class/drm/card12", "pci/0000:09:00.0/power", "proc/77/fd", "dev/dri"):
            (self.root / d).mkdir(parents=True)
        for card in ("card12", "card2"):
            (self.root / "dev/dri" / card).touch()
        self.write("sys/class/drm/card2-eDP-2/status", "connected")
        self.write("pci/0000:09:00.0/current_link_width", "16")
        self.write("state/generic-attached", self.env["PCI"])
        self.route("eDP-2", "card2")

        source = SOURCE.read_text()
        helpers = source[source.index("game_mode_in_place(){"):source.index("session_on_card(){")]
        attach = source.split("\nbringup|attach)\n")[1].split("  # boot / login screen:")[0]
        presleep = source.split("\npresleep)\n")[1].split("\n  ;;")[0]
        resume = source.split("\nresume)\n")[1].split('  # (no DDC/CI')[0]
        self.script = helpers + """
set -u
pgrep(){ echo "$PID"; }
egpu_find(){ echo "$PCI $GPU card12"; }
egpu_connected_outputs(){ echo "$OUTPUTS"; }
log(){ echo "$*"; }
platform_guards(){ :; }
navi48_cmdline(){ :; }
amd_tune(){ :; }
start_keeper(){ :; }
tb3_navi22(){ return 1; }
game_mode(){ return 0; }
session_on_card(){ return 1; }
audio(){ :; }
systemctl(){ :; }
switch_stub(){ echo switch >>calls; if [ "$GAME" = 1 ]; then return 3; fi; }
wake_stub(){ echo wake >>calls; }
case "$verb" in
presleep)
""" + presleep + "\n;;\nresume)\n" + resume + "\n;;\nattach)\n" + attach + "\n;;\nesac"
        for a, b in (("/usr/local/sbin/egpu-gamemode-switch", "switch_stub"),
                     ("/usr/local/sbin/egpu-screen", "wake_stub"), ("/sys/bus/pci/devices/", "pci/"),
                     ("/var/lib/nvegpu", "state"), ("/dev/dri/", "dev/dri/"),
                     ("/sys/", "sys/"), ("/proc/", "proc/"), ("/etc/", "etc/")):
            self.script = self.script.replace(a, b)

    def write(self, name, value):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(value)

    def route(self, port, card):
        self.write("state/game-screen", port)
        self.write("proc/77/environ", f"OUTPUT_CONNECTOR={port},*\0")
        fd = self.root / "proc/77/fd/9"
        fd.unlink(missing_ok=True)
        fd.symlink_to(self.root / "dev/dri" / card)

    def invoke(self, verb, rc=0, **options):
        env = dict(ST="state", MARK="state/generic-attached", MOVED="state/moved", SEEN="state/seen",
                   PENDING="state/pending", DMODE="state/detach", TB3N22="tb", DROPS="drops", U="1000",
                   PANEL="eDP-2", manual="0", force="", verb=verb)
        env.update(self.env | options)
        self.write("etc/nv-egpu-buddy/track", env["TRACK"])
        result = subprocess.run(["bash", "-c", self.script], cwd=self.root, env=env, timeout=4,
                                capture_output=True, text=True)
        self.assertEqual(result.returncode, rc, result.stderr)
        return result.stdout

    def calls(self):
        p = self.root / "calls"
        return p.read_text().split() if p.exists() else []

    def test_session_in_place_is_left_alone(self):
        for sleep in (True, False):   # after a wake, and a monitor turned off and on with no sleep at all
            for gpu in ("amd", "intel"):
                for port, card in (("eDP-2", "card2"), ("DP-8", "card12"), ("HDMI-A-1", "card12")):
                    with self.subTest(gpu=gpu, port=port, sleep=sleep):
                        self.setUp()
                        self.env.update(GPU=gpu, OUTPUTS="HDMI-A-1" if port.startswith("HDMI") else "DP-8")
                        self.route(port, card)
                        if sleep:
                            self.invoke("presleep")
                        self.assertIn("skipping automatic restart", self.invoke("attach"))
                        self.assertTrue((self.root / "state/moved").exists())
                        for event in ("resume", "attach"):
                            self.invoke(event)
                        self.assertEqual(self.calls(), [])

    def test_attach_still_runs(self):
        self.route("DP-8", "card12")
        for case in (dict(manual="1"), dict(force="--force"), dict(PID="77\n78"), dict(OUTPUTS="DP-9"), dict(TRACK="nv-gpu-buddy")):
            with self.subTest(case=case):
                self.invoke("attach", **case)
                self.assertEqual(self.calls(), ["switch", "wake"])
                (self.root / "calls").unlink()
                (self.root / "state/moved").unlink()

    def test_session_not_in_place(self):
        for port, card in (("DP-8", "card2"), ("DP-9", "card12"), ("eDP-2", "card12")):   # wrong card, unknown screen
            with self.subTest(port=port, card=card):
                self.setUp(); self.route(port, card)
                self.invoke("attach")
                self.assertEqual(self.calls(), ["switch", "wake"])

    def test_same_card_number_after_replug(self):
        self.route("DP-8", "card12")
        card = self.root / "dev/dri/card12"
        card.rename(card.with_suffix(".old"))
        card.touch()
        fd = self.root / "proc/77/fd/9"   # an open file stays on the old device node
        fd.unlink()
        fd.symlink_to(card.with_suffix(".old"))
        self.invoke("attach")
        self.assertEqual(self.calls(), ["switch", "wake"])

    def test_running_game_defers_the_move(self):
        self.route("DP-8", "card2")
        self.invoke("attach", GAME="1", rc=3)
        self.assertEqual(self.calls(), ["switch"])
        self.assertFalse((self.root / "state/moved").exists())

    def test_pending_detach(self):
        self.write("state/pending", "1")
        self.assertIn("detach in progress", self.invoke("attach"))
        self.assertEqual(self.calls(), [])

    def test_dock_not_set_up_yet(self):
        (self.root / "state/generic-attached").unlink()
        self.invoke("attach")
        self.assertEqual(self.calls(), ["switch", "wake"])

    def test_changed_selection(self):
        self.write("state/game-screen", "DP-8")
        self.invoke("attach")
        self.assertEqual(self.calls(), ["switch", "wake"])


if __name__ == "__main__":
    unittest.main()
