#!/usr/bin/env python3
# Disable a DRM CRTC with the legacy SETCRTC ioctl (fb_id=0, no connectors) as DRM master.
# Usage: egpu-crtc-off.py /dev/dri/card1 <crtc_id>|all|list   (all = every CRTC of that card; list = print them)
import ctypes, fcntl, os, sys, struct
from collections import namedtuple
from contextlib import contextmanager

DrmPair = namedtuple("DrmPair", "panel host dock host_driver dock_driver")


def drm_driver(card):
    device = card / "device"
    vendor = (device / "vendor").read_text().strip()
    drivers = [line.removeprefix("DRIVER=") for line in (device / "uevent").read_text().splitlines()
               if line.startswith("DRIVER=")]
    if len(drivers) != 1:
        return
    driver = drivers[0]
    if (vendor, driver) in {("0x1002", "amdgpu"), ("0x8086", "i915"), ("0x8086", "xe")}:
        return driver


def drm_pair():
    import re
    from pathlib import Path
    drm = Path("/sys/class/drm")
    try:
        panels = list(drm.glob("card*-eDP-*"))
        if (len(panels) != 1 or not re.fullmatch(r"card[0-9]+-eDP-[0-9]+", panels[0].name)
                or (panels[0]/"status").read_text().strip() != "connected"):
            return
        host = drm / panels[0].name.split("-")[0]
        docks = []
        for card in drm.glob("card*"):
            if not re.fullmatch(r"card[0-9]+", card.name):
                continue
            flag = card/"device/removable"
            if flag.exists() and flag.read_text().strip() == "removable":
                docks.append(card)
        if len(docks) != 1 or docks[0] == host:
            return
        dock = docks[0]
        host_driver, dock_driver = drm_driver(host), drm_driver(dock)
        if host_driver and dock_driver:
            return DrmPair(panels[0], host, dock, host_driver, dock_driver)
    except OSError:
        return


def enabled_pair():
    if not generic_install():
        return
    pair = drm_pair()
    # Intel stays on the existing path until hardware validation.
    if pair and pair.host_driver == pair.dock_driver == "amdgpu":
        return pair


def generic_install():
    from pathlib import Path
    try:
        config = Path("/etc/nv-egpu-buddy")
        return ((config / "gpu-vendor").read_text().strip() == "amd"
                and (not (config / "track").exists()
                     or (config / "track").read_text().strip() != "nv-gpu-buddy"))
    except OSError:
        return False

class Enum(ctypes.Structure):
    _fields_ = [("value", ctypes.c_uint64), ("name", ctypes.c_char * 32)]

class Property(ctypes.Structure):
    _fields_ = [("id", ctypes.c_uint32), ("flags", ctypes.c_uint32), ("name", ctypes.c_char * 32),
                ("value_count", ctypes.c_int), ("values", ctypes.POINTER(ctypes.c_uint64)),
                ("count", ctypes.c_int), ("enums", ctypes.POINTER(Enum))]

# Public libdrm structure prefixes, through the last field used.
class Connector(ctypes.Structure):
    _fields_ = [("id", ctypes.c_uint32), ("encoder", ctypes.c_uint32), ("kind", ctypes.c_uint32), ("number", ctypes.c_uint32),
                ("connection", ctypes.c_int), ("width", ctypes.c_uint32), ("height", ctypes.c_uint32),
                ("subpixel", ctypes.c_int), ("mode_count", ctypes.c_int), ("modes", ctypes.c_void_p),
                ("count", ctypes.c_int), ("props", ctypes.POINTER(ctypes.c_uint32)), ("values", ctypes.POINTER(ctypes.c_uint64))]

@contextmanager
def drm_resource(fd, get, free, kind, *args):
    get.argtypes, get.restype = [ctypes.c_int] + [ctypes.c_uint32]*len(args), ctypes.POINTER(kind)
    free.argtypes, free.restype = [ctypes.POINTER(kind)], None
    obj = get(fd, *args)
    if not obj:
        raise ValueError
    try:
        yield obj.contents
    finally:
        free(obj)

