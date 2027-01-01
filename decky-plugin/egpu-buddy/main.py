"""EGPU Buddy — standalone Decky backend (runs as root via the "root" flag).

Talks only to the NV-EGPU-Buddy system helpers; no Go Hub, no LACT daemon.
"""
import asyncio
import base64
import fcntl
import hashlib
import json
import glob
import os
import pwd
import re
import shutil
import stat
import subprocess
import tarfile
import threading
import time
import ssl
import urllib.request

try:
    import decky  # type: ignore
except ImportError:   # run by egpu-report and the desktop app: the same report code without Decky
    import logging, types
    decky = types.SimpleNamespace(DECKY_USER=os.environ.get("EGPU_REPORT_USER", ""), DECKY_USER_HOME="", DECKY_PLUGIN_DIR="",
                                  logger=logging.getLogger("egpu-buddy"))

USER = getattr(decky, "DECKY_USER", "") or "deck"
USER_HOME = getattr(decky, "DECKY_USER_HOME", "") or f"/home/{USER}"
UID = pwd.getpwnam(USER).pw_uid
PLUGIN_DIR = getattr(decky, "DECKY_PLUGIN_DIR", "") or os.path.dirname(os.path.abspath(__file__))

# DMI "vendor product family" -> handhelds/<file>.svg, first match wins. Tested: Legion Go 2, Legion Go, ROG Xbox Ally X;
# the rest are banked for when such a handheld turns up.
# ponytail: untested DMI strings are best guesses from vendor naming; a miss just keeps the generic outline
HANDHELD_ART = [
    (r"Legion Go S", "lenovo-legion-go-s", "Lenovo Legion Go S"), (r"Legion Go (2|8A.P2)", "lenovo-legion-go-2", "Lenovo Legion Go 2"), (r"Legion Go", "lenovo-legion-go", "Lenovo Legion Go"),
    (r"RC73|Xbox Ally", "asus-rog-xbox-ally", "ROG Xbox Ally"), (r"RC71|RC72|ROG Ally", "asus-rog-ally", "ASUS ROG Ally"),
    (r"MS-1T91|Claw 8 EX", "msi-claw-8-ex", "MSI Claw 8 EX AI+"), (r"F900_PTG|Atlas 8", "acer-predator-atlas-8", "Acer Predator Atlas 8"),
    (r"Claw A8", "msi-claw-a8", "MSI Claw A8"), (r"Claw", "msi-claw", "MSI Claw"),
    (r"AYANEO.*SLIDE", "ayaneo-slide", "AYANEO Slide"), (r"AYANEO.*KUN", "ayaneo-kun", "AYANEO KUN"), (r"AYANEO.*NEXT", "ayaneo-next", "AYANEO NEXT"),
    (r"AYANEO.*AIR", "ayaneo-air", "AYANEO AIR"), (r"AYANEO 3\b", "ayaneo-3", "AYANEO 3"), (r"AYANEO 2", "ayaneo-2", "AYANEO 2"), (r"AYA ?NEO.*(NEO|FOUNDER|2021)", "ayaneo-neo", "AYANEO"),
    (r"Loki", "ayn-loki", "AYN Loki"), (r"G1618-03", "gpd-win-3", "GPD WIN 3"), (r"G1618-04", "gpd-win-4", "GPD WIN 4"), (r"G1617", "gpd-win-mini", "GPD WIN Mini"), (r"G1619", "gpd-win-max-2", "GPD WIN Max 2"),
    (r"ONEXPLAYER F1", "onexplayer-f1", "ONEXPLAYER F1"), (r"ONEXPLAYER G1", "onexplayer-g1", "ONEXPLAYER G1"), (r"ONEXPLAYER X1", "onexplayer-x1", "ONEXPLAYER X1"), (r"ONEXPLAYER 2", "onexplayer-2", "ONEXPLAYER 2"),
    (r"AOKZOE A1", "aokzoe-a1", "AOKZOE A1"), (r"Win600", "anbernic-win600", "Anbernic Win600"), (r"ZOTAC.*ZONE", "zotac-zone", "ZOTAC ZONE"),
    (r"Pocket Go", "tecno-pocket-go", "TECNO Pocket Go"), (r"Zeenix", "tectoy-zeenix", "Tectoy Zeenix"),
]


# Keep awake (opt-in, only while an eGPU is mounted): Steam's own idle-sleep timers set to Never by the menu (the user's
# values kept in AWAKE_FLAG and put back on off), plus egpu-keep-awake for the desktop: the desktop's own suspend-only
# inhibit, so screens still turn off when idle and wake on input (0.7.319; before, a logind "idle" block also kept every
# screen on). Never a logind "sleep" block: Steam
# ignores it for its idle sleep, takes its UI down, has the suspend refused and stays half asleep (spinner on wake), and
# the Sleep button must keep working. No eGPU on the bus: the menu pauses it (timers put back) and resumes it when one is back.
AWAKE_FLAG = "/var/lib/nvegpu/keep-awake"
AWAKE_WHO = "EGPU Buddy keep awake"


def _keep_awake_running():
    return subprocess.run(["pgrep", "-f", f"who={AWAKE_WHO}"], capture_output=True).returncode == 0


def _steam_sleep_timers():
    """Steam's own idle-sleep timers (battery, plugged in), in seconds, from its config; Steam's defaults when unset."""
    try:
        t = open(f"{USER_HOME}/.local/share/Steam/config/config.vdf", errors="replace").read()
    except OSError:
        t = ""
    v = [re.search(rf'"IdleSuspend{k}Seconds"\s+"(\d+)"', t) for k in ("Battery", "AC")]
    return [int(m.group(1)) if m else d for m, d in zip(v, (900, 3600))]


