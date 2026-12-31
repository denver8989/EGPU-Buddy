#!/usr/bin/env python3
"""EGPU Buddy desktop app backend: serves the page and a small JSON API over the shipped helpers.
No LACT, no other project. Runs as the user; privileged steps go through sudo -n (sudoers rule shipped)."""
import glob, os, re, json, subprocess, http.server, time
HERE = os.path.dirname(os.path.abspath(__file__)); PORT = 8772
UID = os.getuid(); RUN = f"/run/user/{UID}/nv-egpu-buddy"
PRIV = "/usr/local/sbin/nv-egpu-buddy-privileged"
UI_DETACH = os.path.expanduser("~/.local/bin/egpu-safe-detach-ui")

def sh(cmd, t=6):
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=t); return r.returncode, r.stdout.strip(), r.stderr.strip()
    except Exception as e:
        return 1, "", str(e)
def read(p):
    try: return open(p).read().strip()
    except OSError: return ""
def jread(p):
    try: return json.load(open(p))
    except Exception: return None

FIELDS = ("name,driver_version,temperature.gpu,power.draw,power.limit,power.min_limit,power.max_limit,clocks.gr,clocks.mem,"
          "memory.used,memory.total,utilization.gpu,pcie.link.gen.current,pcie.link.width.current,fan.speed,pstate,clocks.max.graphics")
# ASUS XG Mobile only: its laptop GPU reports power.limit as [N/A]; the cap it really runs at is enforced.power.limit
XG_FIELDS = ",enforced.power.limit,power.default_limit"
def sysfs_gpu(bdf):
    """Mesa-driver (AMD) telemetry under the nvidia-smi key names, so the page is shared. Experimental."""
    import glob
    dev = f"/sys/bus/pci/devices/{bdf}"; hw = (glob.glob(dev + "/hwmon/hwmon*") or [""])[0]
    def num(path, div):
        v = read(path); return f"{int(v) / div:.0f}" if v.lstrip("-").isdigit() else ""
    _, name, _ = sh(["lspci", "-D", "-s", bdf])
    g = {"name": name.split(": ", 1)[-1] if name else bdf, "driver_version": os.path.basename(os.path.realpath(dev + "/driver")),
         "temperature.gpu": num(hw + "/temp1_input", 1000), "power.draw": num(hw + "/power1_average", 1e6) or num(hw + "/power1_input", 1e6),
         "power.limit": num(hw + "/power1_cap", 1e6), "power.min_limit": num(hw + "/power1_cap_min", 1e6), "power.max_limit": num(hw + "/power1_cap_max", 1e6),
         "clocks.gr": num(hw + "/freq1_input", 1e6), "clocks.mem": num(hw + "/freq2_input", 1e6),
         "memory.used": num(dev + "/mem_info_vram_used", 1 << 20), "memory.total": num(dev + "/mem_info_vram_total", 1 << 20),
         "utilization.gpu": read(dev + "/gpu_busy_percent"), "fan.speed": num(hw + "/pwm1", 2.55)}
    return {k: v for k, v in g.items() if v}

def clock_limit(bdf):
    """The GPU clock limit set-gpu-graphics-clock applied (MHz), or 0. NVIDIA cannot read a clock lock back, so the helper
    keeps it in /run/nvegpu/clock-limit with the PCI device's birth (monotonic seconds): a GPU added again is a new device,
    born later, and has lost the lock."""
    try:
        b, m, born = open("/run/nvegpu/clock-limit").read().split()[:3]
        pm = f"/sys/bus/pci/devices/{bdf}/power/runtime_"
        age = (int(open(pm + "active_time").read()) + int(open(pm + "suspended_time").read())) / 1000
        return int(m) if b == bdf and abs(time.monotonic() - age - float(born)) < 5 else 0
    except (OSError, ValueError):
        return 0

def xgm_state():
    """ASUS XG Mobile: the settings egpu-xgm saved (fan mode and curve, lights, offsets, power target) and its power target loop's last
    reading ("live", only while it runs: written every second)."""
    s = jread("/var/lib/nvegpu/xgm.json") or {}; live = jread("/run/nvegpu/xgm-powercap.json") or {}
    return dict(s, fan=s.get("fan", "auto"), live=live if time.time() - (live.get("t") or 0) < 5 else {})

# the screen picker is for the NVIDIA reference path (SteamOS / CachyOS); Bazzite and the ROG Ally / XG Mobile route their
# desktops their own way and do not get it (looked up once: os-release and the device do not change while the app runs)
_REF = [None]
def ref_path():
    if _REF[0] is None:
        bz = "bazzite" in read("/etc/os-release").lower()
        ally = sh(["/usr/local/sbin/egpu-detect", "--device"])[1] == "rog-ally" or os.path.exists("/var/lib/nvegpu/xg-mobile-seen")
        _REF[0] = not bz and not ally
    return _REF[0]

_ALLY = [None]
def is_ally():
    """ROG Ally / ASUS XG Mobile (the CLAUDE.md gate), looked up once."""
    if _ALLY[0] is None:
        _ALLY[0] = sh(["/usr/local/sbin/egpu-detect", "--device"])[1] == "rog-ally" or os.path.exists("/var/lib/nvegpu/xg-mobile-seen")
    return _ALLY[0]

_DOCK = [None, ""]   # [bdf it was looked up for, label]: egpu-detect is a script, not run on every poll

# ---- look (new / classic), handheld picture ----
LOOK_FILE = os.path.expanduser("~/.config/nv-egpu-buddy/look")
def look():
    """The picked look wins. Unpicked: the new look on the NVIDIA reference path (SteamOS / CachyOS handhelds) only;
    Bazzite, ROG Ally / XG Mobile, AMD / Intel and NV GPU Buddy keep the classic look until someone picks the new one."""
    v = read(LOOK_FILE)
    if v in ("classic", "new"): return v
    other = (not ref_path()) or read("/etc/nv-egpu-buddy/track") == "nv-gpu-buddy" or read("/etc/nv-egpu-buddy/gpu-vendor") == "amd"
    return "classic" if other else "new"