def encoder_crtc(lib, fd, encoder):
    u32, count = ctypes.c_uint32, ctypes.c_int
    ids = ctypes.POINTER(u32)

    class Resources(ctypes.Structure):
        _fields_ = [("count_fbs", count), ("fbs", ids), ("count_crtcs", count), ("crtcs", ids),
                    ("count_connectors", count), ("connectors", ids),
                    ("count_encoders", count), ("encoders", ids)]

    class Encoder(ctypes.Structure):
        _fields_ = [("id", u32), ("kind", u32), ("crtc", u32)]

    routes = {}
    with drm_resource(fd, lib.drmModeGetResources, lib.drmModeFreeResources, Resources) as res:
        for i in range(res.count_encoders):
            eid = res.encoders[i]
            with drm_resource(fd, lib.drmModeGetEncoder, lib.drmModeFreeEncoder, Encoder, eid) as enc:
                if enc.id != eid or eid in routes:
                    return
                routes[eid] = enc.crtc
        cid = routes.get(encoder)
        if cid and list(routes.values()).count(cid) == 1 and cid in res.crtcs[:res.count_crtcs]:
            return cid


def panel_crtc(lib, fd, conn, port):
    try:
        with drm_resource(fd, lib.drmModeGetConnectorCurrent, lib.drmModeFreeConnector,
                          Connector, conn) as c:
            if (c.id != conn or c.kind != 14 or f"eDP-{c.number}" != port
                    or c.connection != 1 or not c.encoder):
                return
            encoder = c.encoder
        return encoder_crtc(lib, fd, encoder)
    except ValueError:
        return


def amd_pq_properties(lib, fd, conn):
    """Read the retained frame on the same atomic DRM fd used for the commit."""
    u32, u64, ptr = ctypes.c_uint32, ctypes.c_uint64, ctypes.POINTER
    connector, crtc, plane = 0xc0c0c0c0, 0xcccccccc, 0xeeeeeeee

    class Properties(ctypes.Structure):
        _fields_ = [("count", u32), ("ids", ptr(u32)), ("values", ptr(u64))]

    class Blob(ctypes.Structure):
        _fields_ = [("id", u32), ("length", u32), ("data", ctypes.c_void_p)]

    class Planes(ctypes.Structure):
        _fields_ = [("count", u32), ("ids", ptr(u32))]

    class Crtc(ctypes.Structure):
        _fields_ = [("id", u32), ("fb", u32)]

    def properties(obj, kind):
        result = {}
        with drm_resource(fd, lib.drmModeObjectGetProperties, lib.drmModeFreeObjectProperties,
                          Properties, obj, kind) as items:
            for i in range(items.count):
                pid = items.ids[i]
                with drm_resource(fd, lib.drmModeGetProperty, lib.drmModeFreeProperty, Property, pid) as prop:
                    if not pid or prop.id != pid or prop.name in result:
                        raise ValueError
                    result[prop.name] = (pid, items.values[i], prop.flags)
        return result

    def blob(prop, size):
        _, bid, flags = prop
        if not flags & 16 or not 0 < bid <= 0xffffffff:
            raise ValueError
        with drm_resource(fd, lib.drmModeGetPropertyBlob, lib.drmModeFreePropertyBlob, Blob, bid) as data:
            if data.id != bid or data.length != size or not data.data:
                raise ValueError
            return ctypes.string_at(data.data, 5)

    try:
        output = properties(conn, connector)
        cid = output[b"CRTC_ID"][1]
        if not 0 < cid <= 0xffffffff or output[b"Colorspace"][1] != 9:
            return []
        if blob(output[b"HDR_OUTPUT_METADATA"], 32) != bytes((0, 0, 0, 0, 2)):
            return []
        with drm_resource(fd, lib.drmModeGetCrtc, lib.drmModeFreeCrtc, Crtc, cid) as current:
            fb = current.fb
            if current.id != cid or not fb:
                return []
        gamma = properties(cid, crtc)[b"AMD_CRTC_REGAMMA_TF"]
        if gamma[1] != 10:
            return []
        active = []
        with drm_resource(fd, lib.drmModeGetPlaneResources, lib.drmModeFreePlaneResources, Planes) as planes:
            for i in range(planes.count):
                pid = planes.ids[i]
                props = properties(pid, plane)
                if props[b"CRTC_ID"][1] == cid and props[b"FB_ID"][1]:
                    active.append((pid, props))
        (pid, props), = active
        if props[b"type"][1] != 1 or props[b"FB_ID"][1] != fb:
            return []
        changes = [(cid, gamma[0])]
        for name, value in ((b"AMD_PLANE_DEGAMMA_TF", 1), (b"AMD_PLANE_SHAPER_TF", 8),
                            (b"AMD_PLANE_BLEND_TF", 3)):
            if props[name][1] != value:
                return []
            changes.append((pid, props[name][0]))
        for name, size in ((b"AMD_PLANE_SHAPER_LUT", 32768), (b"AMD_PLANE_LUT3D", 39304)):
            blob(props[name], size)
            changes.append((pid, props[name][0]))
        return changes
    except (ValueError, KeyError):
        return []