def _keep_awake(on):
    if on:
        os.makedirs(os.path.dirname(AWAKE_FLAG), exist_ok=True)
        if not os.path.exists(AWAKE_FLAG) or not os.path.getsize(AWAKE_FLAG):   # remember the user's Steam sleep timers once
            b, a = _steam_sleep_timers()
            open(AWAKE_FLAG, "w").write(f"{b} {a}" if b or a else "900 3600")
        if os.access(f"{USER_HOME}/.local/bin/egpu-keep-awake", os.X_OK):   # pre-0.7.319 block: kept every screen on
            subprocess.run(["pkill", "-f", f"systemd-inhibit --what=idle --who={AWAKE_WHO}"], capture_output=True)
        if not _keep_awake_running() and not os.access(f"{USER_HOME}/.local/bin/egpu-keep-awake", os.X_OK):   # system part not updated yet
            subprocess.Popen(["systemd-inhibit", "--what=idle", f"--who={AWAKE_WHO}", "--why=Keep awake is on in EGPU Buddy",
                              "--mode=block", "sleep", "infinity"], start_new_session=True,
                             stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        elif not _keep_awake_running():
            subprocess.Popen(["runuser", "-u", USER, "--", "env", *[f"{k}={v}" for k, v in RUNENV.items()],
                              f"{USER_HOME}/.local/bin/egpu-keep-awake", f"--who={AWAKE_WHO}"], start_new_session=True,
                             stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    else:
        try:
            os.remove(AWAKE_FLAG)
        except FileNotFoundError:
            pass
        subprocess.run(["pkill", "-f", f"who={AWAKE_WHO}"], capture_output=True)


def _handheld_art(dmi=None):
    if dmi is None:
        dmi = " ".join(_read(f"/sys/class/dmi/id/{k}").strip() for k in ("sys_vendor", "product_name", "product_family", "board_name"))
    name, _ = next(((f, t) for rx, f, t in HANDHELD_ART if re.search(rx, dmi, re.I)), ("", ""))
    svg = _read(os.path.join(PLUGIN_DIR, "handhelds", name + ".svg")) if name else ""
    if "<svg" not in svg:
        return ""
    svg = re.sub(r"((?:stroke|fill)\s*[=:]\s*\"?)#[0-9a-fA-F]{3,8}", r"\1currentColor", svg[svg.index("<svg"):])
    svg = re.sub(r"<svg\b([^>]*?)\s(?:width|height)=\"[^\"]*\"", r"<svg\1", svg, count=1)
    svg = re.sub(r"<svg\b([^>]*?)\s(?:width|height)=\"[^\"]*\"", r"<svg\1", svg, count=1)
    return svg.replace("<svg", '<svg class="egpu-hh" width="150" height="62" preserveAspectRatio="xMidYMid meet"', 1).replace(
        ">", '><style>.egpu-hh *{vector-effect:non-scaling-stroke;stroke-width:1px !important}</style>', 1)
RUNENV = {"XDG_RUNTIME_DIR": f"/run/user/{UID}", "DBUS_SESSION_BUS_ADDRESS": f"unix:path=/run/user/{UID}/bus"}
# ---- system integration setup (the whole SteamOS-EGPU-Buddy install, driven from Game Mode) ----
PAYLOAD_VERSION = "0.7.243"   # pinned by build-release.sh; the matching release tarball is fetched and verified
REPO = "denver8989/EGPU-Buddy"
SYSDIR = f"{USER_HOME}/.local/share/steamos-egpu-buddy"
SETUP_LOG = "/tmp/egpu-buddy-setup.log"
VERSION_FILE = "/etc/nv-egpu-buddy/version"
SETUP_COMPONENTS = os.environ.get("EGPU_SETUP_COMPONENTS", "core,session,gamescope,bootpolicy,desktopapp")   # no decky (already here); driver added where pacman exists
_setup = {"busy": False, "step": "", "rc": None, "progress": 0, "started": 0.0}
# ---- automatic updates: keep an existing install on the latest GitHub release (system integration + this plugin)
SETTINGS = f"{USER_HOME}/.config/egpu-buddy/plugin.json"
PLUGIN_LIVE = f"{USER_HOME}/homebrew/plugins/EGPU-Buddy"
_update = {"available": "", "state": "", "checked": 0.0, "last_error": ""}
_started = time.time()
# ---- Decky UI watchdog: a Steam update can break Decky's interface while its backend (this) keeps running.
# The plugin UI calls pop_notice every 5 s as soon as Decky loads it, panel open or not. Three checks in a row (3 minutes)
# in Game Mode without one call = Decky's interface is not loading: install the newer Decky release through its official
# installer (egpu-decky-prerelease: backup + automatic rollback). Stable Steam: Decky's stable release (Steam's stable
# update of December 2026 needs Decky 4.0.0). Steam or SteamOS on a beta channel, or the setting on: Decky's pre-release.
# Never while a game runs; the same release at most once a day. Setting "decky_prerelease_repair": true/false overrides.
_decky_ui = {"seen": 0.0, "gs_since": 0.0, "missed": 0, "tick": 0.0, "asked": 0.0}
def _steamos_branch():
    rc, out, _ = _sh(["steamos-select-branch", "-c"], 5) if shutil.which("steamos-select-branch") else (1, "", "")
    return out.strip().split()[0].lower() if rc == 0 and out.strip() else ""
def _steam_beta():
    """The Steam client's beta as Steam records it; '' = the stable client (steam-egpu-vk.sh keeps 'steamdeck_stable')."""
    b = _read(f"{USER_HOME}/.local/share/Steam/package/beta").strip()
    return "" if b in ("", "steamdeck_stable") else b
def _decky_wants_prerelease():
    """Decky's pre-release follows Steam beta clients: wanted while Steam OR SteamOS is on a beta/preview channel."""
    want = _settings().get("decky_prerelease_repair")
    return bool(want) if want is not None else (_steamos_branch() not in ("", "rel", "stable") or bool(_steam_beta()))
def _decky_watchdog_tick():
    if not os.path.exists(DECKY_REPAIR): return
    now = time.time(); u = _decky_ui; last, u["tick"] = u["tick"], now
    if not (_gamescope_running() and _proc_running("steam")): u.update(gs_since=0.0, missed=0); return
    u["gs_since"] = u["gs_since"] or now
    u["missed"] = 0 if u["seen"] > last else u["missed"] + 1   # counted, not timed: a sleep in between is one miss at most
    if _game_running(): return
    if u["missed"] < 3 and (now - u["gs_since"] < 600 or now - _started < 600): return
    d = _settings(); installed = _read(f"{USER_HOME}/homebrew/services/.loader.version")
    ours = d.get("decky_prerelease_by_us", "")
    if ours and installed != ours:   # changed since (Decky's own updater, or by hand): no longer ours to put back
        d.pop("decky_prerelease_by_us", None); _save_settings(d); ours = ""
    want = _decky_wants_prerelease()
    # Back to Decky's stable release once Steam and SteamOS are both on their stable channel again. Only a pre-release this
    # plugin installed is ever replaced (a Decky someone chose by hand is left alone); same backup + rollback, once a day.
    if ours and not want:
        if now - d.get("decky_stable_last", 0) < 86400: return
        d["decky_stable_last"] = now; _save_settings(d)
        decky.logger.info(f"decky watchdog: Steam and SteamOS are on their stable channel; putting Decky's stable release back (was pre-release {ours})")
        _spawn_root_job("decky-stable", [DECKY_REPAIR, "--stable"]); return
    if u["missed"] < 3 or now - u["asked"] < 3600: return          # the interface is loading, or GitHub was asked this hour
    u["asked"] = now
    try:
        rels = json.loads(_get("https://api.github.com/repos/SteamDeckHomebrew/decky-loader/releases", 20).decode())
        tag = next((r.get("tag_name", "") for r in rels if bool(r.get("prerelease")) == want and not r.get("draft")), "")
    except Exception as ex:  # noqa: BLE001
        u["asked"] = now - 3300   # no network yet: again in 5 minutes
        decky.logger.info(f"decky watchdog: release check failed: {ex}"); return
    kind = "pre-release" if want else "stable release"
    if not tag or tag == installed or _vt(tag) < _vt(installed):
        decky.logger.info(f"decky watchdog: interface not loading, but no newer {kind} than {installed or '?'}"); return
    if d.get("decky_tried") == tag and now - d.get("decky_tried_at", 0) < 86400: return
    d["decky_tried"], d["decky_tried_at"] = tag, now
    if want: d["decky_prerelease_by_us"] = tag   # cleared above if it does not stay installed
    _save_settings(d)
    decky.logger.info(f"decky watchdog: Decky's interface has not loaded for 3 minutes; installing its {kind} {tag} (was {installed or '?'})")
    _spawn_root_job("decky-prerelease" if want else "decky-stable", [DECKY_REPAIR] + ([] if want else ["--stable"]))
def _settings():
    try: return json.load(open(SETTINGS))
    except Exception: return {}
def _save_settings(d):
    os.makedirs(os.path.dirname(SETTINGS), exist_ok=True); json.dump(d, open(SETTINGS, "w")); subprocess.run(["chown", "-R", USER, os.path.dirname(SETTINGS)], env=_clean_env())
def _vt(v): return tuple(int(x) for x in re.findall(r"\d+", v or "0")[:3]) or (0,)
_notes_cache = {"t": 0.0, "rels": []}
def _rels():
    """Every published release (cached 10 min), newest first; NV GPU Buddy: only the ones marked for it."""
    if time.time() - _notes_cache["t"] > 600:
        data = json.loads(_get(f"https://api.github.com/repos/{REPO}/releases?per_page=100", 20).decode())
        _notes_cache.update(t=time.time(), rels=[{"version": r.get("tag_name", "").lstrip("v"), "date": (r.get("published_at") or "")[:10],
                                                  "body": r.get("body") or "", "url": r.get("html_url", "")}
                                                 for r in data if not r.get("draft") and not r.get("prerelease")])
    return [r for r in _notes_cache["rels"] if NV_MARK in r["body"]] if _track() else _notes_cache["rels"]


PICKER_SINCE = "0.7.277"   # the first release with "Install another version": an older one could not come back from itself
def _other_versions():
    """The last 5 releases other than the installed one, from PICKER_SINCE on (the list grows release by release)."""
    me = _read(VERSION_FILE)
    return [r["version"] for r in _rels() if r["version"] != me and _vt(r["version"]) >= _vt(PICKER_SINCE)][:5]


def _release_notes(installed):
    """The release notes from GitHub: every release newer than the installed one (what an update brings), newest first
    (the last 100 releases; the plugin shows them in a scrolling window);
    with nothing newer, the installed release's own notes. Each GitHub release carries only its own changes. Cached 10 min."""
    rels = _rels()   # NV GPU Buddy: its releases only
    newer = [r for r in rels if _vt(r["version"]) > _vt(installed)]
    if newer:
        return {"title": f"What's new since {installed}" if installed else "Release notes", "notes": newer}
    return {"title": f"What's new in {installed}", "notes": [r for r in rels if r["version"] == installed][:1]}


def _latest_release():
    if _track():   # NV GPU Buddy: the newest release marked for it in its notes; the others are eGPU-only work
        data = json.loads(_get(f"https://api.github.com/repos/{REPO}/releases?per_page=100", 20).decode())
        marked = [r.get("tag_name", "").lstrip("v") for r in data if not r.get("draft") and not r.get("prerelease") and NV_MARK in (r.get("body") or "")]
        return max(marked, key=_vt, default="")
    data = json.loads(_get(f"https://api.github.com/repos/{REPO}/releases/latest", 20).decode())
    return data.get("tag_name", "").lstrip("v")
# (line prefix in the installer output, percent when that stage STARTS, short label for the line under the bar).
# The percentages follow measured time, not the order of the text: on SteamOS the downloads and the compile dominate.
STAGES = (("== preflight", 3, "Checking the system"), ("== installing user files", 6, "Installing the user files"),
          ("== installing system files", 10, "Installing the system files"),
          ("== building GBM-scanout gamescope", 14, "Building gamescope"), ("== no build toolchain", 14, "Installing the prebuilt gamescope"),
          ("== installing the prebuilt GBM-scanout gamescope", 14, "Installing the gamescope build for this system"),
          ("== no shipped gamescope build runs", 14, "gamescope will be built after the driver"),
          ("== building the GBM-scanout gamescope on this device", 96, "Building gamescope on this device (10-15 minutes)"),
          ("== installing the EGPU Buddy desktop app", 18, "Installing the desktop app"),
          ("== patched driver package", 90, "NVIDIA driver already installed"),
          ("== building the patched nvidia-open", 22, "Preparing the NVIDIA driver build"),
          ("== SteamOS: building the patched NVIDIA driver", 20, "Preparing the NVIDIA driver"),
          ("== creating the build environment", 22, "Downloading the build tools (1.3 GB, a few minutes)"),
          ("== kernel headers:", 36, "Kernel headers downloaded"),
          ("== building the patched NVIDIA", 38, "Downloading the NVIDIA driver files (about 500 MB)"),
          ("==> Retrieving sources", 46, "Downloading the driver source"), ("==> Extracting sources", 48, "Unpacking the driver source"),
          ("==> Starting prepare()", 49, "Applying the eGPU patches"), ("==> Starting build()", 50, "Compiling the driver"),
          ("==> Entering fakeroot", 80, "Packaging the driver"), ("==> Finished making", 82, "Installing the driver package"),
          ("==> dkms install", 84, "Building the modules for this kernel (1-2 minutes)"), ("installed: nvidia-open-egpu-dkms", 90, "Driver installed"),
          ("== assembling the system extension", 90, "Collecting the driver files"), ("== packing the extension image", 93, "Packing the driver image"),
          ("== driver ", 96, "Driver active"), ("== patched driver not installed", 90, "Driver step skipped"),
          ("== keeping a copy", 97, "Saving the self-heal copy"), ("== writing the kernel parameters", 98, "Writing the kernel parameters"),
          ("== NOT finished", 99, "The NVIDIA driver was not built"), ("== done", 100, "Finished"),
          ("restored ", 50, "Restoring the original files"), ("removed  ", 50, "Removing files"), ("done. The stock", 100, "Finished"))
# the one long stage with countable output: the compile prints ~15,500 lines (measured, same with any -j) until the next marker
SPAN = {"==> Starting build()": (15500, 80)}
RC_NO_DRIVER = 20   # install.sh on SteamOS: everything installed except the NVIDIA driver extension
# A busy NVIDIA extension can defer driver work until the next boot.
RC_STAGED = 21
RC_OPT = 22
OPT_ERROR = "SteamOS needs a writable /opt mount and root-owned Buddy files. Check /opt and /opt/egpu-buddy permissions."
ANSI = re.compile(r"\x1b\[[0-9;]*m")

ST = "/run/nvegpu"
GM_STATUS = f"{ST}/gm-status.json"
GM_PENDING = f"{ST}/gm-attach-pending"
DESKTOP_STATUS = f"/run/user/{UID}/nv-egpu-buddy/safe-detach-status.json"
PLUGIN_BACKUP = f"{USER_HOME}/homebrew/egpu-buddy-plugin-backup"
FLOOD_LOCKOUT = "/var/lib/nvegpu/flood-lockout"; FLOOD_HISTORY = "/var/lib/nvegpu/flood-history"
GPU_RE = re.compile(r"^(\S+) 0300: 10de:")   # any NVIDIA VGA-class device


def _sh(cmd, timeout=15, env=None):
    e = dict(os.environ)
    for k in ("LD_LIBRARY_PATH", "LD_PRELOAD", "LD_AUDIT"):
        e.pop(k, None)
    if env:
        e.update(env)
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, errors="replace", timeout=timeout, env=e)
        return r.returncode, r.stdout.strip(), r.stderr.strip()
    except Exception as ex:  # noqa: BLE001
        return 124, "", str(ex)


def _read(path, default=""):
    try:
        with open(path, errors="replace") as f:   # a log with one broken character must not stop the support report
            return f.read().strip()
    except OSError:
        return default


def _opt_error():
    for path in ("/opt", "/opt/egpu-buddy", "/opt/egpu-buddy/sbin", "/opt/egpu-buddy/bin"):
        try:
            info = os.lstat(path)
        except FileNotFoundError:
            if path == "/opt":
                return "SteamOS could not find /opt. Check that the offload partition is mounted."
            continue
        except OSError:
            return f"SteamOS cannot access {path}. Check its permissions."
        if not stat.S_ISDIR(info.st_mode) or info.st_uid != 0 or info.st_mode & 0o022:
            return f"{path} must be a directory owned by root. Only root may have write access."
        if os.geteuid() == 0 and not os.access(path, os.W_OK):
            return f"{path} is not writable. Check the SteamOS /opt mount."
    return ""


def _refresh_helper_paths():
    global PREFIX, SBIN, DECKY_REPAIR, PRIV, SWITCH, DETACH, REATTACH, GENERIC, TRIAL, DETECT, MODMANIAC
    prefix, error = "/usr/local", ""
    if shutil.which("steamos-readonly") and _read("/etc/nv-egpu-buddy/track") != "nv-gpu-buddy":
        error = _opt_error()
        if not error and (os.path.isfile("/opt/egpu-buddy/sbin/nv-egpu-buddy-privileged") or not _read("/etc/nv-egpu-buddy/version")):
            prefix = "/opt/egpu-buddy"
    PREFIX = prefix
    SBIN = f"{PREFIX}/sbin"
    DECKY_REPAIR = f"{SBIN}/egpu-decky-prerelease"
    PRIV = f"{SBIN}/nv-egpu-buddy-privileged"
    SWITCH = f"{SBIN}/egpu-gamemode-switch"
    DETACH = f"{SBIN}/egpu-gamemode-detach"
    REATTACH = f"{SBIN}/egpu-reattach"
    GENERIC = f"{SBIN}/egpu-generic"
    TRIAL = f"{SBIN}/egpu-driver-trial"
    DETECT = f"{SBIN}/egpu-detect"
    MODMANIAC = f"{SBIN}/egpu-mod-maniac"
    return error


_refresh_helper_paths()

_INTEL_HOST = "GenuineIntel" in _read("/proc/cpuinfo")[:2000]   # Intel handheld (testing welcome); AMD hosts never enter that path


def _json(path):
    try:
        return json.loads(_read(path, "{}") or "{}")
    except ValueError:
        return {}


def _gpu_bdf():
    _, out, _ = _sh(["lspci", "-Dn"], 5)
    for line in out.splitlines():
        m = GPU_RE.match(line)
        if m:
            return m.group(1)
    return ""




def _generic_egpu():
    """An AMD or Intel eGPU (egpu-detect: a display-class device that is not the built-in GPU): (bdf, vendor, card) or None.
    The NVIDIA checks above match 10de only, so without this the plugin showed "No eGPU attached" and offered no Safe Detach."""
    if not os.path.exists(f"{SBIN}/egpu-detect"):
        return None
    f = _sh([f"{SBIN}/egpu-detect"], 5)[1].split()
    return (f + [""])[:3] if len(f) >= 2 and f[1] != "nvidia" else None


def _proc_running(name):
    return _sh(["pgrep", "-x", name], 3)[0] == 0


def _gamescope_running():
    return _sh(["pgrep", "-x", "gamescope(-wl)?"], 3)[0] == 0


def _bazzite_driver_hint():
    """Bazzite only: what the driver step is waiting for, in one line (from the driver tool's own log)."""
    last = (_read("/var/log/egpu-bazzite-driver.log").splitlines() or [""])[-3:]
    log = "\n".join(last)
    if "carries NVIDIA's driver in another version" in log or "has NVIDIA's driver" in log:
        return "This Bazzite image has its own NVIDIA driver in another version: use Bazzite's handheld image without NVIDIA."
    if "Enroll MOK" in log:
        return "Reboot: on the blue screen choose Enroll MOK, password egpubuddy. Keep the eGPU unplugged until then."
    return "The NVIDIA driver is not in place yet. Keep the eGPU unplugged and open EGPU Buddy."


def _rpm_q(pkg):
    return _sh(["rpm", "-q", pkg], 10)[1] or f"{pkg}: ?"


def _pids(name):
    rc, out, _ = _sh(["pgrep", "-x", name], 3)
    return [int(x) for x in out.split()] if rc == 0 else []


def _is_bazzite():
    """Bazzite, from /etc/os-release. Every Bazzite-specific path below is gated on this alone, so no other OS
    (SteamOS, CachyOS...) ever runs it."""
    try:
        osr = dict(l.split("=", 1) for l in open("/etc/os-release").read().splitlines() if "=" in l)
    except OSError:
        return False
    return osr.get("ID", "").strip('"').lower() == "bazzite" or "bazzite" in osr.get("NAME", "").lower()
IS_BAZZITE = _is_bazzite()


# OpenGamepadUI's process: the "opengamepadui" launcher script execs opengamepad-ui.<arch> (Bazzite: opengamepad-ui.x86_64,
# shown by the kernel as "opengamepad-ui." - 15 characters). Both spellings, whole-name match.
OGUI_RE = r"opengamepad-?ui(\..*)?"


def _ogui_running():
    """OpenGamepadUI (Bazzite's Game Mode overlay) is running. Bazzite only."""
    return IS_BAZZITE and bool(_pids(OGUI_RE))


def _game_running():
    # exact names only: a -f pattern also matches shells whose command line quotes these words
    # reaper wraps every launched game; pv-adverb/srt-bwrap also host steamwebhelper
    if not IS_BAZZITE:
        return _proc_running("reaper")   # every other OS: exactly as always
    reapers = _pids("reaper")
    ogui = _pids(OGUI_RE)
    if not ogui:
        return bool(reapers)
    # Bazzite: OpenGamepadUI keeps a reaper of its own alive all session ("A game is running" after every reboot).
    # Count only a reaper Steam started for a game (argv: reaper SteamLaunch AppId=...) with no OpenGamepadUI under it.
    def ppid(p):
        try: return int(open(f"/proc/{p}/stat").read().rsplit(")", 1)[1].split()[1])
        except Exception: return 0
    for r in reapers:
        try: argv = open(f"/proc/{r}/cmdline", "rb").read().split(b"\0")
        except OSError: continue
        if len(argv) < 2 or argv[1] != b"SteamLaunch":
            continue
        under = False
        for o in ogui:
            q = o
            for _ in range(8):
                q = ppid(q)
                if q <= 1: break
                if q == r: under = True; break
        if not under:
            return True
    return False


def _gamescope_env(key):
    _, pid, _ = _sh(["pgrep", "-n", "-x", "gamescope(-wl)?"], 3)
    if not pid:
        return ""
    try:
        with open(f"/proc/{pid}/environ", "rb") as f:
            for item in f.read().split(b"\0"):
                if item.startswith(key.encode() + b"="):
                    return item.split(b"=", 1)[1].decode(errors="replace")
    except OSError:
        pass
    return ""


# ASUS XG Mobile only: its laptop GPU reports power.limit as [N/A] (the driver may not set it), but the cap it really runs
# at is readable as enforced.power.limit (Dynamic Boost / the dock firmware decide it)
XG_FIELDS = ",enforced.power.limit,power.default_limit"


def _clock_limit(bdf):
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


def _nvidia_query(bdf, xg=False):
    fields = ("name,driver_version,temperature.gpu,power.draw,power.limit,power.max_limit,power.min_limit,"
              "clocks.gr,clocks.mem,memory.used,memory.total,utilization.gpu,pcie.link.gen.current,"
              "pcie.link.width.current,fan.speed,clocks.max.graphics") + (XG_FIELDS if xg else "")
    rc, out, _ = _sh(["timeout", "6", "nvidia-smi", "-i", bdf, f"--query-gpu={fields}", "--format=csv,noheader,nounits"], 8)
    if rc != 0 or not out:
        return {}
    vals = [v.strip() for v in out.split(",")]
    keys = fields.split(",")
    return dict(zip(keys, vals), **({"clock_limit": _clock_limit(bdf)} if xg else {}))


GAME_SCREEN = "/var/lib/nvegpu/game-screen"   # connector Game Mode goes to first (nv-egpu-gamescope-session)
SCREEN_MODE = "/var/lib/nvegpu/screen-mode-"   # + connector: "W H Hz" picked in Screen settings (Game Mode session + desktop login)
HANDHELD_CFG = "/var/lib/nvegpu/handheld-screen.json"   # opt-in passthrough: eGPU renders, a handheld-driven screen shows it
XPW_LIB = f"{USER_HOME}/.local/lib/nv-egpu-buddy/xpw/libxpw.so"   # its display-GPU side (installed when it runs here)
SCREEN_NET = "/var/lib/nvegpu/screen-net.json"   # TV control tricks: paired network TVs (egpu-screen)
_seen_screens = None   # connector -> last time it was seen connected (None until the first check)


def _edid_name(path):
    try:
        e = open(path, "rb").read()[:128]
    except OSError:
        return ""
    i = e.find(b"\0\0\0\xfc\0")
    return e[i + 5:i + 18].split(b"\n")[0].decode(errors="ignore").strip() if i >= 0 else ""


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


def _native_mode(e):
    """Native resolution at its top refresh. Detailed timings describe the real panel (an ultrawide that also
    accepts a 4K signal stays 5120x1440); video codes add refresh rates at that resolution, and only set the
    resolution when the detailed timings stop at 1080p (TVs that list 4K as codes only). 3840 beats DCI 4096."""
    dtds, vics = _edid_modes(e)
    pool = dtds if dtds and max(w * h for w, h, _ in dtds) > 1920 * 1080 else dtds + vics
    if not pool:
        return None
    w, h, _ = max(pool, key=lambda m: (m[0] * m[1] - (m[0] == 4096) * 10 ** 7, m[2]))
    return w, h, max(z for x, y, z in dtds + vics if (x, y) == (w, h))


_hz_best = None
def _best_hz(name, mode):
    """The highest refresh this screen has reported at this resolution. XR glasses without a picture (Game Mode on
    another screen) describe themselves as 60 Hz only, though they run at 120 Hz once they show something."""
    global _hz_best
    if _hz_best is None:
        _hz_best = dict(_settings().get("screen_hz", {}))
    key = f"{name}|{mode[0]}x{mode[1]}"
    if mode[2] > _hz_best.get(key, 0):
        _hz_best[key] = mode[2]; d = _settings(); d["screen_hz"] = _hz_best; _save_settings(d)
    return _hz_best[key]


def _screen_info(conn):
    """('LG TV SSCR2', 'HDMI · 3840x2160 @ 120 Hz · 72"') from the EDID: native mode at its top refresh + size."""
    path = f"/sys/class/drm/{conn}"
    try:
        e = open(path + "/edid", "rb").read()
    except OSError:
        e = b""
    parts = []
    mode = _native_mode(e) if len(e) >= 128 else None
    if mode:
        mode = (*mode[:2], _best_hz(_edid_name(path + "/edid"), mode))
        parts.append("{}x{} @ {} Hz".format(*mode))
    if len(e) >= 128 and e[21] and e[22]:
        parts.append(f'{round((e[21] ** 2 + e[22] ** 2) ** 0.5 / 2.54)}"')
    port = conn.split("-", 1)[1] if "-" in conn else conn
    port = "HDMI" if port.startswith("HDMI") else "DisplayPort" if port.startswith("DP") else port
    return _edid_name(path + "/edid"), " · ".join([port] + parts)


def _displays(bdf):
    outs = []
    base = f"/sys/bus/pci/devices/{bdf}/drm"
    try:
        for card in os.listdir(base):
            if not re.match(r"card\d+$", card):
                continue
            for c in os.listdir(f"/sys/class/drm"):
                if c.startswith(card + "-") and _read(f"/sys/class/drm/{c}/status") == "connected":
                    outs.append({"name": c.split("-", 1)[1], "enabled": _read(f"/sys/class/drm/{c}/enabled") == "enabled",
                                 **dict(zip(("model", "detail"), _screen_info(c)))})
    except OSError:
        pass
    return outs


_screen_states = {}; _screen_states_t = 0.0; _screen_lock = threading.Lock()


def _screen_state(name):
    """in-use / other-input / off / standby / unknown for an eGPU screen. egpu-screen asks the screen itself (DDC/CI, CEC
    or the network, slow when a TV is off), so this is refreshed in the background at most every 20 s."""
    global _screen_states_t
    if time.time() - _screen_states_t > 20 and _screen_lock.acquire(blocking=False):
        _screen_states_t = time.time()
        def refresh():
            global _screen_states
            try:
                out = _sh([f"{SBIN}/egpu-screen", "list"], 30)[1]
                _screen_states = {j["connector"]: j["state"] for j in (json.loads(l) for l in out.splitlines() if l.startswith("{"))}
            finally:
                _screen_lock.release()
        threading.Thread(target=refresh, daemon=True).start()
    return _screen_states.get(name, "")


# XR glasses identify themselves by the display name in their EDID. Brands only (models change every year).
# video glasses that show up as a USB-C screen (AI / standalone glasses without a video input are left out)
XR_BRANDS = ("viture", "xreal", "nreal", "rayneo", "rokid", "legion glasses", "nxtwear", "rog xreal", "dream glass",
             "lenovo glasses", "tcl glasses")


_game_res_out = None   # the Game Mode screen game_res_sync saw last


def _game_screen_res():
    """'3840x1200' when the screen Game Mode is on (not the built-in one) is bigger than Steam's 1920x1080, else ''."""
    out = _gamescope_env("OUTPUT_CONNECTOR").split(",")[0]
    if not out or out == "*" or out.startswith("eDP"):
        return ""
    handheld = _gamescope_env("NV_EGPU_GAMESCOPE_HANDHELD_GPU") == "1"
    for c in glob.glob(f"/sys/class/drm/card[0-9]*-{out}"):
        if _read(c + "/status") == "connected" and bool(glob.glob(c.split("-")[0] + "-eDP-*")) == handheld:   # the handheld's GPU or the eGPU
            try: e = open(c + "/edid", "rb").read()
            except OSError: e = b""
            n = _native_mode(e) if len(e) >= 128 else None
            return f"{n[0]}x{n[1]}" if n and (n[0] > 1920 or n[1] > 1080) else ""
    return ""


def _handheld_screens_now():
    """Connected screens driven by the handheld's own GPU: the built-in panel and USB-C displays (e.g. XR glasses)."""
    cards = {os.path.basename(c).split("-")[0] for c in glob.glob("/sys/class/drm/card[0-9]*-eDP-*")}
    out = []
    for card in cards:
        for c in sorted(glob.glob(f"/sys/class/drm/{card}-*")):
            conn = os.path.basename(c).split("-", 1)[1]
            if conn.startswith("Writeback") or _read(c + "/status") != "connected":
                continue
            model, detail = _screen_info(os.path.basename(c))
            brand = next((b for b in XR_BRANDS if b in (model or "").lower()), ""); xr = bool(brand)
            out.append({"name": conn, "builtin": conn.startswith("eDP"), "model": "Built-in screen" if conn.startswith("eDP") else (model or conn),
                        "detail": detail, "xr": xr, "brand": brand})
    return out


# XR glasses drop off and reconnect about once a second while Game Mode is on another screen (no picture -> they reset
# their link): keep a screen listed for 20 s after it was last seen, so its option does not flicker on the main page.
_hh_seen = {}
def _handheld_screens():
    now = time.monotonic(); cur = _handheld_screens_now()
    for d in cur:
        _hh_seen[d["name"]] = (now, d)
    names = {d["name"] for d in cur}
    return cur + [d for n, (t, d) in list(_hh_seen.items()) if n not in names and now - t < 20]


def _handheld_cfg():
    try:
        return json.load(open(HANDHELD_CFG))
    except (OSError, ValueError):
        return {}


def _dock_present():
    """A Thunderbolt/USB4 device is enumerated (the enclosure is still plugged in)."""
    import glob as _g
    # host routers are "<domain>-0"; a plugged enclosure/dock has a non-zero route such as "0-2" or "0-2.1"
    return any(re.match(r"^\d+-[1-9]", os.path.basename(d)) and os.path.exists(d + "/device_name") for d in _g.glob("/sys/bus/thunderbolt/devices/*-*"))


def _heal_audio():
    """A detach stops WirePlumber to release the eGPU audio card; if it never came back (interrupted detach), restart it."""
    if os.path.exists(GM_PENDING) or _json(GM_STATUS).get("state") == "DETACHING":
        return
    base = ["runuser", "-u", USER, "--", "env", *[f"{k}={v}" for k, v in RUNENV.items()], "systemctl", "--user"]
    rc, out, _ = _sh(base + ["is-active", "wireplumber.service"], 5)
    if out.strip() == "inactive":
        _sh(base + ["start", "wireplumber.service"], 10); decky.logger.info("wireplumber was down; started it")


def _unstick_audio_detach():
    """AMD / Intel Safe Detach up to 0.7.235 removed the eGPU while PipeWire still had its HDMI sound card open: the
    remove waits in snd_card_free for good ("Releasing the eGPU"). Coming in with the update that fixes it, let PipeWire
    go (wireplumber stopped, pipewire restarted without it), so the waiting detach finishes; then sound back."""
    def stuck():
        for d in glob.glob("/proc/[0-9]*/wchan"):
            if _read(d).strip() == "snd_card_free":
                return True
        return False
    if not stuck():
        return
    base = ["runuser", "-u", USER, "--", "env", *[f"{k}={v}" for k, v in RUNENV.items()], "systemctl", "--user"]
    decky.logger.info("a Safe Detach waits for the eGPU sound card: releasing PipeWire")
    subprocess.run(base + ["stop", "wireplumber"], capture_output=True, timeout=30)
    subprocess.run(base + ["restart", "pipewire"], capture_output=True, timeout=30)
    for _ in range(60):
        if not stuck():
            break
        time.sleep(1)
    subprocess.run(base + ["start", "wireplumber"], capture_output=True, timeout=30)
    decky.logger.info("sound card released" if not stuck() else "the detach still waits for the sound card")


def _settle_detach_status(st, bdf, dock_present):
    if st.get("state") not in ("SAFE_COMPLETE", "DETACHED"):
        return st
    # Attach can restore PCI without unplugging the dock or between two polls.
    if bdf and not _track():
        settled = {"state": "ATTACHED", "message": "The eGPU is attached again."}
    elif not bdf and not dock_present:
        settled = {"state": "IDLE", "message": "eGPU disconnected."}
    else:
        settled = None
    # Shell writers take the same lock before truncating the status.
    try:
        with open(GM_STATUS, "r+") as f:
            fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
            current = json.load(f)
            if settled is None or current != st:
                return current
            f.seek(0)
            f.write(json.dumps(settled))
            f.truncate()
    except (OSError, ValueError):
        return {}
    return settled


def _audio_sink():
    rc, out, _ = _sh(["runuser", "-u", USER, "--", "env", *[f"{k}={v}" for k, v in RUNENV.items()], "pactl", "get-default-sink"], 5)
    if rc != 0: return ""
    if out.startswith("@"):   # PipeWire may answer with the placeholder; resolve it from the server info
        _, info, _ = _sh(["runuser", "-u", USER, "--", "env", *[f"{k}={v}" for k, v in RUNENV.items()], "pactl", "info"], 5)
        out = next((l.split(":", 1)[1].strip() for l in info.splitlines() if l.startswith("Default Sink:")), "")
    return "" if out.startswith("@") else out


def _audio_report():
    """Sound distortion / crackle evidence: the output, its format and latency, PipeWire's clock, dropouts (xruns) per
    stream, sound warnings this boot, and the temperatures (a long heavy session that heats up shows here)."""
    u = ["runuser", "-u", USER, "--", "env", *[f"{k}={v}" for k, v in RUNENV.items()]]
    out = [f"default output: {_audio_sink() or '?'}"]
    sinks = _sh(u + ["pactl", "list", "sinks"], 8)[1]
    out += [l.strip() for l in sinks.splitlines() if re.match(r"\s*(Name|Description|State|Sample Specification|Latency|Mute|Volume):", l)]
    clk = re.findall(r"key:'(clock\.[\w-]+)' value:'([^']*)'", _sh(u + ["pw-metadata", "-n", "settings"], 5)[1])
    out.append("PipeWire clock: " + (" · ".join(f"{k}={v}" for k, v in clk) or "?"))
    top = _sh(u + ["pw-top", "-b", "-n", "3"], 10)[1].splitlines()
    h = max((i for i, l in enumerate(top) if "QUANT" in l), default=0)   # the last of the 3 samples
    out += ["", "streams (pw-top, ERR = dropouts since they started):"] + [l[:200] for l in top[h:h + 40]]
    jn = _sh(["journalctl", "-b", "0", "-o", "short-iso", "--no-pager", "--grep", "pipewire|wireplumber|xrun|underrun|spa\\.alsa|snd_hda|hda_intel|hdmi.*audio"], 15)[1].splitlines()
    jn = [l for l in jn if not l.startswith("-- ")]
    out += ["", f"sound warnings this boot (last 40 of {len(jn)}):"] + [l[:300] for l in jn[-40:]]
    temps = []
    for z in sorted(glob.glob("/sys/class/thermal/thermal_zone*")):
        v = _read(z + "/temp")
        if v.isdigit(): temps.append(f"{_read(z + '/type')} {int(v) // 1000} °C")
    out += ["", "temperatures now: " + (" · ".join(temps) or "?")]
    return out


def _ssl_ctx():
    """Decky's bundled Python has no CA store; use the distro's bundle."""
    for ca in ("/etc/ssl/certs/ca-certificates.crt", "/etc/pki/tls/certs/ca-bundle.crt", "/etc/ssl/cert.pem"):
        if os.path.exists(ca): return ssl.create_default_context(cafile=ca)
    try:
        import certifi; return ssl.create_default_context(cafile=certifi.where())
    except Exception:  # noqa: BLE001
        return ssl.create_default_context()

def _get(url, timeout=30):
    with urllib.request.urlopen(url, timeout=timeout, context=_ssl_ctx()) as r: return r.read()

def _download(url, dst):
    with urllib.request.urlopen(url, timeout=120, context=_ssl_ctx()) as r, open(dst, "wb") as f: shutil.copyfileobj(r, f)


_SYSRUN = {}
def _sysrun_ok():
    """systemd-run can start a transient unit from here. Bazzite refuses it from Decky ("Failed to start transient
    service unit: Connection reset by peer"); there the helpers run as Decky's own children instead."""
    if not IS_BAZZITE:
        return True   # every other OS: systemd-run as always, no probe
    if "ok" not in _SYSRUN:
        _SYSRUN["ok"] = bool(shutil.which("systemd-run")) and _sh(["systemd-run", "--quiet", "--wait", "--collect", "true"], 20)[0] == 0
    return _SYSRUN["ok"]


def _spawn_root_job(name, cmd):
    """Run a privileged, long-running helper as a transient system service: outside Decky's cgroup, so a Decky
    restart cannot kill it half-way, and with Decky's library path stripped."""
    unit = f"egpu-buddy-{name}-{int(time.time())}"
    if not _sysrun_ok():
        # Bazzite: the installed job runner (egpu-buddy-jobs.path) starts it as the real unit <unit>, so `systemctl
        # is-active <unit>` and a Decky restart behave exactly as with systemd-run
        if os.path.isdir("/run/nvegpu/jobs") and os.path.exists("/etc/systemd/system/egpu-buddy-jobs.path"):
            tmp = f"/run/nvegpu/.{unit}.job.tmp"   # written OUTSIDE the watched directory, then moved in whole
            with open(tmp, "w") as f:
                json.dump({"unit": unit, "log": f"/tmp/egpu-buddy-{name}.log", "cmd": cmd}, f)
            os.rename(tmp, f"/run/nvegpu/jobs/{unit}.job")
            return unit
        subprocess.Popen(cmd, env=_clean_env(), stdout=open("/tmp/egpu-buddy-" + name + ".log", "a"), stderr=subprocess.STDOUT, start_new_session=True)
        return unit
    subprocess.Popen(["systemd-run", "--collect", "--quiet", "--unit", unit, "-p", "StandardOutput=append:/tmp/egpu-buddy-" + name + ".log",
                      "-p", "StandardError=inherit", *cmd], env=_clean_env(), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return unit


VRAM_FLAG = "/etc/nv-egpu-buddy/vram-test-patch"; VRAM_PATCH = "190-nvidia-rm-dma-mapping-unlink-only-if-inserted.patch"
def _vram_loaded():
    """The loaded nvidia module is the installed file (its build ID is in it): the installed build is the one running."""
    try:
        n = open("/sys/module/nvidia/notes/.note.gnu.build-id", "rb").read()
        nz, dz = int.from_bytes(n[0:4], "little"), int.from_bytes(n[4:8], "little"); bid = n[12 + ((nz + 3) & ~3):][:dz]
        f = _sh(["modinfo", "-n", "nvidia"], 5)[1].strip()
        data = subprocess.run(["zstd", "-dcq", f] if f.endswith(".zst") else ["xz", "-dcq", f] if f.endswith(".xz") else ["cat", f], capture_output=True, timeout=30).stdout
        return len(bid) >= 16 and bid in data
    except (OSError, subprocess.SubprocessError):
        return False
TRIAL_STATE = "/var/lib/nvegpu/driver-trial"; TRIAL_LOG = "/var/log/egpu-driver-trial.log"


def _trial():
    """The driver switch (to the main driver 620; formerly the beta driver trial) as the system records it (survives Decky restarts and reboots)."""
    d = {}
    for line in _read(TRIAL_STATE).splitlines():
        if "=" in line: k, v = line.split("=", 1); d[k] = v
    d["running"] = d.get("state", "") in ("building", "attempting", "reverting")
    return d


_ALLY_XGM = None
def _ally_xgm():
    """ROG Ally / ASUS XG Mobile, by the project's gate: egpu-detect says rog-ally, or an XG Mobile was seen. Cached once true
    (the marker only ever appears); egpu-detect is asked at most once a minute while false."""
    global _ALLY_XGM
    if _ALLY_XGM is True: return True
    if os.path.exists("/var/lib/nvegpu/xg-mobile-seen"): _ALLY_XGM = True; return True
    if _ALLY_XGM is None or time.time() - _ALLY_XGM > 60:
        _ALLY_XGM = True if _sh([f"{SBIN}/egpu-detect", "--device"], 5)[1].strip() == "rog-ally" else time.time()
    return _ALLY_XGM is True


_fit = {"key": None, "v": ("", "")}
def _driver_fit():
    """Does the installed NVIDIA driver run the connected card (egpu-detect --driver-fit): (verdict, name).
    Verdict: "" = yes, or nothing to say; needs-580 (a GTX 10 series card on the main driver), needs-main, unsupported.
    Asked again only when the card or the installed module changes (this is polled every few seconds)."""
    bdf = _gpu_bdf()
    if not bdf or _track() or _installed_vendor() != "nvidia" or not os.path.exists(DETECT): return ("", "")
    mod = _sh(["modinfo", "-n", "nvidia"], 5)[1].strip()
    try: key = (_read(f"/sys/bus/pci/devices/{bdf}/device").strip(), mod, os.stat(mod).st_mtime)
    except OSError: key = None   # no module installed: nothing to compare with
    if key is None: return ("", "")
    if _fit["key"] != key:
        rc, out, _ = _sh([DETECT, "--driver-fit", bdf], 10)
        v, _, name = out.strip().partition(" ")
        if rc != 0: return ("", "")
        _fit.update(key=key, v=(v if v in ("needs-580", "needs-main", "unsupported") else "", name))
    return _fit["v"]


FIT_TEXT = {"needs-580": "This {} needs the GTX 10 series driver. Setup & updates > NVIDIA driver installs it for you.",
            "needs-main": "This card needs the main NVIDIA driver. Setup & updates > NVIDIA driver switches to it for you.",
            "unsupported": "This NVIDIA card is not supported. EGPU Buddy runs GTX 10, GTX 16 and RTX 20 or newer cards."}


def _trial_block():
    """Why a driver change cannot start now ('' = it can)."""
    if _trial()["running"]: return "A driver change is already running."
    if not _gamescope_running(): return "Start it from Game Mode."
    if _game_running(): return "Close the running game first."
    if not _gpu_bdf() and not os.path.exists("/sys/module/nvidia"):
        return "Connect the eGPU first: the new driver is tested on it."
    return ""


# beta driver trial progress, read from its log the same way the install progress is: (line prefix, percent, label).
# Percentages follow the measured 615 run on a Legion Go 2 (detach 40 s, compile 85 s / ~13,700 lines, DKMS 100 s, attach 15 s).
TRIAL_STAGES = (("Safe Detach (", 3, "Safely detaching the eGPU"),
    ("building the NVIDIA userspace nvidia-utils", 8, "Downloading NVIDIA's driver (about 530 MB) and packaging its libraries"),
    ("building the NVIDIA userspace lib32", 22, "Packaging the 32-bit libraries"),
    ("== creating the build environment", 10, "Downloading the build tools (SteamOS, 1.3 GB)"), ("== kernel headers:", 20, "Kernel headers downloaded"),
    ("==> Making package: nvidia-open-egpu", 32, "Preparing the patched driver"), ("==> Starting prepare()", 34, "Applying the eGPU patches"),
    ("==> Starting build()", 36, "Compiling the patched driver"), ("==> Finished making: nvidia-open-egpu", 60, "Installing the driver"),
    ("==> dkms install", 64, "Building the modules for this kernel (1-2 minutes)"), ("installed: nvidia-open-egpu-dkms", 86, "Driver installed"),
    ("== assembling the system extension", 80, "Collecting the driver files"), ("== packing the extension image", 84, "Packing the driver image"),
    # Bazzite (egpu-bazzite-driver): one container run builds the modules and packages NVIDIA's libraries
    ("downloading NVIDIA's module source", 6, "Downloading NVIDIA's driver source"), ("downloading kernel-devel", 8, "Downloading the kernel headers"),
    ("building the patched NVIDIA driver", 12, "Building the driver (10-20 minutes)"), ("built the patched NVIDIA driver", 84, "Driver built"),
    ("[attempting]", 88, "Attaching the eGPU with the new driver"))
TRIAL_REVERT = (("[reverting]", 10, "Putting the previous driver back"), ("Safe Detach (", 15, "Safely detaching the eGPU"),
    ("==> dkms install", 40, "Rebuilding the previous driver's modules (1-2 minutes)"), ("the tested driver", 80, "Previous driver back; attaching the eGPU"),
    ("the previous driver", 80, "Previous driver back; attaching the eGPU"))   # 0.7.220 wording; the line above for older logs
TRIAL_SPAN = {"==> Starting build()": (13700, 60)}


def _trial_progress():
    """(percent, label) of the trial in progress, from its log since the trial started."""
    try:
        lines = open(TRIAL_LOG, errors="replace").read().splitlines()
    except OSError:
        return 0, ""
    start = max((i for i, l in enumerate(lines) if l[20:].startswith("==== ") and "driver trial:" in l), default=0)
    table, pct, label, span, base, n, driver = TRIAL_STAGES, 0, "Starting", None, 0, 0, False
    for l in lines[start:]:
        body = l[20:] if l[:4].isdigit() else l   # strip the "YYYY-MM-DD HH:MM:SS " prefix the trial adds
        if body.startswith("[reverting]"): table, pct, span = TRIAL_REVERT, 0, None
        if body.startswith("==> Making package: nvidia-open-egpu"): driver = True
        for marker, p, lab in table:
            # makepkg's generic markers also appear while the NVIDIA libraries are packaged: count them for the driver only
            if body.startswith(marker) and (driver or marker not in ("==> Starting prepare()", "==> Starting build()")):
                pct, label, span, base, n = max(pct, p), lab, TRIAL_SPAN.get(marker), p, 0; break
        else:
            if span: n += 1; pct = max(pct, base + (span[1] - base) * min(n / span[0], 1.0))
    return round(pct), label


def _operation_in_progress():
    st = _json(GM_STATUS).get("state", "")
    return os.path.exists(GM_PENDING) or st in ("DETACHING", "SWITCHING") or _setup["busy"] or _game_running() or _trial()["running"]


def _slog(msg, progress=None):
    _setup["step"] = msg
    if progress is not None:
        _setup["progress"] = progress
    try:
        with open(SETUP_LOG, "a") as f:
            f.write(f"{time.strftime('%H:%M:%S')} {msg}\n")
    except OSError:
        pass


def _notify(text):
    d = _settings(); d["notice"] = text; _save_settings(d)


# NV GPU Buddy track (EXPERIMENTAL: a BUILT-IN NVIDIA card, desktop / laptop; install-nv-gpu-buddy.sh). Every branch below that
# tests _track() is for that mode only; an eGPU install never has the file and runs the old code.
TRACK_F = "/etc/nv-egpu-buddy/track"
NV_MARK = "NV GPU Buddy:"   # the release-note line that marks a release for the NV GPU Buddy mode (CLAUDE.md)


def _track():
    return _read(TRACK_F).strip() == "nv-gpu-buddy"


_machine_cache = {"t": 0.0, "v": ""}
def _machine():
    """egpu-detect --machine (handheld | nv-desktop BDF | nv-laptop BDF | pc-no-nv | egpu): only SUGGESTS the NV GPU Buddy
    mode before a first install; the user confirms it. Cached a minute (it reads sysfs only)."""
    if time.time() - _machine_cache["t"] > 60:
        det = next((d for d in (f"{SBIN}/egpu-detect", os.path.join(PLUGIN_DIR, "egpu-detect")) if os.path.exists(d)), "")
        _machine_cache.update(t=time.time(), v=(_sh(["bash", det, "--machine"], 5)[1].strip() if det else "") or "egpu")
    return _machine_cache["v"]


def _nv_restart_steam():
    """NV GPU Buddy: Steam restarts with its Game Mode settings (the loader, the Big Art fix); gamescope stays stock."""
    base = ["runuser", "-u", USER, "--", "env", *[f"{k}={v}" for k, v in RUNENV.items()], "systemctl", "--user"]
    if _sh(base + ["cat", "steam-launcher.service"], 5)[0] == 0:
        _sh(base + ["restart", "--no-block", "steam-launcher.service"], 10)
    else:   # gamescope-session-plus (Bazzite and others): the whole session, its hook is read at start
        _sh(base + ["restart", "--no-block", "gamescope-session-plus@steam.service"], 10)


def _installed_vendor():
    """Which install was chosen: 'amd' skips the NVIDIA driver. Nothing was connected at install
    time for most people, so this is a CHOICE, not a detection, and it can turn out to be wrong."""
    try:
        return open("/etc/nv-egpu-buddy/gpu-vendor").read().strip() or "nvidia"
    except OSError:
        return "nvidia"


def _egpu_on_bus():
    """A display-class PCI device that is not the one driving the built-in panel."""
    try:
        internal = ""
        for c in glob.glob("/sys/class/drm/card*-eDP-*"):
            internal = os.path.basename(os.path.realpath(os.path.join(c.rsplit("-eDP-", 1)[0], "device")))
            break
        for d in sorted(glob.glob("/sys/bus/pci/devices/*")):
            if os.path.basename(d) == internal:
                continue
            try:
                cls = open(os.path.join(d, "class")).read().strip()
                ven = open(os.path.join(d, "vendor")).read().strip()
            except OSError:
                continue
            if cls.startswith(("0x0300", "0x0302", "0x0380")):
                return {"0x10de": "nvidia", "0x1002": "amd", "0x8086": "intel"}.get(ven, ven)
    except Exception:
        pass
    return ""


DRIVER_JOBS = ("egpu-buddy-driver-build.service", "egpu-driver-prebuild.service", "egpu-buddy-driver-repack.service")
def _driver_job():
    """The background driver build the self-heal (new kernel after a SteamOS update), the prebuild timer (staged update) or
    a re-pack is running now; '' = none. While one runs, the plugin says so instead of offering an install, and an install
    does not start a second build next to it (seen: a forced restart into an update, then "install drivers")."""
    for u in DRIVER_JOBS:
        if _sh(["systemctl", "show", "-p", "ActiveState", "--value", u], 3)[1] in ("active", "activating"):
            return u
    return ""


def _driver_ready():
    """The NVIDIA kernel module is resolvable for the running kernel (what the attach gate checks as well)."""
    return not shutil.which("pacman") or _sh(["modinfo", "-n", "nvidia"], 5)[0] == 0


def _expect():
    """Honest duration for the confirm dialog and the progress view."""
    if not shutil.which("steamos-readonly"):
        return "several minutes"
    if _driver_ready():
        return "about a minute (the driver is already built)"
    if glob.glob("/home/.egpu-buddy*/buildroot/usr/bin/makepkg"):   # 610 or 620/615 build root
        return "about 5-10 minutes (the build tools are already downloaded)"
    return "10-20 minutes the first time, mostly downloads (about 2 GB)"


def _fetch_payload(version=None):
    """Return the path of the verified release tarball: bundled payload/ if present, else downloaded."""
    version = version or PAYLOAD_VERSION
    name = f"EGPU-Buddy-{version}.tar.gz"
    if not os.path.exists(os.path.join(PLUGIN_DIR, "payload", name)) and os.path.exists(os.path.join(PLUGIN_DIR, "payload", f"SteamOS-{name}")):
        name = f"SteamOS-{name}"   # a payload bundled before the rename
    local = os.path.join(PLUGIN_DIR, "payload", name)
    if os.path.exists(local):
        _slog(f"using bundled payload {name}", 3)
        return local
    base = f"https://github.com/{REPO}/releases/download/v{version}/"
    sums = _get(base + "SHA256SUMS").decode()
    if not any(l.strip().endswith(" " + name) for l in sums.splitlines()):   # releases before the rename: the old name only
        name = f"SteamOS-{name}"
    dst = f"/tmp/{name}"
    _slog(f"downloading {name} (no bundled payload)", 2)
    _download(base + name, dst)
    want = next((l.split()[0] for l in sums.splitlines() if l.strip().endswith(" " + name)), "")
    got = hashlib.sha256(open(dst, "rb").read()).hexdigest()
    if not want or want != got:
        raise RuntimeError("checksum mismatch on the downloaded payload")
    _slog("checksum ok")
    return dst


def _run_logged(cmd, env, cwd):
    """Run the installer, stream its output into the log, and turn its stage lines into progress."""
    # Run the installer in its OWN transient systemd unit: on SteamOS the driver build takes 10-20 minutes, and as a child
    # of Decky it would die with any Decky/Steam restart. --pipe keeps the output streaming back for the progress bar.
    span = None; base = 0; n = 0
    with open(SETUP_LOG, "a") as log:
        def feed(line):
            nonlocal span, base, n
            clean = ANSI.sub("", line.rstrip())
            log.write(clean + "\n"); log.flush()
            for marker, pct, label in STAGES:
                if clean.startswith(marker):
                    log.write(f"{time.strftime('%H:%M:%S')} [{pct}%] {label}\n")
                    _setup["step"] = label; _setup["progress"] = max(_setup["progress"], pct); span = SPAN.get(marker); base = pct; n = 0
                    break
            else:
                if span:   # real progress inside the compile: lines seen / lines expected
                    n += 1; _setup["progress"] = max(_setup["progress"], base + (span[1] - base) * min(n / span[0], 1.0))
        keep = [f"--setenv={k}={v}" for k, v in env.items() if k.startswith("EGPU_") or k in ("HOME", "PATH", "STOCK_GAMESCOPE_SESSION")]
        unit = f"egpu-buddy-setup-{int(time.time())}"
        if IS_BAZZITE and shutil.which("systemd-run"):
            # Bazzite: Decky may start a unit but not hand it its own stdin/stdout (--pipe: "Failed to start transient
            # service unit: Connection reset by peer", nothing was installed). The unit writes to a file instead, read
            # back here as it grows; the installer still runs outside Decky (a Decky restart cannot cut the driver build).
            os.makedirs("/run/nvegpu", exist_ok=True); out = f"/run/nvegpu/{unit}.log"; open(out, "w").close()   # not /tmp: Decky may have its own
            pr = subprocess.Popen(["systemd-run", "--quiet", "--wait", "--collect", f"--unit={unit}", f"--working-directory={cwd}",
                                   "--property=TimeoutStartSec=7200", f"--property=StandardOutput=append:{out}",
                                   "--property=StandardError=inherit", *keep, *cmd],
                                  stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, env=env, cwd=cwd, text=True)
            with open(out) as f:
                buf = ""
                while True:
                    chunk = f.read()
                    if chunk:
                        buf += chunk; *lines, buf = buf.split("\n")
                        for line in lines: feed(line)
                    elif pr.poll() is not None:
                        break
                    else:
                        time.sleep(0.5)
                if buf: feed(buf)
            rc = pr.wait(); err = (pr.stderr.read() or "").strip()
            try: os.unlink(out)
            except OSError: pass
            if not ("Failed to start transient" in err or "Connection reset" in err):
                return rc
            feed(f"(systemd-run refused: {err}; running the installer directly)")
        elif shutil.which("systemd-run") and _sysrun_ok():
            cmd = ["systemd-run", "--quiet", "--wait", "--pipe", "--collect", f"--unit={unit}",
                   f"--working-directory={cwd}", "--property=TimeoutStartSec=7200", *keep, *cmd]
        pr = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, env=env, cwd=cwd, text=True)
        for line in pr.stdout:
            feed(line)
        return pr.wait()


def _clean_env(**extra):
    """Decky's bundled Python sets LD_LIBRARY_PATH to its own libraries; system binaries (bash!) must not see it."""
    e = dict(os.environ)
    for k in ("LD_LIBRARY_PATH", "LD_PRELOAD", "LD_AUDIT", "PYTHONPATH", "PYTHONHOME"):
        e.pop(k, None)
    e.update(extra); return e


def _kernel_choices():
    """AMD / Intel installs: the user's answer per startup setting ([{id, state: yes|no|ask|blocked, by}]); empty on NVIDIA (GitHub #19)."""
    if _installed_vendor() != "amd" or not os.path.exists("/etc/nv-egpu-buddy/kernel-choice"): return []
    rc, out, _ = _sh([f"{SBIN}/egpu-kernel-cmdline", "--choices"], 5)
    return [dict(zip(("id", "state", "by"), l.split())) for l in out.splitlines() if len(l.split()) in (2, 3)] if rc == 0 else []


def _cmdline_reboot_needed():
    """True only when the RUNNING kernel lacks parameters this software needs."""
    if not os.path.exists(f"{SBIN}/egpu-kernel-cmdline"):
        return False
    return _sh([f"{SBIN}/egpu-kernel-cmdline", "--check"], 5)[0] != 0


# Files Game Mode only reads when it starts (session script, gamescope build and its shims, gamescope scripts, the session
# and Steam launcher drop-ins). An install asks for a Game Mode restart only when one of these actually changed;
# everything else it installs takes effect at once or the next time it is used.
def _session_files():
    h = USER_HOME
    # exact names and the suffixes gamescope/systemd load: the installer's .bak copies must not count as changes
    pats = [".local/bin/nv-egpu-gamescope-session", ".local/bin/nv-egpu-gamescope-steam-scale-clamp",
            ".local/bin/nv-egpu-gamescope-sdr-clamp", ".local/bin/steam-egpu-vk.sh", ".local/lib/nv-egpu-buddy/gamescope-shim/gamescope",
            ".local/lib/nv-egpu-buddy/nv-egpu-gamescope-format-filter.so", ".local/gamescope-gbm/usr/bin/gamescope",
            ".config/gamescope/scripts/*.lua", ".config/systemd/user/gamescope-session.service.d/*.conf",
            ".config/systemd/user/steam-launcher.service.d/*.conf"]
    return sorted(f for p in pats for f in glob.glob(os.path.join(h, p)) if os.path.isfile(f))


def _session_fingerprint():
    out = {}
    for f in _session_files():
        try:
            with open(f, "rb") as fh: out[f] = hashlib.sha256(fh.read()).hexdigest()
        except OSError: pass
    return out


def _setup_worker(action, with_driver=False, version=None, vendor=""):
    env = _clean_env(EGPU_TARGET_USER=USER, HOME=USER_HOME, EGPU_AUTO_YES="1", EGPU_ACCEPT_UNTESTED="1" if _accepted() else "0")
    try:
        if action == "install":
            before = _session_fingerprint(); _setup["gm_restart"] = False
            tgz = _fetch_payload(version)
            _slog(f"extracting to {SYSDIR}", 5)
            # the offline restore caches (driver packages, ~450 MB, and kernel modules) outlive a release: wiping them
            # with the old release made every update download them again (over a minute stuck at 90%)
            keep = {n: f"{SYSDIR}.{n}-keep" for n in ("pkgcache", "modcache") if os.path.isdir(f"{SYSDIR}/{n}")}
            for n, k in keep.items():
                shutil.rmtree(k, ignore_errors=True); os.rename(f"{SYSDIR}/{n}", k)
            shutil.rmtree(SYSDIR, ignore_errors=True); os.makedirs(os.path.dirname(SYSDIR), exist_ok=True)
            with tarfile.open(tgz) as t:
                top = t.getnames()[0].split("/")[0]; t.extractall(os.path.dirname(SYSDIR))
            os.rename(os.path.join(os.path.dirname(SYSDIR), top), SYSDIR)
            for n, k in keep.items():
                shutil.rmtree(f"{SYSDIR}/{n}", ignore_errors=True); os.rename(k, f"{SYSDIR}/{n}")
            subprocess.run(["chown", "-R", USER, SYSDIR], env=_clean_env())
            comps = SETUP_COMPONENTS + (",driver" if (shutil.which("pacman") or IS_BAZZITE) and "driver" not in SETUP_COMPONENTS and os.environ.get("EGPU_SETUP_NO_DRIVER") != "1" else "")
            env.update(EGPU_COMPONENTS=comps, EGPU_PREBUILT_GAMESCOPE=f"{SYSDIR}/prebuilt/gamescope-gbm")
            _slog("running install.sh", 6)
            # An AMD (or Intel) eGPU skips the two NVIDIA-only components: the patched nvidia-open
            # build, which is the long part of an install, and the GBM-scanout gamescope, which only
            # exists to fix the NVIDIA scan-out corruption. Everything else is vendor-neutral.
            # "" = keep the vendor this machine was set up for (install.sh reads it): an update never switches it
            _argv = ["bash", f"{SYSDIR}/install.sh"] + ({"amd": ["--amd"], "nvidia": ["--nvidia"]}.get(vendor, []))
            if vendor in ("nv-gpu-buddy", "nv-gpu-buddy-card"):   # chosen and confirmed twice in the plugin (NV GPU Buddy)
                env.update(EGPU_TRACK="nv-gpu-buddy", EGPU_NV_CARD_COMING="1" if vendor == "nv-gpu-buddy-card" else "0")
            rc = _run_logged(_argv, env, SYSDIR)
            if rc == 0:
                _refresh_helper_paths()
            # only a running Game Mode can be behind; otherwise the next start picks the new files up anyway
            _setup["gm_restart"] = rc == 0 and _gamescope_running() and _session_fingerprint() != before
            _slog("Game Mode restart " + ("needed: files it loads at start changed" if _setup["gm_restart"] else "not needed"), 99)
        else:
            if not os.path.exists(f"{SYSDIR}/uninstall.sh"):
                raise RuntimeError("no installed copy to uninstall from")
            env.update(EGPU_KEEP_PLUGIN="1")
            _slog("running uninstall.sh", 10)
            rc = _run_logged(["bash", f"{SYSDIR}/uninstall.sh"], env, SYSDIR)
        _setup["rc"] = rc
        _slog(f"{action} finished rc={rc}" + ("" if rc == 0 else " (see log)"), 100)
        if action == "install":
            _notify(("Installed. Plug the eGPU in when you like." if not _cmdline_reboot_needed()
                     else "Installed. One reboot activates the kernel parameters — the eGPU can stay plugged in.") if rc == 0 else
                    _bazzite_driver_hint() if rc == RC_NO_DRIVER and IS_BAZZITE else
                    "The NVIDIA driver was not built. Keep the eGPU unplugged and open EGPU Buddy." if rc == RC_NO_DRIVER else
                    "Update staged: it finishes by itself on the next reboot. Nothing to unplug." if rc == RC_STAGED else
                    OPT_ERROR if rc == RC_OPT else f"Install failed (rc {rc}). Open EGPU Buddy for details.")
    except Exception as ex:  # noqa: BLE001
        _setup["rc"] = 1
        _slog(f"{action} failed: {ex}")
    finally:
        _setup["busy"] = False




def _untested():
    """Lines describing how this machine differs from the one tested configuration ('' when it matches)."""
    det = os.path.join(PLUGIN_DIR, "egpu-detect")   # copy shipped in the plugin zip for the first install, before /usr/local has it
    for cand in (DETECT, det):
        if os.path.exists(cand):
            rc, out, _ = _sh(["bash", cand, "--untested"], 10)
            return out.strip() if rc == 0 else ""
    return ""


def _accepted():
    """The untested-hardware notice was accepted explicitly in the dialog (an old or partial install does not count)."""
    return bool(_settings().get("accepted_untested")) or os.path.exists("/etc/nv-egpu-buddy/accepted-untested")


def _start_setup(action, with_driver=False, version=None, vendor=""):
    if action == "install":
        error = _refresh_helper_paths()
        if error:
            return {"ok": False, "message": error}
    if action == "install" and _untested() and not _accepted():
        return {"ok": False, "message": "This hardware is untested. Read the notice and accept it first."}
    if _setup["busy"]:
        return {"ok": False, "message": "Setup is already running."}
    _setup.update(busy=True, rc=None, step="starting", progress=0, started=time.time())
    try:
        os.replace(SETUP_LOG, SETUP_LOG + ".prev")   # the previous run stays readable: a retry must not erase the first failure
    except OSError:
        pass
    threading.Thread(target=_setup_worker, args=(action, with_driver, version, vendor), daemon=True).start()
    return {"ok": True, "message": f"{action} started"}


def _drop_stray_plugin_copies():
    """Remove copies of this plugin that older versions left inside homebrew/plugins (Decky would load them as plugins)."""
    import glob
    n = 0
    for d in glob.glob(PLUGIN_LIVE + ".bak*"):
        shutil.rmtree(d, ignore_errors=True); n += 1
    return n


def _nv_name_plugin(d):
    """NV GPU Buddy: Decky lists the plugin under its own name in this mode (plugin.json)."""
    try:
        j = json.load(open(os.path.join(d, "plugin.json")))
        if j.get("name") != "NV GPU Buddy":
            j["name"] = "NV GPU Buddy"; json.dump(j, open(os.path.join(d, "plugin.json"), "w"), indent=2)
    except (OSError, ValueError):
        pass


def _update_plugin_files(version):
    """Replace this plugin with the release's plugin zip (backup kept), then restart Decky detached from ourselves."""
    name = f"EGPU-Buddy-Decky-{version}.zip"; dst = f"/tmp/{name}"
    _download(f"https://github.com/{REPO}/releases/download/v{version}/{name}", dst)
    sums = _get(f"https://github.com/{REPO}/releases/download/v{version}/SHA256SUMS").decode()
    want = next((l.split()[0] for l in sums.splitlines() if l.strip().endswith(" " + name)), "")
    if not want or want != hashlib.sha256(open(dst, "rb").read()).hexdigest(): raise RuntimeError("checksum mismatch on the plugin zip")
    import zipfile
    tmp = f"/tmp/egpu-buddy-plugin-{version}"; shutil.rmtree(tmp, ignore_errors=True); zipfile.ZipFile(dst).extractall(tmp)
    # The backup must NOT live inside homebrew/plugins: Decky loads every folder there as a plugin, found two "EGPU Buddy",
    # and kept running the BACKUP (the old version) after every update. Seen on a real device: "plugin stayed 0.7.20".
    src = os.path.join(tmp, "EGPU-Buddy"); bak = PLUGIN_BACKUP; _drop_stray_plugin_copies()
    shutil.rmtree(bak, ignore_errors=True); shutil.copytree(PLUGIN_LIVE, bak)
    for entry in os.listdir(PLUGIN_LIVE):
        pth = os.path.join(PLUGIN_LIVE, entry); shutil.rmtree(pth, ignore_errors=True) if os.path.isdir(pth) else os.remove(pth)
    for entry in os.listdir(src):
        sp = os.path.join(src, entry); dp = os.path.join(PLUGIN_LIVE, entry)
        shutil.copytree(sp, dp) if os.path.isdir(sp) else shutil.copy2(sp, dp)
    if _track(): _nv_name_plugin(PLUGIN_LIVE)
    subprocess.run(["chown", "-R", USER, PLUGIN_LIVE], env=_clean_env())
    if os.environ.get("EGPU_NO_DECKY_RESTART") != "1":   # test hook
        if _sysrun_ok():
            subprocess.Popen(["systemd-run", "--on-active=5", "--collect", "--quiet", "systemctl", "try-restart", "plugin_loader.service"], env=_clean_env())
        else:
            subprocess.Popen(["sh", "-c", "sleep 5; systemctl try-restart plugin_loader.service"], env=_clean_env(), start_new_session=True)


def _update_worker(version):
    """An update is two separate jobs, PLUGIN FIRST: (1) swap the plugin files (seconds) and let Decky restart; (2) the NEW
    plugin then installs its own bundled system files with its own code and progress view (_continue_update). Old plugin
    code never drives a newer installer."""
    try:
        if _vt(version) > _vt(PAYLOAD_VERSION):
            d = _settings(); d["continue_update"] = version; _save_settings(d)
            _update["state"] = f"updating the plugin to {version}"; _slog(f"updating the plugin to {version}; the system files follow after the restart", 50)
            _update_plugin_files(version)
            _update["state"] = f"plugin {version} installed; restarting"; return
        _update["state"] = f"installing the system files {version}"
        _setup_worker("install", False, version)
        if _setup["rc"] == RC_OPT: raise RuntimeError(OPT_ERROR)
        if _setup["rc"] not in (0, RC_NO_DRIVER, RC_STAGED): raise RuntimeError(f"system files install failed rc={_setup['rc']}")
        _update["state"] = (f"updated to {version}; finishes on the next reboot" if _setup["rc"] == RC_STAGED
                            else f"updated to {version}" + ("; the NVIDIA driver was not built" if _setup["rc"] == RC_NO_DRIVER else "")); _update["available"] = ""
        d = _settings(); d["last_update"] = version; _save_settings(d)
        _reattach_after_update(_setup["rc"] == 0)
    except Exception as ex:  # noqa: BLE001
        d = _settings(); d.pop("continue_update", None); _save_settings(d); _reattach_after_update(False)
        _update["state"] = f"update failed: {ex}"; _update["last_error"] = str(ex); decky.logger.error(f"update failed: {ex}")
    finally:
        _setup["busy"] = False


def _continue_update():
    """Second half of an update, run by the freshly installed plugin after the Decky restart. Also finishes an update that
    was left half done (plugin newer than its installed system files, e.g. a game was running at the time): without this
    the plugin sat behind its own files and only a hidden button could bring it level."""
    d = _settings()
    pending = d.pop("continue_update", None) == PAYLOAD_VERSION
    installed = _read(VERSION_FILE)
    behind = bool(installed) and os.path.exists(PRIV) and _vt(installed) < _vt(PAYLOAD_VERSION) and not (_untested() and not _accepted())
    if not (pending or behind): return
    _save_settings(d)
    if _read(VERSION_FILE) == PAYLOAD_VERSION and os.path.exists(PRIV):
        _notify(f"EGPU Buddy updated to {PAYLOAD_VERSION}."); _reattach_after_update(True); return
    if _setup["busy"] or _game_running():
        _notify(f"EGPU Buddy plugin {PAYLOAD_VERSION} installed. The rest of the update finishes by itself after you close the game.")
        def after_game():
            for _ in range(4320):   # up to 12 hours
                time.sleep(10)
                if not _setup["busy"] and not _game_running():
                    if _read(VERSION_FILE) == PAYLOAD_VERSION: return
                    _setup.update(busy=True, rc=None, step="update", progress=0, started=time.time())
                    try: os.replace(SETUP_LOG, SETUP_LOG + ".prev")
                    except OSError: pass
                    _update_worker(PAYLOAD_VERSION); return
        threading.Thread(target=after_game, daemon=True).start(); return
    if _update_needs_detach() and not _settings().get("reattach_after_update"):   # started from an older plugin without the detach prompt
        _notify(f"EGPU Buddy plugin {PAYLOAD_VERSION} installed. The eGPU is in use: open EGPU Buddy and press Update system integration to finish without a reboot."); return
    _setup.update(busy=True, rc=None, step="update", progress=0, started=time.time())
    try: os.replace(SETUP_LOG, SETUP_LOG + ".prev")
    except OSError: pass
    _update_worker(PAYLOAD_VERSION)


def _update_needs_detach():
    """SteamOS: the system files cannot be written while the eGPU driver is loaded (the update would wait for a reboot)."""
    return bool(shutil.which("steamos-readonly")) and os.path.exists("/sys/module/nvidia")


def _resume_detached_update():
    """An update that asked for Safe Detach first. The detach stops this backend (it holds /dev/nvidia*), so this runs in the
    process that started it AND in the one Decky starts after the detach; whichever sees the driver unloaded carries on."""
    for _ in range(150):
        d = _settings(); p = d.get("detach_for_update")
        if not p: return
        if not os.path.exists("/sys/module/nvidia"):
            d.pop("detach_for_update"); d["reattach_after_update"] = True; _save_settings(d)
            _update["state"] = f"eGPU detached; installing {p['version']}"
            _setup.update(busy=True, rc=None, step="update", progress=0, started=time.time())
            try: os.replace(SETUP_LOG, SETUP_LOG + ".prev")
            except OSError: pass
            _update_worker(p["version"]); return
        if time.time() - p["t"] > 15 and _sh(["systemctl", "is-active", "--quiet", p["unit"]], 5)[0] != 0:   # the detach ended, driver still loaded
            d.pop("detach_for_update"); _save_settings(d)
            _update["state"] = "update not started: Safe Detach did not finish"
            _notify("Safe Detach did not finish, so the update was not started. The eGPU stays attached."); return
        time.sleep(2)


def _reattach_after_update(ok):
    """End of an update that detached the eGPU: attach it again, or say why not."""
    d = _settings()
    if not d.pop("reattach_after_update", None): return
    _save_settings(d)
    if ok and _gamescope_running():
        _spawn_root_job("attach", [REATTACH]); _notify("Update finished: attaching the eGPU again. Game Mode returns to its screen in about 30 seconds.")
    else:
        _notify("The update did not finish, so the eGPU stays detached. Open EGPU Buddy for details; Attach brings it back.")


def _check_update(install=False, manual=False):
    """Compare the installed integration with the latest release; optionally install it (never a first install)."""
    try:
        latest = _latest_release(); _update["checked"] = time.time(); _update["last_error"] = ""
    except Exception as ex:  # noqa: BLE001
        _update["last_error"] = f"check failed: {ex}"; return
    installed = _read(VERSION_FILE)
    # target = the newest of GitHub's latest release and the payload this plugin carries; the integration follows it
    target = latest if _vt(latest) > _vt(PAYLOAD_VERSION) else PAYLOAD_VERSION
    # an update exists when the system files OR this plugin are behind the target (a plugin left behind by an interrupted
    # update is brought level without reinstalling the system files); never before a first install
    newer = bool(installed) and (_vt(target) > _vt(installed) or _vt(target) > _vt(PAYLOAD_VERSION))
    _update["available"] = target if newer else ""
    if newer and install and _untested() and not _accepted():
        return   # untested hardware: only the button (with its dialog) installs, never the background check
    # the 5-minute settle time after a Decky start is for the BACKGROUND install only; a button press acts at once
    if newer and install and not _operation_in_progress() and (manual or time.time() - _started > 300):
        _setup.update(busy=True, rc=None, step="update", progress=0, started=time.time())
        try: os.replace(SETUP_LOG, SETUP_LOG + ".prev")
        except OSError: pass
        threading.Thread(target=_update_worker, args=(target,), daemon=True).start()


# ---- Extras (testing), each off by default: USB4 link speed, support report ---------------------------------------
def _addon(name):
    return bool(_settings().get("addons", {}).get(name))


def _usb4():
    """The eGPU's USB4 / Thunderbolt link as the kernel reports it: total speed, lanes, speed per lane."""
    for dev in sorted(glob.glob("/sys/bus/thunderbolt/devices/*-*")):
        if re.search(r"-0$|:", os.path.basename(dev)) or not _read(f"{dev}/device_name"):
            continue   # the host router and its ports are not the dock
        per = float((re.findall(r"[\d.]+", _read(f"{dev}/rx_speed")) or ["0"])[0]); lanes = int(_read(f"{dev}/rx_lanes") or "0")
        vendor = _read(f"{dev}/vendor_name")   # "GC34X" alone did not say it is an ASUS XG Mobile
        return {"name": " ".join(x for x in (vendor, _read(f"{dev}/device_name")) if x), "per_lane": per, "lanes": lanes, "total": per * lanes,
                "slow": lanes < 2 or per < 20}
    return {}


def _redact(text):
    """No serial numbers, Wi-Fi names, IP / MAC addresses or user / host names in a report that goes public."""
    host = _read("/etc/hostname") or os.uname().nodename
    # IPv4 addresses, but not gamescope's own version (3.16.20.6: four numbers too). Masking it hid which gamescope
    # build a machine runs ("gamescope-egpu-x.x.x.x", "gamescope version x.x.x.x-17-g...": SilverplayerX, 0.7.303)
    text = re.sub(r"(gamescope(?:-egpu-| version | |-)?)?\b((?:\d{1,3}\.){3}\d{1,3})\b",
                  lambda m: m.group(0) if m.group(1) else "x.x.x.x", text)
    text = re.sub(r"\b(?:[0-9a-fA-F]{1,4}:){3,7}[0-9a-fA-F]{1,4}\b", "x:x:x:x", text)
    text = re.sub(r"\b(?:[0-9a-fA-F]{2}[:-]){5}[0-9a-fA-F]{2}\b", "xx:xx:xx:xx:xx:xx", text)
    text = re.sub(r"(?i)(serial(?:\s*number)?|sn|uuid|ssid)(\s*[:=]\s*)\S+", r"\1\2[removed]", text)
    for word in {USER, host} - {""}:
        text = re.sub(rf"\b{re.escape(word)}\b", "[user]" if word == USER else "[host]", text)
    return text


def _hw_line():
    """profile, dock and XG Mobile (attached now or seen before) as egpu-hw-repair recorded them at the last update."""
    d = dict(l.split("=", 1) for l in _read("/var/lib/nvegpu/hardware").splitlines() if "=" in l)
    if not d:
        return "not checked yet"
    # the dock as it is NOW, with its name (the recorded value is from the last update, often taken with nothing plugged
    # in: an Aoostar AG02 read "dock none"); XG Mobile only named when one is or was there - on a phone the line broke after
    # "XG Mobile" and the "no" read like a detected XG Mobile (Legion Go 1 + AG02 report)
    dock = _sh([f"{SBIN}/egpu-detect", "--dock"], 5)[1] or d.get("dock", "?")
    names = [f"{_read(t + '/vendor_name')} {_read(t + '/device_name')}".strip() for t in sorted(glob.glob("/sys/bus/thunderbolt/devices/*-*"))
             if re.fullmatch(r"\d+-\d+", os.path.basename(t)) and _read(t + "/device_name")]
    dock = f"{dock} ({', '.join(names)})" if names and dock != "none" else ("not connected" if dock == "none" else dock)
    xg = d.get("xg_mobile", "")
    xg = f" · ASUS XG Mobile: {xg}" if xg and xg not in ("no", "none", "never", "?") else ""
    return f"{d.get('chip', '?')} · profile {d.get('profile', '?')} · eGPU dock {dock}{xg} · built-in GPU {d.get('igpu', '?')}"


def _xgm_state():
    """ASUS XG Mobile: the settings egpu-xgm saved (fan mode, lights, power target) and its power target loop's last
    reading ("live", only while it runs: written every second)."""
    s = _json("/var/lib/nvegpu/xgm.json") or {}; live = _json("/run/nvegpu/xgm-powercap.json") or {}
    return dict(s, fan=s.get("fan", "auto"), live=live if time.time() - (live.get("t") or 0) < 5 else {})


_dock_cache = {"bdf": None, "label": ""}
def _dock_label(bdf):
    """'ASUS ROG XG Mobile' when the eGPU sits in one (the GPU name alone, "RTX 5070 Ti Laptop GPU", does not say so);
    '' for any other dock. Looked up once per attached GPU."""
    if _dock_cache["bdf"] != bdf:
        dock = _sh([f"{SBIN}/egpu-detect", "--dock"], 5)[1] if bdf else ""
        _dock_cache.update(bdf=bdf, label="ASUS ROG XG Mobile" if dock.startswith("xg-mobile") else "")
    return _dock_cache["label"]


def _user_cmd(cmd, timeout=15):
    """A command in the session user's systemd/journal context (the backend runs as root). Output only."""
    try:
        uid = pwd.getpwnam(USER).pw_uid
    except KeyError:
        return ""
    return _sh(["runuser", "-u", USER, "--", "env", f"XDG_RUNTIME_DIR=/run/user/{uid}",
                f"DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/{uid}/bus", *cmd], timeout)[1]


def _fix_verdict(gpid, exe, priv):
    """Is the NVIDIA picture fix (the GBM-scanout gamescope) what Game Mode is really running, and if not, where the chain
    broke. The session wrapper and the gamescope shim each leave a breadcrumb with their PID; every step execs the next, so
    a breadcrumb with gamescope's own PID proves that step started THIS gamescope. Read-only."""
    try:
        run = f"/run/user/{pwd.getpwnam(USER).pw_uid}/nv-egpu-buddy"
    except KeyError:
        run = "/run/user/1000/nv-egpu-buddy"
    crumb = {n: dict(l.split("=", 1) for l in _read(f"{run}/{n}").splitlines() if "=" in l) for n in ("session-wrapper", "gamescope-shim")}
    out = []
    if not gpid:
        return ["NVIDIA picture fix: Game Mode is not running"]
    try:
        fds = [os.readlink(f"/proc/{gpid}/fd/{f}") for f in os.listdir(f"/proc/{gpid}/fd")]
    except OSError:
        fds = []
    on_egpu = any(t.startswith("/dev/nvidia") for t in fds)
    w, s = crumb["session-wrapper"], crumb["gamescope-shim"]
    w_ok, s_ok = w.get("pid") == gpid, s.get("pid") == gpid
    if IS_BAZZITE and not w_ok and w.get("pid"):   # Bazzite: the hook is sourced by gamescope-session-plus, which STARTS gamescope
        p = gpid
        for _ in range(6):
            p = (re.findall(r"^PPid:\s*(\d+)", _read(f"/proc/{p}/status"), re.M) or ["0"])[0]
            if p == w.get("pid"): w_ok = True; break
            if p in ("0", "1"): break
    if exe and exe == os.path.realpath(priv):
        v = "ACTIVE (Game Mode runs the GBM-scanout build)"
    elif not on_egpu:
        v = "not in use: Game Mode is on the handheld's own GPU (the fix is only for gamescope on the eGPU)"
    elif w_ok and w.get("HANDHELD_GPU") == "1":
        v = "not in use: Game Mode is on the handheld screen with the games on the eGPU (gamescope runs on the handheld's GPU by design)"
    elif not w_ok:
        v = "NOT ACTIVE: EGPU Buddy's session wrapper did not start this gamescope, so its routing and the GBM build were never applied"
    elif not s_ok:
        v = "NOT ACTIVE: the session wrapper ran, but gamescope was started without EGPU Buddy's gamescope shim"
    elif s.get("chosen") != s.get("requested"):
        why = ("it is marked as crashing on this OS build" if s.get("marked_bad") else
               "the GBM build cannot start on this OS (missing libraries)" if "not found" in _sh(["ldd", priv], 10)[1] else
               "the GBM build was not requested for this route" if not s.get("requested") else "unknown")
        v = f"NOT ACTIVE: the shim chose {s.get('chosen')} because {why}"
    else:
        v = "NOT ACTIVE: reason unknown (see the breadcrumbs below)"
    out.append(f"NVIDIA picture fix: {v}")
    out.append(f"gamescope PID {gpid} · on the eGPU: {'yes' if on_egpu else 'no'} · started by the session wrapper: "
               f"{'yes' if w_ok else 'no'} · through the shim: {'yes' if s_ok else 'no'}")
    for n, d in crumb.items():
        out.append(f"{n} breadcrumb: " + (" · ".join(f"{k}={v2}" for k, v2 in d.items() if k != "PATH") or "(none this boot)"))
    return out


def _xg_power_report(bdf):
    """XG Mobile only. Its RTX 50 laptop GPU takes no power limit from nvidia-smi: on laptops the cap is Dynamic Boost's
    (nvidia-powerd, which needs SBIOS support) and the fan is the dock's own (no Linux interface for the 2025 model).
    What the GPU, nvidia-powerd and the ASUS platform drivers say, to tell which of those this device has."""
    out = []
    if os.path.exists("/sys/module/nvidia"):
        q = "power.draw,power.limit,enforced.power.limit,power.default_limit,power.min_limit,power.max_limit,fan.speed,clocks.max.graphics"
        out.append(f"{q}: {_sh(['timeout', '6', 'nvidia-smi', '-i', bdf, f'--query-gpu={q}', '--format=csv,noheader'], 8)[1] or '?'}")
        out += [l.rstrip()[:200] for l in _sh(["timeout", "6", "nvidia-smi", "-i", bdf, "-q", "-d", "POWER"], 8)[1].splitlines()
                if ":" in l and "Timestamp" not in l][:30]
        # why the clocks are held down, by name (the flight recorder logs only the bit mask, e.g. lim=0x400), and the
        # performance state (the memory clock moved between P0, P2 and P4 during a game: SilverplayerX, 0.7.222)
        out += [l.rstrip()[:200] for l in _sh(["timeout", "6", "nvidia-smi", "-i", bdf, "-q", "-d", "PERFORMANCE"], 8)[1].splitlines()
                if ":" in l and "Timestamp" not in l][:30]
    else:
        out.append("NVIDIA driver not loaded")
    unit = _sh(["systemctl", "show", "-p", "LoadState", "-p", "UnitFileState", "-p", "ActiveState", "nvidia-powerd.service"], 5)[1]
    out.append(f"nvidia-powerd: binary {'present' if os.access('/usr/bin/nvidia-powerd', os.X_OK) else 'missing'} · "
               f"dbus policy {'present' if os.path.exists('/usr/share/dbus-1/system.d/nvidia-dbus.conf') else 'missing'} · "
               + " ".join(unit.split()))
    out += [l[:300] for l in _sh(["journalctl", "-b", "--no-pager", "-o", "short-monotonic", "-u", "nvidia-powerd.service"], 10)[1].splitlines()[-15:]]
    out.append("USB (ASUS): " + ("; ".join(_sh(["lsusb", "-d", "0b05:"], 5)[1].splitlines()) or "none"))
    out.append("egpu-xgm: " + (_sh([f"{SBIN}/egpu-xgm", "status"], 10)[1] or "not installed or no answer"))
    out += [l[:300] for l in _sh(["journalctl", "-b", "--no-pager", "-o", "short-monotonic", "-u", "egpu-xgm-powercap", "-u", "egpu-xgm-restore"], 10)[1].splitlines()[-10:]]
    wmi = [f"{os.path.basename(p)}={_read(p)}" for p in sorted(glob.glob("/sys/devices/platform/asus-nb-wmi/egpu_*"))]
    out.append("asus-wmi: " + (" ".join(wmi) or "no egpu_* attributes"))
    attrs = sorted(os.path.basename(p) for p in glob.glob("/sys/class/firmware-attributes/*/attributes/*"))
    nv = [f"{a}={_read(p)}" for p in sorted(glob.glob("/sys/class/firmware-attributes/*/attributes/nv_*/current_value")
                                            + glob.glob("/sys/class/firmware-attributes/*/attributes/egpu_*/current_value"))
          for a in [p.split("/")[-2]]]
    out.append("firmware attributes: " + (" ".join(attrs) or "none (asus-armoury not loaded; Linux 6.19+)"))
    if nv:
        out.append("  values: " + " ".join(nv))
    # the CPU's power limits as the firmware holds them, and what it draws now (SilverplayerX: CPU stuck near 12 W with
    # Steam's TDP slider at 35 W; does the slider reach the firmware, and is a low-power profile holding it down?)
    ppt = [f"{p.split('/')[-2]}={_read(p)}" for p in sorted(glob.glob("/sys/class/firmware-attributes/*/attributes/ppt_*/current_value"))]
    pkg = [f"{_read(os.path.join(h, 'power1_average')) or '?'}uW" for h in glob.glob("/sys/class/hwmon/hwmon*")
           if _read(os.path.join(h, "name")) == "amdgpu" and _read(os.path.join(h, "power1_label")) == "PPT"]
    mhz = sorted(float(l.split(":")[1]) for l in (_read("/proc/cpuinfo") or "").splitlines() if l.startswith("cpu MHz"))
    out.append("CPU power: " + " ".join(ppt or ["no ppt_* attributes"]) + f" · package now {' '.join(pkg) or '?'}"
               f" · platform_profile {_read('/sys/firmware/acpi/platform_profile') or '?'}"
               f" · governor {_read('/sys/devices/system/cpu/cpu0/cpufreq/scaling_governor') or '?'}"
               f" · EPP {_read('/sys/devices/system/cpu/cpu0/cpufreq/energy_performance_preference') or '?'}"
               f" · max MHz {_read('/sys/devices/system/cpu/cpu0/cpufreq/scaling_max_freq') or '?'}"
               f" · now MHz {int(mhz[0]) if mhz else '?'}-{int(mhz[-1]) if mhz else '?'}")
    return out


def _support_report():
    _sh([f"{SBIN}/egpu-snapshot", "report"], 60)   # the state right now, as the newest snapshot below
    bdf = _gpu_bdf(); osr = dict(re.findall(r'^(\w+)="?([^"\n]*)"?$', _read("/etc/os-release"), re.M))
    lines = ["EGPU Buddy support report", "",
             "## Versions",
             f"plugin {PAYLOAD_VERSION} · system {_read('/etc/nv-egpu-buddy/version') or '?'}",
             f"OS {osr.get('PRETTY_NAME', '?')}" + (f" {osr['VERSION_ID']}" if osr.get('VERSION_ID') and osr['VERSION_ID'] not in osr.get('PRETTY_NAME', '') else "")
             + (f" (build {osr['BUILD_ID']})" if osr.get('BUILD_ID') else "") + f" · kernel {os.uname().release}",
             f"NVIDIA driver {_sh(['modinfo', '-F', 'version', 'nvidia'], 5)[1] or 'not installed'}",
             f"device {_read('/sys/class/dmi/id/sys_vendor')} {_read('/sys/class/dmi/id/product_name')} ({_read('/sys/class/dmi/id/product_version')})",
             f"hardware {_hw_line()}",
             f"Decky Loader {_read(f'{USER_HOME}/homebrew/services/.loader.version') or '?'}"
             + (f" (pre-release installed by EGPU Buddy: {_settings().get('decky_prerelease_by_us')})" if _settings().get("decky_prerelease_by_us") else "")
             + f" · Steam client {_steam_beta() or 'stable'} · SteamOS channel {_steamos_branch() or '?'}",
             "", "## GPU and link"]
    if not bdf:   # an AMD / Intel eGPU (the NVIDIA lookup above matches 10de only)
        g = _generic_egpu(); bdf = g[0] if g else ""
    if bdf:
        lines += [_sh(["lspci", "-nn", "-s", bdf], 5)[1],
                  f"PCIe {_read(f'/sys/bus/pci/devices/{bdf}/current_link_speed')} x{_read(f'/sys/bus/pci/devices/{bdf}/current_link_width')}"]
    else:
        lines.append("no eGPU attached")
    u = _usb4()
    if u:
        lines.append(f"USB4 {u['name']}: {u['lanes']} x {u['per_lane']:g} Gb/s")
    if bdf and _dock_label(bdf):
        lines += ["", "## ASUS XG Mobile: power and fan"] + _xg_power_report(bdf)
    # earlier boots (a boot loop or a boot that never reached the screen leaves its trace here, readable from the next
    # good boot, even with the system parts not installed): when each ran, its errors and how it ended
    bl = _sh(["journalctl", "--list-boots", "--no-pager"], 10)[1].splitlines()
    lines += ["", "## Boots (last 10)"] + bl[-10:]
    for n in range(1, 4):
        if len(bl) <= n + 1: break
        er = _sh(["journalctl", "-b", f"-{n}", "-p", "3", "-o", "short-iso", "--no-pager"], 15)[1].splitlines()
        end = _sh(["journalctl", "-b", f"-{n}", "-n", "25", "-o", "short-iso", "--no-pager"], 15)[1].splitlines()
        lines += ["", f"## Boot -{n}: errors (last 40 of {len(er)}) and its last 25 lines"] + [l[:300] for l in er[-40:]] + ["--- end of that boot:"] + [l[:300] for l in end]
    if shutil.which("steamos-readonly") and os.path.exists(f"{SBIN}/egpu-kernel-cmdline"):   # SteamOS: why parameters stay inactive
        lines += ["", "## Boot configuration (SteamOS)"] + _sh([f"{SBIN}/egpu-kernel-cmdline", "--diagnose"], 90)[1].splitlines()[:30]
    lines += ["", "## Screens", f"Game Mode output: {_gamescope_env('OUTPUT_CONNECTOR') or '(not running)'}",
              f"chosen game screen: {_read(GAME_SCREEN) or 'automatic'}"]
    for c in sorted(glob.glob("/sys/class/drm/card*-*")):
        if _read(f"{c}/status") == "connected":
            model, detail = _screen_info(os.path.basename(c)); lines.append(f"{os.path.basename(c)}: {model or '?'} {detail}")
    lines += [f"picked mode {os.path.basename(f)[len('screen-mode-'):]}: {_read(f)}" for f in sorted(glob.glob(SCREEN_MODE + "*"))]
    lines += ["", "## Sound"] + _audio_report()
    # which gamescope Game Mode on the eGPU really runs: the GBM-scanout build (the NVIDIA picture fix) or Valve's fallback
    priv = f"{USER_HOME}/.local/gamescope-gbm/usr/bin/gamescope"
    if IS_BAZZITE:   # Bazzite: built into a private, user-independent prefix (install.sh, egpu-gamescope-repair)
        priv = "/usr/local/lib/egpu-buddy/gamescope-gbm/usr/bin/gamescope"
    _, gpid, _ = _sh(["pgrep", "-n", "-x", "gamescope(-wl)?"], 3)
    exe = os.path.realpath(f"/proc/{gpid}/exe") if gpid else ""
    lines += ["", "## Game Mode gamescope",
              f"GBM-scanout build: {'installed' if os.access(priv, os.X_OK) else 'not installed'}"
              + (f" (built into gamescope {_read(os.path.dirname(os.path.dirname(os.path.dirname(priv))) + '/BUILT-FROM').strip()})" if _read(os.path.dirname(os.path.dirname(os.path.dirname(priv))) + '/BUILT-FROM').strip() else "")
              + (f" · marked as crashing: {_read(USER_HOME + '/.local/state/nv-egpu-buddy/gamescope-bad')}" if os.path.exists(USER_HOME + "/.local/state/nv-egpu-buddy/gamescope-bad") else ""),
              f"running: {exe or '(none)'}" + (" (GBM-scanout build)" if exe and exe == os.path.realpath(priv) else "")]
    lines += _fix_verdict(gpid, exe, priv)
    gl = [l for l in _read("/var/log/egpu-gamescope-repair.log").splitlines() if l.strip()][-6:]
    if gl:   # what the gamescope guard last detected and did (rebuilds after OS updates)
        lines += ["gamescope guard (last 6):"] + ["    " + l[:200] for l in gl]
    # the size Game Mode really runs at (-W/-H = output, -w/-h = Steam's canvas) and Steam's own UI scale for the external
    # screen: a UI drawn too large or with black bars (ultrawide reports) shows here as a small canvas or a high scale
    if gpid:
        cl = _read(f"/proc/{gpid}/cmdline").replace("\0", " ").strip()
        lines.append(f"gamescope command line: {cl[:400]}")
    try:   # Steam's config.vdf is not always valid UTF-8 (_read gave up on it silently: no scale lines in the report)
        _cfg = open(f"{USER_HOME}/.local/share/Steam/config/config.vdf", encoding="utf-8", errors="replace").read()
    except OSError:
        _cfg = ""
    # the screen's name is a block name ("External: X|||Windowed" { ... }) or a value ("name" "External: X|||Windowed"
    # inside a "Current" block): take the scale keys that follow each mention
    _seen = set()
    for m in re.finditer(r'External: [^"\n]*', _cfg):
        name = m.group(0); body = _cfg[m.end():m.end() + 700]
        if (name, body[:200]) in _seen or len(_seen) >= 4:
            continue
        _seen.add((name, body[:200]))
        vals = dict(re.findall(r'"((?:Min|Max|Auto)?ScaleFactor)"\s*"([0-9.]+)"', body))
        lines.append(f"Steam UI scale, {name[:60]}: " + (" ".join(f"{k}={v[:5]}" for k, v in vals.items()) or "none"))
    lines.append(f"Steam UI scale helper: {(_read('/tmp/nv-egpu-gamescope-steam-scale-clamp.log').splitlines() or ['no log'])[-1][:200]}"
                 + f" · node {'present' if shutil.which('node') else 'missing (live scale not applied)'}")
    # the flight recorder's timeline (egpu-flight-recorder): every change of state, kernel GPU error and PCIe error count
    # since it started (two rotated files, ~2 days of play), then the last ~10 minutes of 3-second samples
    fl = _read("/var/log/egpu-buddy/flight.log.1").splitlines() + _read("/var/log/egpu-buddy/flight.log").splitlines()
    if fl:
        evs = [l for l in fl if " EVENT " in l]
        lines += ["", f"## Flight recorder: events ({len(evs)}, last 200)"] + [l[:400] for l in evs[-200:]]
        lines += ["", "## Flight recorder: samples, last ~10 minutes (every 3 s while the eGPU is on the bus)"] + \
                 [l[:400] for l in [l for l in fl if " S " in l][-200:]]
    else:
        lines += ["", "## Flight recorder", "no timeline yet (egpu-flight-recorder.service: "
                  + (_sh(["systemctl", "is-active", "egpu-flight-recorder.service"], 3)[1] or "?") + ")"]
    # what EGPU Buddy's scripts said in the journal over the last three days (every boot, not only this and the previous)
    jt = _sh(["journalctl", "--no-pager", "-o", "short-iso", "--since", "-3 days", "-t", "egpu-buddy", "-t", "egpu-decky-guard",
              "-t", "egpu-driver-prebuild", "-t", "egpu-buddy-selfheal", "-t", "egpu-buddy-post-upgrade", "-t", "egpu-buddy-pre-upgrade"], 20)[1].splitlines()
    jt = [l for l in jt if "flight recorder" not in l and " state: " not in l]   # the recorder's own lines are above
    tm = _sh(["systemctl", "show", "egpu-driver-prebuild.timer", "-p", "UnitFileState,ActiveState,LastTriggerUSec,NextElapseUSecMonotonic"], 5)[1]
    lines += ["", "## Update check timer (builds the driver ahead of an OS update)", " · ".join(tm.split()) or "(not installed)"]
    if jt:
        lines += ["", "## EGPU Buddy journal, last 3 days (last 80)"] + [l[:300] for l in jt[-80:]]
    # how Game Mode was started: the session unit as systemd sees it (with every drop-in) and the OS's gamescope package
    lines += ["", "## Game Mode session unit", f"OS gamescope package: {_sh(['pacman', '-Q', 'gamescope'], 5)[1] or '?'}",
              _user_cmd(["systemctl", "--user", "show", "-p", "ExecStart", "-p", "DropInPaths", "-p", "ActiveState", "-p", "SubState",
                         "-p", "MainPID", "gamescope-session.service"], 10)]
    lines += [l[:300] for l in _user_cmd(["systemctl", "--user", "cat", "gamescope-session.service"], 10).splitlines()[:80]]
    # the session's own output (the wrapper logs there): which route it took, or that it never ran
    sj = _user_cmd(["journalctl", "--user", "-b", "--no-pager", "-o", "short-monotonic", "-u", "gamescope-session.service",
                    "-u", "steam-launcher.service", "--grep", "nv-egpu|egpu|Gamescope Session|rror|Failed|Started|Stopped|exited"], 20).splitlines()
    lines += ["", "## Game Mode session log, this boot (last 80)"] + [l[:300] for l in sj[-80:]]
    # ROG Ally / XG Mobile: Steam's and the games' own output from the last 15 minutes (Steam logs it under steam-launcher),
    # without the cursor-buffer and crash-key lines that filled every 80-line window above. Games stayed on Steam's loading
    # logo in Game Mode on the eGPU and none of their output was in the report (SilverplayerX, 0.7.302).
    if _ally_xgm():
        go = [l for l in _user_cmd(["journalctl", "--user", "-b", "--no-pager", "-o", "short-monotonic", "--since", "-15min",
                                    "-u", "steam-launcher.service", "-u", "gamescope-session.service"], 20).splitlines()
              if not re.search(r"GBM allocation failed for 32x32|crash_reporting\.cc|Failed to set crash key", l)]
        lines += ["", "## Steam and game output, last 15 minutes (last 150)"] + [l[:300] for l in go[-150:]]
    if IS_BAZZITE:
        # Bazzite's Game Mode is gamescope-session-plus@<client>: its unit, the per-client config files it sources (ours
        # hook in there) and whether one of them sets the whole gamescope command (then GAMESCOPE_BIN is not used)
        lines += ["", "## Bazzite Game Mode session", _rpm_q("gamescope"), _rpm_q("gamescope-session-plus")]
        lines += [l[:300] for l in _user_cmd(["systemctl", "--user", "list-units", "--all", "--no-legend", "gamescope-session-plus@*"], 10).splitlines()[:5]]
        for d in ("/usr/share/gamescope-session-plus/sessions.d", "/etc/gamescope-session-plus/sessions.d", f"{USER_HOME}/.config/gamescope-session-plus/sessions.d"):
            for f in sorted(glob.glob(d + "/*")):
                keep = [l.strip()[:200] for l in _read(f).splitlines() if re.search(r"GAMESCOPE|OUTPUT_CONNECTOR|VULKAN|EGPU Buddy|^\.", l)]
                lines.append(f"{f}: " + (" | ".join(keep[:8]) or "(nothing gamescope-related)"))
        # /usr/local must lead to /var/usrlocal (EGPU Buddy's programs); a system extension with its own usr/local hides it
        ul = os.path.realpath("/usr/local")
        laid = "egpu-usrlocal" in _sh(["findmnt", "-n", "-o", "SOURCE", "/usr/local"], 5)[1].split()
        lines += ["", f"## Bazzite /usr/local: {'ok (/var/usrlocal)' if ul == '/var/usrlocal' else 'hidden by an extension, /var/usrlocal laid back on top (ok)' if laid else 'HIDDEN: it is ' + ul + ', not /var/usrlocal (EGPU Buddy programs missing)'}"]
        for x in sorted(glob.glob("/etc/extensions/*") + glob.glob("/run/extensions/*") + glob.glob("/var/lib/extensions/*") + glob.glob("/usr/lib/extensions/*")):
            if os.path.isdir(x):
                own = os.path.exists(os.path.join(x, "usr/local"))
            else:
                own = any(re.match(r"^usr/local(/|$)", l) for l in _sh(["timeout", "20", "systemd-dissect", "--list", x], 25)[1].splitlines())
            try: when = time.strftime("%Y-%m-%d %H:%M", time.localtime(os.lstat(x).st_mtime))
            except OSError: when = "?"
            lines.append(f"extension {x} (changed {when}){' · BRINGS ITS OWN usr/local' if own else ''}")
        lines += ["", "## Bazzite NVIDIA driver"] + (_sh([f"{SBIN}/egpu-bazzite-driver", "--status"], 20)[1].splitlines()
                                                   if os.path.exists(f"{SBIN}/egpu-bazzite-driver") else ["(not installed)"])
        blog = _read("/var/log/egpu-bazzite-driver.log").splitlines()
        # our own decisions only (dated lines): a build's container output fills the tail below and pushed them out
        lines += ["", "## Bazzite: driver and update check decisions (last 60)"] + \
                 [l[:300] for l in blog if re.match(r"\d{4}-\d\d-\d\d \d\d:\d\d:\d\d ", l)][-60:]
        lines += ["", "## Bazzite: driver build log tail (last 120)"] + [l[:300] for l in blog[-120:]]
        # the last earlier boot with the driver merged: how it ended (a boot with it that never reached the login screen)
        cur = _read("/proc/sys/kernel/random/boot_id").strip().replace("-", "")
        mb = [b.strip().replace("-", "") for b in _read("/var/lib/nvegpu/bazzite/merged-boots").splitlines() if b.strip()]
        mb = [b for b in mb if b != cur]
        if mb:
            jb = _sh(["journalctl", "-b", mb[-1], "--no-pager", "-o", "short-monotonic"], 30)[1].splitlines()
            key = [l for l in jb if re.search(r"(?i)logind|power key|reboot|shutdown|poweroff|sddm|gamescope|plymouth|sysext|"
                                              r"segfault|core dump|oops|BUG:|watchdog|nvidia|\bFailed\b|error", l)]
            ok = "reached the login screen" if mb[-1] == _read("/var/lib/nvegpu/bazzite/last-ok-boot").strip().replace("-", "") else "did NOT reach the login screen"
            lines += ["", f"## Bazzite: last earlier boot with the patched driver ({ok}; key lines, last 120)"] + [l[:300] for l in key[-120:]]
            lines += ["", "## Bazzite: that boot's last 60 journal lines"] + [l[:300] for l in jb[-60:]]
        bz = f"/usr/local/lib/egpu-buddy/gamescope-gbm/usr/bin/gamescope"
        lines.append(f"our Bazzite gamescope: {'installed' if os.path.exists(bz) else 'not installed'} · Bazzite's own has GBM scan-out: "
                     + ("yes" if _sh(["grep", "-qa", "drm_gbm_scanout", "/usr/bin/gamescope"], 10)[0] == 0 else "no"))
    # Steam sign-in events (a user reported being signed out during the beta driver attempt); account numbers removed
    con = [l for l in _read(f"{USER_HOME}/.local/share/Steam/logs/connection_log.txt").splitlines()
           if re.search(r"(?i)log(ged)?\s*(on|off)|logon|logoff|disconnect|relogin|expired", l)]
    if con:
        lines += ["", "## Steam sign-in events (last 20)"] + [re.sub(r"\[U:\d:\d+\]|\b\d{6,}\b", "[id]", l)[:300] for l in con[-20:]]
    # ROG Ally / XG Mobile: Steam's own game launch logs. Games never got past Steam's loading logo in Game Mode (with and
    # without the eGPU; they ran in desktop) and nothing in the report said why: these hold each launch's steps and the
    # game's own output (Proton, the runtime, crashes). Account numbers removed.
    if _ally_xgm():
        sl = f"{USER_HOME}/.local/share/Steam/logs"
        ga = [l for l in _read(f"{sl}/console_log.txt").splitlines() if re.search(r"GameAction|Game process|Game Recording|Exiting app|AppID \d+ (state|exit)", l)]
        for title, ls, n in (("Steam game launches (last 40)", ga, 40), ("Steam compatibility tool log (last 20)", _read(f"{sl}/compat_log.txt").splitlines(), 20),
                             ("Game output, Steam's game process log (last 80)", _read(f"{sl}/gameprocess_log.txt").splitlines(), 80)):
            if ls: lines += ["", f"## {title}"] + [re.sub(r"\[U:\d:\d+\]", "[id]", l)[:300] for l in ls[-n:]]
        # a game launch running now (stuck on Steam's logo): every process of it with its FULL command line and the
        # runtime variables it got. The process list elsewhere cuts commands at 100 characters, which hid which of
        # EGPU Buddy's files the stuck launch ran (SilverplayerX, 0.7.303: "steam-runtime-launch-client --alongside-steam
        # -- /home/[user]/.local/lib/nv-egpu-budd...")
        run = []
        for pd in sorted(glob.glob("/proc/[0-9]*"), key=lambda x: int(x.rsplit("/", 1)[1])):
            try:
                env = dict(e.split("=", 1) for e in open(f"{pd}/environ", "rb").read().decode(errors="replace").split("\0") if "=" in e)
                if "SteamAppId" not in env and "SteamGameId" not in env: continue
                cmd = open(f"{pd}/cmdline", "rb").read().replace(b"\0", b" ").decode(errors="replace").strip()
                st = open(f"{pd}/stat").read().rsplit(")", 1)[1].split()
                keep = " ".join(f"{k}={env[k]}" for k in ("SteamAppId", "STEAM_RUNTIME_STEAMRT", "PRESSURE_VESSEL_RUNTIME", "STEAM_COMPAT_TOOL_PATHS", "LD_PRELOAD", "EGPU_TFP") if k in env)
                run.append(f"{pd[6:]} ppid={st[1]} state={st[0]} {open(f'{pd}/comm').read().strip()}: {cmd[:700]}")
                run.append(f"    {keep[:600]}")
            except (OSError, ValueError, IndexError):
                continue
        if run:
            lines += ["", "## Game launch running now: its processes, full command lines (last 80)"] + run[-80:]
    # login manager and session switches (Switch to Desktop, return to Game Mode)
    sw = _sh(["journalctl", "-b", "--no-pager", "-o", "short-monotonic", "--grep",
              "sddm|plasmalogin|steamos-session-select|session-select|Switch to|autologin"], 20)[1].splitlines()
    if sw:
        lines += ["", "## Session switches this boot (last 40)"] + [l[:300] for l in sw[-40:]]
    # Steam menu fix (Big Art): on / loaded / what Steam and its interface really got, and its own log (read-only)
    sui = f"{USER_HOME}/.local/bin/egpu-steam-ui-fix"
    if os.path.exists(sui):
        lines += ["", "## Steam menu fix (Big Art mode)", "status: " + _sh(["runuser", "-u", USER, "--", "env", f"HOME={USER_HOME}", sui, "status"], 10)[1].strip()]
        for comm in ("steam", "steamwebhelper"):
            for pid in _sh(["pgrep", "-u", USER, "-x", comm], 5)[1].split()[:6]:
                cmd = _read(f"/proc/{pid}/cmdline").replace("\0", " ")
                if comm == "steamwebhelper" and "--type=" in cmd:
                    continue
                env = [e for e in _read(f"/proc/{pid}/environ").split("\0") if e.startswith(("LD_PRELOAD=", "EGPU_TFP=", "STEAM_RUNTIME_STEAMRT="))]
                lines.append(f"{comm} {pid}: {' '.join(env) or '(none of LD_PRELOAD / EGPU_TFP / STEAM_RUNTIME_STEAMRT)'}"[:400])
        ue = [l for l in _sh(["runuser", "-u", USER, "--", "env", f"XDG_RUNTIME_DIR=/run/user/{os.stat(USER_HOME).st_uid}", "systemctl", "--user", "show-environment"], 10)[1].splitlines()
              if l.startswith(("LD_PRELOAD=", "EGPU_TFP="))]
        lines.append("user session environment: " + (" ".join(ue) or "(no LD_PRELOAD / EGPU_TFP)"))
        # Steam's own view of its interface: GPU or software drawing (Steam falls back to software after interface crashes,
        # and then the fix has nothing to do), the flags it started it with, and how it builds its window textures
        sl = f"{USER_HOME}/.local/share/Steam/logs"
        g = [l for l in _read(f"{sl}/webhelper_gpu.txt").splitlines()[-4000:] if re.search(r"GL_RENDERER \]|\[ (gpu_compositing|opengl|webgl) \]", l)]
        lines += ["Steam interface GPU (last start): " + " · ".join(re.sub(r"^\[[^]]*\]\s*", "", l).strip() for l in g[-4:])[:400]]
        wl = [l for l in _read(f"{sl}/webhelper.txt").splitlines() if "webhelper launched" in l]
        if wl:
            lines.append("Steam interface flags: " + " ".join(f for f in wl[-1].split() if re.search(r"gpu|gl|angle|swiftshader|xcomposite|software", f, re.I))[:300])
        ts = [l for l in _read(f"{sl}/webhelper.txt").splitlines() if "window texture stream" in l]
        lines.append("Steam window textures: " + (ts[-1][:200] if ts else "(no line)"))
        lg = _read(f"{USER_HOME}/.local/state/nv-egpu-buddy/steam-ui-fix.log").splitlines()
        lines += ["log (last 15):"] + ["    " + l[:300] for l in lg[-15:]]
    # Switch to Desktop trail, this boot and the previous one: each step of the switch as the system logs it (Steam asks
    # for it -> Game Mode stops -> the login manager starts the desktop -> KWin / Plasma). A failed switch shows where it stopped.
    pat = (r"steam-set-session|steamos-session-select|session-select|set-session|Stopped target Gamescope Session|gamescope-session\.service: "
           r"|Gamescope Session Ended|Starting (Wayland|X11) user session|Session started|startplasma|plasma-kwin_wayland\.service: (Failed|Main process exited)"
           r"|kwin_wayland.*(fatal|[Cc]rash|abort)|plasmashell.*(SIGSEGV|SIGABRT)|egpu-buddy.*(desktop|Gaming Mode|login)|Auth: sddm-helper exited")
    for b, title in (("0", "this boot"), ("-1", "previous boot")):
        tr = [l for l in _sh(["journalctl", "-b", b, "--no-pager", "-o", "short-iso", "--grep", pat], 20)[1].splitlines() if l and not l.startswith("--")]
        if tr:
            lines += ["", f"## Switch to Desktop trail, {title} (last 50)"] + [l[:300] for l in tr[-50:]]
    # which desktop Switch to Desktop starts (an X11 one probes the eGPU as its primary GPU) and what the login manager is set to
    sess = sorted(os.path.basename(p) for p in glob.glob("/usr/share/xsessions/*.desktop") + glob.glob("/usr/share/wayland-sessions/*.desktop"))
    pins = [f"{os.path.basename(p)}: {s}" for p in sorted(glob.glob("/etc/sddm.conf.d/*.conf") + glob.glob("/etc/plasmalogin.conf.d/*.conf"))
            for s in re.findall(r"^Session=(.*)$", _read(p), re.M)]
    lines += ["", "## Desktop session", f"sessions: {' '.join(sess) or '?'}", f"login manager: {'; '.join(pins) or 'no Session= lines'}",
              f"X11 desktop on the built-in GPU: {'yes' if os.path.exists('/etc/X11/xorg.conf.d/10-egpu-buddy-builtin-gpu.conf') else 'no'}"]
    # which desktop runs NOW (Desktop Safe Detach and the desktop attach work on KWin/Wayland; SteamOS defaults to X11)
    pid = lambda n: _sh(["pgrep", "-U", USER, "-x", n], 3)[1].split("\n")[0] or "none"
    stype = [l for l in _sh(["loginctl", "list-sessions", "--no-legend"], 5)[1].splitlines() if USER in l]
    types = []
    for l in stype:
        sid = l.split()[0]
        info = dict(x.split("=", 1) for x in _sh(["loginctl", "show-session", sid, "-p", "Type", "-p", "Class", "-p", "State", "-p", "Desktop"], 5)[1].splitlines() if "=" in x)
        if info.get("Class") == "user": types.append(f"{info.get('Type', '?')}/{info.get('Desktop', '?')} ({info.get('State', '?')})")
    lines += [f"running now: session {', '.join(types) or '?'} · kwin_wayland {pid('kwin_wayland')} · kwin_x11 {pid('kwin_x11')} · "
              f"Xorg {_sh(['pgrep', '-x', 'Xorg'], 3)[1].split(chr(10))[0] or 'none'} · plasmashell {pid('plasmashell')} · gamescope {pid('gamescope-wl')}",
              f"Desktop Safe Detach status: {_read(f'/run/user/{UID}/nv-egpu-buddy/safe-detach-status.json') or '(none)'}"]
    xlog = [l for l in _read(f"{USER_HOME}/.local/share/xorg/Xorg.0.log").splitlines() if re.search(r"\(EE\)|NVIDIA|nvidia|AutoAddGPU|amdgpu\(0\): Output|GPU", l)]
    if xlog:
        lines += ["", "## X11 desktop: Xorg log, errors and GPUs (last 40)"] + [l[:300] for l in xlog[-40:]]
    # Desktop Safe Detach: the root helper's own output (which step failed, what still held the eGPU), the Plasma env
    # script's GPU choice for every desktop login (a detach restarts KWin; under SDDM that is a whole new login), and the
    # detach job's output in the user session
    hl = _read(f"/run/user/{UID}/nv-egpu-buddy/helper.log").splitlines()
    if hl:
        lines += ["", "## Desktop Safe Detach: root helper output (last run, last 60)"] + [l[:300] for l in hl[-60:]]
    el = _read(f"{USER_HOME}/.egpu-desktop-display.log").splitlines()
    if el:
        lines += ["", "## Desktop login: GPU chosen for KWin (last 40)"] + [l[:300] for l in el[-40:]]
    uj = _user_cmd(["journalctl", "--user", "-b", "--no-pager", "-o", "short-monotonic", "--grep",
                    "safe-detach|egpu|kwin_wayland.*(rror|DRM|drm)|plasma-kwin"], 20).splitlines()
    if uj:
        lines += ["", "## Desktop Safe Detach and KWin, user session log this boot (last 60)"] + [l[:300] for l in uj[-60:]]
    dj = _sh(["journalctl", "-b", "--no-pager", "-o", "short-monotonic", "--grep",
              "kwin_x11|kwin_wayland|plasmashell.*(rror|crash)|startplasma|Xorg|egpu-safe-detach|safe-detach-ui|egpu-display|egpu-republish|relogin"], 20)[1].splitlines()
    if dj:
        lines += ["", "## Desktop and compositor log, this boot (last 60)"] + [l[:300] for l in dj[-60:]]
    # ROG Ally / XG Mobile: the same for the previous boot. After an Attach on the desktop both screens stayed black and the
    # handheld was restarted; that session's KWin lines were in the previous boot, which the report did not show (0.7.302).
    if _ally_xgm():
        for title, cmd in (("Desktop and compositor log, previous boot (last 80)",
                            ["journalctl", "-b", "-1", "--no-pager", "-o", "short-iso", "--grep",
                             "kwin_wayland|kwin_x11|plasmashell.*(rror|crash)|startplasma|sddm.*Session|egpu-safe-detach|safe-detach-ui|egpu-display|relogin|NVRM|nvidia-drm|nvidia_drm"]),):
            pj = [l for l in _sh(cmd, 20)[1].splitlines() if "GBM allocation failed for 32x32" not in l]
            if pj: lines += ["", f"## {title}"] + [l[:300] for l in pj[-80:]]
        pu = [l for l in _user_cmd(["journalctl", "--user", "-b", "-1", "--no-pager", "-o", "short-iso", "--grep",
                                    "kwin|plasma|egpu|safe-detach"], 20).splitlines() if "GBM allocation failed for 32x32" not in l]
        if pu: lines += ["", "## Desktop user session log, previous boot (last 80)"] + [l[:300] for l in pu[-80:]]
    # the attach, Game Mode switch/detach and driver trial logs: the journal tail alone was all NVRM flood after a GPU hang
    # ROG Ally / XG Mobile: the last 40 lines held only the newest attach, so an earlier failed one in the same session was
    # cut off (ROG Xbox Ally X report on 0.7.192: why the first attach chose the handheld screen was not in the report)
    xa = os.path.exists("/var/lib/nvegpu/xg-mobile-seen") or _sh([f"{SBIN}/egpu-detect", "--device"], 5)[1].strip() == "rog-ally"
    for title, path, n in (("Attach log", "/var/log/egpu-hotplug-mount.log", 200 if xa else 40), ("Game Mode switch / detach log", "/var/log/egpu-gamemode.log", 25),
                           ("Safe Detach status", "/run/nvegpu/gm-status.json", 2), ("Safe Detach teardown (last run)", "/run/nvegpu/gm-helper.log", 30),
                           ("Safe Detach: what held the GPU", "/run/nvegpu/gm-holders.log", 15),
                           ("Safe Detach: shared GPU buffers when the driver would not unload", "/run/nvegpu/gm-dmabuf.log", 140),
                           ("Cable-pull recovery: kernel-side holders of the driver", "/run/nvegpu/recover-dmabuf.log", 120),
                           ("Cable-pull recovery log", "/var/log/egpu-surprise-recover.log", 15),
                           ("Login manager changes (ROG Ally / XG Mobile on SteamOS)", "/var/log/egpu-dm-watch.log", 15)):
        tail = _read(path).splitlines()[-n:]
        if tail:
            lines += ["", f"## {title} (last {n})"] + [t[:300] for t in tail]
    # the beta driver trial: its state file and the WHOLE last run (every step, the build output, the health check, the
    # revert), not a tail: a failed trial is diagnosed from where in that run it went wrong
    trial = _read("/var/log/egpu-driver-trial.log").splitlines()
    if trial:
        start = max((i for i, l in enumerate(trial) if l[20:].startswith("==== ") and "driver trial:" in l), default=max(0, len(trial) - 200))
        run = trial[start:]
        lines += ["", "## Driver trial: state", _read("/var/lib/nvegpu/driver-trial") or "(no state file)",
                  "", f"## Driver trial: last run ({len(run)} lines" + (", first 60 and last 240 shown" if len(run) > 300 else "") + ")"]
        lines += [t[:300] for t in (run if len(run) <= 300 else run[:60] + ["  ... (build output cut) ..."] + run[-240:])]
        if start > 0:
            lines += ["", "## Driver trial: earlier entries (last 20 before that run)"] + [t[:300] for t in trial[max(0, start - 20):start]]
    # Advanced Tinkering > Driver Lab (NVIDIA installs only): last check, the no-AI update proof, release watch history
    if _installed_vendor() != "amd":
        try: dl = json.loads(_read(f"{USER_HOME}/.local/state/egpu-buddy/driver-lab.json") or "{}")
        except ValueError: dl = {}
        if dl:
            when = lambda t: time.strftime("%Y-%m-%d %H:%M", time.localtime(t)) if t else "?"
            meth = lambda ps: " ".join(f"{x['patch'][:3] if x['patch'][:3].isdigit() else x['patch'] + ':' + ','.join(x.get('rules', []))}={x.get('method', 'ok' if x.get('ok') else 'blocked')}" for x in ps)
            lines += ["", "## Driver Lab", f"release watch: {'on' if dl.get('watch') else 'off'}" + (f" (last run {when(dl.get('watch_last'))})" if dl.get("watch_last") else "")]
            r = dl.get("report")
            if r: lines += [f"last check: {r.get('version')} (patches for {r.get('baseline')}): class {r.get('class')} - {r.get('summary')}", "  " + meth(r.get("patches", []))]
            for x in (r or {}).get("patches", []):
                if x.get("why"): lines.append(f"  {x['patch']}: " + "; ".join(x["why"])[:300])
            pr = dl.get("proof")
            if pr and not pr.get("error"):
                lines += [f"update proof ({when(pr.get('t'))}): {pr.get('from')} -> {pr.get('to')}: {pr.get('automatic')} of {pr.get('total')} steps without a human; "
                          + ("same code as the hand port" if pr.get("same_code_as_hand_port") else f"differs from the hand port in {len(pr.get('differences', []))} files"), "  " + meth(pr.get("patches", []))]
            elif pr: lines.append(f"update proof failed: {pr['error']}")
            for h in dl.get("history", [])[-10:]:
                lines.append(f"  {when(h.get('t'))} {h.get('by')}: {h.get('version')} class {h.get('class')} - " + " ".join(f"{k}={v}" for k, v in (h.get("methods") or {}).items()))
    # Advanced Tinkering > Performance Lab: every kept recording with its measured diagnosis (NVIDIA installs only)
    if _installed_vendor() != "amd":
        _, out, _ = _sh(["runuser", "-u", USER, "--", "env", *[f"{k}={v}" for k, v in RUNENV.items()], f"{SBIN}/egpu-nv-lab", "status"], 20)
        try: runs = (json.loads(out).get("perf") or {}).get("runs") or []
        except ValueError: runs = []
        if runs:
            lines += ["", f"## Performance Lab ({len(runs)} recordings, newest first)"]
            for r in runs:
                lines.append(f"{r.get('when')} {r.get('game')}: {r.get('fps')} FPS avg, 1% low {r.get('low1')}, 99% frame time {r.get('p99_ms')} ms, "
                             f"GPU {r.get('gpu_load')}% {r.get('clock')} MHz {r.get('power')} W {r.get('temp')} C" + ("" if r.get("measured") else " (no GPU sampler data)"))
                lines += [f"  [{f['level']}] {f['text']}" for f in r.get("findings", [])]
    log = _sh(["journalctl", "-b", "--no-pager", "-o", "short-monotonic", "--grep",
               "egpu|nv-egpu|nvidia|NVRM|thunderbolt|pcieport|gamescope.*(drm|vulkan)"], 20)[1].splitlines()
    kept, burst = [], 0   # a GPU hang prints hundreds of NVRM lines in one go: keep the first 8 of each run
    for l in log:
        burst = burst + 1 if "NVRM:" in l else 0
        if burst <= 8:
            kept.append(l[:400])
        elif burst == 9:
            kept.append("  ... (more NVRM lines of the same burst left out)")
    lines += ["", "## eGPU log lines from this boot (last 150)"] + kept[-150:]
    # after a crash the user reboots before making a report: the boot that failed is the previous one
    prev = _sh(["journalctl", "-b", "-1", "--no-pager", "-o", "short-monotonic", "--grep",
                "egpu|nv-egpu|NVRM|Xid|thunderbolt|pcieport|gamescope.*(drm|vulkan|rror)|Xorg|sddm"], 20)[1].splitlines()
    pk, burst = [], 0
    for l in prev:
        burst = burst + 1 if "NVRM:" in l else 0
        if burst <= 8:
            pk.append(l[:300])
    if pk:
        lines += ["", "## eGPU log lines from the previous boot (last 100)"] + pk[-100:]
    try:
        gc = _gpu_clients()
        lines += ["", "## Programs using a GPU (kernel accounting, render share over 2 s)"] + (gc[:40] or ["(none)"])
    except Exception as ex:  # noqa: BLE001
        lines += ["", f"## Programs using a GPU: could not be read ({ex})"]
    # "Handheld screen as touchpad" (opt-in): only whether it is on, its touchscreen, and the device-compatibility yes/no
    # "did any touch reach the touchscreen while on" (some touchscreens stop sensing while their screen is off). Nothing else.
    try:
        tj = json.load(open("/var/lib/nvegpu/touchpad.json")) if os.path.exists("/var/lib/nvegpu/touchpad.json") else {}
        if tj.get("enabled"):
            tl = [l for l in _sh(["journalctl", "-u", "egpu-touchpad.service", "-b", "-o", "short-iso", "--no-pager"], 8)[1].splitlines()
                  if "egpu-touchpad: touchpad" in l or "could not take" in l][-10:]
            live = _sh(["systemctl", "is-active", "egpu-touchpad.service"], 5)[1].strip()
            on = any(_read(n).strip().startswith("EGPU Buddy touchpad (handheld screen)") for n in glob.glob("/sys/class/input/event*/device/name"))
            reached = os.path.exists("/run/egpu-touchpad-reached")
            # no touch needed: which touchscreen the kernel has (direct-touch multi-touch) and whether the handheld screen is lit
            ts = [_read(os.path.dirname(c) + "/name").strip() for c in glob.glob("/sys/class/input/event*/device/properties")
                  if int((_read(c).split() or ["0"])[-1], 16) & 2 and "EGPU Buddy" not in _read(os.path.dirname(c) + "/name")]
            edp = [f"{os.path.basename(c)} {_read(c + '/enabled').strip()} {_read(c + '/dpms').strip()}" for c in glob.glob("/sys/class/drm/card*-eDP-*")]
            lines += ["", "## Handheld screen as touchpad (this boot)", f"service {live} · touchpad {'on' if on else 'off'}"
                      + (f" · a touch reached the touchscreen since it came on: {'yes' if reached else 'no'}" if on else ""),
                      f"touchscreen: {', '.join(ts) or 'none found'} · handheld screen: {', '.join(edp) or 'not found'}"] + (tl or ["(no touchpad log lines this boot)"])
    except Exception as ex:  # noqa: BLE001
        lines += ["", f"## Handheld screen as touchpad: could not be read ({ex})"]
    try:
        dp = _decky_plugins()
        lines += ["", f"## Other Decky plugins ({len(dp)})"] + (dp or ["(none)"])
    except Exception as ex:  # noqa: BLE001
        lines += ["", f"## Other Decky plugins: could not be read ({ex})"]
    try:
        mmn = _mod_maniac()
        lines += ["", f"## Mod Maniac diagnostic help: {'ON' if mmn['on'] else 'off'}"
                      + (f" · switched off by it: {', '.join(mmn['disabled_by_us']) or 'none'}" if mmn["on"] else "")
                      + f" · mods found: {mmn['count']} ({mmn['rank']}: plugins {mmn['parts']['plugins']}, Proton builds {mmn['parts']['proton']}, launch commands {mmn['parts']['launch']}, system changes {mmn['parts']['system']})"]
        lines += [f"{a['level']}: {a['title']}\n    {a['detail'][:400]}" for a in mmn["advice"]]
    except Exception as e:  # noqa: BLE001  (never break the report)
        lines += ["", f"## Mod Maniac diagnostic help: could not be read ({e})"]
    try:   # other eGPU tools (all-ways-eGPU, egpu-switcher) or their leftovers: every install path offers their removal
        ot = _sh(["bash", f"{SYSDIR}/packaging/other-egpu-tools.sh", "detect"], 10)[1].splitlines() if os.path.exists(f"{SYSDIR}/packaging/other-egpu-tools.sh") else []
        lines += ["", "## Other eGPU tools still installed (all-ways-eGPU, egpu-switcher)"] + (ot or ["(none)"])
    except Exception as ex:  # noqa: BLE001
        lines += ["", f"## Other eGPU tools: could not be read ({ex})"]
    try:
        om = _other_mods()
        lines += ["", f"## Other mods touching Game Mode, the desktop login or Steam ({len(om)})"] + (om or ["(none)"])
    except Exception as ex:  # noqa: BLE001
        lines += ["", f"## Other mods: could not be read ({ex})"]
    # AMD / Intel install only: the graphics stack gamescope runs on, GPU tools that change the card's clocks and power
    # (LACT, CoreCtrl), and how gamescope crashed (Legion Go 1 + RX 6750 XT, CachyOS: gamescope's shader thread crashed in
    # the AMD Vulkan driver at every Game Mode start, and LACT crashed too; the report showed neither versions nor why)
    if _installed_vendor() == "amd":
        try:
            al = []
            if shutil.which("pacman"):
                al.append("packages: " + _sh(["pacman", "-Q", "mesa", "vulkan-radeon", "gamescope", "lact", "corectrl"], 10)[1].replace("\n", " · "))
            elif shutil.which("rpm"):
                al.append("packages: " + _sh(["rpm", "-q", "mesa-vulkan-drivers", "gamescope", "lact", "corectrl"], 10)[1].replace("\n", " · "))
            for u in ("lactd.service",):
                st = _sh(["systemctl", "is-active", u], 5)[1]
                if st and st != "inactive" and "could not be found" not in st:
                    al.append(f"{u}: {st}")
            for f in ("/etc/lact/config.yaml",):
                if os.path.exists(f):
                    al += [f"{f}:"] + ["    " + l[:200] for l in _read(f).splitlines() if l.strip()][:40]
            if shutil.which("coredumpctl"):
                ci = _sh(["coredumpctl", "info", "--no-pager", "-1", "gamescope"], 20)[1].splitlines()
                keep = [l for l in ci if re.search(r"Timestamp|Signal|Command Line|Stack trace|#\d+ ", l)]
                if keep:
                    al += ["last gamescope crash:"] + ["    " + l.strip()[:200] for l in keep[:40]]
            # the GPU's own crash dump of the last eGPU reset (saved by egpu-generic devcoredump; gone from the kernel at reboot)
            dc = sorted(glob.glob("/var/log/egpu-buddy/amdgpu-devcoredump-*.txt"), key=os.path.getmtime)
            if dc:
                # its head (what, when, which process) and then only the lines about the hung work: the hardware inventory in
                # between filled the first 150 lines and cut the ring state off (RX 9070 XT report on 0.7.205)
                dl = _read(dc[-1]).splitlines()
                head = dl[:dl.index("SOC Information")] if "SOC Information" in dl else dl[:8]
                key = [l for l in dl if re.search(r"timed out|timeout|IP Type|Ring Name|ring name|[Rr]ptr|[Wr]ptr|process|PID|pasid|vmid|VRAM is lost|guilty|fault|SDMA.*(STATUS|CNTL|RB_|IB_)|regSDMA|PROTECTION|status", l)]
                vis = [l for l in dl if "vram size" in l]
                al += [f"last amdgpu crash dump ({len(dc)} kept, {len(dl)} lines): {os.path.basename(dc[-1])}"] + \
                      ["    " + l[:200] for l in head + vis + ["--- the hung work ---"] + key[:220]]
            # Is the card using the power it may use? Its limits as amdgpu reports them now, and the peak of the flight
            # recorder's samples while it was 90 %+ busy (RX 9070 XT owner: "it only does 100 W in games", 0.7.212)
            eb = (_sh([f"{SBIN}/egpu-detect"], 5)[1].split() or [""])[0]
            dv = f"/sys/bus/pci/devices/{eb}"
            hw = (glob.glob(f"{dv}/hwmon/hwmon*") or [""])[0]
            if eb and hw:
                w = lambda f: (str(int(_read(f"{hw}/{f}").strip() or 0) // 1000000) + " W") if _read(f"{hw}/{f}").strip() else "?"
                al.append(f"power limit {w('power1_cap')} (default {w('power1_cap_default')}, highest allowed {w('power1_cap_max')})"
                          f" · now {w('power1_average') if os.path.exists(hw + '/power1_average') else w('power1_input')}"
                          f" · power level {_read(dv + '/power_dpm_force_performance_level').strip() or '?'}")
                # which board this is: 1002:7550 is the RX 9070 XT, 9070 and 9070 GRE alike, so the model shows only in the
                # board maker's subsystem id and the VBIOS (a 230 W limit read as "9070 XT" until this was asked, 0.7.214)
                sub = [l.strip() for l in _sh(["lspci", "-vnns", eb], 5)[1].splitlines() if "Subsystem:" in l][:1]
                al.append("board: " + (sub[0] if sub else "?") + f" · VBIOS {_read(dv + '/vbios_version').strip() or '?'}"
                          + (f" · {_read(dv + '/product_name').strip()}" if _read(dv + '/product_name').strip() else "")
                          + f" · lowest allowed power limit {w('power1_cap_min')}")
                for f in ("pp_dpm_sclk", "pp_dpm_mclk", "pp_dpm_pcie"):
                    if os.path.exists(f"{dv}/{f}"):
                        al.append(f"{f}: " + " | ".join(l.strip() for l in _read(f"{dv}/{f}").splitlines() if l.strip()))
            busy = []
            for l in [l for l in fl if " S " in l and " cap=" in l]:
                m = re.search(r"util=(\d+)/\S* clk=(\d+)Mhz\S* pw=(\d+)W cap=(\d+)W sclkmax=(\d+)Mhz", l)
                if m and int(m.group(1)) >= 90:
                    busy.append(tuple(int(x) for x in m.groups()))
            if busy:
                pk = max(b[2] for b in busy); cap = busy[-1][3]; near = sum(1 for b in busy if b[3] and b[2] >= 0.9 * b[3])
                al.append(f"while 90 %+ busy ({len(busy)} samples): power peak {pk} W of a {cap} W limit, average "
                          f"{sum(b[2] for b in busy) // len(busy)} W, at 90 %+ of the limit in {near}; core clock peak "
                          f"{max(b[1] for b in busy)} MHz of {busy[-1][4]} MHz")
            lines += ["", "## AMD graphics stack (AMD / Intel install)"] + (al or ["(nothing found)"])
        except Exception as ex:  # noqa: BLE001
            lines += ["", f"## AMD graphics stack: could not be read ({ex})"]
    try:
        lines += _system_report()
    except Exception as ex:  # noqa: BLE001  (the report itself must never fail over one section)
        lines += ["", f"## System and boot history: could not be read ({ex})"]
    # snapshots egpu-snapshot took at the moment something failed (Safe Detach, driver trial, GPU lost) or after an attach
    snaps = sorted(glob.glob("/var/log/egpu-buddy/snap-*.txt"), key=os.path.getmtime, reverse=True)
    lines += ["", f"## Snapshots ({len(snaps)} kept, newest 3 and the newest failures in full)"] + [os.path.basename(p) for p in snaps]
    # the newest 3, plus the newest failure snapshots (GPU lost, kernel GPU error, failed detach): those explain what went wrong
    fails = [p for p in snaps[3:] if re.search(r"gpu-lost|gpu-error|fail", os.path.basename(p))][:3]
    for p in snaps[:3] + fails:
        lines += ["", f"======== {os.path.basename(p)} ========"] + _read(p).splitlines()[:400]
    hw = _read("/var/log/egpu-hw-repair.log").splitlines()[-10:]
    if hw:
        lines += ["", "## Hardware check log (last 10)"] + hw
    # every other EGPU Buddy log, so this one report holds everything: system logs, background jobs (Safe Detach, driver
    # trial, setup and updates run as their own units and write to /tmp), and the plugin's own log as Decky keeps it
    seen = {"/var/log/egpu-hotplug-mount.log", "/var/log/egpu-gamemode.log", "/var/log/egpu-surprise-recover.log",
            "/var/log/egpu-driver-trial.log", "/var/log/egpu-hw-repair.log"}
    decky_logs = sorted(glob.glob(f"{USER_HOME}/homebrew/logs/{os.path.basename(PLUGIN_DIR)}/*.log"), key=os.path.getmtime)[-1:]
    for p in sorted(set(glob.glob("/var/log/egpu-*.log") + glob.glob("/tmp/egpu-buddy-*.log") + glob.glob("/tmp/nv-egpu-*.log")) - seen) + decky_logs:
        tail = _read(p).splitlines()[-30:]
        # AMD / Intel install only (egpu-generic.log exists nowhere else): a storm of parallel attach calls each logs
        # "another instance running - skip", and the last 30 lines held nothing else, so the bring-up that actually ran
        # (did the GPU appear?) was cut off (Legion Go 1 + AG02 report on 0.7.198). Those lines left out, 60 kept.
        if p == "/var/log/egpu-generic.log":
            tail = [t for t in _read(p).splitlines() if "another instance running" not in t][-60:]
        # AMD Safe Detach on a Titan Ridge dock: the kernel's lines of the removal, a whole oops trace included
        if p == "/var/log/egpu-detach-kmsg.log":
            tail = _read(p).splitlines()[-150:]
        # ROG Ally / XG Mobile: the plugin's own log carries its menu events there (ui_event), last 200 kept
        if p in decky_logs and _ally_xgm():
            tail = _read(p).splitlines()[-200:]
        if tail:
            lines += ["", f"## {p} (last {len(tail) if (p in ('/var/log/egpu-generic.log', '/var/log/egpu-detach-kmsg.log') or (p in decky_logs and _ally_xgm())) else 30})"] + [t[:300] for t in tail]
    return _redact("\n".join(lines))


def _gpu_clients():
    """Which program renders on which GPU, measured by the kernel (vendor-neutral): every open DRM file reports its PCI
    device (drm-pdev) and the render time used so far (drm-engine-gfx / -render). Sampled twice, 2 s apart, so the
    result is the share of the GPU each program used just now. Settles "is the game really on the eGPU?"."""
    def snap():
        out = {}
        for fi in glob.glob("/proc/[0-9]*/fdinfo/*"):
            try:
                t = open(fi).read()
            except OSError:
                continue
            if "drm-pdev" not in t:
                continue
            pid = fi.split("/")[2]; f = dict(l.split(":", 1) for l in t.splitlines() if ":" in l)
            dev = f.get("drm-pdev", "").strip(); cid = f.get("drm-client-id", "").strip()
            ns = sum(int(re.findall(r"\d+", v)[0]) for k, v in f.items() if k.startswith(("drm-engine-gfx", "drm-engine-render")) and re.findall(r"\d+", v))
            out[(pid, dev, cid)] = ns
        return out
    a = snap(); time.sleep(2); b = snap()
    rows = {}
    for (pid, dev, cid), ns in b.items():
        busy = max(0, ns - a.get((pid, dev, cid), ns)) / 2e9 * 100
        key = (pid, dev); r = rows.setdefault(key, [0.0, _read(f"/proc/{pid}/comm") or "?"]); r[0] += busy
    g = _generic_egpu(); egpu = g[0] if g else _gpu_bdf()
    return [f"{c[:24]:24} pid {pid:>7} on {dev}{' (eGPU)' if dev == egpu else ' (built-in GPU)'}: {busy:5.1f}% busy"
            for (pid, dev), (busy, c) in sorted(rows.items(), key=lambda x: -x[1][0])]


def _system_report():
    """Distro-agnostic: what this system is and how its recent boots went, without assuming a cause. On a system the
    project was not built on (Bazzite: a boot that shut itself down 12 s in) the answer was in none of the eGPU lines."""
    L = []
    def j(*args, t=20):   # journalctl lines, without its "-- No entries --"
        return [l for l in _sh(["journalctl", "--no-pager", "-o", "short-monotonic", *args], t)[1].splitlines() if l.strip() != "-- No entries --"]
    osr = dict(l.split("=", 1) for l in _read("/etc/os-release").splitlines() if "=" in l)
    L += ["", "## System", " · ".join(f"{k}={osr[k].strip(chr(34))}" for k in ("ID", "ID_LIKE", "VERSION", "VARIANT_ID", "BUILD_ID", "IMAGE_ID")
                                     if k in osr), f"kernel cmdline: {_read('/proc/cmdline')[:600]}"]
    eac = _eac_evidence()
    L.append(f"Easy Anti-Cheat (Linux v2): {'FOUND (not compatible with EGPU Buddy): ' + ', '.join(eac[:6]) if eac else 'not found'}")
    imm = []
    if os.path.exists("/run/ostree-booted"): imm.append("ostree (read-only /usr)")
    if shutil.which("steamos-readonly"): imm.append("steamos-readonly: " + (_sh(["steamos-readonly", "status"], 5)[1] or "?"))
    if os.path.exists("/sys/fs/selinux/enforce"): imm.append("SELinux " + ("enforcing" if _read("/sys/fs/selinux/enforce") == "1" else "permissive"))
    if os.path.isdir("/sys/kernel/security/apparmor"): imm.append("AppArmor on")
    imm.append("Secure Boot: " + (_sh(["mokutil", "--sb-state"], 5)[1].replace("\n", " ") if shutil.which("mokutil") else "?"))
    L.append(" · ".join(imm))
    L.append("init: " + (_sh(["systemctl", "--version"], 5)[1].splitlines() or ["?"])[0] + " · default target: " + _sh(["systemctl", "get-default"], 5)[1])
    sx = _sh(["systemd-sysext", "status", "--no-pager"], 10)[1].splitlines() if shutil.which("systemd-sysext") else []
    if sx: L += ["system extensions (systemd-sysext):"] + ["  " + l[:200] for l in sx[:12]]
    if shutil.which("rpm-ostree"):
        L += ["rpm-ostree deployments:"] + ["  " + l[:200] for l in _sh(["rpm-ostree", "status", "--booted"], 20)[1].splitlines()[:14]]
    # every recent boot: how long it ran and how it ended (power key, reboot asked for by whom, crash = no clean end)
    boots = _sh(["journalctl", "--list-boots", "--no-pager"], 20)[1].splitlines()
    L += ["", "## Boot history (last 8)"] + [l[:200] for l in boots[-8:]]
    end_re = (r"(?i)power key|lid (closed|opened)|system is (rebooting|powering off|halting)|reboot(ing)?\b|poweroff|"
              r"Reached target .*(Reboot|Power-Off|Shutdown|Halt)|Shutting down|kernel panic|watchdog|soft-reboot|kexec|"
              r"emergency|rescue|session-.*scope.*(Deactivated|Failed)|segfault|dumped core")
    for n in range(1, min(5, max(len(boots) - 1, 0)) + 1):
        ends = j("-b", f"-{n}", "--grep", end_re)
        last = j("-b", f"-{n}", "-n", "4")
        L += ["", f"## Boot -{n}: how it ended (key lines, last 12; then its last 4 lines)"] + [l[:300] for l in ends[-12:]] + ["  ..."] + [l[:300] for l in last]
    # the previous boot in full detail at warning level and above: whatever went wrong there, on any distro
    pw = j("-b", "-1", "-p", "warning", t=30)
    if pw: L += ["", "## Previous boot: warnings and errors (last 120)"] + [l[:300] for l in pw[-120:]]
    ce = j("-b", "-p", "err", t=30)
    if ce: L += ["", "## This boot: errors (last 60)"] + [l[:300] for l in ce[-60:]]
    fu = _sh(["systemctl", "list-units", "--failed", "--no-legend", "--no-pager"], 10)[1].splitlines()
    L += ["", "## Failed system units"] + ([l[:200] for l in fu] or ["(none)"])
    if os.path.exists("/sys/fs/selinux") or os.path.isdir("/sys/kernel/security/apparmor"):
        den = []
        for b in ("-1", "0"):
            den += j("-b", b, "--grep", r'avc:\s+denied|apparmor="DENIED"')
        L += ["", "## Security denials (SELinux / AppArmor), last 30"] + ([l[:300] for l in den[-30:]] or ["(none)"])
    if shutil.which("coredumpctl"):
        cd = _sh(["coredumpctl", "list", "--no-pager", "--since", "-3d"], 15)[1].splitlines()
        if cd: L += ["", "## Crashed programs, last 3 days (last 15)"] + [l[:200] for l in cd[-15:]]
    # a kernel crash reboots before the journal is written: its log survives only in pstore (saved by systemd-pstore)
    ps = sorted(glob.glob("/var/lib/systemd/pstore/*/dmesg*") + glob.glob("/var/lib/systemd/pstore/dmesg*"), key=os.path.getmtime)
    if ps:
        L += ["", f"## Kernel crash log (pstore, newest of {len(ps)}: {ps[-1]}, last 120 lines)"] + [l[:240] for l in _read(ps[-1]).splitlines()[-120:]]
    else:
        L += ["", f"## Kernel crash log (pstore): none · backend {_read('/sys/module/pstore/parameters/backend').strip() or '-'} · efi_pstore disabled {_read('/sys/module/efi_pstore/parameters/pstore_disable').strip() or '-'}"]
    return L


# ---- other eGPU tools that change the same things (primary GPU, Game Mode session, boot GPU) --------------------------
# Detected by the files their own installers write (read from their install scripts), removed with their OWN uninstaller
# first, then only the leftovers that are unmistakably theirs. Read-only unless the user agrees in the install prompt.
CONFLICTS = {
    "all-ways-egpu": {
        "name": "all-ways-eGPU", "url": "https://github.com/ewagner12/all-ways-egpu",
        "why": "it makes the eGPU the primary GPU at boot and replaces the Game Mode session, the same things EGPU Buddy does",
        "bins": ["/usr/bin/all-ways-egpu", "/usr/local/bin/all-ways-egpu", "/home/*/bin/all-ways-egpu"],
        "marks": ["/etc/all-ways-egpu", "/etc/systemd/system/all-ways-egpu*.service", "/etc/udev/rules.d/61-mutter-primary-gpu.rules",
                  "/usr/share/all-ways-egpu", "/etc/profile.d/all-ways-egpu-user-dir.sh"],
        "uninstall": ["uninstall"],
    },
    "egpu-switcher": {
        "name": "egpu-switcher", "url": "https://github.com/hertg/egpu-switcher",
        "why": "it switches the X.Org primary GPU to the eGPU at boot, which EGPU Buddy manages itself",
        "bins": ["/usr/bin/egpu-switcher", "/opt/egpu-switcher", "/usr/local/bin/egpu-switcher"],
        "marks": ["/etc/egpu-switcher", "/etc/X11/xorg.conf.d/99-egpu-switcher.conf", "/usr/share/egpu-switcher"],
        "uninstall": ["disable", "--hard"],
    },
}


def _awe_session_overrides():   # all-ways-eGPU's Game Mode session override (it points at its gamescope-session-egpu)
    return [f for f in glob.glob("/home/*/.config/systemd/user/gamescope-session.service.d/override.conf")
            if "gamescope-session-egpu" in _read(f)]


def _driver_conflicts():
    """Another NVIDIA driver that would be used instead of EGPU Buddy's patched one (the hot-unplug fixes are in the patched
    module only). Judged by the module the system really loads, not by what is installed: a stock package that the patched
    build already outranks is no conflict."""
    out = []
    pv = _read(f"{SYSDIR}/packaging/nvidia-open-egpu-615/PKGBUILD") and re.findall(r"^pkgver=(\S+)", _read(f"{SYSDIR}/packaging/nvidia-open-egpu-615/PKGBUILD"), re.M)
    if os.path.exists("/usr/bin/nvidia-uninstall"):   # NVIDIA's own .run installer: replaces files every package manager owns
        out.append({"id": "nvidia-run", "name": "NVIDIA driver from NVIDIA's .run installer", "url": "https://www.nvidia.com/drivers",
                    "why": "it overwrites the driver and libraries EGPU Buddy installs, without the eGPU hot-unplug fixes",
                    "evidence": ["/usr/bin/nvidia-uninstall"], "removable": True})
    if shutil.which("pacman"):
        mod = _sh(["modinfo", "-n", "nvidia"], 10)[1].strip()
        ours = _sh(["pacman", "-Q", "nvidia-open-egpu-dkms"], 10)[0] == 0
        if mod and not ("/updates/dkms/" in mod and ours):
            owner = _sh(["pacman", "-Qqo", mod], 10)[1].strip().split("\n")[0]
            if owner and owner != "nvidia-open-egpu-dkms":
                out.append({"id": f"pkg:{owner}", "name": f"NVIDIA driver package {owner}", "url": "",
                            "why": f"its kernel module ({mod}) is the one loaded instead of EGPU Buddy's patched driver, which carries the eGPU hot-unplug fixes",
                            "evidence": [mod], "removable": owner not in ("linux", "linux-lts", "linux-zen", "linux-neptune") and not owner.startswith("linux-neptune")})
    if IS_BAZZITE:
        v = _sh(["rpm", "-q", "--qf", "%{VERSION}", "nvidia-driver"], 10)[1].strip()
        if v and v[0].isdigit() and pv and v != pv[0]:   # the same version is supported (only the modules are replaced)
            out.append({"id": "bazzite-nvidia", "name": f"Bazzite's NVIDIA driver {v}", "url": "https://docs.bazzite.gg",
                        "why": f"this Bazzite image carries NVIDIA's driver {v} built in; EGPU Buddy's patched driver is {pv[0] if pv else '?'}, and the two cannot be used together. Use Bazzite's handheld image without NVIDIA (bazzite-deck): EGPU Buddy then installs its own driver",
                        "evidence": [f"nvidia-driver {v}"], "removable": False})
    return out


def _decky_plugins():
    """Every other installed Decky plugin, for the support report: what it is, where its source lives (so its code can be
    read for conflicts: TDP / CPU / GPU controls, display or session changes), whether it runs as root and has a backend or
    native binaries, and its latest error. Read-only."""
    out = []
    disabled = (_json(f"{USER_HOME}/homebrew/settings/loader.json") or {}).get("disabled_plugins") or []
    for d in sorted(glob.glob(f"{USER_HOME}/homebrew/plugins/*/")):
        pj = _json(os.path.join(d, "plugin.json")) or {}
        name = pj.get("name") or os.path.basename(d.rstrip("/"))
        if name in ("EGPU Buddy", "NV GPU Buddy"):
            continue
        pk = _json(os.path.join(d, "package.json")) or {}
        repo = pk.get("repository") or pk.get("homepage") or (pk["bugs"].get("url") if isinstance(pk.get("bugs"), dict) else None)
        if isinstance(repo, dict):
            repo = repo.get("url")
        repo = re.sub(r"^git\+|\.git$", "", repo or "") or f"store: decky-plugin-database/plugins/{os.path.basename(d.rstrip('/'))}"
        flags = ",".join(pj.get("flags") or []) or "-"
        parts = [f"{name} {pk.get('version') or pj.get('version') or '?'}", f"by {pj.get('author') or pk.get('author') or '?'}",
                 f"flags {flags}", "backend" if os.path.exists(os.path.join(d, "main.py")) else "no backend",
                 "native binaries" if glob.glob(os.path.join(d, "bin", "*")) else "", "DISABLED" if name in disabled else "", repo]
        logs = sorted(glob.glob(f"{USER_HOME}/homebrew/logs/{os.path.basename(d.rstrip('/'))}/*.log"), key=os.path.getmtime)
        err = [l for l in (_read(logs[-1]).splitlines() if logs else []) if re.search(r"ERROR|Traceback|Exception", l)]
        out.append(" · ".join(p for p in parts if p) + (f"\n    last error: {err[-1][:200]}" if err else ""))
    return out


def _other_mods():
    """Changes other tools and mods made to Game Mode, the desktop login or Steam, for the support report: anything here can
    override what EGPU Buddy sets up (a session replaced, a scale or a launch flag forced, a theme reshaping Steam's UI).
    Our own files are left out. Read-only."""
    H, out = USER_HOME, []
    ours = {"10-nv-egpu-buddy.conf", "zzz-nv-egpu-buddy-ally.conf", "zz-nv-egpu-sync.lua", "10-egpu-gamescope-output.conf",
            "zzs-egpu-buddy-session.conf", "lenovo.legiongo2.oled.lua", "00-egpu-free-nvidia-modeset.sh"} | set(
        os.path.basename(f) for f in glob.glob(f"{SYSDIR}/user/.config/systemd/user/*.service.d/*.conf"))
    def keylines(f, rx=r"^\s*(ExecStart|ExecStartPre|ExecStartPost|Environment|UnsetEnvironment|Session|User)\b"):
        return [l.strip()[:220] for l in _read(f).splitlines() if re.search(rx, l)][:8]
    for g in (f"{H}/.config/systemd/user/gamescope-session.service.d/*.conf", "/etc/systemd/user/gamescope-session.service.d/*.conf",
              f"{H}/.config/systemd/user/plasma-*.service.d/*.conf", f"{H}/.config/systemd/user/steam-launcher.service.d/*.conf"):
        for f in sorted(glob.glob(g)):
            if os.path.basename(f) not in ours:
                out += [f"session drop-in {f}"] + [f"    {l}" for l in keylines(f)]
    for f in (f"{H}/.local/bin/gamescope-session", f"{H}/.local/bin/steamos-session-select", f"{H}/.local/bin/gamescope"):
        if os.path.exists(f):
            head = [l.strip()[:200] for l in _read(f).splitlines()[:40] if l.strip().startswith("#") and len(l.strip()) > 3][:4]
            out += [f"replacement program {f} ({os.path.getsize(f)} bytes)"] + [f"    {l}" for l in head]
    for f in sorted(glob.glob(f"{H}/.config/gamescope/scripts/**/*.lua", recursive=True)):
        if os.path.basename(f) not in ours:
            out.append(f"gamescope script {f}")
    for f in sorted(glob.glob(f"{H}/.config/environment.d/*.conf")):
        if os.path.basename(f) not in ours:
            out.append(f"environment {f}: " + " ".join(sorted(set(re.findall(r"^\s*([A-Za-z_][A-Za-z0-9_]*)=", _read(f), re.M))))[:300])
    for f in sorted(glob.glob("/etc/sddm.conf.d/*.conf")):
        if os.path.basename(f) not in ours:
            out.append(f"login setting {f}: " + "; ".join(keylines(f)))
    for f in (f"{H}/.local/share/Steam/steam_dev.cfg", f"{H}/.steam/steam/steam_dev.cfg"):
        if os.path.exists(f):
            out += [f"Steam developer settings {f}"] + [f"    {l.strip()[:200]}" for l in _read(f).splitlines() if l.strip()][:10]
            break
    th = sorted(os.path.basename(d.rstrip("/")) for d in glob.glob(f"{H}/homebrew/themes/*/"))
    if th:
        out.append(f"CSS Loader themes installed ({len(th)}): " + ", ".join(th)[:600])
    for f in sorted(glob.glob(f"{H}/.config/plasma-workspace/env/*")):
        if os.path.basename(f) not in ours:
            out.append(f"desktop start script {f}")
    for f in sorted(glob.glob(f"{H}/.config/systemd/user/*.service")):
        if not os.path.basename(f).startswith("egpu-"):
            out.append(f"user service {os.path.basename(f)}: " + "; ".join(keylines(f, r"^\s*ExecStart\b")))
    return out


# Decky plugins by what they do, for the Mod Maniac recommendations. Only kinds whose effect is known: a name that matches
# nothing gets the general line. (pattern on the plugin's name, kind, what to try)
_MOD_KINDS = (
    (r"optiscaler|reframe|reshade|frame ?gen|framegen|lsfg|lossless|mako|helixsr|fsr ?4",
     "upscaling / frame generation",
     "It puts its own files into games (and can add its own Proton build). Switching the plugin off does not take those out again: "
     "for a test, also remove its patch from the game in the plugin itself, clear the game's launch options, and pick Valve's Proton for the game. "
     "On one ROG Ally, removing such a plugin fixed games that stayed on Steam's loading logo."),
    (r"css ?loader|theme|decky ui|animation changer|art ?hero|steamgriddb",
     "Steam interface",
     "It reshapes Steam's own menus. If menus look wrong (black bars, wrong size, missing parts), test with it off before reporting a picture problem."),
    (r"powertools|simpledeckytdp|tdp|power ?control|fantastic|ally companion|hhd|handheld daemon|panel de control|hv-decky",
     "power, fan or controller control",
     "It can set power limits, fans or the controller on its own. If performance, fans or buttons behave oddly with the eGPU, test with it off. "
     "A file it added to Steam's start-up stays in place while the plugin is off (listed below if there is one)."),
    (r"wifi|bluetooth|syncthing|storage|share|discord|steamcord|hub|glance|protondb|playtime|music|web ?browser",
     "utility",
     "Not expected to affect the eGPU. Switched off only so the test is clean."),
)


def _mod_maniac():
    """Mod Maniac diagnostic help: its state and the recommendations for what is installed next to EGPU Buddy. Read-only."""
    H = USER_HOME
    st = _json("/var/lib/nvegpu/mod-maniac.json"); off = (_json(f"{H}/homebrew/settings/loader.json") or {}).get("disabled_plugins") or []
    plugins, advice = [], []
    for d in sorted(glob.glob(f"{H}/homebrew/plugins/*/")):
        pj = _json(os.path.join(d, "plugin.json"))
        name = pj.get("name") or os.path.basename(d.rstrip("/"))
        if name in ("EGPU Buddy", "NV GPU Buddy") or not os.path.exists(os.path.join(d, "plugin.json")):
            continue
        kind, tip = next(((k, t) for rx, k, t in _MOD_KINDS if re.search(rx, name, re.I)), ("other", ""))
        root = "root" in (pj.get("flags") or []) or "_root" in (pj.get("flags") or [])
        plugins.append({"name": name, "disabled": name in off, "kind": kind, "root": root})
    for rx, kind, tip in _MOD_KINDS:
        names = [p["name"] for p in plugins if p["kind"] == kind]
        if names and kind != "utility":
            advice.append({"level": "test", "title": f"{kind.capitalize()}: {', '.join(names)}"[:160], "detail": tip})
    rest = [p["name"] for p in plugins if p["kind"] == "other"]
    if rest:
        rooted = [p["name"] for p in plugins if p["kind"] == "other" and p["root"]]
        advice.append({"level": "info", "title": f"Other plugins: {', '.join(rest)}"[:160],
                       "detail": "No known effect on the eGPU." + (f" Running with full system rights: {', '.join(rooted)}." if rooted else "")
                                 + " If the problem is gone with everything off, switch them back on one at a time in Decky's own settings to find the one."})
    # compatibility layers: Proton builds that did not come from Steam, and what Steam uses when a game has no own choice
    tools = sorted({os.path.basename(d.rstrip("/")) for g in (f"{H}/.local/share/Steam/compatibilitytools.d/*/", f"{H}/.steam/root/compatibilitytools.d/*/") for d in glob.glob(g)})
    cfg = _read(f"{H}/.local/share/Steam/config/config.vdf")
    m = re.search(r'"CompatToolMapping"\s*\{\s*"0"\s*\{\s*"name"\s*"([^"]*)"', cfg)
    default = m.group(1) if m else ""
    if tools:
        patched = [t for t in tools if re.search(r"fsr|optiscaler|lite|lsfg|framegen", t, re.I)]
        advice.append({"level": "test", "title": f"Proton builds not from Steam ({len(tools)}): {', '.join(tools)}"[:160],
                       "detail": "For a test, give the game one of Valve's own: game > Properties > Compatibility > Proton Experimental or the newest numbered Proton."
                                 + (f" Changed builds installed by a mod: {', '.join(patched)}." if patched else "")
                                 + (f" Steam's default for every game is \"{default}\": set it back to a Valve Proton for the test (Steam > Settings > Compatibility)."
                                    if default and not re.match(r"proton_(\d|experimental|hotfix)", default) else "")})
    # launch commands mods wrote into games: Steam games (localconfig.vdf) and non-Steam games (shortcuts.vdf), by name.
    # These load the mod at every start of that game, whatever is switched off here.
    MODLO = r"fgmod|optiscaler|lsfg|reshade|WINEDLLOVERRIDES|LD_PRELOAD|mako|PROTON_FSR4|dxgi\.dll|nvngx"
    lo = []
    for f in glob.glob(f"{H}/.local/share/Steam/userdata/*/config/localconfig.vdf"):
        app = ""
        for line in _read(f).splitlines():
            k = re.match(r'\s*"(\d+)"\s*$', line)
            if k: app = k.group(1); continue
            v = re.match(r'\s*"LaunchOptions"\s+"((?:[^"\\]|\\.)*)"', line)
            if v and re.search(MODLO, v.group(1), re.I):
                nm = re.search(r'"name"\s+"([^"]*)"', "".join(_read(a) for a in glob.glob(f"{H}/.local/share/Steam/steamapps/appmanifest_{app}.acf")))
                lo.append((nm.group(1) if nm else f"app {app}", v.group(1)))
    for f in glob.glob(f"{H}/.local/share/Steam/userdata/*/config/shortcuts.vdf"):
        try: data = open(f, "rb").read()
        except OSError: continue
        names = [(m.start(), m.group(1).decode(errors="replace")) for m in re.finditer(rb"\x01[Aa]pp[Nn]ame\x00([^\x00]*)\x00", data)]
        for m in re.finditer(rb"\x01LaunchOptions\x00([^\x00]*)\x00", data):
            opt = m.group(1).decode(errors="replace")
            if re.search(MODLO, opt, re.I):
                lo.append((next((n for pos, n in reversed(names) if pos < m.start()), "non-Steam game"), opt))
    if lo:
        advice.append({"level": "test", "title": f"{len(lo)} game(s) start through a mod's launch command",
                       "detail": "The mod loads at every start of these games, also with every plugin off. For a test, empty the game's launch options "
                                 "(game > Properties > General) and put them back afterwards: " + "; ".join(f"{n}: {o[:60]}" for n, o in lo[:6])[:420]})
    # what is loaded RIGHT NOW: a library in the running Steam stays until Game Mode restarts, and a running game keeps
    # what it was started with. Switching plugins off does not unload either.
    live = []
    def _rb(f):   # /proc files as text, whatever bytes they hold
        try: return open(f, "rb").read().decode(errors="replace")
        except OSError: return ""
    for pid in _pids("steam"):
        env = dict(e.split("=", 1) for e in _rb(f"/proc/{pid}/environ").split("\0") if "=" in e)
        for lib in env.get("LD_PRELOAD", "").replace(" ", ":").split(":"):
            b = os.path.basename(lib)
            if b and "egpu" not in b and not b.startswith("gameoverlayrenderer") and f"Steam: {b}" not in live:
                live.append(f"Steam: {b}")
    for pd in glob.glob("/proc/[0-9]*"):
        env = _rb(f"{pd}/environ")
        if "SteamAppId=" not in env or not re.search(MODLO, env + _rb(f"{pd}/cmdline"), re.I): continue
        nm = f"running game: {_read(pd + '/comm').strip()}"
        if nm not in live: live.append(nm)
    if live:
        advice.insert(0, {"level": "test", "title": f"Still loaded right now ({len(live)})",
                          "detail": "Switching plugins off does not unload what is already running. Close the game, then restart Game Mode once "
                                    "(Steam > Power > Restart Steam) before you test. Loaded: " + ", ".join(live[:8])[:300]})
    # session and Steam start-up changes by other tools (the support report's list), with what each kind means
    mods = _other_mods()
    for rx, title, tip in (
        (r"^session drop-in .*steam-launcher\.service\.d", "Another tool changes how Steam starts",
         "If it sets LD_PRELOAD, its library is loaded into Steam and every game. It stays active with the plugins off. For a test, move that file out of the folder and restart Game Mode."),
        (r"^replacement program ", "Game Mode's start program was replaced",
         "A file in ~/.local/bin takes the place of SteamOS's own. EGPU Buddy starts Game Mode through its own session; a second replacement can undo its screen choice. For a test, rename it and restart Game Mode."),
        (r"^session drop-in .*gamescope-session\.service\.d", "Another tool changes the Game Mode session",
         "It can replace EGPU Buddy's start line. For a test, move that file out of the folder and restart Game Mode."),
        (r"^Steam developer settings", "Steam developer settings file (steam_dev.cfg)", "It forces Steam start options. For a test, rename it and restart Steam."),
        (r"^environment ", "Variables set for the whole session", "They reach Steam and every game. For a test, move the file out of ~/.config/environment.d and log in again."),
    ):
        hit = [l for l in mods if re.search(rx, l)]
        if hit:
            advice.append({"level": "test", "title": f"{title} ({len(hit)})", "detail": tip + " Found: " + "; ".join(h.split(" ", 2)[-1] for h in hit)[:300]})
    # "Silver Player rank" (Extras, a nod to the tester whose 18 plugins and 25 tweaks started this page): everything
    # found, counted, with a rank. Shown only when that toggle is on; it changes nothing.
    count = len(plugins) + len(tools) + len(lo) + len([l for l in mods if not l.startswith("    ")])
    rank = "Stock" if count == 0 else "Tinkerer" if count <= 5 else "Mod Maniac" if count <= 15 else "Silver Player"
    return {"available": os.path.exists(MODMANIAC) and os.path.isdir(f"{H}/homebrew/settings"), "on": bool(st.get("on")),
            "disabled_by_us": st.get("disabled") or [], "plugins": plugins, "advice": advice,
            "silver": bool(_settings().get("addons", {}).get("silver")), "count": count, "rank": rank,
            "parts": {"plugins": len(plugins), "proton": len(tools), "launch": len(lo), "system": count - len(plugins) - len(tools) - len(lo)}}


EAC_WHY = ("EGPU Buddy is not compatible with Easy Anti-Cheat (Linux v2): EAC games refuse to start with EGPU Buddy's patched "
           "driver, its signing key and its eGPU kernel settings, and EAC's own boot entry loads only a stock driver without the "
           "eGPU hot-plug fixes (unplugging there while the eGPU is in use is unsafe)")


def _eac_evidence():
    """Easy Anti-Cheat Linux v2 on this machine: Epic's system extension and service (any distro), or CachyOS's EAC kernel.
    Not a target (owner, 2026-12-06): only detected to warn."""
    ev = [p for g in ("/etc/extensions/easyanticheat*", "/run/extensions/easyanticheat*", "/var/lib/extensions/easyanticheat*",
                      "/usr/local/bin/easyanticheat_eos", "/var/lib/easyanticheat_eos", "/usr/lib/modules/*-eac*", "/boot/*cachyos-eac*")
          for p in glob.glob(g)]
    if "eac" in os.uname().release.split("-"): ev.insert(0, f"running kernel {os.uname().release}")
    return ev


def _conflicts():
    found = []
    eac = _eac_evidence()
    if eac:
        found.append({"id": "eac", "name": "Easy Anti-Cheat (Linux v2)", "url": "", "why": EAC_WHY, "evidence": eac[:6], "removable": False})
    for cid, c in CONFLICTS.items():
        ev = [p for g in c["bins"] + c["marks"] for p in glob.glob(g)]
        if cid == "all-ways-egpu":
            ev += _awe_session_overrides()
        if ev:
            found.append({"id": cid, "name": c["name"], "url": c["url"], "why": c["why"], "evidence": ev[:6], "removable": True})
    try:
        found += _driver_conflicts()
    except Exception:  # noqa: BLE001  (a check must never block the install)
        pass
    return found


def _remove_conflict(cid):
    if cid == "nvidia-run":   # its own uninstaller, unattended
        rc, out, err = _sh(["/usr/bin/nvidia-uninstall", "--silent"], 600)
        return f"NVIDIA .run driver: nvidia-uninstall rc={rc}"
    if cid.startswith("pkg:"):   # the package whose module wins; never the kernel itself, never with dependency checks off
        pkg = cid[4:]
        if not re.fullmatch(r"[a-z0-9@._+-]+", pkg) or pkg.startswith("linux-neptune") or pkg in ("linux", "linux-lts", "linux-zen"):
            return f"{pkg}: not removed"
        rc, out, err = _sh(["pacman", "-R", "--noconfirm", pkg], 300)
        return f"{pkg}: " + ("removed" if rc == 0 else f"not removed ({(err or out).splitlines()[-1][:160] if (err or out) else rc})")
    if cid == "bazzite-nvidia":
        return "Bazzite's built-in NVIDIA driver is part of the system image and is not removed"
    c = CONFLICTS.get(cid)
    if not c:
        return f"unknown tool {cid}"
    log, env = [], _clean_env(HOME="/root")
    exe = next((p for g in c["bins"] for p in glob.glob(g) if os.access(p, os.X_OK) and not os.path.isdir(p)), None)
    if exe:   # its own uninstaller: it knows what it changed (boot GPU, iGPU settings, its services and environment files)
        rc, out, err = _sh([exe] + c["uninstall"], 180, env)
        log.append(f"{os.path.basename(exe)} {' '.join(c['uninstall'])}: rc={rc}")
    leftovers = [p for g in c["bins"] + c["marks"] for p in glob.glob(g)]
    if cid == "all-ways-egpu":
        for u in ("all-ways-egpu", "all-ways-egpu-boot-vga", "all-ways-egpu-shutdown", "all-ways-egpu-set-compositor"):
            _sh(["systemctl", "disable", f"{u}.service"], 20)
        leftovers += _awe_session_overrides() + glob.glob("/home/*/bin/all-ways-egpu-entry.sh") + glob.glob("/home/*/bin/gamescope-session-egpu") \
            + glob.glob("/usr/bin/all-ways-egpu-entry.sh") + glob.glob("/usr/bin/gamescope-session-egpu") \
            + glob.glob("/home/*/.config/autostart/all-ways-egpu-reenable.desktop") + glob.glob("/home/*/.local/share/applications/all-ways-egpu.desktop") \
            + glob.glob("/usr/share/applications/all-ways-egpu.desktop")
    elif "egpu-switcher" in _read("/etc/systemd/system/egpu.service"):
        _sh(["systemctl", "disable", "egpu.service"], 20); leftovers.append("/etc/systemd/system/egpu.service")
    left = []
    for p in sorted(set(leftovers)):
        try:
            shutil.rmtree(p) if os.path.isdir(p) and not os.path.islink(p) else os.remove(p)
        except OSError:
            left.append(p)   # e.g. on a read-only /usr
    _sh(["systemctl", "daemon-reload"], 20); _sh(["udevadm", "control", "--reload"], 10)
    log.append("removed" if not left else f"could not remove: {' '.join(left)}")
    return f"{c['name']}: " + "; ".join(log)


def _save_report():
    """The support report as ONE file in the user's Desktop folder (the plugin button and egpu-report both use this)."""
    text = _support_report()
    code = "".join(__import__("random").choice("ABCDEFGHJKLMNPQRSTUVWXYZ23456789") for _ in range(6))
    desk = os.path.join(USER_HOME, "Desktop"); os.makedirs(desk, exist_ok=True)
    path = os.path.join(desk, f"egpu-buddy-report-{code}.txt")
    open(path, "w").write(text + "\n"); subprocess.run(["chown", USER, path, desk], env=_clean_env())
    return code, path, text


def _issue_url(code, text):
    """A new GitHub issue with the report's summary filled in (the plugin and the desktop app)."""
    # the issue link travels in a QR code, which holds ~3000 characters: the summary without the log, cut to fit
    from urllib.parse import quote
    summary = text.split("\n## Game Mode gamescope")[0].replace("EGPU Buddy support report\n\n", "")
    tail = f"\nFull report: please attach egpu-buddy-report-{code}.txt from the Desktop folder.\n\n**What went wrong:**\n"
    while summary and len(quote(summary + tail)) > 650:
        summary = summary.rpartition("\n")[0]
    summary = re.sub(r"(\n+## [^\n]*)+\s*$", "", summary)   # no heading left without its lines
    return f"https://github.com/{REPO}/issues/new?title={quote(f'Support report {code}')}&body={quote(summary + tail)}"


def _gamescope_carrying():
    """SteamOS NVIDIA install: egpu-gamescope-repair is carrying EGPU Buddy's Game Mode fixes over to a new SteamOS gamescope
    (after an update or a channel switch). Only that guard writes the file, so nothing shows anywhere else."""
    try: d = dict(l.split("=", 1) for l in open("/run/nvegpu/gamescope-carrying").read().split("\n") if "=" in l)
    except OSError: return None
    return {"from": d.get("from", ""), "to": d.get("to", ""), "started": int(d.get("started") or 0), "try": d.get("try", "")}


_SHARE = {}


def _share_file(path, minutes=10):
    """Serve one file at a random link on the local network for `minutes` (one server at a time)."""
    import socket, secrets, threading, http.server
    old = _SHARE.pop("srv", None)
    if old:
        threading.Thread(target=lambda: (old.shutdown(), old.server_close()), daemon=True).start()
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.connect(("192.0.2.1", 9)); ip = s.getsockname()[0]; s.close()   # no packet is sent
    except OSError:
        return {"ok": False, "message": "No network connection: connect to Wi-Fi first."}
    tok, name = secrets.token_urlsafe(12), os.path.basename(path)

    class H(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            if self.path != f"/{tok}/{name}":
                self.send_error(404); return
            data = open(path, "rb").read()
            self.send_response(200)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Disposition", f'attachment; filename="{name}"')
            self.send_header("Content-Length", str(len(data))); self.end_headers(); self.wfile.write(data)

        def log_message(self, *a):
            pass

    try:
        srv = http.server.ThreadingHTTPServer((ip, 0), H)
    except OSError as e:
        return {"ok": False, "message": f"Could not share: {e}"}
    _SHARE["srv"] = srv
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    tm = threading.Timer(minutes * 60, lambda: (srv.shutdown(), srv.server_close(), _SHARE.get("srv") is srv and _SHARE.pop("srv")))
    tm.daemon = True; tm.start()
    return {"ok": True, "url": f"http://{ip}:{srv.server_address[1]}/{tok}/{name}", "minutes": minutes}


def _lab_watch_default():
    """Setup's Beta driver line (NVIDIA installs): the Driver Lab's release watch is on unless the user turned it off, so a
    new NVIDIA release is found and EGPU Buddy's patches are tried on it by themselves (never installed). First check now."""
    if _installed_vendor() != "nvidia" or not os.path.exists(f"{SBIN}/egpu-driver-lab"): return
    try: dl = json.loads(_read(f"{USER_HOME}/.local/state/egpu-buddy/driver-lab.json") or "{}")
    except ValueError: dl = {}
    u = ["runuser", "-u", USER, "--", "env", *[f"{k}={v}" for k, v in RUNENV.items()]]
    if "watch" in dl:   # on, or turned off in Advanced Tinkering: left as the user set it
        # on: one check right after each EGPU Buddy update (a new main driver moves the baseline; the daily timer could be
        # a day away), so the beta the release notes name shows up now
        ver, d = _read("/etc/nv-egpu-buddy/version").strip(), _settings()
        if dl.get("watch") and ver and d.get("lab_checked_for") != ver:
            d["lab_checked_for"] = ver; _save_settings(d)
            _sh(u + ["systemctl", "--user", "start", "--no-block", "egpu-driver-lab-watch.service"], 15)
        return
    _sh(u + [f"{SBIN}/egpu-driver-lab", "watch", "on"], 30)
    _sh(u + ["systemctl", "--user", "start", "--no-block", "egpu-driver-lab-watch.service"], 15)
    decky.logger.info("Driver Lab: release watch on by default (off in NVIDIA settings > Advanced Tinkering); first check started")


# ---- Setup > Games (every option OFF by default): each GPU keeps its own compiled shaders and game settings across an
# eGPU <-> handheld switch (egpu-mode-keep, run by the Game Mode session before Steam starts), a list of every game's
# shader caches with delete, and EGPU Buddy's own Quick Access tab (frontend). Off: nothing here runs.
MODE_KEEP = f"{USER_HOME}/.local/bin/egpu-mode-keep"
GPU_KEEP_KEYS = ("shader_keep", "game_presets_on", "qam_tab", "qam_tab_egpu_only")
SHADER_KINDS = {"mesa_shader_cache_sf": "amd", "mesa_shader_cache": "amd", "nvidiav1": "nvidia"}   # the rest: shared by both
def _steam_libs():
    st = f"{USER_HOME}/.local/share/Steam"; out = []
    for lib in [st] + re.findall(r'"path"\s+"([^"]+)"', _read(f"{st}/steamapps/libraryfolders.vdf")):
        r = os.path.realpath(lib)
        if r not in out and os.path.isdir(f"{r}/steamapps"): out.append(r)
    return out
def _du(p):
    t = 0
    for root, _, files in os.walk(p):
        for f in files:
            try: t += os.lstat(os.path.join(root, f)).st_size
            except OSError: pass
    return t
def _app_names():
    names = {}
    for lib in _steam_libs():
        for a in glob.glob(f"{lib}/steamapps/appmanifest_*.acf"):
            t = _read(a); m = re.search(r'"name"\s+"([^"]*)"', t); i = re.search(r'"installdir"\s+"([^"]*)"', t)
            names[os.path.basename(a)[12:-4]] = (m.group(1) if m else "", f"{lib}/steamapps/common/{i.group(1)}" if i else "")
    return names
def _shader_dirs(appid):
    """(kind, path) of every shader folder of one game: Steam's own and the ones kept aside for the other GPU."""
    out = []
    for lib in _steam_libs():
        for base in (f"{lib}/steamapps/shadercache/{appid}", f"{lib}/egpu-buddy-shaders/{appid}"):
            if os.path.isdir(base):
                out += [(SHADER_KINDS.get(k, "shared"), f"{base}/{k}") for k in os.listdir(base)]
    return out
def _preset_app(path):
    """The Steam game a settings file belongs to: its Proton prefix (compatdata/<id>) or its install folder."""
    m = re.search(r"/steamapps/compatdata/(\d+)/", path)
    if m: return m.group(1)
    for app, (_, d) in _app_names().items():
        if d and path.startswith(d.rstrip("/") + "/"): return app
    return ""


def _usrlocal_keep():
    """Bazzite: a system extension with its own usr/local (Easy Anti-Cheat's) hides /usr/local -> /var/usrlocal, i.e. every
    EGPU Buddy program, and an update cannot write there either. Same as usrlocal-keep.sh (the boot unit), done here too so a
    machine that is already hidden recovers as soon as this plugin version loads."""
    if os.geteuid() != 0 or not os.path.isdir("/var/usrlocal") or os.path.realpath("/usr/local") == "/var/usrlocal" \
            or not re.search(r'^(ID|NAME)="?bazzite', _read("/etc/os-release"), re.M | re.I) \
            or "egpu-usrlocal" in _sh(["findmnt", "-n", "-o", "SOURCE", "/usr/local"], 5)[1].split():
        return
    w = "/var/lib/nvegpu/usrlocal-work"; shutil.rmtree(w, ignore_errors=True); os.makedirs(w, exist_ok=True)
    rc = _sh(["mount", "-t", "overlay", "egpu-usrlocal", "-o", f"lowerdir=/usr/local,upperdir=/var/usrlocal,workdir={w}", "/usr/local"], 15)[0]
    _sh(["logger", "-t", "egpu-usrlocal-keep", "a system extension hid /usr/local (EGPU Buddy's programs); /var/usrlocal laid back on top "
         + ("of it" if rc == 0 else "FAILED")], 3)


class Plugin:
    async def get_update_status(self):
        d = _settings()
        return {"auto_update": d.get("auto_update", False), "available": _update["available"], "state": _update["state"],
                "checked": _update["checked"], "last_error": _update["last_error"], "installed": _read(VERSION_FILE),
                "needs_detach": _update_needs_detach()}

    async def get_release_notes(self):
        try:
            return _release_notes(_read(VERSION_FILE) or PAYLOAD_VERSION)
        except Exception as ex:  # noqa: BLE001
            return {"title": "Release notes", "notes": [], "error": f"Could not reach GitHub: {ex}"}

    async def set_auto_update(self, enabled: bool):
        d = _settings(); d["auto_update"] = bool(enabled); _save_settings(d); return {"ok": True, "message": "saved"}

    async def update_detached(self, version: str = ""):
        if _track():   # NV GPU Buddy: eGPU-only (a built-in card is never attached, detached or moved)
            return {"ok": False, "message": "Not available in NV GPU Buddy mode."}
        """Update with the eGPU in use (SteamOS): Safe Detach, install, attach again. Without the detach the update waits for a reboot."""
        if _game_running(): return {"ok": False, "message": "Close the running game first."}
        if not _gamescope_running(): return {"ok": False, "message": "Start it from Game Mode."}
        if _operation_in_progress(): return {"ok": False, "message": "Another operation is running; try again when it is done."}
        unit = _spawn_root_job("detach", [DETACH])
        d = _settings(); d["detach_for_update"] = {"version": version or PAYLOAD_VERSION, "unit": unit, "t": time.time()}; _save_settings(d)
        threading.Thread(target=_resume_detached_update, daemon=True).start()
        return {"ok": True, "message": "Detaching the eGPU, then updating. The eGPU is attached again when it is done."}

    async def plugin_update_info(self, version: str):
        """The plugin half of an update through Decky's own installer, like its plugin store: the plugin is swapped in
        place. Restarting Decky instead (the old way, still the fallback) reloads Steam's whole interface, which looked
        like a Game Mode restart on every update. The system files follow in the new plugin (_continue_update)."""
        if not re.fullmatch(r"[0-9.]+", version or "") or _vt(version) <= _vt(PAYLOAD_VERSION) or _operation_in_progress():
            return {}
        if _track():   # NV GPU Buddy: Decky's installer would bring the plugin back under its eGPU name; the own path keeps it
            return {}
        name = f"EGPU-Buddy-Decky-{version}.zip"; base = f"https://github.com/{REPO}/releases/download/v{version}/"
        try:
            sums = _get(base + "SHA256SUMS").decode()
        except Exception:  # noqa: BLE001
            return {}
        want = next((l.split()[0] for l in sums.splitlines() if l.strip().endswith(" " + name)), "")
        if not want:
            return {}
        d = _settings(); d["continue_update"] = version; _save_settings(d)
        _update["state"] = f"updating the plugin to {version}"; _slog(f"updating the plugin to {version} in place (Decky installer)", 50)
        return {"url": base + name, "hash": want}

    async def get_versions(self):
        """"Install another version": the last 5 releases (NV GPU Buddy: its own), to go back to an earlier build."""
        try:
            return {"installed": _read(VERSION_FILE), "versions": _other_versions()}
        except Exception as ex:  # noqa: BLE001
            return {"installed": _read(VERSION_FILE), "versions": [], "error": f"Could not reach GitHub: {ex}"}

    async def install_version(self, version: str):
        """The chosen release, older ones included, through the same updater as the desktop app (egpu-buddy-update:
        checksum-verified, system files and plugin together; the NVIDIA driver is left alone)."""
        try:
            ok = version in _other_versions()
        except Exception:  # noqa: BLE001
            ok = False
        if not ok: return {"ok": False, "message": "That version is not in the list."}
        if _game_running(): return {"ok": False, "message": "Close the running game first."}
        if _operation_in_progress(): return {"ok": False, "message": "Another operation is running; try again when it is done."}
        _spawn_root_job("version", [f"{SBIN}/egpu-buddy-update", version])
        return {"ok": True, "message": f"Installing {version}. The plugin reloads when it is done (a minute or two)."}

    async def check_update(self, install: bool = False):
        threading.Thread(target=_check_update, args=(bool(install), True), daemon=True).start(); return {"ok": True, "message": "checking"}

    async def get_setup_status(self):
        error = _refresh_helper_paths()
        tail = ""
        try:
            with open(SETUP_LOG) as f:
                tail = "".join(f.readlines()[-6:])
        except OSError:
            pass
        rc, out, _ = _sh([f"{SBIN}/egpu-kernel-cmdline", "--check"], 5) if os.path.exists(f"{SBIN}/egpu-kernel-cmdline") else (0, "", "")
        # A reboot is needed for exactly one reason: the RUNNING kernel is missing parameters this
        # software needs. Everything else an install does takes effect immediately — the driver
        # extension merges live, the units start, the session picks its pieces up on the next Game
        # Mode start. The old test looked for phrases in the install log, and install.sh prints
        # "writing the kernel parameters" every single run, so it asked for a reboot after every
        # install whether or not anything had changed. `--check` already answers this properly.
        needs_reboot = rc != 0
        return {"gm_restart": bool(_setup.get("gm_restart")), "installed_version": _read(VERSION_FILE), "payload_version": PAYLOAD_VERSION, "needs_reboot": needs_reboot,
                "unsupported": error, "setup_error": OPT_ERROR if _setup["rc"] == RC_OPT else "", "untested": _untested(), "accepted_untested": _accepted(),
                "cmdline_missing": out.replace("missing kernel parameters: ", "") if rc != 0 else "",
                "cmdline_pending": rc != 0 and _sh([f"{SBIN}/egpu-kernel-cmdline", "--pending"], 5)[0] == 0,
                "kernel_choices": _kernel_choices(),
                "helpers_present": os.path.exists(PRIV) and (_track() or os.path.exists(DETACH)),   # NV GPU Buddy has no detach
                "busy": _setup["busy"], "step": _setup["step"], "rc": _setup["rc"], "progress": _setup["progress"],
                "started": _setup["started"], "expect": _expect(), "driver_ready": True if _installed_vendor() == "amd" else _driver_ready(), "driver_building": "" if _installed_vendor() == "amd" else _driver_job(),
                "installed_vendor": _installed_vendor(), "egpu_on_bus": _egpu_on_bus(),
                # NV GPU Buddy: the mode this machine is in, and before a first install what kind of machine it looks like
                "track": "nv-gpu-buddy" if _track() else "", "machine": "" if _read(VERSION_FILE) else _machine(),
                "can_build_driver": bool(shutil.which("pacman")), "slow_build": bool(shutil.which("steamos-readonly")) and _installed_vendor() != "amd", "log": tail,
                "gamescope_carrying": _gamescope_carrying()}

    async def pop_notice(self):
        _decky_ui["seen"] = time.time()   # the plugin's UI polls this every 5 s from the moment Decky loads it
        d = _settings(); text = d.pop("notice", "")
        if text: _save_settings(d); return text
        eac = _eac_evidence()
        key = (_read("/proc/sys/kernel/random/boot_id").strip() if eac and eac[0].startswith("running kernel") else "") + "|".join(eac)
        if eac and d.get("eac_warned") != key:   # once per new finding (and once per boot of the EAC kernel)
            d["eac_warned"] = key; _save_settings(d)
            _sh(["logger", "-t", "egpu-buddy", f"Easy Anti-Cheat found: {', '.join(eac[:3])}"], 3)
            return ("This is Easy Anti-Cheat's boot: EGPU Buddy's driver cannot load here. Do not unplug the eGPU while it is in use; "
                    "use your normal boot entry for the eGPU." if eac[0].startswith("running kernel") else
                    "Easy Anti-Cheat (Linux v2) was installed. EGPU Buddy is not compatible with it: EAC games will not start "
                    "with EGPU Buddy's driver and eGPU settings.")
        # a GTX 10 series card was tried before EGPU Buddy had a driver for it (install.sh found it in the kernel log): said once;
        # with the card connected the switch is offered instead (get_driver_trial, fit_offer)
        g10 = _read("/var/lib/nvegpu/gtx10-seen").strip()
        if g10 and not d.get("gtx10_told") and not _gpu_bdf() and _read("/etc/nv-egpu-buddy/driver-dir").strip() != "nvidia-legacy-580":
            d["gtx10_told"] = 1; _save_settings(d)
            return f"Your {g10} can be used now (testing). Connect the eGPU in Game Mode: EGPU Buddy offers to install the driver it needs."
        # Intel handheld (Claw 8 EX AI+, Predator Atlas 8, ...): once, at the first eGPU seen on the bus, until Intel hosts are confirmed
        if _INTEL_HOST and not d.get("intel_welcomed") and _egpu_on_bus():
            d["intel_welcomed"] = 1; _save_settings(d)
            _sh(["logger", "-t", "egpu-buddy", "Intel host: first eGPU connection, testing welcome shown"], 3)
            return ("Welcome to EGPU Buddy on Intel! Intel handhelds are new here and still being tested. If anything does not "
                    "work, please save a support report (Details > Support report) and share it on GitHub or Discord.")
        # root services leave a one-line notice here (e.g. the driver being built ahead of a staged SteamOS update)
        try: text = open("/run/nvegpu/notice").read().strip(); os.remove("/run/nvegpu/notice")
        except OSError: text = ""
        if text == "Safe to unplug the eGPU." and not _track() and (_gpu_bdf() or _generic_egpu()):
            return ""
        if text: _sh(["logger", "-t", "egpu-buddy", f"notice shown in Game Mode: {text[:200]}"], 3)   # in the report's journal
        return text

    async def get_kernel_ask(self):
        """Startup settings still to be asked about, once per change of the choice file (polled every 5 s: a stat, no more). Never over a game."""
        try: t = os.stat("/etc/nv-egpu-buddy/kernel-choice").st_mtime_ns
        except OSError: return []
        if t == _decky_ui.get("kernel_seen") or _setup["busy"] or _game_running(): return []
        c = _kernel_choices(); _decky_ui["kernel_seen"] = t
        return c if any(x["state"] == "ask" for x in c) else []

    async def set_kernel_choices(self, choices: dict):
        """The user's answer per startup setting; writes the agreed ones, takes out the ones switched off (egpu-kernel-cmdline checks the names)."""
        if _setup["busy"]: return {"ok": False, "message": "An install is running."}
        args = [("+" if on else "-") + str(k) for k, on in choices.items()]
        if not args or not _kernel_choices(): return {"ok": False, "message": "Nothing to change."}
        rc, out, err = await asyncio.get_event_loop().run_in_executor(None, lambda: _sh([f"{SBIN}/egpu-kernel-cmdline", "--choose", *args], 300))
        _sh(["logger", "-t", "egpu-buddy", f"startup settings chosen: {' '.join(args)[:300]} (rc {rc})"], 3)
        return {"ok": rc == 0, "message": "Saved. Active after a restart." if rc == 0 else (out or err).strip()[-300:]}

    async def apply_kernel_cmdline(self):
        rc, out, err = _sh([f"{SBIN}/egpu-kernel-cmdline", "--apply"], 120)
        return {"ok": rc == 0, "message": (out or err)[-300:]}

    async def restart_gamemode(self):
        if not _gamescope_running():
            return {"ok": True, "message": "Not in Game Mode: the new session pieces apply at the next Game Mode start."}
        if _game_running():
            return {"ok": False, "message": "Close the running game first."}
        if _track():
            _nv_restart_steam(); return {"ok": True, "message": "Steam restarts (a few seconds)."}
        _setup["rc"] = None; _update["state"] = ""
        _spawn_root_job("switch", [SWITCH])
        return {"ok": True, "message": "Game Mode is restarting."}

    async def reboot_system(self):
        subprocess.Popen(["systemctl", "reboot"], env=_clean_env()); return {"ok": True, "message": "Rebooting"}

    async def install_system(self, with_driver: bool = False, vendor: str = ""):
        # (an AMD / Intel install stops a running NVIDIA driver build itself and removes the NVIDIA driver)
        if vendor != "amd" and _driver_job():
            return {"ok": False, "message": "The eGPU driver is being built for this SteamOS version in the background. "
                                            "It is used by itself when it is done (a few minutes); nothing to install."}
        if vendor in ("nv-gpu-buddy", "nv-gpu-buddy-card") and (_machine() == "handheld" or (vendor == "nv-gpu-buddy" and not _machine().startswith("nv-"))):
            return {"ok": False, "message": "NV GPU Buddy is for desktop PCs and laptops with a built-in NVIDIA card."}
        return _start_setup("install", bool(with_driver), vendor=(vendor if vendor in ("nvidia", "amd", "nv-gpu-buddy", "nv-gpu-buddy-card") else ""))


    async def get_conflicts(self):
        try:
            return _conflicts()
        except Exception:  # noqa: BLE001
            return []

    async def remove_conflicts(self, ids: list = None):
        msgs = [_remove_conflict(i) for i in (ids or [c["id"] for c in _conflicts() if c.get("removable")])]
        still = [c for c in _conflicts() if c.get("removable")]
        return {"ok": not still, "message": " · ".join(msgs) + (" · a reboot is recommended before using the eGPU" if msgs else "")}

    async def accept_untested(self):
        d = _settings(); d["accepted_untested"] = True; _save_settings(d)
        try:   # recorded for every later update, whichever way it runs (desktop app, boot self-heal; GitHub issue #4)
            os.makedirs("/etc/nv-egpu-buddy", exist_ok=True); open("/etc/nv-egpu-buddy/accepted-untested", "a").close()
        except OSError:
            pass
        return {"ok": True, "message": "accepted"}

    async def uninstall_system(self):
        if _track() or not (_gpu_bdf() and os.path.exists("/sys/module/nvidia_drm")):   # NV GPU Buddy: a built-in card is never detached
            return _start_setup("uninstall")
        # the driver's files cannot be removed while it runs: Safe Detach first, then uninstall
        if not _gamescope_running():
            return {"ok": False, "message": "Safely eject the eGPU first (desktop icon), then uninstall."}
        if _game_running():
            return {"ok": False, "message": "Close the running game first: uninstalling detaches the eGPU, which restarts Game Mode."}
        def detach_then_uninstall():
            _setup.update(step="Detaching the eGPU before uninstalling…")
            _spawn_root_job("detach", [DETACH])
            for _ in range(90):
                time.sleep(2)
                if not os.path.exists("/sys/module/nvidia_drm"):
                    _start_setup("uninstall"); return
            _setup.update(step="The eGPU did not detach, so nothing was uninstalled. Use Safe Detach, then Uninstall.")
        threading.Thread(target=detach_then_uninstall, daemon=True).start()
        return {"ok": True, "message": "Detaching the eGPU first (Game Mode moves to the handheld screen), then uninstalling."}

    async def get_status(self):
        _refresh_helper_paths()
        _heal_audio()
        gm_status = _json(GM_STATUS)
        bdf = _gpu_bdf()
        gen = None if bdf else _generic_egpu()   # AMD / Intel eGPU (beta): same status fields, no NVIDIA telemetry
        if gen: bdf = gen[0]
        dock_present = _dock_present()
        gm_status = _settle_detach_status(gm_status, bdf, dock_present)
        game_mode = _gamescope_running()
        driver = os.path.exists("/sys/module/nvidia_drm")
        output = _gamescope_env("OUTPUT_CONNECTOR").split(",")[0] if game_mode else ""
        status = {
            "present": bool(bdf), "bdf": bdf, "driver_loaded": driver, "vendor": gen[1] if gen else ("nvidia" if bdf else ""),
            "game_mode": game_mode, "game_running": _game_running() if game_mode else False, "ogui": _ogui_running(),
            "attach_pending": os.path.exists(GM_PENDING), "dock_present": dock_present,
            # Game Mode on the handheld screen (or a USB-C screen on it) with the games on the eGPU
            "dock": _dock_label(bdf),
            "xgm": _xgm_state() if _dock_label(bdf) else {},
            "egpu_handheld": (hh := bool(bdf) and game_mode and _gamescope_env("NV_EGPU_GAMESCOPE_HANDHELD_GPU") == "1"),
            "on_egpu": bool(bdf) and game_mode and output not in ("", "*", "eDP-1") and not hh,
            # USB-C screens on the handheld itself (XR glasses, portable monitors): offered only while an eGPU is attached
            "handheld_displays": [d for d in _handheld_screens() if not d["builtin"]] if bdf else [],
            "panel": next((d["detail"] for d in _handheld_screens() if d["builtin"]), ""),   # the handheld's own screen: resolution, refresh, size
            "output": output,
            # ROG Ally / XG Mobile (CLAUDE.md gate): the plugin keeps its page and the focused control while a setting is applied
            "ally_xgm": _ally_xgm(),
            "gm_status": gm_status, "desktop_status": _json(DESKTOP_STATUS),
            # Strip NULs and control characters: a hardware reset can leave this file NUL-padded
            # (data written but never flushed), and the raw bytes rendered as a row of boxes in the
            # interface — "last: {}{}{}{}..." instead of a date.
            "resets": (lambda h: {"count": len(h), "last": h[-1] if h else ""})(
                [c for c in ("".join(ch for ch in _read(FLOOD_HISTORY) if ch == "\n" or " " <= ch <= "~")).splitlines() if c.strip()]),
            "link": {"speed": _read(f"/sys/bus/pci/devices/{bdf}/current_link_speed") if bdf else "",
                     "width": _read(f"/sys/bus/pci/devices/{bdf}/current_link_width") if bdf else ""},
            "displays": [{**d, "state": _screen_state(d["name"])} for d in _displays(bdf)] if bdf else [],
            "audio_sink": _audio_sink(),
            "telemetry": _nvidia_query(bdf, bool(_dock_label(bdf))) if (bdf and driver and not gen) else {},
            "track": "nv-gpu-buddy" if _track() else "",
            "ts": time.time(),
        }
        return status

    # Setup > Screen settings: the resolution and refresh for one screen (its own EDID modes the kernel offers) and
    # whether it is the preferred screen. Saved per connector; read by the Game Mode session and the desktop login.
    async def get_screen_modes(self, connector: str):
        if not re.fullmatch(r"[A-Za-z]+(-[A-Za-z0-9]+)+", connector or ""):
            return {"modes": []}
        node = next((c for c in glob.glob(f"/sys/class/drm/card*-{connector}") if _read(c + "/status") == "connected"), "")
        try: e = open(node + "/edid", "rb").read() if node else b""
        except OSError: e = b""
        kernel = set(_read(node + "/modes").split()) if node else set()
        dtds, vics = _edid_modes(e) if len(e) >= 128 else ([], [])
        modes = sorted({m for m in dtds + vics if f"{m[0]}x{m[1]}" in kernel}, key=lambda m: (-m[0] * m[1], -m[2]))
        w = _read(SCREEN_MODE + connector).split()
        return {"modes": [f"{a}x{b}@{c}" for a, b, c in modes], "saved": f"{w[0]}x{w[1]}@{w[2]}" if len(w) == 3 else "",
                "preferred": _read(GAME_SCREEN) == connector, "current": _gamescope_env("OUTPUT_CONNECTOR").split(",")[0] == connector}

    async def set_screen_mode(self, connector: str, mode: str):
        if _track() or _installed_vendor() == "amd":
            return {"ok": False, "message": "Not available on this install."}
        if not re.fullmatch(r"[A-Za-z]+(-[A-Za-z0-9]+)+", connector or ""):
            return {"ok": False, "message": "Unknown screen."}
        m = re.fullmatch(r"(\d{3,5})x(\d{3,5})@(\d{2,3})", mode or "")
        if mode and not m:
            return {"ok": False, "message": "Unknown mode."}
        if m:
            os.makedirs(os.path.dirname(SCREEN_MODE), exist_ok=True)
            open(SCREEN_MODE + connector, "w").write(" ".join(m.groups()) + "\n")
        else:
            try: os.remove(SCREEN_MODE + connector)
            except FileNotFoundError: pass
        what = f"{m.group(1)}x{m.group(2)} at {m.group(3)} Hz" if m else "the automatic choice"
        if _gamescope_env("OUTPUT_CONNECTOR").split(",")[0] == connector and not _game_running():
            _spawn_root_job("switch", ["/bin/bash", "-c", SWITCH])
            return {"ok": True, "message": f"{connector}: {what}. Game Mode restarts on it (dark for a few seconds)."}
        return {"ok": True, "message": f"{connector}: {what}. Used the next time Game Mode or the desktop starts on this screen."}

    async def get_screens(self):
        rc, out, _ = _sh([f"{SBIN}/egpu-screen", "list"], 20)
        return [json.loads(l) for l in out.splitlines() if l.startswith("{")]

    async def wake_screens(self):
        rc, out, err = _sh([f"{SBIN}/egpu-screen", "wake", "--input"], 20)
        return {"ok": rc == 0, "message": out.replace("\n", "; ") or err or "No external screens connected."}

    # Extras > TV control tricks (off by default): a TV paired over the network is woken and switched to our HDMI
    # when Game Mode moves to it, and left out of the desktop while it shows something else (egpu-screen does both)
    # Setup > "Games use the screen's full resolution" (on by default): Steam starts games on a 1920x1080 screen on external
    # displays, so a bigger screen (XR glasses in ultrawide 3840x1200, 1440p, 4K) showed the game with black bars. When a
    # game starts, its Steam game resolution is set to the screen's native size; the plugin remembers which games it changed
    # and puts them back to Default on a screen that does not need it. A resolution the user picked is never touched.
    async def game_res_sync(self):
        """Game Mode moved to another screen: games this option changed follow at once (the new screen's size, or back to
        Steam's Default), instead of keeping the old screen's resolution until their next start."""
        global _game_res_out
        # the screen AND its size: XR glasses switched in or out of ultrawide stay the same screen
        res = _game_screen_res(); out = _gamescope_env("OUTPUT_CONNECTOR").split(",")[0] + "|" + res
        if out == _game_res_out: return {}
        first = _game_res_out is None; _game_res_out = out
        d = _settings(); apps = d.get("game_res_apps", {})
        if first or not apps or not d.get("game_res_native", True): return {}
        target = res or "Default"
        changes = {k: target for k, v in apps.items() if v != target}
        for k in changes:
            if target == "Default": apps.pop(k)
            else: apps[k] = target
        if changes: _save_settings(d)
        return changes

    async def get_game_res(self):
        # skip: the eGPU ultrawide session draws Steam on its own nested canvas (corruption workaround): Steam's screen mode
        # is left to it there. Also a screen with its own resolution picked in Screen settings (it went back to the best one)
        conn = _gamescope_env("OUTPUT_CONNECTOR").split(",")[0]
        return {"enabled": _settings().get("game_res_native", True), "skip_mode": bool(_gamescope_env("NV_EGPU_GAMESCOPE_NESTED_WIDTH"))
                or bool(conn and os.path.exists(SCREEN_MODE + conn))}

    async def set_game_res(self, enabled: bool):
        d = _settings(); d["game_res_native"] = bool(enabled); _save_settings(d)
        return {"ok": True, "message": "Every screen gets its best resolution and refresh rate." if enabled else "Off: Steam's screen and game resolution are left as they are."}

    async def get_gpu_keep(self):
        d = _settings(); names = _app_names()
        return {**{k: bool(d.get(k, False)) for k in GPU_KEEP_KEYS}, "available": os.path.exists(MODE_KEEP),
                "mode": _read(f"{USER_HOME}/.local/state/nv-egpu-buddy/gpu-mode"), "start": f"{USER_HOME}/.local/share/Steam/steamapps/compatdata",
                "presets": [{"appid": a, "name": names.get(a, ("", ""))[0] or f"Game {a}", "path": p}
                            for a, ps in d.get("game_presets", {}).items() for p in ps]}

    async def set_gpu_keep(self, key: str, enabled: bool):
        if key not in GPU_KEEP_KEYS: return {"ok": False, "message": "unknown option"}
        d = _settings(); d[key] = bool(enabled); _save_settings(d)
        if key == "shader_keep" and not enabled and os.path.exists(MODE_KEEP):   # the kept folders go back to Steam
            _sh(["runuser", "-u", USER, "--", "python3", MODE_KEEP, "--release"], 120)
        msg = {"shader_keep": "Takes effect at the next Game Mode start.", "game_presets_on": "Takes effect at the next switch.",
               "qam_tab": "Shown in Quick Access." if enabled else "Removed from Quick Access.",
               "qam_tab_egpu_only": "Shown only while an eGPU is attached." if enabled else "Shown all the time."}[key]
        return {"ok": True, "message": msg if enabled or key.startswith("qam_tab") else "Off: Steam handles it as before."}

    async def get_shaders(self):
        names = _app_names(); rows = {}
        for lib in _steam_libs():
            for base in (f"{lib}/steamapps/shadercache", f"{lib}/egpu-buddy-shaders"):
                for app in (os.listdir(base) if os.path.isdir(base) else []):
                    if not app.isdigit(): continue
                    r = rows.setdefault(app, {"appid": app, "name": names.get(app, ("", ""))[0] or f"Non-Steam game {app}", "shared": 0, "amd": 0, "nvidia": 0})
                    for k in os.listdir(f"{base}/{app}"): r[SHADER_KINDS.get(k, "shared")] += _du(f"{base}/{app}/{k}")
        games = sorted((r for r in rows.values() if r["shared"] + r["amd"] + r["nvidia"]), key=lambda r: -(r["shared"] + r["amd"] + r["nvidia"]))
        return {"games": games, "game_running": _game_running()}

    async def delete_shaders(self, appid: str, kind: str):
        if not str(appid).isdigit() or kind not in ("all", "shared", "amd", "nvidia"): return {"ok": False, "message": "invalid"}
        if _game_running(): return {"ok": False, "message": "Exit the game first."}
        gone = 0
        for k, p in _shader_dirs(appid):
            if kind in ("all", k): gone += _du(p); shutil.rmtree(p, ignore_errors=True)
        return {"ok": True, "message": f"Deleted {gone / 1048576:.0f} MB. Steam builds them again when the game runs."}

    async def add_preset(self, path: str):
        p = os.path.realpath(path)
        if not p.startswith(USER_HOME + "/") and not any(p.startswith(l + "/") for l in _steam_libs()):
            return {"ok": False, "message": "Pick a file in your home folder or a Steam library."}
        if not os.path.isfile(p) or os.path.getsize(p) > 16 << 20: return {"ok": False, "message": "Pick a settings file (16 MB at most)."}
        app = _preset_app(p)
        if not app: return {"ok": False, "message": "This file is not inside a Steam game's folder or Proton prefix."}
        d = _settings(); lst = d.setdefault("game_presets", {}).setdefault(app, [])
        if p not in lst: lst.append(p); _save_settings(d)
        return {"ok": True, "message": f"Added for {_app_names().get(app, ('', ''))[0] or 'game ' + app}: kept per GPU from the next switch."}

    async def remove_preset(self, appid: str, path: str):
        d = _settings(); ps = d.get("game_presets", {})
        if path in ps.get(appid, []):
            ps[appid].remove(path)
            if not ps[appid]: ps.pop(appid)
            _save_settings(d)
        return {"ok": True, "message": "Removed: the file stays as it is now."}

    async def game_res_for(self, appid: int, current: str = ""):
        d = _settings()
        if not d.get("game_res_native", True):
            return {}
        apps = d.setdefault("game_res_apps", {}); key = str(int(appid))
        if current not in ("", "Default", apps.get(key)):
            if apps.pop(key, None): _save_settings(d)   # the user chose a resolution for this game: theirs from now on
            return {}
        res = _game_screen_res()
        if res:
            if apps.get(key) == res and current == res: return {}
            apps[key] = res; _save_settings(d); return {"set": res}
        if key in apps:
            apps.pop(key); _save_settings(d); return {"set": "Default"}
        return {}

    # Extras (testing): USB4 link speed, support report; each off by default
    async def get_addons(self):
        a = _settings().get("addons", {})
        return {"usb4": bool(a.get("usb4")), "report": bool(a.get("report"))}

    async def set_addon(self, name: str, enabled: bool):
        if name not in ("usb4", "report", "silver"):
            return {"ok": False, "message": "Unknown option."}
        d = _settings(); d.setdefault("addons", {})[name] = bool(enabled); _save_settings(d)
        return {"ok": True, "message": ""}

    # The plugin's look: "new" (short side panel + full pages) or "classic" (one long side panel). A first install starts
    # with the new one; an existing install keeps the classic look until the user answers the question the UI asks once.
    async def get_ui_style(self):
        d = _settings()
        if d.get("ui_style") not in ("new", "classic") and not d and not _read(VERSION_FILE):
            d["ui_style"] = "new"; _save_settings(d)
        v = d.get("ui_style")
        return {"style": v if v in ("new", "classic") else "classic",
                "ask": v not in ("new", "classic") and bool(_read(VERSION_FILE)) and not _setup["busy"]}

    async def set_ui_style(self, style: str):
        if style not in ("new", "classic"):
            return {"ok": False, "message": "Unknown look."}
        d = _settings(); d["ui_style"] = style; _save_settings(d)
        return {"ok": True, "message": ""}

    async def get_mod_maniac(self):
        return _mod_maniac()

    async def set_mod_maniac(self, enabled: bool):
        """Extras > Mod Maniac diagnostic help: every other Decky plugin off (Decky's own list), or back on. Decky restarts."""
        if not os.path.exists(MODMANIAC):
            return {"ok": False, "message": "Install or update the system integration first."}
        if _operation_in_progress():
            return {"ok": False, "message": "Not now: a game, an install, a detach or a driver change is running. Close the game or wait, then try again."}
        _spawn_root_job("mod-maniac", [MODMANIAC, "on" if enabled else "off", USER_HOME])
        return {"ok": True, "message": "Decky restarts now: this menu closes for a few seconds. Open it again afterwards."}

    async def get_usb4(self):
        return _usb4() if _addon("usb4") else {}

    async def share_report(self, code):
        """Send to phone: the saved report, downloadable once from this device's network address for 10 minutes
        (a random link, this one file only, nothing sent to any outside service). For users who cannot reach the desktop."""
        path = f"{USER_HOME}/Desktop/egpu-buddy-report-{code}.txt"
        if not re.fullmatch(r"[A-Z0-9]{4,12}", str(code)) or not os.path.isfile(path):
            return {"ok": False, "message": "Save the report first."}
        return _share_file(path)

    async def make_report(self):
        code, path, text = _save_report()
        return {"code": code, "file": f"Desktop/egpu-buddy-report-{code}.txt", "url": _issue_url(code, text)}

    async def get_tv_control(self):
        try:
            d = json.load(open(SCREEN_NET))
        except (OSError, ValueError):
            d = {}
        return {"enabled": bool(d.get("enabled")), "paired": [f'{t["ip"]} on {t["input"].replace("_", " ")}' for t in d.get("tvs", {}).values()]}

    async def set_tv_control(self, enabled: bool):
        try:
            d = json.load(open(SCREEN_NET))
        except (OSError, ValueError):
            d = {}
        d["enabled"] = bool(enabled)
        os.makedirs(os.path.dirname(SCREEN_NET), exist_ok=True)
        json.dump(d, open(SCREEN_NET, "w")); os.chmod(SCREEN_NET, 0o644)
        return {"ok": True, "message": "TV control on." if enabled else "TV control off: screens are handled as before."}

    # TV controls (volume / mute) and "Turn the TV off at Safe Detach": opt-in, off by default; egpu-screen does the work
    # (the eGPU's CEC adapter through SteamOS's cecd, else a paired LG TV over the network)
    async def get_tv_remote(self):
        out = await asyncio.get_running_loop().run_in_executor(None, lambda: _sh([f"{SBIN}/egpu-screen", "tvremote"], 20)[1])
        try:
            return json.loads(out)
        except ValueError:
            return {"routes": [], "cec_remote": False, "off_at_detach": False, "cec_here": False}

    async def set_tv_option(self, name: str, enabled: bool):
        if name not in ("cec_remote", "off_at_detach", "nvidia_dp_cec", "no_wake_tv", "no_tv_sleep", "off_at_poweroff", "stream_no_wake"):
            return {"ok": False, "message": "Unknown option."}
        _sh([f"{SBIN}/egpu-screen", "tvset", name, "on" if enabled else "off"], 10)
        if name == "nvidia_dp_cec":
            return {"ok": True, "message": "Saved: it takes effect the next time the eGPU is plugged in (or after a restart)."}
        return {"ok": True, "message": ("On." if enabled else "Off.")}

    # "Handheld screen as touchpad" (Extras, opt-in, every setup; also without an eGPU, e.g. XR glasses alone)
    async def get_touchpad(self):
        try:
            d = json.load(open("/var/lib/nvegpu/touchpad.json"))
        except (OSError, ValueError):
            d = {}
        on = bool(d.get("enabled"))
        active = _sh(["journalctl", "-u", "egpu-touchpad.service", "-n", "1", "-o", "cat", "--no-pager"], 5)[1]
        return {"enabled": on, "active": on and active.startswith("egpu-touchpad: touchpad on"),
                "speed": float(d.get("speed", 2.0)), "invert": bool(d.get("invert_scroll")), "three": d.get("drag", "three") != "tap", "keep_screen": bool(d.get("keep_screen"))}

    async def get_legion_pad(self):
        """Legion Go 2 controller touchpad in Game Mode: offered only while a Legion Go 2 controller is connected."""
        found = any(re.search(r"17EF:000061E[BCDE]", _read(u)) and "hid-lenovo-go" in _read(u) for u in glob.glob("/sys/class/hidraw/hidraw*/device/uevent"))
        on = _sh(["systemctl", "is-enabled", "egpu-legion-pad.service"], 5)[1].strip() == "enabled"
        return {"available": found or on, "enabled": on}

    async def set_legion_pad(self, enabled: bool):
        rc, out, err = _sh([f"{SBIN}/nv-egpu-buddy-privileged", "legionpad", "on" if enabled else "off"], 20)
        return {"ok": rc == 0, "message": ("On: in Game Mode the controller's right touchpad moves the pointer." if enabled else "Off: Steam handles the controller touchpad again.") if rc == 0 else (out or err)}

    async def set_touchpad_option(self, key: str, value: str):
        rc, out, err = _sh([f"{SBIN}/nv-egpu-buddy-privileged", "touchpad", key, value], 20)
        return {"ok": rc == 0, "message": "Saved." if rc == 0 else (out or err)}

    async def set_touchpad(self, enabled: bool):
        rc, out, err = _sh([f"{SBIN}/nv-egpu-buddy-privileged", "touchpad", "on" if enabled else "off"], 20)
        return {"ok": rc == 0, "message": ("On: while the handheld screen is off and another screen is in use, the touchscreen works as a touchpad." if enabled else "Off: the touchscreen is a touchscreen again.") if rc == 0 else (out or err)}

    async def get_vram_patch(self):
        """Extras "Test patch for vram" (NVIDIA PR #1542, opt-in): chosen / built into the installed driver / in the loaded one."""
        dd = _read("/etc/nv-egpu-buddy/driver-dir").strip()
        d = dd if dd.startswith("/") else f"{SYSDIR}/packaging/{dd}"
        pv = next((l.split("=", 1)[1] for l in _read(f"{d}/PKGBUILD").splitlines() if l.startswith("pkgver=")), "")
        inst = _sh(["modinfo", "-F", "version", "nvidia"], 5)[1].strip()
        built = dict(l.split(" ", 1) for l in _read("/usr/lib/nvidia-egpu/vram-test-patch").splitlines() if " " in l)
        try: rb = json.loads(_read("/run/nvegpu/driver-rebuild.json") or "{}").get("state", "")
        except ValueError: rb = ""
        return {"available": _installed_vendor() == "nvidia" and not IS_BAZZITE and not _track() and os.path.exists(f"{d}/{VRAM_PATCH}"),
                "on": os.path.exists(VRAM_FLAG), "built": built.get("vram-test-patch", ""), "active": built.get("vram-test-patch") == "applied" and _vram_loaded(),
                "loaded": os.path.exists("/sys/module/nvidia"), "version_ok": bool(inst) and inst == pv, "installed": inst, "driver": pv, "rebuild": rb}

    async def set_vram_patch(self, enabled: bool):
        """Only the choice: the driver changes when it is rebuilt (rebuild_driver), and a loaded module never changes."""
        if enabled: os.makedirs(os.path.dirname(VRAM_FLAG), exist_ok=True); open(VRAM_FLAG, "w").write("PR 1542 @ 4e49e2a\n")
        else:
            try: os.remove(VRAM_FLAG)
            except FileNotFoundError: pass
        return {"ok": True, "message": ("Chosen" if enabled else "Turned off") + ": rebuild the driver to apply it."}

    async def rebuild_driver(self):
        """NVIDIA CEC chosen on a driver built before the CEC patch: build the patched driver again (same version)."""
        if _installed_vendor() == "amd":
            return {"ok": False, "message": "Not on the AMD / Intel install."}
        # the rebuild builds the driver folder's version: on an older build of it (the main driver moved on) that would change
        # the version under the loaded module, so the update goes first (the driver switch: Safe Detach, build, attach)
        v = await self.get_vram_patch()
        if v["installed"] and v["driver"] and not v["version_ok"]:
            return {"ok": False, "message": f"Update the driver to {v['driver']} first (Setup & updates > NVIDIA driver); this machine runs {v['installed']}."}
        rc, out = _sh([f"{SBIN}/nv-egpu-buddy-privileged", "rebuild-driver"], 20)[:2]
        return {"ok": rc == 0, "message": "Rebuilding the patched NVIDIA driver with your choices (10-20 minutes, keep the charger in). It is used the next time the eGPU is plugged in, or after a restart." if rc == 0 else (out or "Could not start the rebuild.")}

    async def tv_key(self, key: str):
        if key not in ("up", "down", "mute", "on", "off", "input"):
            return {"ok": False, "message": "Unknown key."}
        out = await asyncio.get_running_loop().run_in_executor(None, lambda: _sh([f"{SBIN}/egpu-screen", "tvkey", key], 25)[1].strip())
        return {"ok": out.startswith("ok"), "message": out or "No answer."}

    async def pair_tv(self):
        def work():
            ips = _sh([f"{SBIN}/egpu-screen", "find"], 20)[1].split()
            hdmi = [d["name"] for d in _displays(_gpu_bdf() or "") if d["name"].startswith("HDMI")] if _gpu_bdf() else []
            if not ips:
                return "No LG TV found on the network. Turn the TV on, on the same network as this device."
            if len(hdmi) != 1:
                return "Connect the TV to the eGPU's HDMI port first." if not hdmi else "More than one HDMI screen: unplug the others while pairing."
            # ponytail: first TV found; a picker when someone has two LG TVs on the network
            return _sh([f"{SBIN}/egpu-screen", "pair", ips[0], hdmi[0]], 80)[1] or "No answer from the TV."
        msg = await asyncio.get_running_loop().run_in_executor(None, work)
        return {"ok": msg.startswith("paired"), "message": msg}

    async def get_screen_offer(self):
        """A screen newly connected to the eGPU while Game Mode is on another one -> offer to move."""
        global _seen_screens
        if _track():
            return {}
        bdf = _gpu_bdf(); t = time.monotonic()   # stands still during sleep: waking up is not a new connection
        now = {d["name"]: d for d in _displays(bdf)} if bdf else {}
        now.update({d["name"]: {**d, "handheld": True} for d in _handheld_screens() if not d["builtin"]})   # XR glasses etc.
        # first connection only: a screen that blinks out while Game Mode restarts on another one (glasses lose their
        # picture and drop off for a moment) was seen a few seconds ago and is not offered again
        new = [c for c in now if _seen_screens is not None and t - _seen_screens.get(c, 0) > 60]
        _seen_screens = {**(_seen_screens or {}), **{c: t for c in now}}
        if not bdf or not _gamescope_running():
            return {}
        cur = _gamescope_env("OUTPUT_CONNECTOR").split(",")[0]
        for c in new:
            # a TV that is on another input is not being looked at: don't offer it
            if c != cur and _sh([f"{SBIN}/egpu-screen", "state", c], 15)[1] != "other-input":
                return {"connector": c, "name": now[c]["model"] or c, "detail": now[c]["detail"], "game": _game_running(),
                        "handheld": bool(now[c].get("handheld")), "xr": bool(now[c].get("xr")), "brand": now[c].get("brand", "")}
        return {}

    # Setup > NVIDIA settings (experimental): egpu-nvidia-tweaks keeps them in the user's home and hands them to the
    # sessions whose games render on the NVIDIA eGPU; here they are only shown, saved and applied (Game Mode restart)
    def _nvt(self, *args):
        return _sh(["runuser", "-u", USER, "--", "env", *[f"{k}={v}" for k, v in RUNENV.items()], f"HOME={USER_HOME}",
                    f"{USER_HOME}/.local/bin/egpu-nvidia-tweaks", *args], 30)

    async def get_nvidia_game_status(self):
        """While a game runs: which saved NVIDIA setting that game really received (read-only; both app variants)."""
        if _installed_vendor() == "amd" or not os.path.exists(f"{USER_HOME}/.local/bin/egpu-nvidia-tweaks"):
            return {"running": False}
        try:
            return json.loads(self._nvt("game-status")[1])
        except ValueError:
            return {"running": False}

    async def get_nvidia_settings(self):
        if _installed_vendor() == "amd" or not os.path.exists(f"{USER_HOME}/.local/bin/egpu-nvidia-tweaks"):
            return {"available": False}
        rc, out, err = self._nvt("get")
        try:
            d = json.loads(out)
        except ValueError:
            return {"available": False, "error": err or out}
        return {"available": True, **d}

    # Steam menu fix for Big Art mode (opt-in): on the NVIDIA eGPU Steam's own interface compositor cannot start (NVIDIA's
    # GLX has no texture-from-pixmap under gamescope), so the main menu slides in over a black bar. egpu-steam-ui-fix keeps
    # the user's choice; the Game Mode session loads the fix on the NVIDIA route only. Never on the AMD / Intel install.
    def _sui(self, *args):
        return _sh(["runuser", "-u", USER, "--", "env", *[f"{k}={v}" for k, v in RUNENV.items()], f"HOME={USER_HOME}",
                    f"{USER_HOME}/.local/bin/egpu-steam-ui-fix", *args], 20)

    def _sui_status(self):
        if _installed_vendor() == "amd" or not os.path.exists(f"{USER_HOME}/.local/bin/egpu-steam-ui-fix"):
            return {"available": False}
        try:
            d = json.loads(self._sui("status")[1])
        except ValueError:
            return {"available": False}
        # the route it is for: Game Mode with gamescope itself on the NVIDIA eGPU (not on the handheld's GPU, where Steam's
        # interface is on Mesa and does not need it), no game running
        route = (_gamescope_running() and os.path.exists("/sys/module/nvidia") and not _game_running()
                 and _gamescope_env("NV_EGPU_GAMESCOPE_HANDHELD_GPU") != "1"
                 and _gamescope_env("OUTPUT_CONNECTOR").split(",")[0] not in ("", "*")
                 and not _gamescope_env("OUTPUT_CONNECTOR").startswith("eDP"))
        if _track():   # NV GPU Buddy: Steam's interface draws on the NVIDIA card unless this is a laptop (built-in GPU there)
            route = _gamescope_running() and os.path.exists("/sys/module/nvidia") and not _game_running() and _read("/etc/nv-egpu-buddy/machine").strip() != "nv-laptop"
        d["route"] = bool(route)
        d["offer"] = bool(d.get("available") and route and d.get("bigart") and not d.get("enabled")
                         and not os.path.exists(f"{USER_HOME}/.config/egpu-buddy/steam-ui-fix.off"))   # ask: Big Art on, fix off, not switched off by the user
        d["pending"] = bool(d.get("available") and route and d.get("enabled") and not d.get("active"))  # on, Steam started without it
        return d

    async def get_keep_awake(self):
        try:
            prev = [int(x) for x in open(AWAKE_FLAG).read().split()][:2]
        except (OSError, ValueError):
            prev = []
        return {"enabled": os.path.exists(AWAKE_FLAG), "active": _keep_awake_running(), "egpu": bool(_egpu_on_bus()) or _track(), "prev": prev if len(prev) == 2 else [900, 3600]}

    async def pause_keep_awake(self):
        """No eGPU for a while: drop the sleep block but keep the user's choice (the menu resumes it when the eGPU is back)."""
        subprocess.run(["pkill", "-f", f"who={AWAKE_WHO}"], capture_output=True)
        return {"ok": True}

    async def set_keep_awake(self, enabled: bool):
        _keep_awake(bool(enabled))
        await asyncio.sleep(0.5)
        if bool(enabled) and not _keep_awake_running():
            return {"ok": False, "message": "Could not hold the sleep block."}
        return {"ok": True, "message": "Keep awake on: the machine does not sleep by itself." if enabled else "Keep awake off: Steam's sleep settings apply again."}

    async def get_clawdeck_offer(self):
        """Intel MSI Claw / Acer Predator Atlas 8 without ClawDeck (IHulkSmashI's Decky plugin: power, fans, VRR, XeSS):
        offer its latest official GitHub release through Decky's own installer, with GitHub's checksum. Nothing bundled.
        Intel hosts only; the AMD Claw A8 and every other machine get {}."""
        dmi = " ".join(_read(f"/sys/class/dmi/id/{k}").strip() for k in ("sys_vendor", "product_name", "product_family", "board_name"))
        if not _INTEL_HOST or not re.search(r"MS-1T|Claw|F900_PTG|Atlas 8", dmi, re.I) or _settings().get("clawdeck_dismissed") \
           or os.path.isdir(f"{USER_HOME}/homebrew/plugins/ClawDeck"):
            return {}
        try:
            r = json.loads(_get("https://api.github.com/repos/IHulkSmashI/ClawDeck/releases?per_page=1", 15))[0]
            a = next(a for a in r["assets"] if a["name"] == "ClawDeck.zip" and str(a.get("digest", "")).startswith("sha256:"))
        except Exception:  # noqa: BLE001  offline, rate limit, no checksum: no offer this time
            return {}
        return {"device": next((t for rx, f, t in HANDHELD_ART if re.search(rx, dmi, re.I)), "this handheld"),
                "version": r["tag_name"].lstrip("v"), "url": a["browser_download_url"], "hash": a["digest"][7:]}

    async def dismiss_clawdeck_offer(self):
        d = _settings(); d["clawdeck_dismissed"] = 1; _save_settings(d); return {"ok": True}

    async def get_atlas8_fix_offer(self):
        """Acer Predator Atlas 8 on SteamOS / CachyOS whose InputPlumber has no Atlas 8 config yet (< 0.86): offer
        Bazzite's stopgap config once (egpu-atlas8-inputplumber). Bazzite ships its own; every other machine gets {}."""
        if "F900_PTG" not in _read("/sys/class/dmi/id/board_name") or IS_BAZZITE or _settings().get("atlas8_fix_dismissed") \
           or not shutil.which("inputplumber") or glob.glob("/usr/share/inputplumber/devices/*atlas*") \
           or os.path.exists("/etc/inputplumber/devices.d/70-egpu-buddy-acer-atlas8.yaml"):
            return {}
        return {"offer": True}

    async def set_atlas8_fix(self, on):
        """Atlas 8 offer answer: Turn on runs the helper; either answer is final (asked once)."""
        d = _settings(); d["atlas8_fix_dismissed"] = 1; _save_settings(d)
        if not on:
            return {"ok": True}
        rc, out, err = _sh([f"{SBIN}/egpu-atlas8-inputplumber", "on"], 60)
        return {"ok": rc == 0, "message": (out or err).splitlines()[-1] if (out or err) else ""}

    async def get_handheld_art(self):
        """Outline of this handheld for the screen picker (handheld-controller-glyphs, MIT, in handhelds/), or "" for the
        generic one. Picked from the DMI names; recoloured to the menu's text colour, strokes 1 px at any size."""
        dmi = " ".join(_read(f"/sys/class/dmi/id/{k}").strip() for k in ("sys_vendor", "product_name", "product_family", "board_name"))
        svg = _handheld_art(dmi)
        return {"svg": svg, "name": next((t for rx, f, t in HANDHELD_ART if re.search(rx, dmi, re.I)), "") if svg else ""}

    async def get_steam_ui_fix(self):
        return self._sui_status()

    async def set_steam_ui_fix(self, enabled: bool):
        if _installed_vendor() == "amd":
            return {"ok": False, "message": "The Steam menu fix is for NVIDIA eGPUs only."}
        rc, out, err = self._sui("on" if enabled else "off")
        if rc != 0:
            return {"ok": False, "message": (err or out or "could not change it").strip()}
        return {"ok": True, "message": ("Steam menu fix on." if enabled else "Steam menu fix off.") + " It applies when Game Mode restarts.",
                "restart": _gamescope_running() and not _game_running()}

    async def get_nv_lab(self):
        """NVIDIA settings > Advanced Tinkering: read-only report + lab switches (egpu-nv-lab, run as the user)."""
        if _installed_vendor() == "amd": return {"master": False, "report": [], "labs": [], "planned": []}
        _, out, _ = _sh(["runuser", "-u", USER, "--", "env", *[f"{k}={v}" for k, v in RUNENV.items()], f"{SBIN}/egpu-nv-lab", "status"], 20)
        try: return json.loads(out)
        except ValueError: return {"master": False, "report": ["Advanced Tinkering is not installed yet (update EGPU Buddy)"], "labs": [], "planned": []}

    async def nv_lab_cmd(self, args: list):
        """Advanced Tinkering helpers as the user: perf arm|cancel|clear (egpu-nv-lab), driver versions|status|check|discard
        (egpu-driver-lab). Only these verbs pass."""
        if _installed_vendor() == "amd": return {"ok": False, "message": "Not on an AMD / Intel install."}
        a = [str(x) for x in (args or [])]
        ok = (a[:1] == ["perf"] and len(a) == 2 and a[1] in ("arm", "cancel", "clear")) or \
             (a[:1] == ["game"] and len(a) == 4 and re.fullmatch(r"\d{1,20}", a[1]) and re.fullmatch(r"[a-z_]+", a[2]) and a[3] in ("on", "off")) or \
             (a[:1] == ["driver"] and (a[1:] in (["versions"], ["status"], ["discard"], ["proof"], ["watch", "on"], ["watch", "off"]) or
              (len(a) in (3, 4) and a[1] == "check" and re.fullmatch(r"\d+\.\d+(\.\d+)?", a[2]) and a[3:] in ([], ["--build"]))))
        if not ok: return {"ok": False, "message": "Unknown action."}
        tool = f"{SBIN}/egpu-driver-lab" if a[0] == "driver" else f"{SBIN}/egpu-nv-lab"
        rc, out, err = _sh(["runuser", "-u", USER, "--", "env", *[f"{k}={v}" for k, v in RUNENV.items()], tool, *(a[1:] if a[0] == "driver" else a)], 60)
        try: return {"ok": rc == 0, "data": json.loads(out)}
        except ValueError: return {"ok": rc == 0, "message": (out or err).strip()}

    async def set_nv_lab(self, key: str, on: bool):
        if _installed_vendor() == "amd": return {"ok": False, "message": "Not on an AMD / Intel install."}
        if key != "master" and not re.fullmatch(r"[a-z_]+", key or ""): return {"ok": False, "message": "Unknown switch."}
        args = ["master", "on" if on else "off"] if key == "master" else ["set", key, "on" if on else "off"]
        rc, out, err = _sh(["runuser", "-u", USER, "--", "env", *[f"{k}={v}" for k, v in RUNENV.items()], f"{SBIN}/egpu-nv-lab", *args], 20)
        return {"ok": rc == 0, "message": (out or err).strip()}

    async def set_nvidia_settings(self, settings: dict):
        if _installed_vendor() == "amd":
            return {"ok": False, "message": "NVIDIA settings are for the NVIDIA install."}
        rc, out, err = self._nvt("set", json.dumps(settings or {}))
        try:
            r = json.loads(out)
        except ValueError:
            r = {"ok": False, "message": err or out}
        return {"ok": bool(r.get("ok")), "message": "Saved. Apply restarts Game Mode so games get them." if r.get("ok") else r.get("message", "?")}

    async def apply_nvidia_settings(self):
        # only needed once: after it, Steam has the loader and every change applies at the next game launch
        if _game_running():
            return {"ok": False, "message": "Close the running game first: this one-time step restarts Game Mode."}
        if not _gamescope_running():
            return {"ok": False, "message": "On the desktop, use the desktop app's Restart Steam."}
        if _track():
            _nv_restart_steam(); return {"ok": True, "message": "Steam restarts once with the NVIDIA settings loader (a few seconds)."}
        _spawn_root_job("switch", [SWITCH])
        return {"ok": True, "message": "Game Mode restarts once with the NVIDIA settings loader (dark for a few seconds)."}

    async def confirm_live_setting(self):
        rc, out, err = self._nvt("live-confirm")
        return {"ok": rc == 0, "message": "Kept."}

    async def get_proton_status(self):
        rc, out, err = self._nvt("proton-status")
        try:
            return json.loads(out)
        except ValueError:
            return {"tools": [], "ready": False, "install": {}}

    async def install_proton(self):
        rc, out, err = self._nvt("proton-install")
        try:
            r = json.loads(out)
        except ValueError:
            r = {"ok": False, "message": err or out}
        return {"ok": bool(r.get("ok")), "message": r.get("message", "?")}

    # Setup > Adrenaline Settings (experimental, AMD / Intel install only): egpu-amd-tweaks keeps them in the user's home;
    # the Game Mode session hands them to games on the AMD eGPU route. Plus the card's own power cap and read-only status.
    def _amt(self, *args):
        return _sh(["runuser", "-u", USER, "--", "env", *[f"{k}={v}" for k, v in RUNENV.items()], f"HOME={USER_HOME}",
                    f"{USER_HOME}/.local/bin/egpu-amd-tweaks", *args], 30)

    def _amd_card(self):
        """The AMD eGPU's live readouts (sysfs, read-only); {} when none is attached."""
        g = _generic_egpu()
        if os.path.exists("/run/nvegpu/gm-detach-pending"):   # Safe Detach is taking it off the bus: hands off its sysfs
            return {}
        if not g or not os.path.exists(f"/sys/bus/pci/devices/{g[0]}/vendor") or _read(f"/sys/bus/pci/devices/{g[0]}/vendor").strip() != "0x1002":
            return {}
        D = f"/sys/bus/pci/devices/{g[0]}"
        hw = next(iter(sorted(glob.glob(f"{D}/hwmon/hwmon*"))), "")
        num = lambda f, div=1: (int(_read(f).strip() or 0) // div) if _read(f).strip().lstrip("-").isdigit() else None
        cur = lambda f: next((l.split(":", 1)[1].replace("*", "").strip() for l in _read(f).splitlines() if l.rstrip().endswith("*")), "")
        try:
            bar = max((int(e, 16) - int(b, 16) + 1) for b, e, *_ in (l.split() for l in _read(f"{D}/resource").splitlines()[:6]) if int(e, 16) > int(b, 16))
        except ValueError:
            bar = 0
        cap = f"{hw}/power1_cap" if hw and os.path.exists(f"{hw}/power1_cap") else ""
        return {"bdf": g[0], "name": _sh(["lspci", "-s", g[0]], 5)[1].split(": ", 1)[-1].strip(), "bar_mb": bar >> 20,
                "sclk": cur(f"{D}/pp_dpm_sclk"), "mclk": cur(f"{D}/pp_dpm_mclk"),
                "temp": num(f"{hw}/temp1_input", 1000) if hw else None,
                "power": num(f"{hw}/power1_average", 1000000) if hw and os.path.exists(f"{hw}/power1_average") else (num(f"{hw}/power1_input", 1000000) if hw else None),
                "cap": num(cap, 1000000) if cap else None, "cap_min": num(cap + "_min", 1000000) if cap else None,
                "cap_max": num(cap + "_max", 1000000) if cap else None, "cap_default": num(cap + "_default", 1000000) if cap else None}

    async def get_amd_settings(self):
        if _installed_vendor() != "amd" or not os.path.exists(f"{USER_HOME}/.local/bin/egpu-amd-tweaks"):
            return {"available": False}
        try:
            d = json.loads(self._amt("get")[1])
        except ValueError:
            return {"available": False}
        return {"available": True, **d, "card": self._amd_card(), "game_mode": _gamescope_running(), "game": _game_running()}

    async def get_amd_game_status(self):
        """While a game runs: which saved Adrenaline setting that game really received (read-only)."""
        if _installed_vendor() != "amd" or not os.path.exists(f"{USER_HOME}/.local/bin/egpu-amd-tweaks"):
            return {"running": False}
        try:
            return json.loads(self._amt("game-status")[1])
        except ValueError:
            return {"running": False}

    async def set_amd_settings(self, settings: dict):
        if _installed_vendor() != "amd":
            return {"ok": False, "message": "Adrenaline Settings are for the AMD / Intel install."}
        try:
            r = json.loads(self._amt("set", json.dumps(settings or {}))[1])
        except ValueError:
            r = {"ok": False, "message": "could not save"}
        if not r.get("ok"):
            return {"ok": False, "message": r.get("message", "?")}
        st = json.loads(self._amt("get")[1] or "{}")
        if st.get("loader") == "loaded":
            return {"ok": True, "message": "Saved: games get it at their next launch (a running game keeps its settings until restarted)."}
        return {"ok": True, "message": "Saved. First time only: restart Game Mode (Apply below) so Steam starts with the settings loader.", "restart": True}

    async def apply_amd_settings(self):
        if _installed_vendor() != "amd":
            return {"ok": False, "message": "Adrenaline Settings are for the AMD / Intel install."}
        if _game_running():
            return {"ok": False, "message": "Close the running game first: this one-time step restarts Game Mode."}
        if not _gamescope_running():
            return {"ok": False, "message": "Saved: Game Mode picks it up the next time it starts."}
        _spawn_root_job("switch", [SWITCH])
        return {"ok": True, "message": "Game Mode restarts once with the settings loader (dark for a few seconds)."}

    async def amd_afmf(self, install: bool):
        """Fluid Motion Frames (experimental): install / remove the afmf-linux layer in the user's home (pinned, checksummed)."""
        if _installed_vendor() != "amd":
            return {"ok": False, "message": "Adrenaline Settings are for the AMD / Intel install."}
        rc, out, err = _sh(["runuser", "-u", USER, "--", "env", *[f"{k}={v}" for k, v in RUNENV.items()], f"HOME={USER_HOME}",
                            f"{USER_HOME}/.local/bin/egpu-amd-tweaks", "afmf-install" if install else "afmf-remove"], 120)
        try:
            r = json.loads(out)
        except ValueError:
            r = {"ok": False, "message": (err or out or "?").strip()[-200:]}
        return {"ok": bool(r.get("ok")), "message": r.get("message", "?")}

    async def amd_fsr4(self, get: bool):
        """FSR 4.1.2 / Lite: download AMD's file in the background (about 1 GB) and patch it, or remove it."""
        if _installed_vendor() != "amd":
            return {"ok": False, "message": "Adrenaline Settings are for the AMD / Intel install."}
        try:
            r = json.loads(self._amt("fsr4-get" if get else "fsr4-remove")[1])
        except ValueError:
            r = {"ok": False, "message": "could not start it"}
        return {"ok": bool(r.get("ok")), "message": r.get("message", "?")}

    async def amd_off(self):
        if _installed_vendor() != "amd":
            return {"ok": False, "message": "Adrenaline Settings are for the AMD / Intel install."}
        self._amt("off")
        return {"ok": True, "message": "Adrenaline Settings off: the next Game Mode start runs without the loader."}

    async def set_amd_power_cap(self, watts: int):
        if _installed_vendor() != "amd":
            return {"ok": False, "message": "Adrenaline Settings are for the AMD / Intel install."}
        rc, out, err = _sh([PRIV, "set-generic-power-cap", str(int(watts))], 20)
        return {"ok": rc == 0, "message": ((out if rc == 0 else err or out) or "?").strip()[-200:]}

    async def nvidia_off(self):
        rc, out, err = self._nvt("off")
        try:
            r = json.loads(out)
        except ValueError:
            r = {"ok": False, "message": err or out}
        return {"ok": bool(r.get("ok")), "message": r.get("message", "?")}

    # Game Mode: Steam's own live settings (the gamescope properties its Performance menu sets), instant
    async def get_live_settings(self):
        rc, out, err = self._nvt("live-get")
        try:
            return json.loads(out)
        except ValueError:
            return {"available": False}

    async def set_live_setting(self, key: str, value: int):
        if key not in ("fps", "tearing", "vrr", "sharpness"):
            return {"ok": False, "message": "unknown setting"}
        # turning VRR ON can leave the screen unusable: it goes back by itself in 15 s unless kept (confirm_live_setting).
        # Turning it off (or "Switch back now") cancels any pending timer first, so nothing turns it on again later.
        if key == "vrr" and not int(value):
            self._nvt("live-confirm")
        rc, out, err = self._nvt("live-set-confirm" if key == "vrr" and int(value) else "live-set", key, str(int(value)))
        try:
            r = json.loads(out)
        except ValueError:
            r = {"ok": False, "message": err or out}
        return {"ok": bool(r.get("ok")), "message": r.get("message", "?")}

    async def set_game_screen(self, connector: str):
        if _track():   # NV GPU Buddy: eGPU-only (a built-in card is never attached, detached or moved)
            return {"ok": False, "message": "Not available in NV GPU Buddy mode."}
        if not re.fullmatch(r"[A-Za-z]+(-[A-Za-z0-9]+)+", connector or ""):
            return {"ok": False, "message": "Unknown screen."}
        if _game_running():
            return {"ok": False, "message": "Close the running game first: switching screens restarts Game Mode."}
        os.makedirs(os.path.dirname(GAME_SCREEN), exist_ok=True)
        open(GAME_SCREEN, "w").write(connector + "\n")
        subprocess.run([f"{SBIN}/egpu-pick-fix", "save"], capture_output=True, timeout=10)   # follows a renamed connector
        # once Game Mode is up there, ask the screen to turn on and select our input (HDMI-CEC / DDC/CI, where the
        # connection carries them; a screen that answers neither is simply left as it is)
        _spawn_root_job("switch", ["/bin/bash", "-c", SWITCH if connector.startswith("eDP") else f'{SWITCH}; {SBIN}/egpu-screen wake --input {connector}'])
        return {"ok": True, "message": f"Moving Game Mode to {connector}: the screen goes dark for a few seconds."}

    # Settings > Performance boost (M3), opt-in, off by default: with no monitor on the eGPU, Game Mode renders on the
    # eGPU and the handheld's own screen (or a USB-C screen such as XR glasses) shows it; frames cross compressed with
    # PyroWave. Can be switched on before the eGPU is plugged in; it only acts while an eGPU is attached.
    # (M2 raw copy was dropped: no gain in real sessions.)
    async def get_handheld_screen(self):
        d = _handheld_cfg(); egpu = bool(_gpu_bdf())
        return {"available": os.path.exists(XPW_LIB), "egpu": egpu, "enabled": bool(d.get("enabled")),
                "connector": d.get("connector") or "eDP-1", "transfer": "pyrowave",
                "active": _gamescope_env("GAMESCOPE_XGPU_MODE") != "",
                "screens": _handheld_screens() if egpu else []}

    async def set_handheld_screen(self, enabled: bool, connector: str = "", transfer: str = "pyrowave"):
        if _track():   # NV GPU Buddy: eGPU-only (a built-in card is never attached, detached or moved)
            return {"ok": False, "message": "Not available in NV GPU Buddy mode."}
        if transfer != "pyrowave" or (connector and not re.fullmatch(r"[A-Za-z]+(-[A-Za-z0-9]+)+", connector)):
            return {"ok": False, "message": "Unknown screen or transfer."}
        if enabled and not os.path.exists(XPW_LIB):
            return {"ok": False, "message": "Not available on this system: its libraries are not installed."}
        d = _handheld_cfg()
        new = {"enabled": bool(enabled), "connector": connector or d.get("connector") or "eDP-1", "transfer": transfer}
        if new == d:
            return {"ok": True, "message": "No change."}
        bdf = _gpu_bdf()
        # it changes the running session only when an eGPU is attached and it applies: the built-in screen is used only
        # while no monitor is on the eGPU; a chosen USB-C screen always
        restart = bool(bdf) and _gamescope_running() and (not new["connector"].startswith("eDP") or not _displays(bdf))
        if restart and _game_running():
            return {"ok": False, "message": "Close the running game first: this restarts Game Mode."}
        os.makedirs(os.path.dirname(HANDHELD_CFG), exist_ok=True)
        json.dump(new, open(HANDHELD_CFG, "w")); os.chmod(HANDHELD_CFG, 0o644)
        if restart:
            _spawn_root_job("switch", [SWITCH])
            return {"ok": True, "message": "Game Mode restarts (dark for a few seconds)."}
        return {"ok": True, "message": "Saved. It turns on by itself when an eGPU without a monitor is plugged in." if enabled else "Saved."}

    async def attach(self, force: bool = False):
        if _track():   # NV GPU Buddy: eGPU-only (a built-in card is never attached, detached or moved)
            return {"ok": False, "message": "Not available in NV GPU Buddy mode."}
        decky.logger.info(f"attach pressed (force={force})")
        if not _gamescope_running():
            return {"ok": False, "message": "Not in Game Mode. Use the Attach eGPU desktop icon."}
        if _game_running() and not force:
            return {"ok": False, "message": "Close the running game first, then Attach."}
        if os.path.exists(FLOOD_LOCKOUT):   # left over from a version that paused attach after a hardware reset
            _sh([f"{SBIN}/egpu-rearm"], 10)
        if _gpu_bdf() and not os.path.exists("/sys/module/nvidia_drm") and not _driver_fit()[0]:
            # on the bus but never brought up (lockout, or an attach that stopped early): the full attach, not just a session switch
            _spawn_root_job("attach", [f"{SBIN}/egpu-hotplug-mount.sh", "--manual"])
            return {"ok": True, "message": "Attaching: driver load, then Game Mode restarts on the eGPU display (about 30 seconds). Reopen this menu afterwards."}
        fit, card = _driver_fit()
        if fit: return {"ok": False, "message": FIT_TEXT[fit].format(card)}
        gen = None if _gpu_bdf() or _installed_vendor() != "amd" else _generic_egpu()   # AMD path: the AMD / Intel install only
        if _gpu_bdf() or gen:
            out = _gamescope_env("OUTPUT_CONNECTOR").split(",")[0]
            if out not in ("", "*", "eDP-1"):
                return {"ok": True, "message": f"Already attached: Game Mode is on {out}."}
            # AMD / Intel eGPU on the bus: its own attach (tuning, screen wake, sound), which also moves Game Mode
            cmd = ([GENERIC, "attach", "--manual"] if gen else [SWITCH]) + (["--force"] if force else [])
        else:
            cmd = [REATTACH]  # GPU off the bus (after a safe detach): rescan + fresh driver + gamescope switch
        _spawn_root_job("attach", cmd)
        return {"ok": True, "message": "Attaching: the screen goes dark for a moment while Game Mode restarts on the eGPU display. Reopen this menu afterwards."}

    async def safe_detach(self):
        if _track():   # NV GPU Buddy: eGPU-only (a built-in card is never attached, detached or moved)
            return {"ok": False, "message": "Not available in NV GPU Buddy mode."}
        decky.logger.info("safe detach pressed")
        gen = None if _gpu_bdf() or _installed_vendor() != "amd" else _generic_egpu()   # AMD path: the AMD / Intel install only
        if not _gpu_bdf() and not gen:
            return {"ok": True, "message": "No eGPU attached."}
        if not _gamescope_running():
            return {"ok": False, "message": "Not in Game Mode. Use the Safely Eject desktop icon."}
        if _game_running():
            return {"ok": False, "message": "Close the running game first, then Safe Detach."}
        _spawn_root_job("detach", [GENERIC, "detach"] if gen else [DETACH])   # AMD / Intel: its own path (beta)
        return {"ok": True, "message": "Detaching: the screen goes dark for a moment while Game Mode moves to the handheld screen. Reopen this menu afterwards; it says when it is safe to unplug."}

    async def get_driver_trial(self):
        if _track():   # NV GPU Buddy: driver trials detach and attach an eGPU; the built-in card stays on its driver
            return {"available": False}
        t = _trial()
        pv = lambda d: next((l.split("=", 1)[1] for l in _read(f"{SYSDIR}/packaging/{d}/PKGBUILD").splitlines() if l.startswith("pkgver=")), "")
        main, fallback, old = pv("nvidia-open-egpu-620"), pv("nvidia-open-egpu-615"), pv("nvidia-open-egpu")
        # the driver this machine is on, as the trial records it (/etc/nv-egpu-buddy/driver-dir; absent = 610)
        dd = _read("/etc/nv-egpu-buddy/driver-dir").strip()
        cur = "beta" if dd.startswith("/var/lib/nvegpu/driver-beta/") else {"nvidia-open-egpu-620": "main", "nvidia-open-egpu-615": "fallback", "nvidia-legacy-580": "gtx10"}.get(dd or ("nvidia-open-egpu-615" if IS_BAZZITE else ""), "old")   # Bazzite: absent = 615
        vn = lambda v: [int(x) for x in re.findall(r"\d+", v or "0")]
        # a beta the switch can install: the newest Driver Lab recipe (grade A, built here), newer than the main driver
        rc = sorted(glob.glob(f"{USER_HOME}/.local/state/egpu-buddy/driver-recipes/nvidia-open-egpu-[0-9]*/LAB-RECIPE.json"), key=lambda f: vn(os.path.basename(os.path.dirname(f))))
        try: ready = json.loads(_read(rc[-1])).get("version", "") if rc else ""
        except ValueError: ready = ""
        ready = ready if vn(ready) > vn(main) else ""
        beta_now = next((l.split("=", 1)[1] for l in _read(f"{dd}/PKGBUILD").splitlines() if l.startswith("pkgver=")), "") if cur == "beta" else ""
        if cur == "beta" and beta_now == main: cur = "main"   # the beta this machine runs became the main driver: the same driver
        # beta = the newest NVIDIA release the Driver Lab's daily release watch checked (on by default, off in Advanced Tinkering):
        # shown with its result; installable ("Try beta driver") once the lab wrote its recipe (grade A, built)
        try: dl = json.loads(_read(f"{USER_HOME}/.local/state/egpu-buddy/driver-lab.json") or "{}")
        except ValueError: dl = {}
        bh = max(dl.get("history") or [{}], key=lambda h: [int(x) for x in re.findall(r"\d+", h.get("version") or "")])
        beta = bh.get("version", "") if dl.get("watch") and [int(x) for x in re.findall(r"\d+", bh.get("version") or "0")] > [int(x) for x in re.findall(r"\d+", main or "0")] else ""
        inst = _sh(["modinfo", "-F", "version", "nvidia"], 5)[1].strip()
        # on an older build of the main driver (620.73.04 when 620.85.02 became the main one): offered like a switch
        # (Bazzite: the update itself builds it, and it takes over at the next restart)
        upd = cur == "main" and bool(inst) and inst != main and not IS_BAZZITE
        # what "Return" puts back from the main driver: the build before an in-place update, else the fallback
        back = (t.get("from") if t.get("from") and t.get("olddir") and t.get("newdir") == dd and (dd.startswith("/") or t.get("olddir") == dd) else fallback) if cur == "main" else old
        if cur == "gtx10": back = t.get("from", "") if t.get("newdir") == dd and t.get("olddir") else ""   # "" = a new install: no earlier driver
        fit, card = _driver_fit()
        # offered once per Game Mode start; not again by itself after this same switch failed or was undone (the button stays)
        tried = t.get("newdir") == "nvidia-legacy-580" and t.get("state") in ("failed", "reverted") and fit == "needs-580"
        tail = ""
        try:
            with open(TRIAL_LOG) as f: tail = "".join(f.readlines()[-12:])
        except OSError: pass
        return {"available": bool(main) and os.path.exists(TRIAL) and _installed_vendor() == "nvidia",
                # main = 620 (main driver since 0.7.300), fallback = 615 (main 0.7.220-0.7.299), old = 610
                "main": main, "fallback": fallback, "old": old, "current": cur,
                "gtx10": pv("nvidia-legacy-580"), "fit": fit, "card": card,
                "fit_offer": bool(fit) and not t["running"] and not tried and _gamescope_running() and not _game_running() and os.path.exists(TRIAL),
                "beta": beta, "beta_class": bh.get("class", "") if beta else "", "beta_summary": bh.get("summary", "") if beta else "",
                "beta_ready": ready, "beta_now": beta_now, "beta_dev": bool(ready) and ready in _read(f"{SYSDIR}/packaging/driver-lab-rules/sources.json"),
                "watch": bool(dl.get("watch")),
                "to": t.get("target", "") or main, "from": t.get("from", "") or old,
                "installed": inst, "main_update": upd, "back": back,
                "state": t.get("state", ""), "message": t.get("message", ""), "running": t["running"], "log": tail,
                "started": int(t.get("started", "0") or 0), "progress": _trial_progress()[0], "step": _trial_progress()[1],
                "acked": _settings().get("trial_ack", "") == t.get("started", ""),
                # 0.7.300: 620 is the main driver; install.sh marks 610 / 615 machines and the switch is offered once, only in
                # Game Mode on the eGPU's screen with no game running (NVIDIA install; Bazzite too since 0.7.326)
                "switch_offer": os.path.exists("/var/lib/nvegpu/driver-switch-620") and not t["running"] and not fit and cur != "gtx10" and (cur != "main" or upd)
                    and _installed_vendor() == "nvidia" and os.path.exists(TRIAL) and _gamescope_running() and not _game_running()
                    and os.path.exists("/sys/module/nvidia") and _gamescope_env("OUTPUT_CONNECTOR").split(",")[0] not in ("", "*")
                    and not _gamescope_env("OUTPUT_CONNECTOR").startswith("eDP")}

    async def ack_driver_trial(self):
        """The result screen was closed with OK: never show this trial's result again (kept here, not in the browser —
        Steam's web storage does not survive a gamescope restart, so the screen came back on every one)."""
        d = _settings(); d["trial_ack"] = _trial().get("started", ""); _save_settings(d); return {"ok": True, "message": "ok"}

    async def start_driver_trial(self):
        """610 / 615 -> 620, the main driver."""
        why = _trial_block()
        if not why and _driver_fit()[1].startswith("GT"): why = f"The connected {_driver_fit()[1]} does not run on the main driver. Connect the other card first."
        if why: return {"ok": False, "message": why}
        _spawn_root_job("driver-trial", [TRIAL, "start"])
        return {"ok": True, "message": "Switching to driver 620: Safe Detach, then the build (10-20 minutes), then the eGPU is attached with it. If it does not come up, your current driver comes back by itself. You can close this menu."}

    async def start_gtx10_driver(self):
        """A GTX 10 series card is connected: NVIDIA's 580 driver, the last one for those cards, through the same switch."""
        why = _trial_block()
        if not why and _driver_fit()[0] != "needs-580": why = "Connect a GTX 10 series card first: this driver is only for those."
        if why: return {"ok": False, "message": why}
        _spawn_root_job("driver-trial", [TRIAL, "start-580"])
        return {"ok": True, "message": "Installing the GTX 10 series driver (10-20 minutes), then the eGPU is attached with it. If it does not come up, your current driver comes back by itself. You can close this menu."}

    async def start_beta_driver(self):
        """The Driver Lab's beta (the newest NVIDIA release our patches carried over to, built here): the same switch."""
        why = _trial_block()
        if why: return {"ok": False, "message": why}
        _spawn_root_job("driver-trial", [TRIAL, "start-beta"])
        return {"ok": True, "message": "Trying the beta driver: Safe Detach, then the build (10-20 minutes), then the eGPU is attached with it. If it does not come up, your current driver comes back by itself. You can close this menu."}

    async def driver_lab_trial(self, start: bool):
        """Driver Lab (Advanced Tinkering): the driver in use rebuilt with any lab patches, tested with the same Safe Detach /
        attach / health check / automatic return as a driver switch (start), or back to its normal build (not start).
        CachyOS / Arch only for now."""
        if _installed_vendor() == "amd": return {"ok": False, "message": "Not on an AMD / Intel install."}
        if shutil.which("steamos-readonly") or IS_BAZZITE: return {"ok": False, "message": "Driver Lab trials are CachyOS / Arch only for now."}
        why = _trial_block() if start else ("A driver change is running." if _trial()["running"] else "" if _gamescope_running() else "Start it from Game Mode.")
        if why: return {"ok": False, "message": why}
        _spawn_root_job("driver-trial", [TRIAL, "start-lab" if start else "revert-lab"])
        return {"ok": True, "message": "Driver Lab trial: Safe Detach, then the driver is rebuilt (10-20 minutes) and attached with it; if it does not come up, the normal build comes back by itself. You can close this menu."
                if start else "Returning to the normal driver build: Safe Detach, the cached normal build is put back, then the eGPU is attached again."}

    async def revert_driver_trial(self):
        """Back one step: 620 -> the driver before it (615), or 615 -> 610."""
        if _trial()["running"]: return {"ok": False, "message": "A driver change is running; it goes back by itself if the new driver fails."}
        if not _gamescope_running(): return {"ok": False, "message": "Start it from Game Mode."}
        if _game_running(): return {"ok": False, "message": "Close the running game first."}
        # 610 / 615 are no longer offered (owner, 2026-12-02): only back to the 620 build an update replaced, or off a beta
        t0 = _trial(); dd0 = _read("/etc/nv-egpu-buddy/driver-dir").strip()
        gtx10 = dd0 == "nvidia-legacy-580" and t0.get("newdir") == dd0 and t0.get("olddir")
        if not (gtx10 or dd0.startswith("/") or (dd0 == "nvidia-open-egpu-620" and t0.get("olddir") == t0.get("newdir") == dd0 and t0.get("from", "").startswith("620."))):
            return {"ok": False, "message": "There is no earlier 620 driver to return to."}
        _spawn_root_job("driver-trial", [TRIAL, "revert"])
        if gtx10: return {"ok": True, "message": f"Returning to driver {t0.get('from')}. A GTX 10 series card does not run on it: connect the other card afterwards."}
        t = _trial()   # from 620: the driver the switch came from (egpu-driver-trial revert), 615 when not recorded
        back = ("610" if t.get("newdir") == "nvidia-open-egpu-620" and t.get("olddir") == "nvidia-open-egpu" else "615") \
            if _read("/etc/nv-egpu-buddy/driver-dir").strip() == "nvidia-open-egpu-620" else (t.get("from") or "620") \
            if _read("/etc/nv-egpu-buddy/driver-dir").startswith("/") else "610"   # a beta: back to the driver it came from
        return {"ok": True, "message": f"Returning to driver {back}: Safe Detach, the driver is put back, then the eGPU is attached again."}

    async def set_power_limit(self, watts: int):
        rc, out, err = _sh([PRIV, "set-gpu-power-limit", str(int(watts))], 20)
        return {"ok": rc == 0, "message": (err or out)[-200:]}

    async def ui_event(self, text: str):
        """ROG Ally / XG Mobile only: one line about the plugin's menu (loaded, page shown or left, panel opened or closed,
        a setting applied) in the plugin log, which the support report includes. The menu jumped back to the top after
        every change there and the report could not say why (SilverplayerX, 0.7.222). Elsewhere: nothing is written."""
        if _ally_xgm():
            decky.logger.info(f"ui: {str(text)[:200]}")
        return True

    async def xgm_fan(self, mode: str):
        """ASUS XG Mobile: fan mode sent to the dock (auto = its own curve)."""
        rc, out, err = _sh([PRIV, "xgm-fan", str(mode)], 20)
        return {"ok": rc == 0, "message": (out if rc == 0 else err or out)[-200:]}

    async def xgm_light(self, on: bool):
        rc, out, err = _sh([PRIV, "xgm-light", "on" if on else "off"], 20)
        return {"ok": rc == 0, "message": (out if rc == 0 else err or out)[-200:]}

    async def xgm_intro(self):
        """The XG Mobile intro animation as a data URI until the plugin has shown it once (xgm_intro_done; the desktop
        app has its own flag). '' when already shown or not installed."""
        if _xgm_state().get("intro_seen_plugin"):
            return ""
        try:
            return "data:image/webp;base64," + base64.b64encode(open(f"{PREFIX}/share/egpu-buddy/xgm-intro.webp", "rb").read()).decode()
        except OSError:
            return ""

    async def xgm_intro_done(self):
        """The intro played to its end or was tapped away: never again in the plugin."""
        _sh([PRIV, "xgm-intro-seen", "plugin"], 10)
        return True

    async def xgm(self, action: str, value: str):
        """ASUS XG Mobile: light effect, brightness, clock offsets (the helper validates the value)."""
        if action not in ("light-effect", "brightness", "offset", "fan-curve"):
            return {"ok": False, "message": f"unknown XG Mobile action {action}"}
        rc, out, err = _sh([PRIV, f"xgm-{action}", str(value)], 30)
        return {"ok": rc == 0, "message": (out if rc == 0 else err or out)[-200:]}

    async def xgm_power(self, watts: int):
        """ASUS XG Mobile: a power target (W) held by limiting the GPU clock; 0 = none."""
        rc, out, err = _sh([PRIV, "xgm-power-target", str(int(watts)) if int(watts) > 0 else "off"], 30)
        return {"ok": rc == 0, "message": (out if rc == 0 else err or out)[-200:]}

    async def set_clock_limit(self, mhz: int):
        """Laptop-class GPUs (ASUS XG Mobile) take no power limit from the driver: a GPU clock limit is their power control."""
        rc, out, err = _sh([PRIV, "set-gpu-graphics-clock", str(int(mhz))], 20)
        if rc == 0: err = ""   # nvidia-smi's persistence-mode warning, not an error
        return {"ok": rc == 0, "message": (err or out)[-200:] or (f"GPU clock limited to {int(mhz)} MHz" if rc == 0 else "")}

    async def set_core_offset(self, mhz: int):
        rc, out, err = _sh([PRIV, "set-gpu-core-offset", str(int(mhz))], 20)
        return {"ok": rc == 0, "message": (err or out)[-200:]}

    async def reset_clocks(self):
        rc, out, err = _sh([PRIV, "reset-gpu-clocks"], 20)
        return {"ok": rc == 0, "message": (err or out)[-200:]}

    def _decky_watchdog(self):
        while True:
            try: _decky_watchdog_tick()
            except Exception as ex:  # noqa: BLE001
                decky.logger.error(f"decky watchdog: {ex}")
            time.sleep(60)

    async def _main(self):
        decky.logger.info("EGPU Buddy backend loaded")
        if os.path.exists(AWAKE_FLAG):
            _keep_awake(True)   # survives reboots and plugin restarts
        if os.path.realpath(PLUGIN_DIR) == os.path.realpath(PLUGIN_LIVE) and _drop_stray_plugin_copies():
            decky.logger.info("removed stray plugin copies from homebrew/plugins")
        await asyncio.to_thread(_usrlocal_keep)   # Bazzite: before anything below needs /usr/local
        await asyncio.to_thread(_unstick_audio_detach)   # before the update below touches the system (at most ~2 minutes)
        await asyncio.sleep(8)
        threading.Thread(target=_continue_update, daemon=True).start()   # second half of a plugin-first update, if one is pending
        threading.Thread(target=_resume_detached_update, daemon=True).start()   # an update waiting for its Safe Detach, if one is pending
        threading.Thread(target=self._decky_watchdog, daemon=True).start()
        threading.Thread(target=_lab_watch_default, daemon=True).start()
        await asyncio.sleep(300)
        while True:  # automatic updates: hourly check; install only if enabled, already installed, and no game running
            try:
                _check_update(install=_settings().get("auto_update", False))
            except Exception as ex:  # noqa: BLE001
                decky.logger.error(f"update check: {ex}")
            await asyncio.sleep(3600)

    async def _unload(self):
        decky.logger.info("EGPU Buddy backend unloaded")


if __name__ == "__main__":   # egpu-report: the same single report, saved to the Desktop folder, path printed
    print(_save_report()[1])