# DMI "vendor product family" -> handhelds/<file>.svg (the same table as the Game Mode plugin, same pictures)
HANDHELD_ART = [
    (r"Legion Go S", "lenovo-legion-go-s", "Lenovo Legion Go S"), (r"Legion Go (2|8A.P2)", "lenovo-legion-go-2", "Lenovo Legion Go 2"), (r"Legion Go", "lenovo-legion-go", "Lenovo Legion Go"),
    (r"RC73|Xbox Ally", "asus-rog-xbox-ally", "ROG Xbox Ally"), (r"RC71|RC72|ROG Ally", "asus-rog-ally", "ASUS ROG Ally"),
    (r"Claw A8", "msi-claw-a8", "MSI Claw A8"), (r"Claw", "msi-claw", "MSI Claw"),
    (r"AYANEO.*SLIDE", "ayaneo-slide", "AYANEO Slide"), (r"AYANEO.*KUN", "ayaneo-kun", "AYANEO KUN"), (r"AYANEO.*NEXT", "ayaneo-next", "AYANEO NEXT"),
    (r"AYANEO.*AIR", "ayaneo-air", "AYANEO AIR"), (r"AYANEO 3\b", "ayaneo-3", "AYANEO 3"), (r"AYANEO 2", "ayaneo-2", "AYANEO 2"), (r"AYA ?NEO.*(NEO|FOUNDER|2021)", "ayaneo-neo", "AYANEO"),
    (r"Loki", "ayn-loki", "AYN Loki"), (r"G1618-03", "gpd-win-3", "GPD WIN 3"), (r"G1618-04", "gpd-win-4", "GPD WIN 4"), (r"G1617", "gpd-win-mini", "GPD WIN Mini"), (r"G1619", "gpd-win-max-2", "GPD WIN Max 2"),
    (r"ONEXPLAYER F1", "onexplayer-f1", "ONEXPLAYER F1"), (r"ONEXPLAYER G1", "onexplayer-g1", "ONEXPLAYER G1"), (r"ONEXPLAYER X1", "onexplayer-x1", "ONEXPLAYER X1"), (r"ONEXPLAYER 2", "onexplayer-2", "ONEXPLAYER 2"),
    (r"AOKZOE A1", "aokzoe-a1", "AOKZOE A1"), (r"Win600", "anbernic-win600", "Anbernic Win600"), (r"ZOTAC.*ZONE", "zotac-zone", "ZOTAC ZONE"),
    (r"Pocket Go", "tecno-pocket-go", "TECNO Pocket Go"), (r"Zeenix", "tectoy-zeenix", "Tectoy Zeenix"),
]

def handheld_art():
    """(name, svg path) of this handheld's outline, or ("", "") when none is known."""
    dmi = " ".join(read(f"/sys/class/dmi/id/{k}") for k in ("sys_vendor", "product_name", "product_family"))
    name, title = next(((f, t) for rx, f, t in HANDHELD_ART if re.search(rx, dmi, re.I)), ("", ""))
    for d in (os.path.join(os.path.dirname(os.path.abspath(__file__)), "handhelds"), os.path.join(os.path.expanduser("~"), "homebrew/plugins/EGPU-Buddy/handhelds")):
        if name and os.path.exists(f"{d}/{name}.svg"): return title, f"{d}/{name}.svg"
    return "", ""

def handheld_svg():
    """The outline in the app's line colour, sized by the window (the plugin recolours the same files)."""
    _, path = handheld_art()
    if not path: return b""
    svg = open(path, errors="ignore").read(); svg = svg[svg.index("<svg"):]
    svg = re.sub(r"((?:stroke|fill)\s*[=:]\s*\"?)#[0-9a-fA-F]{3,8}", r"\g<1>#c9c5ea", svg)
    svg = re.sub(r'<svg\b([^>]*?)\s(?:width|height)="[^"]*"', r"<svg\1", svg, count=2)
    svg = re.sub(r'stroke-width="[^"]*"', 'stroke-width="1.15"', svg)   # the file's 0.2-unit strokes drew ~0.3 px lines: faint and broken
    return svg.encode()

# ---- Extras: the Game Mode plugin's own settings file, so the app and the plugin always agree ----
PLUGIN_SETTINGS = os.path.expanduser("~/.config/egpu-buddy/plugin.json")
SCREEN_NET = "/var/lib/nvegpu/screen-net.json"
STEAM_FIX = os.path.expanduser("~/.local/bin/egpu-steam-ui-fix")
def plugin_settings():
    try: return json.load(open(PLUGIN_SETTINGS))
    except Exception: return {}
def save_plugin_settings(d):
    os.makedirs(os.path.dirname(PLUGIN_SETTINGS), exist_ok=True); json.dump(d, open(PLUGIN_SETTINGS, "w"))
# XR glasses identify themselves by the display name in their EDID: brands only, as the plugin (main.py XR_BRANDS)
XR_BRANDS = ("viture", "xreal", "nreal", "rayneo", "rokid", "legion glasses", "nxtwear", "rog xreal", "dream glass",
             "lenovo glasses", "tcl glasses")
def extras_on():
    """The Game Mode settings the app shows: the NVIDIA reference path and NV GPU Buddy (the plugin has them there too); Bazzite,
    ROG Ally / XG Mobile and AMD / Intel keep the plugin as the one place."""
    return ref_path() and read("/etc/nv-egpu-buddy/gpu-vendor") != "amd"
def usb4():
    """The eGPU's USB4 / Thunderbolt link as the kernel reports it (the plugin's reading)."""
    import glob
    for dev in sorted(glob.glob("/sys/bus/thunderbolt/devices/*-*")):
        if re.search(r"-0$|:", os.path.basename(dev)) or not read(dev + "/device_name"): continue
        per = float((re.findall(r"[\d.]+", read(dev + "/rx_speed")) or ["0"])[0]); lanes = int(read(dev + "/rx_lanes") or "0")
        return {"name": " ".join(x for x in (read(dev + "/vendor_name"), read(dev + "/device_name")) if x), "per_lane": per, "lanes": lanes, "total": per * lanes, "slow": lanes < 2 or per < 20}
    return {}
def touchpad():
    try: d = json.load(open("/var/lib/nvegpu/touchpad.json"))
    except (OSError, ValueError): d = {}
    return {"enabled": bool(d.get("enabled")), "speed": float(d.get("speed", 2.0)), "invert": bool(d.get("invert_scroll")), "three": d.get("drag", "three") != "tap", "keep_screen": bool(d.get("keep_screen"))}
def legion_pad():
    """Legion Go 2 controller touchpad in Game Mode (opt-in): offered only while a Legion Go 2 controller is connected."""
    found = False
    for u in glob.glob("/sys/class/hidraw/hidraw*/device/uevent"):
        try: t = open(u).read()
        except OSError: continue
        found = found or (re.search(r"17EF:000061E[BCDE]", t) is not None and "hid-lenovo-go" in t)
    on = sh(["systemctl", "is-enabled", "egpu-legion-pad.service"], 5)[1].strip() == "enabled"
    return {"available": found or on, "enabled": on}
def tv_remote():
    """TV controls / TV off at Safe Detach (opt-in; egpu-screen, the plugin's reading): every setup, as in the plugin."""
    try: return json.loads(sh(["/usr/local/sbin/egpu-screen", "tvremote"], 20)[1])
    except ValueError: return {}
def extras():
    net = jread(SCREEN_NET) or {}
    tv = {"enabled": bool(net.get("enabled")), "paired": [f'{t["ip"]} on {t["input"].replace("_", " ")}' for t in (net.get("tvs") or {}).values()]}
    if not extras_on(): return {"tv_any": tv, "tvr": tv_remote(), "touchpad": touchpad(), "legion_pad": legion_pad()}   # the TV card only (the rest stays in the plugin there)
    d = plugin_settings(); fix = {}
    if os.path.exists(STEAM_FIX):
        try: fix = json.loads(sh([STEAM_FIX, "status"], 10)[1])
        except ValueError: fix = {}
    on = bool(d.get("addons", {}).get("usb4"))
    return {"auto_update": bool(d.get("auto_update", False)), "game_res": bool(d.get("game_res_native", True)),
            "steam_fix": {"available": bool(fix.get("available")), "enabled": bool(fix.get("enabled"))},
            "usb4_on": on, "usb4": usb4() if on else {},
            "tv": tv, "tv_any": tv, "tvr": tv_remote(), "touchpad": touchpad(), "legion_pad": legion_pad()}

