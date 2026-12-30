"""Simulate the AMD session, DRM calls and pipe lifetime. Never open a GPU."""
import contextlib
import ctypes
import io
import os
from pathlib import Path
import re
import stat
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch, Mock

SBIN = Path(__file__).resolve().parents[1] / "system/usr/local/sbin"
HELPER = SBIN / "egpu-crtc-off.py"


class Panel(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.apu = "sys/class/drm/card13"
        self.panel = self.apu + "-eDP-2"
        self.dock = "sys/class/drm/card7"
        self.ext = self.dock + "-DP-8"
        self.write("etc/nv-egpu-buddy/track", "stable")
        self.write("etc/os-release", "ID=bazzite")
        self.write("etc/nv-egpu-buddy/gpu-vendor", "amd")
        self.write(self.panel + "/status", "connected")
        pci = self.root / "sys/bus/pci/devices/0000:03:00.0"
        pci.mkdir(parents=True)
        (self.root / self.dock).mkdir()
        (self.root / self.dock / "device").symlink_to(pci)
        for card in (self.apu, self.dock):
            self.write(card + "/device/uevent", "DRIVER=amdgpu")
        self.write(self.panel + "/connector_id", "76")
        self.write(self.ext + "/status", "connected")
        self.write(self.dock + "/device/removable", "removable")
        self.write(self.dock + "/device/vendor", "0x1002")
        self.write(self.dock + "/device/device", "0x7590")
        self.write(self.apu + "/device/vendor", "0x1002")
        self.write(self.apu + "/device/device", "0x15bf")
        self.power(self.panel, True)
        self.power(self.ext, True)
        self.log = "opening DRM node '/dev/dri/card7'\nselecting connector DP-8"
        self.children = []
        self.tty = "sys/class/tty/tty0/active"
        self.write(self.tty, "tty7")
        self.session = "Id=23\nUser=1000\nType=wayland\nVTNr=7\n"

    def write(self, name, data):
        p = self.root / name
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(data + "\n")

    def power(self, name, on):
        self.write(name + "/dpms", "On" if on else "Off")
        self.write(name + "/enabled", "enabled" if on else "disabled")

    def redirect(self, text):
        return re.sub(r"/(?:etc|sys|run|proc)/", lambda m: str(self.root) + m[0], text)

    def panel_lib(self, expected_fd, fault=None):
        lib = Mock()
        lib.sd_session_is_active.return_value = 1

        def connector(fd, conn):
            self.assertEqual((fd, conn), (expected_fd, 76))
            if fault == "missing":
                return None
            c = lib.drmModeGetConnectorCurrent.restype._type_()
            c.id, c.kind, c.number, c.connection, c.encoder = 76, 14, 2, 1, 82
            if fault == "other":
                c.kind = 10
            if fault == "wrong-port":
                c.number = 1
            if fault == "off":
                c.encoder = 0
            return ctypes.pointer(c)

        def resources(fd):
            self.assertEqual(fd, expected_fd)
            r = lib.drmModeGetResources.restype._type_()
            r.count_encoders, r.count_crtcs = 2, 1
            r.encoders = (ctypes.c_uint32 * 2)(81, 82)
            r.crtcs = (ctypes.c_uint32 * 1)(94)
            return ctypes.pointer(r)

        def encoder(fd, eid):
            self.assertEqual(fd, expected_fd)
            if fault == "unreadable":
                return None
            e = lib.drmModeGetEncoder.restype._type_()
            e.id = eid
            e.crtc = 94 if eid == 82 or fault == "shared" else 0
            if fault == "stale" and eid == 82:
                e.crtc = 95
            return ctypes.pointer(e)

        lib.drmModeGetConnectorCurrent.side_effect = connector
        lib.drmModeGetResources.side_effect = resources
        lib.drmModeGetEncoder.side_effect = encoder
        return lib

    def simulate(self, event="detach", fault=None):
        lib = self.panel_lib(56, fault)
        def command(args, **kw):
            if args[0].endswith("loginctl"):
                return self.session
            self.assertEqual(args[0], "/usr/bin/journalctl")
            return self.log

        def launch(args, stdin):
            self.assertEqual(args[-3:], ["/dev/dri/card13", "94", "--hold-pipe"])
            self.assertEqual(stdin, subprocess.PIPE)
            child = Mock()
            child.poll.return_value = None
            self.children.append(child)
            self.power(self.panel, False)
            return contextlib.nullcontext(child)

        def tick(delay):
            nonlocal event
            if len(self.children) > 3:
                self.fail("unbounded retry")
            if delay == .4:
                if event == "inactive":
                    lib.sd_session_is_active.return_value = 0
                    event = "console"
                elif event == "tty":
                    self.write(self.tty, "tty4")
                    event = "console"
                elif event == "sleep":
                    self.power(self.ext, False)
                    event = "wake"
                elif event == "touch":
                    self.write("run/egpu-touchpad-picture", "")
                elif event == "loss":
                    self.write(self.ext + "/status", "disconnected")
                else:
                    self.write("egpu-detach-mode", "")
            elif event == "console":
                self.children[0].stdin.close.assert_called_once()
                self.power(self.panel, True)
                self.assertEqual(len(self.children), 1)
                event = "return"
            elif event == "return":
                self.assertEqual(len(self.children), 1)
                self.write(self.tty, "tty7")
                lib.sd_session_is_active.return_value = 1
                event = "detach"
            elif event == "wake":
                self.children[0].stdin.close.assert_called_once()
                self.power(self.ext, True)
                self.power(self.panel, True)
                event = "detach"

        env = dict(XDG_RUNTIME_DIR=str(self.root), INVOCATION_ID="a" * 32)
        with (patch.dict(os.environ, env, clear=True), patch.object(sys, "argv", ["test", "--amd-session"]),
              patch("os.geteuid", return_value=1000), patch("ctypes.CDLL", return_value=lib),
              patch("os.open", return_value=56) as opened, patch("os.close") as closed,
              patch("os.getppid", return_value=45), patch("time.sleep", side_effect=tick),
              patch("subprocess.check_output", side_effect=command),
              patch("subprocess.Popen", side_effect=launch), contextlib.redirect_stdout(io.StringIO()),
              self.assertRaises(SystemExit) as stopped):
            exec(self.redirect(HELPER.read_text()), {"__file__": str(HELPER)})
        self.assertEqual(stopped.exception.code, 0)
        self.assertEqual(opened.call_count, closed.call_count)
        if opened.called:
            opened.assert_called_with("/dev/dri/card13", os.O_RDONLY | os.O_CLOEXEC)
            closed.assert_called_with(56)
        if self.children:
            for get, free in (("GetConnectorCurrent", "FreeConnector"), ("GetResources", "FreeResources"),
                              ("GetEncoder", "FreeEncoder")):
                self.assertEqual(getattr(lib, "drmMode"+get).call_count, getattr(lib, "drmMode"+free).call_count)
        for child in self.children:
            child.stdin.close.assert_called_once()

    def shell(self, script, *args, **values):
        # Commands that could operate on the system are replaced with stand-ins.
        stub = """
set -u
sleep(){ :; }
pgrep(){ echo "$PID"; }
loginctl(){
    if [ "$1" = show-seat ]; then echo 23
    else echo "Type=wayland"; echo VTNr=7; echo Active=yes; fi
}
fuser(){ return 1; }
log(){ echo "$*"; }
systemd-run(){ echo "$*" > "$HOME/unit"; }
modetest(){ echo "$*" >> "$HOME/modes"; }
python3(){ exit 99; }
panel(){ echo "$1" >> "$HOME/calls"; }
"""
        body = self.redirect(script.replace("/usr/local/sbin/egpu-panel ", "panel "))
        self.write("query.py", self.redirect(HELPER.read_text()))
        body = body.replace("/usr/local/sbin/egpu-crtc-off.py", str(self.root / "query.py"))
        env = dict(PATH="/usr/bin:/bin", HOME=str(self.root), PID="452", EGPU_PANEL_FORCE="1", amd_watch="1",
                   DMODE=str(self.root / "detach"), PENDING=str(self.root / "pending"))
        return subprocess.check_output(["bash", "-c", stub + body, "fixture", *args],
                                       env=env | values, text=True, timeout=4)

    def generic(self, target):
        source = (SBIN / "egpu-generic").read_text()
        functions = source[source.index("amd_pair(){"):source.index("game_mode(){")]
        if target == "watch":
            body = source.split("\npanel-watch)\n")[1].split("\n  ;;")[0]
            return self.shell(functions + body, "panel-watch", "452", "card7", "DP-8", PID=self.pid)
        if target == "detach":
            return self.shell(functions + 'card=card7\n' + source.split('log "start: $bdf ($card)"\n')[1].split("  clear_boot_vga;")[0])
        body = source[source.index('  if amd_pair "$card"; then'):].split("\n  ;;")[0]
        result = self.shell(functions + "g=452; card=card7; oc=DP-8,eDP-2\n" + body)
        unit = self.root / "unit"
        return result + (unit.read_text() if unit.exists() else "")

    def test_nv_track_keeps_original_panel_path(self):
        self.write("etc/nv-egpu-buddy/track", "nv-gpu-buddy")
        self.power(self.panel, False)
        self.assertNotIn("already disabled", self.generic("resume"))
        self.assertNotIn("already disabled", self.shell((SBIN / "egpu-panel").read_text(), "off"))

    def test_wake_guard(self):
        self.pid = "452"
        calls = self.root / "calls"
        self.power(self.panel, False)
        self.assertIn("already disabled", self.generic("resume"))
        self.generic("watch")
        self.power(self.panel, True)
        self.assertIn("panel-watch 452 card7 DP-8", self.generic("resume"))
        self.pid = "453"
        self.generic("watch")
        self.pid = "452"
        for marker in ["detach", "pending", "run/egpu-touchpad-picture"]:
            self.write(marker, "")
            self.generic("watch")
            (self.root / marker).unlink()
        self.power(self.ext, False)
        self.generic("watch")
        self.assertFalse(calls.exists())
        self.power(self.ext, True)
        self.generic("watch")
        self.assertEqual(calls.read_text().splitlines(), ["off"] * 10)

    def test_lost_dock_does_not_trigger_legacy_watch(self):
        panel = (SBIN / "egpu-panel").read_text()
        self.write(self.ext + "/status", "disconnected")
        self.shell(panel, "off", EGPU_AMD_WATCH="card7-DP-8")
        self.write(self.dock + "/device/removable", "fixed")
        self.shell(panel, "off", EGPU_AMD_WATCH="card7-DP-8")
        self.assertFalse((self.root / "modes").exists())

    def test_watch_does_not_blank_another_apu_output(self):
        self.write(self.apu + "-DP-2/enabled", "enabled")
        brightness = "sys/class/backlight/amdgpu_bl1/brightness"
        self.write(brightness, "86")
        self.shell((SBIN / "egpu-panel").read_text(), "off", EGPU_AMD_WATCH="card7-DP-8")
        self.assertEqual((self.root / brightness).read_text().strip(), "86")

    def test_preserve_brightness_and_restore_on_detach(self):
        panel = (SBIN / "egpu-panel").read_text()
        brightness = "sys/class/backlight/amdgpu_bl1/brightness"
        saved = "run/nvegpu/panel-brightness.amdgpu_bl1"
        self.write(brightness, "86")
        self.power(self.panel, False)
        self.assertIn("already disabled", self.shell(panel, "off"))
        self.assertEqual((self.root / brightness).read_text().strip(), "86")
        self.assertFalse((self.root / saved).exists())
        self.generic("detach")
        self.assertFalse((self.root / "calls").exists())
        self.power(self.panel, True)
        self.shell(panel, "off", EGPU_AMD_WATCH="card7-DP-8")
        self.assertIn("76:DPMS:3", (self.root / "modes").read_text())
        self.assertEqual((self.root / saved).read_text().strip(), "86")
        self.generic("detach")
        self.assertEqual((self.root / "calls").read_text().strip(), "on")
        self.shell(panel, "on")
        self.assertEqual((self.root / brightness).read_text().strip(), "86")
        self.assertFalse((self.root / saved).exists())

    def test_other_hardware_keeps_original_resume(self):
        self.write(self.dock + "/device/vendor", "0x8086")
        self.assertIn("panel-watch", self.generic("resume"))
        self.assertEqual((self.root / "calls").read_text().strip(), "off")

    def external(self, event="exit", master=True, error=0, log=None, source="a"*32,
                 state=None, result=(0, 0), dock="ok"):
        self.write(self.ext + "/connector_id", "103")
        self.write(self.panel + "/status", "connected")
        self.write("var/lib/nvegpu/game-screen", "eDP-2")
        route = ("selecting physical device 'AMD Ryzen Z1 Extreme (RADV PHOENIX)'\n"
                 "opening DRM node '/dev/dri/card13'\nselecting connector eDP-2")
        def command(args, **kw):
            if args[0].endswith("loginctl"):
                return self.session
            if args[0].endswith("pgrep"):
                return "432"
            self.assertFalse(args[0].endswith("modetest"))
            self.assertIn("_PID=432", args)
            self.assertIn("_SYSTEMD_INVOCATION_ID=" + "a"*32, args)
            return route if log is None else log

        lib = Mock()
        lib.sd_session_is_active.return_value = 1
        self.lib = lib
        def connector(fd, conn):
            self.assertEqual((fd, conn), (53, 103))
            if dock == "missing":
                return None
            c = lib.drmModeGetConnectorCurrent.restype._type_()
            c.id, c.kind, c.number, c.connection = 103, 10, 8, 1
            c.count = 2
            c.props = (ctypes.c_uint32 * 2)(3, 17)
            c.values = (ctypes.c_uint64 * 2)(0, int(dock == "off") * 3)
            if dock == "wrong-port":
                c.number = 1
            if dock == "unplugged":
                c.connection = 2
            return ctypes.pointer(c)

        def get_property(fd, pid):
            self.assertEqual(fd, 53)
            if dock == "unreadable":
                return None
            p = lib.drmModeGetProperty.restype._type_()
            p.id, p.flags, p.count = pid, 8, 4
            p.name = b"DPMS" if pid == 17 or dock == "duplicate" else b"OTHER"
            if state and pid in state["names"]:
                p.name = state["names"][pid]
                p.flags = 16 if pid in (8, 75, 76) else 8
                return ctypes.pointer(p)
            enum = p.enums._type_
            p.enums = (enum * 4)(*(enum(i, name) for i, name in enumerate(
                [b"On", b"Standby", b"Suspend", b"Off"])))
            if dock == "bad-enum":
                p.enums[3].value = 4
            return ctypes.pointer(p)

        lib.drmModeGetConnectorCurrent.side_effect = connector
        lib.drmModeGetProperty.side_effect = get_property
        if state:
            self.mock_frame(lib, state)
            def set_dpms(fd, conn, prop, value):
                self.write(self.ext + "/dpms", "Off" if value else "On")
                return error
            lib.drmModeConnectorSetProperty.side_effect = set_dpms
            lib.drmSetClientCap.return_value = 0
            lib.drmModeAtomicAlloc.return_value = 777
            lib.drmModeAtomicAddProperty.return_value = 0
            lib.drmModeAtomicCommit.side_effect = result
        else:
            lib.drmSetClientCap.return_value = -1
        lib.drmIsMaster.return_value = int(master)
        lib.drmModeConnectorSetProperty.return_value = error
        poll = Mock()
        suspended = 0
        def wake(delay):
            nonlocal event, suspended
            if not delay:
                return []
            if event in ("fast-resume", "dp-on", "fast-detach"):
                suspended = 0 if event == "dp-on" else 60
                self.power(self.ext, True)
                if event == "fast-detach":
                    self.write("run/nvegpu/gm-detach-pending", "")
                event = "resume"
                return []
            if event.startswith("sleep-"):
                self.power(self.panel, False)
                event = event.removeprefix("sleep-")
                return []
            if event in ("resume", "switch", "pending", "replace"):
                self.assertEqual(lib.drmModeConnectorSetProperty.call_args.args[-1], 0)
                self.power(self.panel, True)
                if event == "switch":
                    self.write("var/lib/nvegpu/game-screen", "DP-8")
                elif event == "pending":
                    self.write("run/nvegpu/gm-detach-pending", "")
                elif event == "replace":
                    self.write(self.ext + "/connector_id", "104")
                event = "exit"
                return []
            if event == "tty":
                self.write(self.tty, "tty4")
                event = "return"
                return []
            if event == "return":
                self.assertEqual(lib.drmModeConnectorSetProperty.call_args.args[-1], 0)
                self.write(self.tty, "tty7")
                event = "exit"
                return []
            if event == "exit":
                return [(52, 1)]
            if event == "detach":
                self.write("egpu-detach-mode", "")
            elif event == "lost":
                self.write(self.ext + "/status", "disconnected")
            elif event == "panel":
                self.power(self.panel, False)
                event = "exit"
            else:
                raise OSError("poll error")
            return []
        poll.poll.side_effect = wake
        env = dict(XDG_RUNTIME_DIR=str(self.root), INVOCATION_ID="b"*32,
                   EGPU_GAMESCOPE_INVOCATION=source)
        code = self.redirect(HELPER.read_text()).replace("/var/lib/nvegpu/", str(self.root)+"/var/lib/nvegpu/")
        with (patch.dict(os.environ, env, clear=True), patch.object(sys, "argv", ["test", "--amd-external"]),
              patch("os.geteuid", return_value=1000), patch("os.access", return_value=False),
              patch("os.getppid", return_value=45), patch("time.sleep"), patch("signal.signal"),
              patch("time.clock_gettime", side_effect=lambda clock: 100 + suspended),
              patch("time.monotonic", return_value=100),
              patch("os.pidfd_open", return_value=52), patch("select.poll", return_value=poll),
              patch("ctypes.CDLL", return_value=lib), patch("os.open", return_value=53) as op,
              patch("os.close") as close, patch("subprocess.check_output", side_effect=command),
              contextlib.redirect_stdout(io.StringIO()), self.assertRaises(SystemExit) as stopped):
            exec(code, {"__file__": str(HELPER)})
        self.assertEqual(stopped.exception.code, 0)
        if op.called:
            self.assertEqual(op.call_args.args[0], "/dev/dri/card7")
            self.assertEqual([x.args[0] for x in close.call_args_list], [53, 52] * op.call_count)
        return [c.args for c in lib.drmModeConnectorSetProperty.call_args_list]

    @staticmethod
    def pq_frame():
        return {
            "names": {7: b"Colorspace", 8: b"HDR_OUTPUT_METADATA", 9: b"CRTC_ID",
                      11: b"FB_ID", 12: b"type", 71: b"AMD_CRTC_REGAMMA_TF",
                      72: b"AMD_PLANE_DEGAMMA_TF", 73: b"AMD_PLANE_SHAPER_TF",
                      74: b"AMD_PLANE_BLEND_TF", 75: b"AMD_PLANE_SHAPER_LUT", 76: b"AMD_PLANE_LUT3D"},
            103: {7: 9, 8: 401, 9: 41}, 41: {71: 10}, 90: {9: 0, 11: 0},
            91: {9: 41, 11: 61, 12: 1, 72: 1, 73: 8, 74: 3, 75: 402, 76: 403},
            "blobs": {401: bytes((0, 0, 0, 0, 2)) + bytes(27), 402: bytes(32768), 403: bytes(39304)}
        }

    def mock_frame(self, lib, frame):
        def props(fd, obj, kind):
            self.assertEqual(fd, 53)
            self.assertEqual(kind, {103: 0xc0c0c0c0, 41: 0xcccccccc}.get(obj, 0xeeeeeeee))
            if obj not in frame:
                return None
            p = lib.drmModeObjectGetProperties.restype._type_()
            p.count = len(frame[obj])
            p.ids = (ctypes.c_uint32 * p.count)(*frame[obj])
            p.values = (ctypes.c_uint64 * p.count)(*frame[obj].values())
            return ctypes.pointer(p)

        def blob(fd, bid):
            self.assertEqual(fd, 53)
            if bid not in frame["blobs"]:
                return None
            data = frame["blobs"][bid]
            b = lib.drmModeGetPropertyBlob.restype._type_()
            b.id, b.length = bid, len(data)
            b.data = ctypes.cast(ctypes.create_string_buffer(data), ctypes.c_void_p)
            return ctypes.pointer(b)

        def crtc(fd, cid):
            self.assertEqual(fd, 53)
            if cid != 41:
                return None
            c = lib.drmModeGetCrtc.restype._type_()
            c.id, c.fb = cid, 61
            return ctypes.pointer(c)

        def planes(fd):
            self.assertEqual(fd, 53)
            p = lib.drmModeGetPlaneResources.restype._type_()
            p.count = 2
            p.ids = (ctypes.c_uint32 * 2)(90, 91)
            return ctypes.pointer(p)

        lib.drmModeObjectGetProperties.side_effect = props
        lib.drmModeGetPropertyBlob.side_effect = blob
        lib.drmModeGetCrtc.side_effect = crtc
        lib.drmModeGetPlaneResources.side_effect = planes

    def test_dock_dpms(self):
        self.write("etc/os-release", 'ID="steamos"')
        self.assertEqual(self.external(dock="ok"), [(53, 103, 17, 3), (53, 103, 17, 0)])
        self.lib.drmModeFreeConnector.assert_called_once()
        self.assertEqual(self.lib.drmModeFreeProperty.call_count, 2)
        self.assertEqual(self.external(dock="ok", event="lost"), [(53, 103, 17, 3)])

    def test_dock_guards(self):
        self.write("etc/os-release", "ID=steamos")
        self.assertEqual(self.external(dock="ok", master=False), [])
        for fault in ("missing", "wrong-port", "off", "unplugged", "unreadable", "duplicate", "bad-enum"):
            with self.subTest(fault=fault):
                self.assertEqual(self.external(dock=fault), [])

    def test_external_pq_reset(self):
        for result in ((0, 0), (-1, 0), (0, -1)):
            with self.subTest(result=result):
                self.assertEqual(self.external(state=self.pq_frame(), result=result),
                                 [(53, 103, 17, 3), (53, 103, 17, 0)])
                lib = self.lib
                self.assertEqual([x.args for x in lib.drmModeAtomicAddProperty.call_args_list],
                                 [(777, 41, 71, 0)] + [(777, 91, i, 0) for i in range(72, 77)])
                commits = [(53, 777, 256, None)]
                if result[0] == 0:
                    commits.append((53, 777, 0, None))
                self.assertEqual([x.args for x in lib.drmModeAtomicCommit.call_args_list], commits)
                lib.drmModeAtomicFree.assert_called_once_with(777)
                for get, free in (("ObjectGetProperties", "FreeObjectProperties"),
                                  ("GetProperty", "FreeProperty"), ("GetCrtc", "FreeCrtc"),
                                  ("GetPropertyBlob", "FreePropertyBlob"),
                                  ("GetPlaneResources", "FreePlaneResources")):
                    self.assertEqual(getattr(lib, "drmMode"+get).call_count,
                                     getattr(lib, "drmMode"+free).call_count)
                self.assertEqual([x.args for x in lib.drmSetClientCap.call_args_list],
                                 [(53, 3, 1), (53, 3, 0)])

    def test_pq_detach_after_test_commit(self):
        def detach(fd, req, flags, data):
            self.assertEqual(flags, 256)
            self.write("run/nvegpu/gm-detach-pending", "1")
            return 0

        self.assertEqual(self.external(state=self.pq_frame(), result=detach),
                         [(53, 103, 17, 3), (53, 103, 17, 0)])
        self.lib.drmModeAtomicCommit.assert_called_once()
        self.lib.drmSetClientCap.assert_called_with(53, 3, 0)

    def test_external_pq_skips_ambiguous_frames(self):
        for obj, key, value in ((103, 7, 0), (103, 8, 0), (103, 9, 42), (41, 71, 0),
                                (91, 9, 42), (91, 11, 60), (91, 12, 0), (91, 72, 0),
                                (91, 73, 0), (91, 74, 0), (91, 75, 999), (91, 76, 402),
                                ("names", 76, b"other"), ("names", 76, b"AMD_PLANE_SHAPER_LUT"),
                                ("blobs", 401, bytes(32)), ("blobs", 402, bytes(8)),
                                ("blobs", 403, bytes(8)), (90, 9, 41)):
            with self.subTest(obj=obj, key=key):
                state = self.pq_frame()
                state[obj][key] = value
                if obj == 90:
                    state[90][11] = 60
                self.assertEqual(self.external(state=state), [(53, 103, 17, 3), (53, 103, 17, 0)])
                self.lib.drmModeAtomicCommit.assert_not_called()
                self.lib.drmSetClientCap.assert_called_with(53, 3, 0)

    def test_external_other_amd_pair(self):
        self.write(self.apu + "/device/device", "0x150e")
        self.write(self.dock + "/device/device", "0x73bf")
        log = ("selecting physical device 'AMD Radeon Graphics (RADV)'\n"
               "opening DRM node '/dev/dri/card13'\nselecting connector eDP-2")
        self.assertEqual(self.external(log=log), [(53, 103, 17, 3), (53, 103, 17, 0)])
        self.assertEqual(self.external(log=log.replace("card13", "card7")), [])
        self.write("sys/class/drm/card8/device/removable", "removable")
        self.assertEqual(self.external(log=log), [])

    def test_external_restore(self):
        for event in ("exit", "error", "panel", "detach"):
            with self.subTest(event=event):
                self.assertEqual(self.external(event), [(53, 103, 17, 3), (53, 103, 17, 0)])
                self.power(self.panel, True)

    def test_external_unplug(self):
        self.assertEqual(self.external("lost"), [(53, 103, 17, 3)])

    def test_external_requires_separate_session_identity(self):
        for source in ("", "bad", "b"*32):
            with self.subTest(source=source):
                self.assertEqual(self.external(source=source), [])

    def test_external_fail_closed(self):
        self.assertEqual(self.external(master=False), [])
        self.assertEqual(self.external(error=-1), [(53, 103, 17, 3)])
        self.assertEqual(self.external(log="selecting connector eDP-2"), [])
        self.write(self.dock + "-HDMI-A-1/status", "connected")
        self.assertEqual(self.external(), [])

    def probe(self):
        scope = {}
        with patch.object(sys, "argv", ["test", "--amd-pair", "dock", "card7"]), self.assertRaises(SystemExit) as result:
            exec(self.redirect(HELPER.read_text()), scope)
        self.assertIn(result.exception.code, (0, 1))
        return scope, result.exception.code == 0

    def test_driver_detection_and_activation(self):
        drivers = {"amdgpu": "0x1002", "i915": "0x8086", "xe": "0x8086"}
        for host in drivers:
            for dock in drivers:
                with self.subTest(host=host, dock=dock):
                    for card, driver in ((self.apu, host), (self.dock, dock)):
                        self.write(card + "/device/vendor", drivers[driver])
                        self.write(card + "/device/uevent", "DRIVER=" + driver)
                    scope, enabled = self.probe()
                    pair = scope["drm_pair"]()
                    self.assertEqual((pair.host_driver, pair.dock_driver), (host, dock))
                    self.assertTrue(enabled)
                    calls = self.external("sleep-resume", state=self.pq_frame(), result=(0,) * 4)
                    self.assertEqual([call[-1] for call in calls], [3, 0, 3, 0])
                    self.assertEqual(self.lib.drmModeAtomicCommit.called, dock == "amdgpu")
                    self.simulate("sleep")
                    self.assertEqual(len(self.children), 2)
                    self.assertIn("already disabled", self.generic("resume"))
                    self.children.clear()
                    (self.root / "egpu-detach-mode").unlink()
                    self.power(self.panel, True)
                    self.assertIn("panel-watch 452 card7 DP-8", self.generic("resume"))

    def test_unknown_or_inconsistent_driver(self):
        for vendor, event in (("0x10de", "DRIVER=nvidia"), ("0x1002", "DRIVER=xe"),
                              ("0x8086", "DRIVER=amdgpu"), ("0x8086", "DRIVER=i915\nDRIVER=xe"),
                              ("0x1002", "DRIVER=vfio-pci"), ("0x8086", "")):
            with self.subTest(vendor=vendor, event=event):
                self.write(self.dock + "/device/vendor", vendor)
                self.write(self.dock + "/device/uevent", event)
                scope, enabled = self.probe()
                self.assertFalse(enabled)
                self.assertIsNone(scope["drm_pair"]())

    def test_pq_cleanup_requires_amdgpu_dock(self):
        scope, _ = self.probe()
        clear = scope["amd_clear_pq"] = Mock(return_value=True)
        for driver in ("i915", "xe", "nvidia", None):
            scope["clear_retained_color"](driver, None, 53, 103, "DP-8", None)
        clear.assert_not_called()
        with contextlib.redirect_stdout(io.StringIO()):
            scope["clear_retained_color"]("amdgpu", None, 53, 103, "DP-8", None)
        clear.assert_called_once_with(None, 53, 103, None)

    def test_external_scope(self):
        for path, value in [("etc/nv-egpu-buddy/track", "nv-gpu-buddy"),
                            (self.apu + "/device/uevent", "DRIVER=radeon"),
                            ("etc/nv-egpu-buddy/gpu-vendor", "nvidia"), (self.dock+"/device/removable", "fixed"),
                            (self.ext+"/dpms", "Off"), (self.dock+"/device/vendor", "0x8086")]:
            old = (self.root / path).read_text()
            self.write(path, value)
            self.assertEqual(self.external(), [])
            self.write(path, old.strip())

    def test_other_amd_pair_without_dmi(self):
        self.write(self.apu + "/device/device", "0x150e")
        self.write(self.dock + "/device/device", "0x73bf")
        self.simulate()
        self.assertEqual(len(self.children), 1)
        self.assertIn("already disabled", self.generic("resume"))
        self.assertIn("already disabled", self.shell((SBIN / "egpu-panel").read_text(), "off"))

    def test_reject_ambiguous_pair(self):
        for path, value in [(self.apu + "/device/removable", "removable"),
                            (self.panel + "/status", "disconnected"),
                            (self.dock + "/device/vendor", "0x8086"),
                            ("sys/class/drm/card8/device/removable", "removable"),
                            ("sys/class/drm/card13-eDP-3/status", "connected")]:
            with self.subTest(path=path):
                target = self.root / path
                original = target.read_text() if target.exists() else None
                self.write(path, value)
                self.simulate()
                self.assertFalse(self.children)
                if original is None:
                    target.unlink()
                else:
                    target.write_text(original)

    def test_vt_release_and_resume(self):
        self.simulate("tty")
        self.assertEqual(len(self.children), 2)

    def test_wait_for_gamescope_resume(self):
        self.log += "\nSession paused"
        self.simulate()
        self.assertFalse(self.children)
        self.log += "\nSession resumed"
        self.simulate()
        self.assertEqual(len(self.children), 1)

    def test_logind_pause_on_same_vt(self):
        self.simulate("inactive")
        self.assertEqual(len(self.children), 2)

    def test_external_resume(self):
        self.assertEqual(self.external("sleep-resume"), [(53, 103, 17, 3), (53, 103, 17, 0)] * 2)

    def test_external_resume_between_polls(self):
        for event, cycles in (("fast-resume", 2), ("dp-on", 1), ("fast-detach", 1)):
            with self.subTest(event=event):
                calls = self.external(event, state=self.pq_frame(), result=(0,) * 4)
                self.assertEqual([call[-1] for call in calls], [3, 0] * cycles)

    def test_external_resume_cancelled(self):
        for event in ("switch", "replace", "pending"):
            with self.subTest(event=event):
                self.assertEqual(self.external("sleep-" + event), [(53, 103, 17, 3), (53, 103, 17, 0)])

    def test_external_tty(self):
        self.assertEqual(self.external("tty"), [(53, 103, 17, 3), (53, 103, 17, 0)] * 2)

    def test_hold_refuses_background_vt(self):
        self.write(self.tty, "tty4")
        argv = ["test", "/dev/dri/card13", "94", "--hold-pipe"]
        with (patch.object(sys, "argv", argv), patch("os.geteuid", return_value=1000),
              patch("os.fstat", return_value=Mock(st_mode=stat.S_IFIFO)),
              patch("ctypes.CDLL", return_value=self.panel_lib(99)),
              patch("subprocess.check_output", return_value=self.session),
              patch("os.open") as opened, self.assertRaises(SystemExit)):
            exec(self.redirect(HELPER.read_text()), {})
        opened.assert_not_called()

    def test_non_graphical_session(self):
        self.session = self.session.replace("wayland", "tty")
        self.simulate()
        self.assertFalse(self.children)
        self.assertEqual(self.external(), [])

    def test_fallback_skips_tty(self):
        self.write(self.tty, "tty4")
        brightness = "sys/class/backlight/amdgpu_bl1/brightness"
        self.write(brightness, "86")
        panel = (SBIN / "egpu-panel").read_text()
        self.shell(panel, "off")
        self.shell(panel, "off", EGPU_AMD_WATCH="card7-DP-8")
        self.assertFalse((self.root / "modes").exists())
        self.assertEqual((self.root / brightness).read_text().strip(), "86")

    def test_suspend_resume_detach(self):
        self.simulate("sleep")
        self.assertEqual(len(self.children), 2)

    def test_touch(self):
        self.simulate("touch")
        self.assertEqual(len(self.children), 1)

    def test_disconnect(self):
        self.simulate("loss")
        self.assertEqual(len(self.children), 1)

    def test_ambiguous_crtc(self):
        for fault in ("shared", "stale", "off", "missing", "other", "wrong-port", "unreadable"):
            with self.subTest(fault=fault):
                self.simulate(fault=fault)
                self.assertFalse(self.children)

    def test_recheck_crtc_before_ioctl(self):
        argv = ["test", "/dev/dri/card13", "95", "--hold-pipe"]
        with (patch.object(sys, "argv", argv), patch("os.geteuid", return_value=1000),
              patch("os.fstat", return_value=Mock(st_mode=stat.S_IFIFO)),
              patch("ctypes.CDLL", return_value=self.panel_lib(99)), patch("subprocess.check_output", return_value=self.session),
              patch("os.open", return_value=99), patch("fcntl.ioctl") as ioctl,
              patch("os.read") as wait, patch("os.close") as close, self.assertRaises(SystemExit)):
            exec(self.redirect(HELPER.read_text()), {})
        self.assertEqual([x.args[1] for x in ioctl.call_args_list], [0x641e, 0x641f])
        wait.assert_not_called()
        close.assert_called_once_with(99)

    def test_wrong_device_or_stale_log(self):
        self.log += "\nopening DRM node '/dev/dri/card8'"
        self.simulate()
        self.log = self.log.splitlines()[0] + "\nselecting connector DP-8"
        for path, value in [("etc/nv-egpu-buddy/track", "nv-gpu-buddy"),
                            (self.apu + "/device/uevent", "DRIVER=radeon"),
                            ("etc/nv-egpu-buddy/gpu-vendor", "nvidia"), (self.dock + "/device/removable", "fixed"),
                            (self.ext + "/dpms", "Off"), (self.dock + "/device/uevent", "DRIVER=vfio-pci")]:
            old = (self.root / path).read_text()
            self.write(path, value)
            self.simulate()
            self.write(path, old.strip())
        self.assertFalse(self.children)

    def test_hold_rejects_other_installs_before_open(self):
        code = self.redirect(HELPER.read_text())
        argv = ["test", "/dev/dri/card13", "94", "--hold-pipe"]
        for path, value in [("etc/nv-egpu-buddy/gpu-vendor", "nvidia"),
                            ("etc/nv-egpu-buddy/track", "nv-gpu-buddy"),
                            (self.apu + "/device/uevent", "DRIVER=radeon"),
                            (self.apu + "/device/vendor", "0x8086")]:
            target = self.root / path
            original = target.read_text() if target.exists() else ""
            self.write(path, value)
            with (self.subTest(path=path, value=value), patch.object(sys, "argv", argv),
                  patch("os.geteuid", return_value=1000),
                  patch("os.fstat", return_value=Mock(st_mode=stat.S_IFIFO)),
                  patch("os.open") as opened, self.assertRaises(SystemExit) as stopped):
                exec(code, {})
            opened.assert_not_called()
            self.assertEqual(stopped.exception.code, 1)
            target.write_text(original)

    def test_drop_before_wait_and_cleanup_on_error(self):
        code = self.redirect(HELPER.read_text())
        for hold, fail in [(False, 0), (False, 2), (False, 3), (True, 0), (True, 2), (True, 3)]:
            events = []

            def ioctl(fd, op, *args):
                events.append(op)
                if len(events) == fail:
                    raise OSError("fake failure")

            argv = ["test", "/dev/dri/card13", "94"] + (["--hold-pipe"] if hold else [])
            with (patch.object(sys, "argv", argv), patch("os.geteuid", return_value=1000),
                  patch("os.fstat", return_value=Mock(st_mode=stat.S_IFIFO)),
                  patch("ctypes.CDLL", return_value=self.panel_lib(99)), patch("subprocess.check_output", return_value=self.session),
                  patch("os.open", return_value=99), patch("fcntl.ioctl", side_effect=ioctl),
                  patch("os.read", side_effect=lambda *_: events.append("wait")),
                  patch("os.close", side_effect=lambda *_: events.append("close")),
                  contextlib.redirect_stdout(io.StringIO()),
                  self.assertRaises(OSError) if fail and (hold or fail != 3) else contextlib.nullcontext()):
                exec(code, {})
            self.assertEqual(events[0], 0x641e)
            self.assertEqual(events[2:], [0x641f] + (["wait"] if hold and not fail else []) + ["close"])


if __name__ == "__main__":
    unittest.main()