def amd_clear_pq(lib, fd, conn, still_safe):
    ptr, u32 = ctypes.c_void_p, ctypes.c_uint32
    lib.drmModeAtomicAlloc.restype = ptr
    lib.drmModeAtomicFree.argtypes = [ptr]
    lib.drmModeAtomicFree.restype = None
    lib.drmModeAtomicAddProperty.argtypes = [ptr, u32, u32, ctypes.c_uint64]
    lib.drmModeAtomicCommit.argtypes = [ctypes.c_int, ptr, u32, ptr]
    lib.drmSetClientCap.argtypes = [ctypes.c_int, ctypes.c_uint64, ctypes.c_uint64]
    atomic, test_only = 3, 0x0100  # DRM_CLIENT_CAP_ATOMIC, DRM_MODE_ATOMIC_TEST_ONLY
    if lib.drmIsMaster(fd) != 1 or lib.drmSetClientCap(fd, atomic, 1):
        return False
    try:
        changes = amd_pq_properties(lib, fd, conn)
        if not changes or not still_safe():
            return None
        req = lib.drmModeAtomicAlloc()
        if not req:
            return False
        try:
            for obj, pid in changes:
                if lib.drmModeAtomicAddProperty(req, obj, pid, 0) < 0:
                    return False
            if lib.drmModeAtomicCommit(fd, req, test_only, None):
                return False
            return still_safe() and lib.drmModeAtomicCommit(fd, req, 0, None) == 0
        finally:
            lib.drmModeAtomicFree(req)
    finally:
        lib.drmSetClientCap(fd, atomic, 0)  # restore legacy DPMS on this file descriptor


def clear_retained_color(driver, lib, fd, conn, output, still_safe):
    if driver != "amdgpu":
        return
    import subprocess
    try:
        cleared = amd_clear_pq(lib, fd, conn, still_safe)
        if cleared is not None:
            print("Buddy DP: AMD PQ reset", output, cleared, flush=True)
        else:
            print("Buddy DP: AMD PQ reset skipped (state mismatch)", flush=True)
    except (OSError, subprocess.SubprocessError, AttributeError) as error:
        print("Buddy DP: AMD PQ reset skipped", error, flush=True)


def dock_dpms_property(lib, fd, conn, port):
    """Read DPMS on the exact dock fd. SteamOS modetest can select the APU instead."""
    u32, integer = ctypes.c_uint32, ctypes.c_int
    ptr = ctypes.POINTER

    for get, free, kind in ((lib.drmModeGetConnectorCurrent, lib.drmModeFreeConnector, Connector),
                            (lib.drmModeGetProperty, lib.drmModeFreeProperty, Property)):
        get.argtypes, get.restype = [integer, u32], ptr(kind)
        free.argtypes, free.restype = [ptr(kind)], None

    connector = lib.drmModeGetConnectorCurrent(fd, conn)
    if not connector:
        return
    try:
        c = connector.contents
        # DRM_MODE_CONNECTOR_DisplayPort = 10, DRM_MODE_CONNECTED = 1.
        if (c.id != conn or c.kind != 10 or f"DP-{c.number}" != port or c.connection != 1
                or not c.props or not c.values):
            return
        found = None
        for i in range(c.count):
            prop = lib.drmModeGetProperty(fd, c.props[i])
            if not prop:
                return
            try:
                p = prop.contents
                if p.name != b"DPMS":
                    continue
                if (found is not None or p.id != c.props[i] or c.values[i] != 0
                        or not p.flags & 8 or p.count != 4 or not p.enums):
                    return
                if {e.value: e.name for e in p.enums[:4]} != {
                        0: b"On", 1: b"Standby", 2: b"Suspend", 3: b"Off"}:
                    return
                found = p.id
            finally:
                lib.drmModeFreeProperty(prop)
        return found
    finally:
        lib.drmModeFreeConnector(connector)