def status():
    _, l, _ = sh(["lspci", "-Dn"]); bdf = next((x.split()[0] for x in l.splitlines() if " 0300: 10de:" in x), ""); vendor = "nvidia" if bdf else ""
    if not bdf:
        rc, o, _ = sh(["/usr/local/sbin/egpu-detect"]); o = o.split()
        if rc == 0 and len(o) >= 2 and o[1] != "nvidia": bdf, vendor = o[0], o[1]
    driver = os.path.exists("/sys/module/nvidia_drm") if vendor in ("", "nvidia") else os.path.exists(f"/sys/bus/pci/devices/{bdf}/driver")
    gpu = sysfs_gpu(bdf) if (bdf and driver and vendor != "nvidia") else {}
    # the dock, when the GPU name alone does not say what it is ("RTX 5070 Ti Laptop GPU" is an ASUS XG Mobile)
    if _DOCK[0] != bdf: _DOCK[:] = [bdf, "ASUS ROG XG Mobile" if bdf and sh(["/usr/local/sbin/egpu-detect", "--dock"])[1].startswith("xg-mobile") else ""]
    if bdf and driver and vendor == "nvidia":
        f = FIELDS + (XG_FIELDS if _DOCK[1] else "")
        rc, out, _ = sh(["timeout", "6", "nvidia-smi", "-i", bdf, f"--query-gpu={f}", "--format=csv,noheader,nounits"], 8)
        if rc == 0 and out: gpu = dict(zip(f.split(","), [v.strip() for v in out.split(",")]))
        if gpu and _DOCK[1]: gpu["clock_limit"] = clock_limit(bdf)
    xgm = xgm_state() if _DOCK[1] else {}
    _, bolt, _ = sh(["boltctl", "list"]); tunnel = "authorized" in bolt.lower()
    game_mode = sh(["pgrep", "-x", "gamescope(-wl)?"])[0] == 0
    displays = []
    if bdf:
        base = f"/sys/bus/pci/devices/{bdf}/drm"
        for card in (os.listdir(base) if os.path.isdir(base) else []):
            if re.match(r"card\d+$", card):
                for c in os.listdir("/sys/class/drm"):
                    if c.startswith(card + "-") and read(f"/sys/class/drm/{c}/status") == "connected":
                        displays.append({"name": c.split("-", 1)[1], "enabled": read(f"/sys/class/drm/{c}/enabled") == "enabled"})
    panel = [read(p + "/enabled") for p in __import__("glob").glob("/sys/class/drm/card*-eDP-1")]
    return {"present": bool(bdf), "bdf": bdf, "vendor": vendor, "dock": _DOCK[1], "xgm": xgm, "driver_loaded": driver, "tunnel": tunnel, "game_mode": game_mode,
            "gpu": gpu, "displays": displays, "panel_enabled": (panel[0] == "enabled") if panel else None,
            "detach": jread(f"{RUN}/safe-detach-status.json"),
            "update": jread("/run/nvegpu/update-status.json"), "installed": read("/etc/nv-egpu-buddy/version"), "gm": jread("/run/nvegpu/gm-status.json"), "last": dict(LAST), "show_seq": SHOW[0],
            # NV GPU Buddy track (experimental, built-in NVIDIA card): the window shows its name and hides the eGPU parts
            "track": "nv-gpu-buddy" if read("/etc/nv-egpu-buddy/track") == "nv-gpu-buddy" else "", "look": look(), "handheld": handheld_art()[0],
            **update_state(read("/etc/nv-egpu-buddy/version")), **(screens(bdf if driver else "", modes=read("/etc/nv-egpu-buddy/track") != "nv-gpu-buddy" and read("/etc/nv-egpu-buddy/gpu-vendor") != "amd") if vendor in ("", "nvidia") and ref_path() else {}),
            # ROG Ally / XG Mobile: the screen Game Mode starts on (the plugin's "Show Game Mode on"); its desktop keeps its own screens
            **({**screens(bdf if driver else ""), "screens_game_only": True} if vendor in ("", "nvidia") and not ref_path() and is_ally() else {})}

def edid_name(conn_dir):
    try: e = open(conn_dir + "/edid", "rb").read()[:128]
    except OSError: return ""
    i = e.find(b"\0\0\0\xfc\0")
    return e[i + 5:i + 18].split(b"\n")[0].decode(errors="ignore").strip() if i >= 0 else ""

def best_mode(conn_dir):
    """The mode that says what the screen is: the largest one in the widest shape it lists (a 32:9 monitor lists 16:9 modes too)."""
    ms = [tuple(map(int, m.split("x"))) for m in read(conn_dir + "/modes").splitlines() if re.fullmatch(r"\d+x\d+", m)]
    shape = lambda m: 2 if m[0] / m[1] >= 3.2 else 1 if m[0] / m[1] >= 2.2 else 0
    best = max(ms, key=lambda m: (shape(m), m[0] * m[1]), default=None)
    return "%dx%d" % best if best else ""

def edid_inch(conn_dir):
    """Screen diagonal in inches from the EDID's size in cm (0 when it does not say)."""
    try: e = open(conn_dir + "/edid", "rb").read()[:128]; return round((e[21] ** 2 + e[22] ** 2) ** 0.5 / 2.54) if e[21] and e[22] else 0
    except (OSError, IndexError): return 0

# Per-screen resolution and refresh (the plugin's Setup > Game screen > Settings). The mode list is the plugin's: EDID
# parsing copied unchanged from decky-plugin/egpu-buddy/main.py (_VIC, _edid_modes; main.py imports decky, so it cannot be
# imported here), filtered by the modes the kernel offers on that connector. Keep both copies the same.
SCREEN_MODE = "/var/lib/nvegpu/screen-mode-"   # + connector: "W H Hz" (Game Mode session + desktop login; root-owned)
# CTA-861 video codes (progressive modes from 720p up; most TVs list their best modes only this way)
_VIC = {4: (1280, 720, 60), 19: (1280, 720, 50), 47: (1280, 720, 120), 16: (1920, 1080, 60), 31: (1920, 1080, 50),
        32: (1920, 1080, 24), 33: (1920, 1080, 25), 34: (1920, 1080, 30), 63: (1920, 1080, 120), 64: (1920, 1080, 100),
        93: (3840, 2160, 24), 94: (3840, 2160, 25), 95: (3840, 2160, 30), 96: (3840, 2160, 50), 97: (3840, 2160, 60),
        114: (3840, 2160, 48), 117: (3840, 2160, 100), 118: (3840, 2160, 120), 98: (4096, 2160, 24), 99: (4096, 2160, 25),
        100: (4096, 2160, 30), 101: (4096, 2160, 50), 102: (4096, 2160, 60), 115: (4096, 2160, 48), 218: (4096, 2160, 100),
        219: (4096, 2160, 120), 194: (7680, 4320, 24), 195: (7680, 4320, 25), 196: (7680, 4320, 30), 197: (7680, 4320, 48),
        198: (7680, 4320, 50), 199: (7680, 4320, 60), 200: (7680, 4320, 100), 201: (7680, 4320, 120)}


def _edid_modes(e):
    """(w, h, Hz) from every detailed timing: base block, CTA-861 and DisplayID (type I / VII) extensions."""
    def dtd(d):
        clk = (d[0] | d[1] << 8) * 10000
        h, hb = d[2] | (d[4] >> 4) << 8, d[3] | (d[4] & 15) << 8
        v, vb = d[5] | (d[7] >> 4) << 8, d[6] | (d[7] & 15) << 8
        return (h, v, round(clk / ((h + hb) * (v + vb)))) if clk and h and v else None

    def did(t, k):  # DisplayID detailed timing: 20 bytes, little-endian fields stored minus one
        u = lambda o: (t[o] | t[o + 1] << 8) + 1
        clk = ((t[0] | t[1] << 8 | t[2] << 16) + 1) * (k * 1000)
        h, hb, v, vb = u(4), u(6), u(12), u(14)  # byte 3 = flags
        return (h, v, round(clk / ((h + hb) * (v + vb))))
    out = [dtd(e[i:i + 18]) for i in range(54, 126, 18) if e[i] or e[i + 1]]
    vics = []
    for x in range(128, len(e) - 127, 128):
        blk = e[x:x + 128]
        if blk[0] == 0x02 and blk[2] >= 4:  # CTA: DTDs from offset blk[2] to the padding
            out += [dtd(blk[i:i + 18]) for i in range(blk[2], 110, 18) if blk[i] or blk[i + 1]]
            i = 4
            while i < blk[2]:  # data blocks: video codes (tag 2) and 4:2:0-only video codes (extended tag 14)
                tag, n = blk[i] >> 5, blk[i] & 31
                codes = blk[i + 1:i + 1 + n] if tag == 2 else blk[i + 2:i + 1 + n] if tag == 7 and blk[i + 1] == 14 else b""
                vics += [_VIC.get(c - 128 if 129 <= c <= 192 else c) for c in codes]  # 129-192: "native" flag on VIC 1-64
                i += 1 + n
        elif blk[0] == 0x70:  # DisplayID: data blocks after the 5-byte section header
            i, end = 5, 5 + blk[2]
            while i + 3 <= end:
                tag, n = blk[i], blk[i + 2]
                if tag in (0x03, 0x22):  # type I (10 kHz units) / type VII (1 kHz units)
                    out += [did(blk[j:j + 20], 10 if tag == 0x03 else 1) for j in range(i + 3, i + 3 + n - 19, 20)]
                i += 3 + n
    return [m for m in out if m], [m for m in vics if m]

def screen_modes(conn_dir, conn):
    """main.py get_screen_modes: the screen's EDID modes the kernel offers, biggest first; "saved" = the pick ("" = Automatic)."""
    try: e = open(conn_dir + "/edid", "rb").read()
    except OSError: e = b""
    kernel = set(read(conn_dir + "/modes").split())
    dtds, vics = _edid_modes(e) if len(e) >= 128 else ([], [])
    modes = sorted({m for m in dtds + vics if f"{m[0]}x{m[1]}" in kernel}, key=lambda m: (-m[0] * m[1], -m[2]))
    w = read(SCREEN_MODE + conn).split()
    return {"modes": [f"{x}x{y}@{z}" for x, y, z in modes], "mode_saved": f"{w[0]}x{w[1]}@{w[2]}" if len(w) == 3 else ""}

def screens(bdf, modes=False):
    """NVIDIA install: the screens the desktop (and Game Mode) can be put on, as in the plugin: the handheld's own screen, a
    screen on the handheld's USB-C port (XR glasses), the eGPU's monitors. "desktop_on": where KWin runs now."""
    import glob
    out = []; ecard = ""
    pnl = (glob.glob("/sys/class/drm/card*-eDP-*") or [""])[0]; pcard = os.path.basename(pnl).split("-")[0] if pnl else ""
    if bdf:
        ecard = next((c for c in os.listdir(f"/sys/bus/pci/devices/{bdf}/drm") if re.match(r"card\d+$", c)), "") if os.path.isdir(f"/sys/bus/pci/devices/{bdf}/drm") else ""
    for d in sorted(glob.glob("/sys/class/drm/card*-*")):
        card, conn = os.path.basename(d).split("-", 1)
        if read(d + "/status") != "connected" or conn.startswith("Writeback"): continue
        if card == pcard:
            nm = edid_name(d) or ""; xr = not conn.startswith("eDP") and any(b in nm.lower() for b in XR_BRANDS)
            out.append({"name": conn, "kind": "handheld", "label": "Handheld screen" if conn.startswith("eDP") else (nm or conn) + ("" if xr else " (USB-C)"), "mode": best_mode(d), "port": conn.split("-")[0], "inch": edid_inch(d), "xr": xr,
                        "desk": "handheld" if conn.startswith("eDP") else "both"})   # the desktop a pick needs (see desktop_on)
        elif card == ecard and not conn.startswith("eDP"):
            out.append({"name": conn, "kind": "egpu", "label": edid_name(d) or conn, "mode": best_mode(d), "port": conn.split("-")[0], "inch": edid_inch(d), "desk": "egpu"})
        if modes and out and out[-1]["name"] == conn: out[-1].update(screen_modes(d, conn))   # NVIDIA reference path only (status())
    out.sort(key=lambda x: x["kind"] != "handheld")
    on = ""
    _, k, _ = sh(["pgrep", "-u", str(UID), "-x", "kwin_wayland"])
    if k:
        try: env = dict(l.split("=", 1) for l in open(f"/proc/{k.split()[0]}/environ").read().split("\0") if "=" in l)
        except OSError: env = {}
        dev = env.get("KWIN_DRM_DEVICES", "")
        if not dev:   # kwin_wayland has cap_sys_nice, so its environ is unreadable to us: read what the session started it with
            _, o, _ = sh(["systemctl", "--user", "show-environment"])
            dev = next((l.split("=", 1)[1] for l in o.splitlines() if l.startswith("KWIN_DRM_DEVICES=")), "")
        devs = [x for x in dev.split(":") if x]
        # egpu: eGPU only · both: eGPU first + the handheld's GPU (XR glasses picked: the eGPU renders) · handheld: handheld GPU only
        on = ("both" if len(devs) > 1 else "egpu") if ecard and f"/dev/dri/{ecard}" in devs[:1] else ("handheld" if dev else "")
    return {"screens": out, "screen_pick": read("/var/lib/nvegpu/game-screen"), "desktop_on": on}