def game_session():
    import subprocess
    from pathlib import Path
    try:
        # A transient user service may not inherit the compositor's session ID.
        sid = os.environ.get("XDG_SESSION_ID") or "auto"
        info = subprocess.check_output(
            ["/usr/bin/loginctl", "show-session", sid, "-p", "Id", "-p", "User", "-p", "Type", "-p", "VTNr"],
            text=True, timeout=2, stderr=subprocess.DEVNULL)
        session = dict(line.split("=", 1) for line in info.splitlines())
        vt = int(session["VTNr"])
        if (vt <= 0 or session["Type"] not in ("wayland", "x11")
                or session["User"] != str(os.geteuid()) or not session["Id"]):
            return
        sid = session["Id"]
        is_active = ctypes.CDLL("libsystemd.so.0").sd_session_is_active
        is_active.argtypes = [ctypes.c_char_p]
    except (OSError, AttributeError, KeyError, ValueError, subprocess.SubprocessError):
        return

    def foreground():
        try:
            return (Path("/sys/class/tty/tty0/active").read_text().strip() == f"tty{vt}"
                    and is_active(sid.encode()) > 0)
        except OSError:
            return False

    os.environ["XDG_SESSION_ID"] = sid
    return foreground


def drm_external_session(drm, pair, invocation, read, cmd, active, running):
    """Blank one retained DP frame only while this Gamescope owns the panel."""
    import re, select, signal, subprocess, time
    from pathlib import Path
    panel, dock = pair.panel, pair.dock
    name = panel.name.split("-", 1)[1]
    pick = Path("/var/lib/nvegpu/game-screen")
    pending = Path("/run/nvegpu/gm-detach-pending")
    if read(pick) != name or not hasattr(os, "pidfd_open") or pending.exists():
        return
    def sleep_time():
        # CLOCK_BOOTTIME includes suspend even when both screens wake between polls.
        return time.clock_gettime(time.CLOCK_BOOTTIME) - time.monotonic()
    def connected():
        return [p.parent for p in drm.glob(dock.name+"-*/status") if read(p) == "connected"]
    outputs = connected()
    if len(outputs) != 1:
        return
    ext = outputs[0]
    port = ext.name.split("-", 1)[1]
    conn = read(ext/"connector_id")
    if not re.fullmatch(r"DP-[0-9]+", port) or not conn.isdigit() or not active(ext):
        return
    node = "/dev/dri/" + dock.name
    bdf = (dock/"device").resolve().name
    for _ in range(40):
        if not active(ext):
            return
        time.sleep(.5)
        try:
            pid = cmd("/usr/bin/pgrep", "-u", str(os.getuid()), "-x", "gamescope(-wl)?").strip()
            if not pid.isdigit() or not active(panel):
                continue
            log = cmd("/usr/bin/journalctl", "--user", "-b", "_PID="+pid,
                      "_SYSTEMD_INVOCATION_ID="+invocation, "-o", "cat", "--no-pager",
                      "-g", "selecting physical device|opening DRM node|selecting connector|Session paused|Session resumed")
            if log.rfind("Session paused") > log.rfind("Session resumed") or "selecting connector" not in log:
                continue
            gpu = panel.name.split("-")[0]
            route = log[log.rfind("selecting physical device"):]
            if (route.startswith("selecting physical device ")
                    and route.rsplit("opening DRM node ", 1)[-1].startswith("'/dev/dri/"+gpu+"'")
                    and route.rsplit("selecting connector ", 1)[-1].split()[0] == name
                    and 0 < route.rfind("opening DRM node") < route.rfind("selecting connector")):
                break
            return
        except subprocess.CalledProcessError:
            continue
    else:
        return
    lib = ctypes.CDLL("libdrm.so.2")
    setprop = lib.drmModeConnectorSetProperty
    setprop.argtypes = [ctypes.c_int, ctypes.c_uint32, ctypes.c_uint32, ctypes.c_uint64]
    handle = os.pidfd_open(int(pid))
    watch = select.poll()
    watch.register(handle, select.POLLIN)
    stopped = False
    def stop(*args):
        nonlocal stopped
        stopped = True
    signal.signal(signal.SIGTERM, stop)
    try:
        fd = os.open(node, os.O_RDWR | os.O_CLOEXEC)
        try:
            prop_id = dock_dpms_property(lib, fd, int(conn), port)
            if not prop_id:
                return
            if (lib.drmIsMaster(fd) != 1 or stopped or not active(panel) or not active(ext)
                    or enabled_pair() != pair or connected() != [ext] or read(ext/"connector_id") != conn
                    or read(pick) != name or pending.exists() or watch.poll(0)):
                return
            before = sleep_time()
            if setprop(fd, int(conn), prop_id, 3) != 0:
                return
            try:
                print("Buddy DP: off", ext.name, flush=True)
                def still_safe():
                    return (not stopped and not watch.poll(0) and active(panel)
                            and enabled_pair() == pair and (dock/"device").resolve().name == bdf
                            and not pending.exists() and read(pick) == name and connected() == [ext]
                            and read(ext/"connector_id") == conn and read(ext/"dpms") == "Off")
                clear_retained_color(pair.dock_driver, lib, fd, int(conn), ext.name, still_safe)
                recheck = False
                while not stopped and not watch.poll(400):
                    if pending.exists() or read(ext/"status") != "connected" or read(pick) != name:
                        break
                    if not active(panel):
                        recheck = True
                        break
                    now = sleep_time()
                    dpms = read(ext/"dpms")
                    if dpms != "Off":
                        recheck = dpms == "On" and now - before > .5
                        break
                    before = now
            finally:
                if read(ext/"status") == "connected" and read(ext/"connector_id") == conn:
                    rc = setprop(fd, int(conn), prop_id, 0)
                    print("Buddy DP: restore", ext.name, rc, flush=True)
        finally:
            os.close(fd)
        while recheck and running() and not stopped and not watch.poll(400):
            if (pending.exists() or read(pick) != name or read(ext/"status") != "connected"
                    or read(ext/"connector_id") != conn or (dock/"device").resolve().name != bdf):
                return
            if active(panel) and active(ext):
                return True
    finally:
        os.close(handle)

def drm_panel_session():
    import re, subprocess, time
    from pathlib import Path
    if os.geteuid() == 0:
        raise SystemExit("Run in the unprivileged Gamescope session")
    invocation = os.environ.get("INVOCATION_ID", "")
    if sys.argv[1:] == ["--amd-external"]:
        # A transient service gets its own INVOCATION_ID. Match the compositor.
        source = os.environ.get("EGPU_GAMESCOPE_INVOCATION", "")
        if not re.fullmatch("[a-f0-9]{32}", invocation) or source == invocation:
            return
        invocation = source
    if not re.fullmatch("[a-f0-9]{32}", invocation):
        return
    if not os.environ.get("XDG_RUNTIME_DIR"):
        return
    parent = os.getppid()
    marker = Path(os.environ["XDG_RUNTIME_DIR"]) / "egpu-detach-mode"
    drm = Path("/sys/class/drm")
    def read(path):
        try:
            return path.read_text().strip()
        except OSError:
            return ""
    def cmd(*args):
        return subprocess.check_output(args, text=True, timeout=3, stderr=subprocess.DEVNULL)
    def running():
        return (parent > 1 and os.getppid() == parent and not marker.exists()
                and not Path("/run/egpu-touchpad-picture").exists())
    def active(ext):
        return (running() and foreground() and read(ext/"status") == "connected"
                and read(ext/"enabled") == "enabled" and read(ext/"dpms") == "On")
    pair = enabled_pair()
    if not pair:
        return
    foreground = game_session()
    if not foreground:
        return
    panel, dock, apu = pair.panel, pair.dock, pair.host
    if sys.argv[1:] == ["--amd-external"]:
        try:
            while drm_external_session(drm, pair, invocation, read, cmd, active, running):
                pass
        except (OSError, subprocess.SubprocessError, IndexError) as error:
            print("Buddy DP: skipped", error, flush=True)
        return
    try:
        lib = ctypes.CDLL("libdrm.so.2")
    except OSError:
        return
    def disabled():
        return read(panel/"dpms") == "Off" and read(panel/"enabled") == "disabled"
    bdf = (apu/"device").resolve().name
    # Prefer the actual connector selected by this Gamescope invocation.
    retries = 40
    while retries > 0:
        if not running():
            return
        time.sleep(.5)
        if not foreground():
            continue
        retries -= 1
        try:
            lines = cmd("/usr/bin/journalctl","--user","-b","_SYSTEMD_INVOCATION_ID="+invocation,
                        "-o","cat","--no-pager","-g","opening DRM node|selecting connector|Session paused|Session resumed")
            if lines.rfind("Session paused") > lines.rfind("Session resumed"):
                continue
            # Never combine a newly opened DRM node with a previous connector.
            lines = lines[lines.rfind("opening DRM node"):]
            gpu = re.findall(r"opening DRM node '/dev/dri/(card[0-9]+)'", lines)[-1]
            port = re.findall(r"selecting connector (\S+)", lines)[-1]
            if not re.fullmatch(r"(DP|HDMI-A)-[0-9]+", port):
                continue
            if gpu != dock.name or enabled_pair() != pair:
                return
            ext = drm/(gpu+"-"+port)
            if not active(ext) or read(panel/"dpms") != "On":
                continue
            conn = read(panel/"connector_id")
            if not conn.isdigit():
                continue
            fd = os.open("/dev/dri/"+apu.name, os.O_RDONLY | os.O_CLOEXEC)
            try:
                cid = panel_crtc(lib, fd, int(conn), panel.name.split("-", 1)[1])
            finally:
                os.close(fd)
            if not cid:
                continue
            if not foreground():
                continue
            if not active(ext) or enabled_pair() != pair or (apu/"device").resolve().name != bdf:
                return
            if read(panel/"connector_id") != conn or read(panel/"dpms") != "On":
                continue
            # Pipe EOF also releases the fd if the session monitor is killed.
            with subprocess.Popen(["/usr/bin/python3","-I","-u",__file__,
                                    "/dev/dri/"+apu.name,str(cid),"--hold-pipe"],
                                   stdin=subprocess.PIPE) as child:
                try:
                    for _ in range(20):
                        if child.poll() is not None or not active(ext):
                            break
                        if disabled():
                            print("Buddy panel: held",panel.name,"Off on",ext.name,flush=True)
                            held_since = time.monotonic()
                            while child.poll() is None and active(ext) and disabled():
                                time.sleep(.4)
                            if time.monotonic()-held_since >= 2:
                                retries = 40
                            break
                        time.sleep(.1)
                finally:
                    child.stdin.close()
                    print("Buddy panel: release",panel.name,flush=True)
            # A sleeping monitor can temporarily drop DPMS while Gamescope survives.
            # Release the fd immediately, then wait without touching either GPU.
            while running() and not active(ext):
                if not ext.exists() or read(ext/"status") != "connected":
                    return
                time.sleep(.5)
            if not running():
                return
        except (IndexError, subprocess.SubprocessError, OSError):
            continue
    print("Buddy panel: no further attempts",flush=True)