def update_state(installed):
    """For the Update button (GitHub issue #5): the newest release (from the release-notes cache, refreshed in the
    background so the status never waits on GitHub) and a staged update (a newer payload that installs at the next boot)."""
    if time.time() - _NOTES.get("try", 0) > 600:
        import threading
        _NOTES["try"] = time.time(); threading.Thread(target=release_notes, daemon=True).start()
    vs = [r["version"] for r in track_rels(_NOTES["rels"])]
    latest = max(vs, key=vt) if vs else ""
    pv = read(os.path.expanduser("~/.local/share/steamos-egpu-buddy/VERSION"))
    return {"latest": latest, "staged": pv if pv and installed and vt(pv) > vt(installed) else ""}

# Long actions run in the background, but their RESULT is kept and shown by the page: a button that fails must say so
# (Re-attach used to discard all output, so a refused attach looked like a dead button).
LAST = {}
SHOW = [0]   # bumped by the launcher when the app is opened again while it already runs (window hidden in the tray)
# Detach and attach restart the compositor, which takes the tray (a Wayland client) down with it, and systemd then
# kills everything in the tray's service. Run them in their own unit so they finish anyway.
OWN_UNIT = ["systemd-run", "--user", "--collect", "--quiet"]
def run_bg(name, cmd, timeout=300):
    import threading
    def work():
        LAST.update(action=name, state="running", rc=None, out="")
        rc, o, e = sh(OWN_UNIT + ["--wait", "--pipe"] + cmd, timeout)
        LAST.update(state="ok" if rc == 0 else "failed", rc=rc, out="\n".join((o + "\n" + e).strip().splitlines()[-6:]))
    threading.Thread(target=work, daemon=True).start()


_REPORT = {"path": ""}   # the last saved report: the only file the actions below show or share
def plugin_code():
    """The plugin's main.py (its issue link and phone link), from the same two places as egpu-report."""
    import importlib.util, pwd
    if "mod" not in _REPORT:
        home = os.path.expanduser("~"); os.environ.setdefault("EGPU_REPORT_USER", pwd.getpwuid(UID).pw_name)
        for f in (f"{home}/homebrew/plugins/EGPU-Buddy/main.py", f"{home}/.local/share/steamos-egpu-buddy/decky-plugin/egpu-buddy/main.py"):
            try:
                sp = importlib.util.spec_from_file_location("egpu_buddy_plugin", f); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
                m._issue_url, m._share_file; _REPORT["mod"] = m; break
            except Exception as e: print(f"{f}: {e}", flush=True)
    return _REPORT.get("mod")
def report(a):
    if a == "report":   # one file with everything, in the Desktop folder; then the window offers GitHub, the phone and the file
        rc, o, e = sh(["sudo", "-n", "/usr/local/sbin/egpu-report"], 250); path = (o.splitlines() or [""])[-1].strip()
        if rc or not os.path.isfile(path): return {"ok": False, "error": "The report could not be saved. " + (e or o)}
        _REPORT["path"] = path; name = os.path.basename(path); code = re.sub(r"^egpu-buddy-report-|\.txt$", "", name); m = plugin_code()
        url = m._issue_url(code, read(path)) if m else f"https://github.com/denver8989/EGPU-Buddy/issues/new?title=Support%20report%20{code}"
        return {"ok": True, "code": code, "file": name, "url": url, "out": "Support report saved: " + path}
    path = _REPORT["path"]
    if not os.path.isfile(path): return {"ok": False, "error": "Save the report first."}
    if a == "report-show":   # the file manager with the file selected, else the folder
        rc = sh(["busctl", "--user", "call", "org.freedesktop.FileManager1", "/org/freedesktop/FileManager1", "org.freedesktop.FileManager1",
                 "ShowItems", "ass", "1", "file://" + path, ""], 10)[0]
        if rc: rc = sh(["xdg-open", os.path.dirname(path)], 10)[0]
        return {"ok": rc == 0, "out": "Report: " + path}
    m = plugin_code()   # report-share: a random link to this one file on the local network, for 10 minutes
    if not m: return {"ok": False, "error": "The phone link is not available: update EGPU Buddy."}
    r = m._share_file(path); return {**r, "out": r.get("message", "")}