if sys.argv[1:2] == ["--amd-pair"]:
    pair = enabled_pair()
    if not pair or len(sys.argv) != 4:
        sys.exit(1)
    sys.exit(0 if sys.argv[2:] in (["host", pair.host.name], ["dock", pair.dock.name]) else 1)

if sys.argv[1:] in (["--amd-session"], ["--amd-external"]):
    drm_panel_session()
    sys.exit(0)

dev, crtc = sys.argv[1], sys.argv[2]
hold = sys.argv[3:] == ["--hold-pipe"]
if hold:
    import re, stat
    from pathlib import Path
    if (os.geteuid() == 0 or not crtc.isdigit() or not stat.S_ISFIFO(os.fstat(0).st_mode)
            or not re.fullmatch(r"/dev/dri/card[0-9]+", dev)):
        sys.exit(1)
    pair = enabled_pair()
    if not pair or pair.host.name != Path(dev).name:
        sys.exit(1)
    foreground = game_session()
    if not foreground or not foreground():
        sys.exit(1)
class drm_mode_modeinfo(ctypes.Structure):
    _fields_=[("clock",ctypes.c_uint32),("hdisplay",ctypes.c_uint16),("hsync_start",ctypes.c_uint16),("hsync_end",ctypes.c_uint16),("htotal",ctypes.c_uint16),("hskew",ctypes.c_uint16),
              ("vdisplay",ctypes.c_uint16),("vsync_start",ctypes.c_uint16),("vsync_end",ctypes.c_uint16),("vtotal",ctypes.c_uint16),("vscan",ctypes.c_uint16),
              ("vrefresh",ctypes.c_uint32),("flags",ctypes.c_uint32),("type",ctypes.c_uint32),("name",ctypes.c_char*32)]
class drm_mode_crtc(ctypes.Structure):
    _fields_=[("set_connectors_ptr",ctypes.c_uint64),("count_connectors",ctypes.c_uint32),("crtc_id",ctypes.c_uint32),("fb_id",ctypes.c_uint32),
              ("x",ctypes.c_uint32),("y",ctypes.c_uint32),("gamma_size",ctypes.c_uint32),("mode_valid",ctypes.c_uint32),("mode",drm_mode_modeinfo)]
def IOWR(t,nr,size): return (3<<30)|(size<<16)|(ord(t)<<8)|nr
DRM_IOCTL_SET_MASTER=0x641e; DRM_IOCTL_DROP_MASTER=0x641f
DRM_IOCTL_MODE_SETCRTC=IOWR('d',0xA2,ctypes.sizeof(drm_mode_crtc))
class drm_mode_card_res(ctypes.Structure):
    _fields_=[(n,ctypes.c_uint64) for n in ("fb_id_ptr","crtc_id_ptr","connector_id_ptr","encoder_id_ptr")]+[(n,ctypes.c_uint32) for n in ("count_fbs","count_crtcs","count_connectors","count_encoders","min_width","max_width","min_height","max_height")]
def crtcs(fd):
    r=drm_mode_card_res(); g=IOWR('d',0xA0,ctypes.sizeof(r)); fcntl.ioctl(fd,g,r)
    ids=(ctypes.c_uint32*r.count_crtcs)(); n=r.count_crtcs
    r=drm_mode_card_res(); r.crtc_id_ptr=ctypes.addressof(ids); r.count_crtcs=n; fcntl.ioctl(fd,g,r)
    return list(ids)
fd=os.open(dev, os.O_RDWR|os.O_CLOEXEC)
if crtc=="list": print(*crtcs(fd)); os.close(fd); sys.exit(0)
try:
    fcntl.ioctl(fd, DRM_IOCTL_SET_MASTER)
    if hold:
        # Recheck after acquiring DRM master in case routing changed during spawn.
        panel = pair.panel
        conn = int((panel/"connector_id").read_text())
        if (panel_crtc(ctypes.CDLL("libdrm.so.2"), fd, conn, panel.name.split("-", 1)[1]) != int(crtc)
                or not foreground()):
            sys.exit(1)
    for cid in (crtcs(fd) if crtc=="all" else [int(crtc)]):
        c=drm_mode_crtc(); c.crtc_id=cid; c.fb_id=0; c.count_connectors=0; c.mode_valid=0
        fcntl.ioctl(fd, DRM_IOCTL_MODE_SETCRTC, c)
        print("crtc", cid, "disabled")
finally:
    if hold:
        try:
            fcntl.ioctl(fd, DRM_IOCTL_DROP_MASTER)
            if sys.exc_info()[0] is None:
                print("Buddy panel: DROP_MASTER succeeded, waiting for pipe EOF", flush=True)
                os.read(0, 1)
        finally:
            os.close(fd)
    else:
        try: fcntl.ioctl(fd, DRM_IOCTL_DROP_MASTER)
        except Exception: pass
        os.close(fd)