def action(p):
    a = (p or {}).get("action")
    if a == "show": SHOW[0] += 1; return {"ok": True}
    if a in ("report", "report-show", "report-share"): return report(a)
    s = status()
    if s.get("track") and a in ("safe-detach", "attach", "set-screen", "set-screen-mode", "xgm-intro-seen"):   # NV GPU Buddy: eGPU-only actions
        return {"ok": False, "error": "not available in NV GPU Buddy mode"}
    if a == "safe-detach":
        if not s["present"]: return {"ok": False, "error": "no eGPU on the bus"}
        if s["vendor"] != "nvidia":
            subprocess.Popen(OWN_UNIT + ["sudo", "-n", "/usr/local/sbin/egpu-generic", "detach"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True); return {"ok": True, "started": "safe-detach"}
        if s["game_mode"]: rc, o, e = sh(["sudo", "-n", "/usr/local/sbin/egpu-gamemode-detach"], 120); return {"ok": rc == 0, "out": o or e}
        if not os.access(UI_DETACH, os.X_OK): return {"ok": False, "error": "egpu-safe-detach-ui is not installed"}
        subprocess.Popen(OWN_UNIT + [UI_DETACH], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True); return {"ok": True, "started": "safe-detach"}
    if a == "attach":
        if s["present"] and s["driver_loaded"]: return {"ok": False, "error": "already attached"}
        run_bg("attach", ["sudo", "-n", "/usr/local/sbin/egpu-reattach"]); return {"ok": True, "started": "attach"}
    if a == "update":   # system integration + Decky plugin to the latest release; its own unit: it restarts this app at the end
        if (jread("/run/nvegpu/update-status.json") or {}).get("state") == "running": return {"ok": True, "started": "update"}
        subprocess.Popen(OWN_UNIT + ["--unit=egpu-buddy-update", "sudo", "-n", "/usr/local/sbin/egpu-buddy-update"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
        return {"ok": True, "started": "update"}
    if a == "install-version":   # an earlier (or the installed) release, from the last 5; the same updater as "update"
        v = str((p or {}).get("version", ""))
        if v not in versions()["versions"]: return {"ok": False, "error": "that version is not in the list"}
        if (jread("/run/nvegpu/update-status.json") or {}).get("state") == "running": return {"ok": True, "started": "update"}
        subprocess.Popen(OWN_UNIT + ["--unit=egpu-buddy-update", "sudo", "-n", "/usr/local/sbin/egpu-buddy-update", v], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
        return {"ok": True, "started": "update"}
    if a == "power-limit":
        w = int((p or {}).get("watts", 0)); rc, o, e = sh(["sudo", "-n", PRIV, "set-gpu-power-limit" if s["vendor"] in ("", "nvidia") else "set-generic-power-cap", str(w)], 20); return {"ok": rc == 0, "out": o or e}
    if a == "undervolt":   # Advanced Tinkering (NVIDIA, not an XG Mobile): the existing core offset + clock limit actions together
        c, m = int((p or {}).get("core", 0)), int((p or {}).get("mhz", 0))
        rc, o, e = sh(["sudo", "-n", PRIV, "set-gpu-core-offset", str(c)], 20)
        if rc: return {"ok": False, "out": o or e}
        rc, o, e = sh(["sudo", "-n", PRIV, "set-gpu-graphics-clock", str(m)], 20)
        return {"ok": rc == 0, "out": (f"Undervolt: core +{c} MHz, top clock {m} MHz (until restart or Reset clocks)" if rc == 0 else o or e)}
    if a == "clock-limit":   # laptop-class GPUs (ASUS XG Mobile): no power limit from the driver, a clock limit instead
        m = int((p or {}).get("mhz", 0)); rc, o, e = sh(["sudo", "-n", PRIV, "set-gpu-graphics-clock", str(m)], 20)
        return {"ok": rc == 0, "out": (f"GPU clock limited to {m} MHz" if rc == 0 else o or e)}   # not nvidia-smi's persistence-mode warning
    if a in ("xgm-fan", "xgm-fan-curve", "xgm-light", "xgm-light-effect", "xgm-brightness", "xgm-offset", "xgm-power"):   # ASUS XG Mobile (the helper refuses any other dock)
        arg = str((p or {}).get("value", "")); rc, o, e = sh(["sudo", "-n", PRIV, {"xgm-power": "xgm-power-target"}.get(a, a), arg], 20)
        return {"ok": rc == 0, "out": o or e}
    if a == "set-look":   # the app's look: new (default) or classic (the one before); kept per user
        v = "classic" if str((p or {}).get("value", "")) == "classic" else "new"
        os.makedirs(os.path.dirname(LOOK_FILE), exist_ok=True); open(LOOK_FILE, "w").write(v + "\n"); return {"ok": True, "out": "Look: " + v, "silent": True}
    if a == "tv-option":   # "TV remote (CEC)" / "Turn the TV off at Safe Detach" (opt-in, every setup, as in the plugin)
        k = str((p or {}).get("key", ""))
        if k not in ("cec_remote", "off_at_detach", "nvidia_dp_cec", "no_wake_tv", "no_tv_sleep", "off_at_poweroff", "stream_no_wake"): return {"ok": False, "error": "unknown setting"}
        rc, o, e = sh(["sudo", "-n", "/usr/local/sbin/egpu-screen", "tvset", k, "on" if (p or {}).get("value") else "off"], 15); return {"ok": rc == 0, "out": o or e, "silent": rc == 0}
    if a == "touchpad-option":   # speed / invert / drag (the plugin's same settings)
        k, v = str((p or {}).get("key")), str((p or {}).get("value"))
        if k not in ("speed", "invert", "drag", "keepscreen"): return {"ok": False, "out": "unknown touchpad option"}
        rc, o, e = sh(["sudo", "-n", PRIV, "touchpad", k, v], 20); return {"ok": rc == 0, "out": o or e, "silent": rc == 0}
    if a == "legion-pad":   # "Legion Go 2 controller touchpad in Game Mode" (opt-in, Legion Go 2 controller only)
        rc, o, e = sh(["sudo", "-n", PRIV, "legionpad", "on" if (p or {}).get("value") else "off"], 20); return {"ok": rc == 0, "out": o or e, "silent": rc == 0}
    if a == "touchpad":   # "Handheld screen as touchpad" (opt-in, every setup)
        rc, o, e = sh(["sudo", "-n", PRIV, "touchpad", "on" if (p or {}).get("value") else "off"], 20); return {"ok": rc == 0, "out": o or e, "silent": rc == 0}
    if a == "rebuild-driver":   # NVIDIA CEC on a driver built before the CEC patch: build the patched driver again
        rc, o, e = sh(["sudo", "-n", PRIV, "rebuild-driver"], 20)
        return {"ok": rc == 0, "out": "Rebuilding the patched NVIDIA driver with CEC (10-20 minutes). It is used the next time the eGPU is plugged in, or after a restart." if rc == 0 else (o or e)}
    if a == "tv-key":   # TV controls: volume / mute (CEC through SteamOS's cecd, or a paired LG TV); runs as the user
        k = str((p or {}).get("key", ""))
        if k not in ("up", "down", "mute", "on", "off", "input"): return {"ok": False, "error": "unknown key"}
        rc, o, e = sh(["/usr/local/sbin/egpu-screen", "tvkey", k], 25); o = o.strip(); return {"ok": o.startswith("ok"), "out": o or e, "silent": o.startswith("ok")}
    if a in ("tv-control", "pair-tv") and not extras_on():   # TV control tricks: every setup, as in the plugin
        if a == "tv-control":
            rc, o, e = sh(["sudo", "-n", "/usr/local/sbin/egpu-screen", "tvctl", "on" if (p or {}).get("value") else "off"], 15); return {"ok": rc == 0, "out": o or e}
        ips = sh(["sudo", "-n", "/usr/local/sbin/egpu-screen", "find"], 30)[1].split()
        hdmi = [x["name"] for x in s.get("screens", []) if x["name"].startswith("HDMI")] or [x["name"] for x in s.get("displays", []) if x.get("name", "").startswith("HDMI")]
        if not ips: return {"ok": False, "out": "No LG TV found on the network. Turn the TV on, on the same network as this device."}
        if len(hdmi) != 1: return {"ok": False, "out": "Connect the TV to the eGPU's HDMI port first." if not hdmi else "More than one HDMI screen: unplug the others while pairing."}
        rc, o, e = sh(["sudo", "-n", "/usr/local/sbin/egpu-screen", "pair", ips[0], hdmi[0]], 90)
        return {"ok": o.startswith("paired"), "out": o or e or "No answer from the TV."}
    if a in ("set-extra", "steam-fix", "tv-control", "wake-screens", "pair-tv"):   # Game Mode settings in the app (NVIDIA reference path)
        if not extras_on(): return {"ok": False, "error": "these settings are in the Game Mode plugin on this setup"}
        v = (p or {}).get("value")
        if a == "set-extra":
            k = str((p or {}).get("key", "")); d = plugin_settings()
            if k in ("auto_update", "game_res_native"): d[k] = bool(v)
            elif k == "usb4": d.setdefault("addons", {})["usb4"] = bool(v)
            else: return {"ok": False, "error": "unknown setting"}
            save_plugin_settings(d); return {"ok": True, "out": "Saved.", "silent": True}
        if a == "steam-fix":
            rc, o, e = sh([STEAM_FIX, "on" if v else "off"], 20)
            return {"ok": rc == 0, "out": ("Steam menu fix " + ("on" if v else "off") + ". It applies when Game Mode restarts.") if rc == 0 else (e or o or "could not change it")}
        if a == "tv-control":
            rc, o, e = sh(["sudo", "-n", "/usr/local/sbin/egpu-screen", "tvctl", "on" if v else "off"], 15); return {"ok": rc == 0, "out": o or e}
        if a == "wake-screens":
            rc, o, e = sh(["sudo", "-n", "/usr/local/sbin/egpu-screen", "wake", "--input"], 30); return {"ok": rc == 0, "out": o.replace("\n", "; ") or e or "No external screens connected."}
        if a == "pair-tv":
            ips = sh(["sudo", "-n", "/usr/local/sbin/egpu-screen", "find"], 30)[1].split()
            hdmi = [x["name"] for x in s.get("screens", []) if x["name"].startswith("HDMI")]
            if not ips: return {"ok": False, "out": "No LG TV found on the network. Turn the TV on, on the same network as this device."}
            if len(hdmi) != 1: return {"ok": False, "out": "Connect the TV to the eGPU's HDMI port first." if not hdmi else "More than one HDMI screen: unplug the others while pairing."}
            rc, o, e = sh(["sudo", "-n", "/usr/local/sbin/egpu-screen", "pair", ips[0], hdmi[0]], 90)
            return {"ok": o.startswith("paired"), "out": o or e or "No answer from the TV."}
    if a == "check-update":   # Check for updates: ask GitHub now instead of waiting for the 10-minute refresh
        _NOTES["t"] = 0; _NOTES["try"] = time.time(); release_notes(); st = update_state(s.get("installed", ""))
        newer = st["latest"] and s.get("installed") and vt(st["latest"]) > vt(s["installed"])
        return {"ok": True, "out": ("Update available: " + st["latest"]) if newer else ("Up to date (" + (s.get("installed") or "?") + ")"), "silent": True}
    if a == "xgm-intro-seen":   # the XG Mobile intro animation was shown in this app (it plays once here, once in the plugin)
        rc, o, e = sh(["sudo", "-n", PRIV, "xgm-intro-seen", "desktop"], 10); return {"ok": rc == 0, "silent": True}
    if a == "set-screen":   # NVIDIA install: the screen for the desktop and Game Mode (the plugin's "Show Game Mode on ...")
        c = str((p or {}).get("connector", ""))
        if s["vendor"] not in ("", "nvidia") or "screens" not in s: return {"ok": False, "error": "screen choice is for the NVIDIA install on SteamOS / CachyOS"}
        pick = next((x for x in s.get("screens", []) if x["name"] == c), None)
        if not pick: return {"ok": False, "error": f"{c} is not a connected screen"}
        rc, o, e = sh(["sudo", "-n", PRIV, "set-game-screen", c], 10)
        if rc != 0: return {"ok": False, "out": o or e}
        if s.get("screens_game_only"):   # ROG Ally / XG Mobile: Game Mode only, the desktop is left as it is
            return {"ok": True, "out": f"{pick['label']} picked: Game Mode starts on it next time. The desktop keeps its screens."}
        if s["game_mode"]: return {"ok": True, "out": f"{pick['label']} picked: Game Mode uses it at its next start."}
        if not (s["present"] and s["driver_loaded"]):
            return {"ok": True, "out": f"{pick['label']} picked: the desktop and Game Mode use it once the eGPU is attached."}
        if pick.get("desk", pick["kind"]) == s.get("desktop_on"):
            # same GPU as now: the picked screen alone shows an image (owner's rule), every other screen KWin drives goes off
            sh(["/usr/local/sbin/egpu-screen", "only", c], 30)
            return {"ok": True, "out": f"The desktop is on {pick['label']} only."}
        # the other GPU: KWin re-starts on it (one GPU at a time: no crosstalk); the login comes back to the desktop
        sh(["sudo", "-n", PRIV, "session-fallback", "desktop"], 10)
        subprocess.Popen(OWN_UNIT + ["/bin/sh", "-c", "sleep 2; qdbus6 org.kde.Shutdown /Shutdown org.kde.Shutdown.logout || qdbus org.kde.Shutdown /Shutdown org.kde.Shutdown.logout"],
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
        return {"ok": True, "out": f"The desktop restarts on {pick['label']} (a few seconds)."}
    if a == "set-screen-mode":   # NVIDIA reference path: resolution + refresh for one screen (the plugin's Screen settings)
        c, m = str((p or {}).get("connector", "")), str((p or {}).get("mode", ""))
        pick = next((x for x in s.get("screens", []) if x["name"] == c and "modes" in x), None)
        if not pick: return {"ok": False, "error": "screen modes are for the NVIDIA install on SteamOS / CachyOS" if not any("modes" in x for x in s.get("screens", [])) else f"{c} is not a connected screen"}
        if m and m not in pick["modes"] + [pick["mode_saved"]]: return {"ok": False, "error": "this screen does not offer " + m}
        rc, o, e = sh(["sudo", "-n", PRIV, "set-screen-mode", c] + ([m] if m else []), 10)
        if rc != 0: return {"ok": False, "out": o or e}
        what = m.replace("@", " at ") + " Hz" if m else "the automatic choice"
        return {"ok": True, "out": f"{pick['label']}: {what}. Used the next time Game Mode or the desktop starts on this screen."}
    if a == "nvidia-set":   # NVIDIA settings (experimental): save; games started afterwards on the eGPU get them
        if s["vendor"] not in ("", "nvidia"): return {"ok": False, "error": "NVIDIA settings are for the NVIDIA install"}
        rc, o, e = sh([NVT, "set", json.dumps((p or {}).get("settings") or {})], 20)
        try: r = json.loads(o)
        except ValueError: r = {"ok": False, "message": e or o}
        return {"ok": bool(r.get("ok")), "out": ("Saved: games get them at their next launch." if nvidia_settings().get("loader") == "loaded" else "Saved. Restart Steam once (button below) for games to get them.") if r.get("ok") else r.get("message")}
    if a == "proton-install":
        rc, o, e = sh([NVT, "proton-install"], 20)
        try: r = json.loads(o)
        except ValueError: r = {"ok": False, "message": e or o}
        return {"ok": bool(r.get("ok")), "out": r.get("message")}
    if a == "nvlab-cmd":   # Advanced Tinkering helpers (same verbs as the plugin's nv_lab_cmd)
        if read("/etc/nv-egpu-buddy/gpu-vendor") == "amd": return {"ok": False, "out": "not on an AMD / Intel install"}
        x = [str(v) for v in ((p or {}).get("args") or [])]
        ok = (x[:1] == ["perf"] and len(x) == 2 and x[1] in ("arm", "cancel", "clear")) or \
             (x[:1] == ["game"] and len(x) == 4 and re.fullmatch(r"\d{1,20}", x[1]) and re.fullmatch(r"[a-z_]+", x[2]) and x[3] in ("on", "off")) or \
             (x[:1] == ["driver"] and (x[1:] in (["versions"], ["status"], ["discard"], ["proof"], ["watch", "on"], ["watch", "off"]) or
              (len(x) in (3, 4) and x[1] == "check" and re.fullmatch(r"\d+\.\d+(\.\d+)?", x[2]) and x[3:] in ([], ["--build"]))))
        if not ok: return {"ok": False, "out": "unknown action"}
        rc, o, e = sh(["/usr/local/sbin/egpu-driver-lab", *x[1:]] if x[0] == "driver" else ["/usr/local/sbin/egpu-nv-lab", *x], 60)
        try: return {"ok": rc == 0, "data": json.loads(o), "silent": True}
        except ValueError: return {"ok": rc == 0, "out": o or e, "silent": rc == 0}
    if a == "nvlab-set":   # Advanced Tinkering switch (master or one lab); runs as this user, writes only ~/.config/egpu-buddy
        if read("/etc/nv-egpu-buddy/gpu-vendor") == "amd": return {"ok": False, "out": "not on an AMD / Intel install"}
        k, on = str((p or {}).get("key", "")), "on" if (p or {}).get("value") else "off"
        if not re.fullmatch(r"[a-z_]+", k): return {"ok": False, "out": "unknown switch"}
        rc, o, e = sh(["/usr/local/sbin/egpu-nv-lab"] + (["master", on] if k == "master" else ["set", k, on]), 20)
        return {"ok": rc == 0, "out": o or e, "silent": rc == 0}
    if a == "nvidia-off":
        rc, o, e = sh([NVT, "off"], 20)
        try: r = json.loads(o)
        except ValueError: r = {"ok": False, "message": e or o}
        return {"ok": bool(r.get("ok")), "out": r.get("message")}
    if a == "nvidia-restart-steam":
        if s["game_mode"]: return {"ok": False, "error": "in Game Mode the plugin applies them (it restarts Game Mode)"}
        rc, o, e = sh([NVT, "restart-steam"], 60)
        try: r = json.loads(o)
        except ValueError: r = {"ok": False, "message": e or o}
        return {"ok": bool(r.get("ok")), "out": r.get("message")}
    if a == "reset-clocks":
        rc, o, e = sh(["sudo", "-n", PRIV, "reset-gpu-clocks"], 20); return {"ok": rc == 0, "out": o or e}
    return {"ok": False, "error": f"unknown action {a}"}

# NVIDIA settings (experimental): egpu-nvidia-tweaks keeps them; the desktop app only shows and changes them
NVT = os.path.expanduser("~/.local/bin/egpu-nvidia-tweaks")
def nvidia_settings():
    rc, o, e = sh([NVT, "get"], 20)
    try: d = json.loads(o)
    except ValueError: return {"error": e or "the NVIDIA settings could not be read"}
    try: d["proton"] = json.loads(sh([NVT, "proton-status"], 20)[1])
    except ValueError: d["proton"] = {}
    return d

REPO = "denver8989/EGPU-Buddy"
_NOTES = {"t": 0.0, "rels": []}
def vt(v): return tuple(int(x) for x in re.findall(r"\d+", v or "0")[:3]) or (0,)
def track_rels(rels):
    """NV GPU Buddy track: only the releases marked for it ("NV GPU Buddy:" in the notes); eGPU installs: every release."""
    return [r for r in rels if "NV GPU Buddy:" in r["body"]] if read("/etc/nv-egpu-buddy/track") == "nv-gpu-buddy" else rels

def versions():
    """"Install another version": the last 5 releases (NV GPU Buddy: its own) and the installed one."""
    try:
        release_notes()   # fills the 10-min release cache
    except Exception:
        pass
    me = read("/etc/nv-egpu-buddy/version")   # from 0.7.277 on (the first with this option), installed one left out
    return {"installed": me, "versions": [r["version"] for r in track_rels(_NOTES["rels"]) if r["version"] != me and vt(r["version"]) >= vt("0.7.277")][:5]}

def release_notes():
    """The release notes from GitHub: every release newer than the installed one (what an update brings), newest first;
    with nothing newer, the installed release's own notes. Each GitHub release carries only its own changes. Cached 10 min."""
    installed = read("/etc/nv-egpu-buddy/version")
    try:
        if time.time() - _NOTES["t"] > 600:
            import urllib.request
            req = urllib.request.Request(f"https://api.github.com/repos/{REPO}/releases?per_page=30", headers={"User-Agent": "EGPU-Buddy"})
            data = json.load(urllib.request.urlopen(req, timeout=20))
            _NOTES.update(t=time.time(), rels=[{"version": r.get("tag_name", "").lstrip("v"), "date": (r.get("published_at") or "")[:10],
                                                "body": r.get("body") or "", "url": r.get("html_url", "")}
                                               for r in data if not r.get("draft") and not r.get("prerelease")])
    except Exception as ex:
        if not _NOTES["rels"]: return {"title": "Release notes", "notes": [], "error": f"Could not reach GitHub: {ex}"}
    rels = track_rels(_NOTES["rels"])
    newer = [r for r in rels if vt(r["version"]) > vt(installed)]
    if newer: return {"title": f"What's new since {installed}" if installed else "Release notes", "notes": newer}
    return {"title": f"What's new in {installed}", "notes": [r for r in rels if r["version"] == installed][:1]}

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=HERE, **k)
    def _json(self, o):
        d = json.dumps(o).encode(); self.send_response(200); self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(d))); self.send_header("cache-control", "no-store"); self.end_headers(); self.wfile.write(d)
    def do_GET(self):
        p = self.path.split("?")[0]
        if p == "/api/status": return self._json(status())
        if p == "/handheld.svg":
            b = handheld_svg()
            self.send_response(200 if b else 404); self.send_header("content-type", "image/svg+xml"); self.send_header("content-length", str(len(b))); self.end_headers(); self.wfile.write(b); return
        if p == "/xr-front.webp":   # XR glasses picture (the plugin's XR_FRONT), for screens that are glasses
            try: b = open(os.path.join(HERE, "xr-front.webp"), "rb").read()
            except OSError: b = b""
            self.send_response(200 if b else 404); self.send_header("content-type", "image/webp"); self.send_header("content-length", str(len(b))); self.end_headers(); self.wfile.write(b); return
        if p == "/api/extras": return self._json(extras())
        if p == "/api/notes": return self._json(release_notes())
        if p == "/api/versions": return self._json(versions())
        if p == "/api/nvidia": return self._json(nvidia_settings())
        if p == "/api/nvlab":   # NVIDIA settings > Advanced Tinkering (egpu-nv-lab; NVIDIA installs only)
            if read("/etc/nv-egpu-buddy/gpu-vendor") == "amd": return self._json({"master": False, "report": [], "labs": [], "planned": []})
            rc, o, e = sh(["/usr/local/sbin/egpu-nv-lab", "status"], 20)
            try: return self._json(json.loads(o))
            except ValueError: return self._json({"master": False, "report": ["Advanced Tinkering is not installed yet (update EGPU Buddy)"], "labs": [], "planned": []})
        if p == "/api/nvidia-game":   # while a game runs: which saved setting it really received (read-only)
            try: return self._json(json.loads(sh([NVT, "game-status"], 20)[1]))
            except ValueError: return self._json({"running": False})
        return super().do_GET()
    def do_POST(self):
        p = self.path.split("?")[0]; n = int(self.headers.get("content-length", 0)); b = json.loads(self.rfile.read(n) or b"{}")
        if p == "/api/action": return self._json(action(b))
        self.send_error(404)
    def log_message(self, *a): pass
if __name__ == "__main__":
    http.server.ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
