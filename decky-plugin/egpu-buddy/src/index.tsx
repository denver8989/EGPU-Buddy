import { ButtonItem, ConfirmModal, DialogButton, DropdownItem, Field, Focusable, ModalRoot, PanelSection, PanelSectionRow, SliderField, ToggleField, Router, showModal, staticClasses,
  DialogControlsSection, DialogControlsSectionHeader, Navigation, SidebarNavigation } from "@decky/ui";
import { callable, definePlugin, openFilePicker, FileSelectionType, routerHook, toaster, useQuickAccessVisible } from "@decky/api";
import { useEffect, useState, useRef, type ReactNode } from "react";
import { FaCog, FaDesktop, FaGamepad, FaHandPointer, FaHome, FaPlug } from "react-icons/fa";
import type { IconType } from "react-icons";
import { BsGpuCard } from "react-icons/bs";
import qrcode from "qrcode-generator";

type Status = {
  track?: string;   // "nv-gpu-buddy": NV GPU Buddy mode (built-in NVIDIA card, experimental)
  present: boolean; bdf: string; driver_loaded: boolean; game_mode: boolean; game_running: boolean; ogui?: boolean;
  attach_pending: boolean; on_egpu: boolean; ally_xgm?: boolean; dock?: string; xgm?: { intro_seen_plugin?: boolean; fan?: string; curve?: number[]; light?: boolean | null; effect?: string; color?: string; speed?: string; brightness?: number; offset?: number[]; power_target?: number | null; live?: { target?: number; cap?: number; draw?: number } }; egpu_handheld?: boolean; panel?: string; handheld_displays?: { name: string; model: string; detail: string; xr?: boolean; brand?: string }[]; output: string;
  gm_status: { state?: string; message?: string }; desktop_status: { state?: string; message?: string };
  link: { speed: string; width: string }; displays: { name: string; enabled: boolean; model: string; detail: string; state: string }[]; audio_sink: string;
  telemetry: Record<string, string>; ts: number; resets?: { count: number; last: string };
};
type Result = { ok: boolean; message: string; rc?: number };

type NvSettings = { available: boolean; error?: string; active?: boolean; enabled?: boolean; loader?: string; settings?: Record<string, string | number>; defaults?: Record<string, string | number>;
  games?: { game: string; overridden: string[] }[] };
type LiveSettings = { available: boolean; fps?: number | null; tearing?: number | null; vrr?: number | null; sharpness?: number | null };
const nvidiaOff = callable<[], Result>("nvidia_off");
// while a game runs: per setting, what that game really received (active | inactive | overridden | default | na)
type GameNv = { running: boolean; game?: string; appid?: string; loader?: boolean; settings?: Record<string, { state: string; why: string }> };
const getNvGame = callable<[], GameNv>("get_nvidia_game_status");
const GS_LOOK: Record<string, [string, string]> = { active: ["#4caf50", "Active"], inactive: ["#f0b429", "Inactive"], overridden: ["#f0b429", "Inactive: the game's own setting"],
  default: ["#8b929a", "Default"], na: ["#8b929a", "Not used by this game"] };
const GameState = ({ st }: { st?: { state: string; why: string } }) => {
  if (!st) return null;
  const [color, label] = GS_LOOK[st.state] ?? ["#8b929a", st.state];
  return (<div style={{ fontSize: "11px", marginTop: "4px", lineHeight: 1.35 }}>
    <span style={{ color, fontWeight: 600 }}>{"\u25CF"} {label}</span>{st.state !== "active" && st.state !== "default" ? <span style={{ opacity: 0.75 }}> · {st.why}</span> : null}</div>);
};
const confirmLive = callable<[], Result>("confirm_live_setting");
type ProtonStatus = { tools: { name: string; ok: boolean }[]; ready: boolean; install: { state?: string; message?: string } };
const getProton = callable<[], ProtonStatus>("get_proton_status");
const installProton = callable<[], Result>("install_proton");
// VRR keep-or-revert: the revert itself is a timer outside the plugin (it fires even if this menu cannot be reached)
function KeepVrr({ closeModal, onDone }: { closeModal?: () => void; onDone: (kept: boolean) => void }) {
  const [left, setLeft] = useState(15);
  useEffect(() => { const t = setInterval(() => setLeft((l) => { if (l <= 1) { clearInterval(t); onDone(false); closeModal?.(); return 0; } return l - 1; }), 1000); return () => clearInterval(t); }, []);
  return <ConfirmModal strTitle="Keep variable refresh rate?" strDescription={`If the screen flickers, goes black or stops responding, do nothing: it switches back by itself in ${left} s.`}
    strOKButtonText="Keep" strCancelButtonText="Switch back now" onOK={() => { onDone(true); closeModal?.(); }} onCancel={() => { onDone(false); closeModal?.(); }} closeModal={closeModal} />;
}
const getLive = callable<[], LiveSettings>("get_live_settings");
const setLive = callable<[string, number], Result>("set_live_setting");
const getNvidia = callable<[], NvSettings>("get_nvidia_settings");
const setNvidia = callable<[Record<string, string | number>], Result>("set_nvidia_settings");
const applyNvidia = callable<[], Result>("apply_nvidia_settings");
// NVIDIA settings (experimental): the Windows control panel's global settings that Linux can do (same list as the desktop app)
const NV_ROWS: { key: string; label: string; desc: string; opts: [string | number, string][] }[] = [
  { key: "low_latency", label: "Low latency mode", desc: "Frames queued ahead of the screen (DirectX 9-12 games). Ultra adds NVIDIA's latency pacing in DirectX 11 games.", opts: [["off", "Off (game decides)"], ["on", "On"], ["ultra", "Ultra"]] },
  { key: "power", label: "Power management mode", desc: "Instant. Prefer maximum performance holds the GPU clock up while a game runs and lets go when it closes. Not with a GPU clock limit or on an ASUS XG Mobile.", opts: [["adaptive", "Adaptive (driver)"], ["max", "Prefer maximum performance"]] },
  { key: "vsync", label: "Vertical sync", desc: "DirectX 9-12 and OpenGL games. Tearing in Game Mode also needs Steam's Allow tearing.", opts: [["app", "Use the program setting"], ["off", "Off"], ["on", "On"]] },
  { key: "fps_limit", label: "Max frame rate", desc: "DirectX 9-12 games. Steam's own frame limit works too; the lower one wins.", opts: [[0, "Off"], [30, "30"], [40, "40"], [45, "45"], [60, "60"], [72, "72"], [90, "90"], [120, "120"], [144, "144"], [165, "165"]] },
  { key: "aniso", label: "Anisotropic filtering", desc: "DirectX 9-11 and OpenGL games.", opts: [[0, "Program-controlled"], [2, "2x"], [4, "4x"], [8, "8x"], [16, "16x"]] },
  { key: "sharpen", label: "Image sharpening", desc: "The NVIDIA driver's own sharpening (Vulkan and OpenGL games).", opts: [[0, "Off"], [20, "Low"], [50, "Medium"], [80, "High"], [100, "Maximum"]] },
  { key: "shader_cache", label: "Shader cache size", desc: "Disk space for compiled shaders; larger means less stutter in big games (driver default 1 GB).", opts: [["default", "Driver default"], ["1", "1 GB"], ["5", "5 GB"], ["10", "10 GB"], ["unlimited", "Unlimited"]] },
  { key: "gl_threaded", label: "Threaded optimization", desc: "OpenGL games only.", opts: [["auto", "Auto"], ["on", "On"], ["off", "Off"]] },
];
// Adrenaline Settings (experimental, AMD / Intel install only): the Windows Adrenalin graphics settings Linux can do for
// games on the AMD eGPU. Steam's own Performance menu already has frame limit, tearing, VRR, HDR, FSR / NIS / integer
// scaling and sharpness, so they are not repeated here.
type AmdCard = { name?: string; bar_mb?: number; sclk?: string; mclk?: string; temp?: number | null; power?: number | null; cap?: number | null; cap_min?: number | null; cap_max?: number | null; cap_default?: number | null };
type AmdSettings = { available: boolean; al2?: boolean; fsr4_412?: { installed: boolean; state?: string; message?: string; progress?: number }; afmf?: { installed: boolean; ours: boolean; version: string; lsfg: boolean }; enabled?: boolean; active?: boolean; loader?: string; shim?: boolean; settings?: Record<string, string | number>; defaults?: Record<string, string | number>; card?: AmdCard; game_mode?: boolean; game?: boolean };
const getAmd = callable<[], AmdSettings>("get_amd_settings");
const setAmd = callable<[Record<string, string | number>], Result & { restart?: boolean }>("set_amd_settings");
const applyAmd = callable<[], Result>("apply_amd_settings");
const amdOff = callable<[], Result>("amd_off");
const setAmdCap = callable<[number], Result>("set_amd_power_cap");
const getAmdGame = callable<[], GameNv>("get_amd_game_status");
const amdAfmf = callable<[boolean], Result>("amd_afmf");
const amdFsr4 = callable<[boolean], Result>("amd_fsr4");
const AMD_ROWS: { key: string; label: string; desc: string; opts: [string | number, string][] }[] = [
  { key: "anti_lag", label: "Radeon Anti-Lag", desc: "On: one frame queued ahead of the screen (DirectX 9-11 games). Anti-Lag 2: also Mesa's open Anti-Lag 2, for games that have it built in (DirectX 12 with Proton 10, Experimental or GE-Proton; Vulkan).", opts: [["off", "Off (game decides)"], ["on", "On"], ["al2", "On + Anti-Lag 2"]] },
  { key: "fsr4", label: "FSR 4 upgrade", desc: "Games with FSR 3.1 get FSR 4 instead; pick FSR in the game's own settings. 4.1.2 and 4.1.2 Lite: one download from AMD here, then any Proton 10 or newer (Lite = the lighter INT8 model, faster on RX 7000 and older). GE-Proton's own: the version that GE-Proton build downloads by itself.", opts: [["off", "Off (game's own FSR)"], ["4.1.2", "FSR 4.1.2"], ["4.1.2-lite", "FSR 4.1.2 Lite"], ["latest", "GE-Proton's own FSR 4"]] },
  { key: "afmf", label: "Fluid Motion Frames (experimental)", desc: "Frame generation for 64-bit Vulkan and Proton games: doubles the frames shown (afmf-linux, open source; not AMD's own). Best with 60+ real FPS; adds a little latency.", opts: [["off", "Off"], ["auto", "On (auto)"], ["quality", "On (quality)"], ["performance", "On (performance)"]] },
  { key: "afmf_search", label: "Fluid Motion Frames search mode", desc: "High follows fast motion better, at a little more GPU cost.", opts: [["auto", "Auto"], ["standard", "Standard"], ["high", "High"]] },
  { key: "vsync", label: "Wait for vertical refresh", desc: "DirectX 9-12, Vulkan and OpenGL games. Tearing in Game Mode also needs Steam's Allow tearing.", opts: [["app", "Use the program setting"], ["off", "Always off"], ["on", "Always on"]] },
  { key: "aniso", label: "Anisotropic filtering", desc: "Every API: Vulkan, DirectX 9-12 and OpenGL games.", opts: [[0, "Program-controlled"], [2, "2x"], [4, "4x"], [8, "8x"], [16, "16x"]] },
  { key: "shader_cache", label: "Shader cache size", desc: "Disk space for compiled shaders; larger means less stutter in big games.", opts: [["default", "Driver default"], ["1", "1 GB"], ["5", "5 GB"], ["10", "10 GB"], ["unlimited", "Unlimited"]] },
  { key: "gl_threaded", label: "OpenGL threading", desc: "OpenGL games only.", opts: [["auto", "Auto"], ["on", "On"], ["off", "Off"]] },
];
const getStatus = callable<[], Status>("get_status");
const attach = callable<[boolean], Result>("attach");
const safeDetach = callable<[], Result>("safe_detach");
const setPowerLimit = callable<[number], Result>("set_power_limit");
const setCoreOffset = callable<[number], Result>("set_core_offset");
const setClockLimit = callable<[number], Result>("set_clock_limit");
const xgmFan = callable<[string], Result>("xgm_fan");
const xgmLight = callable<[boolean], Result>("xgm_light");
const xgmPower = callable<[number], Result>("xgm_power");
const xgmSet = callable<[string, string], Result>("xgm");
type Notes = { title: string; notes: { version: string; date: string; body: string; url: string }[]; error?: string };
const getReleaseNotes = callable<[], Notes>("get_release_notes");
// GitHub release notes, as written in RELEASE-NOTES.md: a title line, **Section** labels, "- " bullets, **bold**, [links](…)
const mdInline = (s: string) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/`([^`]*)`/g, "$1").split(/(\*\*[^*]+\*\*)/)
  .map((p, i) => p.startsWith("**") && p.endsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : p);
const NotesBody = ({ body }: { body: string }) => (<>{body.split("\n").map((l, i) => {
  const t = l.trim(); if (!t) return null;
  if (/^[-*] /.test(t)) return <div key={i} style={{ display: "flex", gap: "6px", margin: "3px 0" }}><span>•</span><span>{mdInline(t.slice(2))}</span></div>;
  if (/^\*\*[^*]+\*\*/.test(t)) return <div key={i} style={{ marginTop: "8px", fontWeight: 700 }}>{mdInline(t)}</div>;
  return <div key={i} style={{ margin: "3px 0" }}>{mdInline(t)}</div>;
})}</>);
// "What's new": loaded from GitHub when opened. Every version since the installed one, newest first, in a scrolling window
// like SteamOS's own update notes: the D-pad / stick steps through the versions and the window scrolls with them.
function NotesModal({ closeModal }: { closeModal?: () => void }) {
  const [n, setN] = useState<Notes | null>(null);
  useEffect(() => { getReleaseNotes().then(setN).catch((e) => setN({ title: "Release notes", notes: [], error: `${e}` })); }, []);
  return (<ModalRoot closeModal={closeModal}>
    <div style={{ fontWeight: 700, fontSize: "18px", marginBottom: "4px" }}>{n?.title || "Release notes"}</div>
    {n && n.notes.length > 1 && <div style={{ fontSize: "12px", opacity: 0.7, marginBottom: "8px" }}>{n.notes.length} versions, newest first. Scroll for older ones.</div>}
    <Focusable flow-children="column" style={{ maxHeight: "60vh", overflowY: "auto", fontSize: "13px", lineHeight: 1.45, paddingRight: "8px" }}>
      {!n ? <div>Loading the release notes from GitHub…</div> : n.error ? <div>{n.error}</div> : !n.notes.length ? <div>No release notes found.</div> :
        n.notes.map((r) => <Focusable key={r.version} onActivate={() => {}} onFocus={(e) => (e.currentTarget as HTMLElement).scrollIntoView({ block: "nearest" })}
          style={{ padding: "8px", marginBottom: "8px", borderRadius: "4px", background: "rgba(255,255,255,0.04)" }}>
          <div style={{ fontWeight: 700 }}>{r.version} <span style={{ fontWeight: 400, opacity: 0.7 }}>· {r.date}</span></div>
          <NotesBody body={r.body} />
        </Focusable>)}
    </Focusable>
  </ModalRoot>);
}
// Setup > Game screen > Settings (one per screen): resolution + refresh for that screen and "preferred screen", used in
// Game Mode and at the desktop login. Automatic (no pick) keeps the old choice.
type ScreenModes = { modes: string[]; saved: string; preferred: boolean; current: boolean };
const getScreenModes = callable<[string], ScreenModes>("get_screen_modes");
const setScreenMode = callable<[string, string], Result>("set_screen_mode");
function ScreenSettingsModal({ closeModal, conn, label, game, apply }: { closeModal?: () => void; conn: string; label: string; game: boolean; apply: (fn: () => Promise<Result>) => void }) {
  const [d, setD] = useState<ScreenModes | null>(null);
  useEffect(() => { getScreenModes(conn).then(setD).catch(() => setD({ modes: [], saved: "", preferred: false, current: false })); }, []);
  const done = (fn: () => Promise<Result>) => { closeModal?.(); apply(fn); };
  return (<ModalRoot closeModal={closeModal}>
    <div style={{ fontWeight: 700, fontSize: "18px", marginBottom: "8px" }}>{label}</div>
    {!d ? <div>Reading the screen…</div> : <>
      <DropdownItem label="Resolution and refresh rate" disabled={game} selectedOption={d.saved}
        rgOptions={[{ data: "", label: "Automatic" }, ...(d.saved && !d.modes.includes(d.saved) ? [d.saved] : []).concat(d.modes).map((m) => ({ data: m, label: m.replace("@", " @ ") + " Hz" }))]}
        onChange={(o) => { if (o.data !== d.saved) done(() => setScreenMode(conn, o.data)); }} />
      <div style={{ fontSize: "12px", opacity: 0.8, margin: "4px 0 12px" }}>{game ? "Exit the game first." : d.current ? "Game Mode restarts on this screen with the new setting (dark for a few seconds)." : "Used the next time Game Mode or the desktop starts on this screen."}</div>
      <ButtonItem layout="below" disabled={d.preferred || game} onClick={() => done(() => setGameScreen(conn))}>{d.preferred ? "This is the preferred screen" : "Make this the preferred screen"}</ButtonItem>
      <div style={{ fontSize: "12px", opacity: 0.8, marginTop: "4px" }}>The preferred screen is used first in Game Mode and on the desktop. Choosing it moves Game Mode there now.</div>
    </>}
  </ModalRoot>);
}
function ReleaseNotes({ label }: { label: string }) {
  return <PanelSectionRow><ButtonItem layout="below" onClick={() => showModal(<NotesModal />)}>{label}</ButtonItem></PanelSectionRow>;
}
const xgmIntro = callable<[], string>("xgm_intro");   // the XG Mobile intro animation (data URI, or "" once shown)
const xgmIntroDone = callable<[], boolean>("xgm_intro_done");   // light-effect, brightness, offset
const XGM_COLORS: [string, string][] = [["ff0000", "Red"], ["ff6000", "Orange"], ["ffd000", "Yellow"], ["00ff40", "Green"], ["00e0ff", "Cyan"], ["0040ff", "Blue"], ["a000ff", "Purple"], ["ffffff", "White"]];
const resetClocks = callable<[], Result>("reset_clocks");
type KernelChoice = { id: string; state: "yes" | "no" | "ask" | "blocked"; by?: string };
type Setup = { setup_error?: string; kernel_choices?: KernelChoice[]; gamescope_carrying?: { from: string; to: string; started: number; try: string } | null; track?: string; machine?: string; gm_restart?: boolean; driver_building?: string; started?: number; expect?: string; driver_ready?: boolean; slow_build?: boolean; cmdline_pending?: boolean; installed_vendor?: string; egpu_on_bus?: string; untested?: string; accepted_untested?: boolean; installed_version: string; payload_version: string; needs_reboot: boolean; helpers_present: boolean; busy: boolean; step: string; rc: number | null; progress: number; can_build_driver: boolean; cmdline_missing: string; unsupported: string; log: string };
const getSetup = callable<[], Setup>("get_setup_status");
type Conflict = { id: string; name: string; url: string; why: string; evidence: string[]; removable?: boolean };
const getConflicts = callable<[], Conflict[]>("get_conflicts");   // other eGPU tools that change the same things
const removeConflicts = callable<[string[]], Result>("remove_conflicts");
const acceptUntested = callable<[], Result>("accept_untested");
const installSystem = callable<[boolean, string?], Result>("install_system");   // vendor: "nvidia" | "amd" | "" (keep)
const uninstallSystem = callable<[], Result>("uninstall_system");
const rebootSystem = callable<[], Result>("reboot_system");
const restartGamemode = callable<[], Result>("restart_gamemode");
type SteamUi = { available: boolean; gpu_webviews?: boolean; enabled?: boolean; bigart?: boolean; active?: boolean; route?: boolean; offer?: boolean; pending?: boolean };
const getSteamUi = callable<[], SteamUi>("get_steam_ui_fix");
const getHandheldArt = callable<[], { svg: string; name: string }>("get_handheld_art");
const getKeepAwake = callable<[], { enabled: boolean; active: boolean; egpu: boolean; prev: number[] }>("get_keep_awake");
const setKeepAwake = callable<[boolean], Result>("set_keep_awake");
const pauseKeepAwake = callable<[], Result>("pause_keep_awake");
// Steam's own idle-sleep timers (client setting 24003 battery, 24004 plugged in; seconds, 0 = Never)
const steamSleep = (bat: number, ac: number) => {
  const v = (n: number) => { const o: number[] = []; do { let b = n & 0x7f; n >>>= 7; if (n) b |= 0x80; o.push(b); } while (n); return o; };
  const f = (id: number, n: number) => [...v(id << 3), ...v(n)];
  return (window as any).SteamClient?.Settings?.SetSetting?.(btoa(String.fromCharCode(...f(24003, bat), ...f(24004, ac))));
};
const setSteamUi = callable<[boolean], Result & { restart?: boolean }>("set_steam_ui_fix");
type Upd = { needs_detach?: boolean; auto_update: boolean; available: string; state: string; checked: number; last_error: string; installed: string };
const getUpdate = callable<[], Upd>("get_update_status");
const setAutoUpdate = callable<[boolean], Result>("set_auto_update");
const checkUpdate = callable<[boolean], Result>("check_update");
type PerfRun = { game: string; when: string; frames: number; fps: number; low1: number; p99_ms: number; gpu_load: number | null; clock: number | null; power: number | null; temp: number | null ; measured?: boolean; findings?: { level: string; text: string; hint: string }[] };
type NvLab = { master: boolean; report: string[]; labs: { key: string; label: string; desc: string; on: boolean; why_not: string }[]; planned: string[];
  displays?: string[]; perf?: { armed: boolean; runs: PerfRun[] }; games?: [string, string][]; per_game?: Record<string, string[]> };
type DrvPatch = { patch: string; ok?: boolean; method?: string; why?: string[]; rules?: string[] };
type DrvLab = { baseline?: string; versions?: string[]; can_build?: boolean; error?: string; state?: string; step?: string; version?: string;
  report?: { class: string; summary: string; patches: DrvPatch[]; audit: { file: string; new: string[]; gone: string[] }[] } | null;
  watch?: boolean; watch_last?: number; proof_state?: string;
  proof?: { from?: string; to?: string; automatic?: number; total?: number; same_code_as_hand_port?: boolean; differences?: string[]; patches?: DrvPatch[]; seconds?: number; error?: string; t?: number };
  history?: { version: string; class: string; t: number; by: string; methods?: Record<string, string> }[] };
const drvMethods = (ps?: DrvPatch[]) => (ps ?? []).map((x) => `${/^\d{3}/.test(x.patch) ? x.patch.slice(0, 3) : "after"} ${x.method ?? (x.ok ? "ok" : "blocked")}`).join(" · ");
const nvLabCmd = callable<[string[]], { ok: boolean; data?: any; message?: string }>("nv_lab_cmd");
const getNvLab = callable<[], NvLab>("get_nv_lab");
const setNvLab = callable<[string, boolean], Result>("set_nv_lab");
const getVersions = callable<[], { installed: string; versions: string[]; error?: string }>("get_versions");
const installVersion = callable<[string], Result>("install_version");
const updateDetached = callable<[string], Result>("update_detached");
const pluginUpdateInfo = callable<[string], { url?: string; hash?: string }>("plugin_update_info");
// Update through Decky's own installer, as its plugin store does: the plugin is swapped in place and Steam keeps running.
// (Restarting Decky, the old way and still the fallback, reloads Steam's whole interface.) Decky asks "Update?" itself,
// so EGPU Buddy does not ask first: one confirmation.
async function updateInPlace(version: string): Promise<Result> {
  const be = (window as any).DeckyBackend;
  const info = await pluginUpdateInfo(version);
  if (!info.url || !be?.call) return checkUpdate(true);
  try { await be.call("utilities/install_plugin", info.url, "EGPU Buddy", version, info.hash, 2); }
  catch { return checkUpdate(true); }
  return { ok: true, message: `Confirm in Decky's prompt: the plugin updates in place to ${version}, then its system files install (no restart).` };
}
const popNotice = callable<[], string>("pop_notice");
type Trial = { available: boolean; main: string; fallback: string; beta: string; beta_dev?: boolean; beta_class: string; beta_summary: string; watch: boolean; old: string; current: "old" | "fallback" | "main" | "beta" | "gtx10"; gtx10?: string; fit?: "" | "needs-580" | "needs-main" | "unsupported"; card?: string; fit_offer?: boolean; main_update?: boolean; back?: string; beta_ready?: string; beta_now?: string; to: string; from: string; installed: string; state: string; message: string; running: boolean; log: string; started: number; progress: number; step: string; acked: boolean; switch_offer?: boolean };
const getTrial = callable<[], Trial>("get_driver_trial");
const startTrial = callable<[], Result>("start_driver_trial");
const startGtx10 = callable<[], Result>("start_gtx10_driver");
const startBeta = callable<[], Result>("start_beta_driver");
const revertTrial = callable<[], Result>("revert_driver_trial");
const driverLabTrial = callable<[boolean], Result>("driver_lab_trial");
// ROG Ally / XG Mobile: menu events in the plugin log (the backend writes them only there; a no-op everywhere else)
const uiEvent = callable<[string], boolean>("ui_event");
const ui = (t: string) => { uiEvent(t).catch(() => {}); };
const ackTrial = callable<[], Result>("ack_driver_trial");
type Screen = { connector: string; name: string; state: string; ddc: boolean };
const getScreens = callable<[], Screen[]>("get_screens");
const wakeScreens = callable<[], Result>("wake_screens");
const getScreenOffer = callable<[], { connector?: string; name?: string; detail?: string; game?: boolean; handheld?: boolean; xr?: boolean; brand?: string }>("get_screen_offer");
const setGameScreen = callable<[string], Result>("set_game_screen");
const getTvControl = callable<[], { enabled: boolean; paired: string[] }>("get_tv_control");
type Addons = { usb4: boolean; report: boolean };
const getAddons = callable<[], Addons>("get_addons");
// Extras > Mod Maniac diagnostic help: every other Decky plugin off for a clean test (Decky's own list), and what to try
// for the mods and Proton builds found next to EGPU Buddy
type ModManiac = { available: boolean; on: boolean; disabled_by_us: string[]; plugins: { name: string; disabled: boolean; kind: string; root: boolean }[]; advice: { level: string; title: string; detail: string }[]; silver?: boolean; count?: number; rank?: string; parts?: { plugins: number; proton: number; launch: number; system: number } };
const getModManiac = callable<[], ModManiac>("get_mod_maniac");
const setModManiac = callable<[boolean], Result>("set_mod_maniac");
const setAddon = callable<[string, boolean], Result>("set_addon");
const getUsb4 = callable<[], { name?: string; per_lane?: number; lanes?: number; total?: number; slow?: boolean }>("get_usb4");
const makeReport = callable<[], { code: string; file: string; url: string }>("make_report");
const shareReport = callable<[string], { ok: boolean; url?: string; minutes?: number; message?: string }>("share_report");
// a QR code as an SVG (scanned with a phone, it opens the GitHub issue form with the report summary filled in)
const qrSvg = (text: string) => { const q = qrcode(0, "L"); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 3, margin: 3, scalable: true }); };
const setTvControl = callable<[boolean], Result>("set_tv_control");
// TV controls (volume / mute) and "Turn the TV off at Safe Detach" (opt-in): the eGPU's CEC adapter via SteamOS's cecd, or a paired LG TV
type TvRemote = { routes: string[]; cec_remote: boolean; off_at_detach: boolean; no_wake_tv?: boolean; no_tv_sleep?: boolean; off_at_poweroff?: boolean; stream_no_wake?: boolean; cec_hint?: string; cec_here: boolean; nv_cec?: { nvidia: boolean; supported: boolean; on: boolean; loaded: boolean; rebuild: string } };
const getTvRemote = callable<[], TvRemote>("get_tv_remote");
type VramPatch = { available: boolean; on: boolean; built: string; active: boolean; loaded: boolean; version_ok: boolean; installed: string; driver: string; rebuild: string };
const getVramPatch = callable<[], VramPatch>("get_vram_patch");
const setVramPatch = callable<[boolean], Result>("set_vram_patch");
const setTvOption = callable<[string, boolean], Result>("set_tv_option");
const tvKey = callable<[string], Result>("tv_key");
const rebuildDriver = callable<[], Result>("rebuild_driver");
const getTouchpad = callable<[], { enabled: boolean; active: boolean; speed?: number; invert?: boolean; three?: boolean; keep_screen?: boolean }>("get_touchpad");
const setTouchpad = callable<[boolean], Result>("set_touchpad");
const setTouchpadOption = callable<[string, string], Result>("set_touchpad_option");
const getLegionPad = callable<[], { available: boolean; enabled: boolean }>("get_legion_pad");
const setLegionPad = callable<[boolean], Result>("set_legion_pad");
let tpSpeedT: ReturnType<typeof setTimeout> | undefined;   // the slider saves (and restarts the touchpad) once it settles
const pairTv = callable<[], Result>("pair_tv");
const getGameRes = callable<[], { enabled: boolean; skip_mode?: boolean }>("get_game_res");
// Steam's own screen mode for the screen Game Mode is on: its native mode at the highest refresh rate. Native = the mode
// that moves the most pixels per second: a monitor also lists bigger modes it only downscales (a 5120x1440 ultrawide
// offers 3840x2160 at 60 Hz), so "most pixels" picked a mode the panel cannot show natively.
// Without a chosen mode Steam renders big external screens at 1920x1080 (XR glasses in ultrawide stayed 16:9). Steam's
// DisplayManager speaks protobuf; only the few fields needed are read and written (layout from Steam's own client code).
const pbFields = (buf: Uint8Array) => { let i = 0; const out: [number, any][] = [];
  const vi = () => { let r = 0, s = 0, b; do { b = buf[i++]; r += (b & 0x7f) * 2 ** s; s += 7; } while (b & 0x80 && i < buf.length); return r; };
  while (i < buf.length) { const t = vi(), f = Math.floor(t / 8), w = t & 7;
    if (w === 0) out.push([f, vi()]); else if (w === 2) { const l = vi(); out.push([f, buf.subarray(i, i + l)]); i += l; }
    else if (w === 5) i += 4; else if (w === 1) i += 8; else break; }
  return out; };
const pbGet = (fs: [number, any][], n: number) => fs.filter(([f]) => f === n).map(([, v]) => v);
const modeTried = new Set<string>();   // one attempt per screen and mode: Game Mode may run a requested mode as another one
const modeReached = new Set<string>();   // screens seen on their best mode: a chosen mode other than that is the user's own pick
async function applyBestScreenModes() {
  const dm = (window as any).SteamClient?.System?.DisplayManager; if (!dm?.GetState || !dm?.SetMode) return;
  const cfg = await getGameRes(); if (!cfg.enabled || cfg.skip_mode) return;
  const r = await dm.GetState(); if (!r?.reply) return;
  for (const raw of pbGet(pbFields(new Uint8Array(r.reply)), 1)) {
    const f = pbFields(raw), modes = pbGet(f, 11).map((m: Uint8Array) => { const g = pbFields(m);
      const w = pbGet(g, 2)[0] ?? 0, h = pbGet(g, 3)[0] ?? 0, hz = pbGet(g, 4)[0] ?? 0;
      return { id: pbGet(g, 1)[0] ?? 0, key: `${w}x${h}@${hz}`, area: w * h, rate: w * h * hz, hz }; });
    if (pbGet(f, 6)[0] || !pbGet(f, 5)[0] || !modes.length) continue;   // the built-in screen is Steam's own business
    const best = modes.sort((a, b) => b.rate - a.rate || b.area - a.area)[0];
    // a mode set changes the display state, which calls this again: never ask twice (it looped when Game Mode ran the
    // requested mode as a slightly different one)
    const tried = `${new TextDecoder().decode(pbGet(f, 3)[0] ?? new Uint8Array())}|${best.key}`;
    if (pbGet(f, 7)[0] && pbGet(f, 10)[0] === best.id) { modeReached.add(tried); continue; }   // already on it
    if (pbGet(f, 7)[0] && modeReached.has(tried)) continue;   // 1080p picked in Steam on a 4K TV went back to 4K after 2 s
    if (modeTried.has(tried)) continue;
    modeTried.add(tried);
    const bytes: number[] = []; const wv = (v: number) => { while (v > 127) { bytes.push((v & 127) | 128); v = Math.floor(v / 128); } bytes.push(v); };
    wv(8); wv(pbGet(f, 1)[0] ?? 0); wv(16); wv(best.id); wv(24); wv(pbGet(f, 19)[0] ?? 0);
    await dm.SetMode(btoa(String.fromCharCode(...bytes)));
  }
}
const setGameRes = callable<[boolean], Result>("set_game_res");
const gameResFor = callable<[number, string], { set?: string }>("game_res_for");
const gameResSync = callable<[], Record<string, string>>("game_res_sync");
// a screen plugged into the eGPU while Game Mode runs on another one: offer to move (one screen at a time)
const maybeOfferScreen = async () => {
  const o = await getScreenOffer();
  if (!o.connector) return;
  // XR glasses: their picture and what passthrough means; any other screen: the plain question as before
  const big = () => <div style={{ display: "flex", justifyContent: "center", margin: "4px 0 14px" }}>
    <Pic {...glassesPhoto(o.brand, o.name)} width={300} /></div>;
  const ask = o.game ? `Close the running game first, then use "Show Game Mode on ${o.name}" in EGPU Buddy.`
    : `Game Mode restarts on it (the screen goes dark for a few seconds). You can switch back from EGPU Buddy.`;
  showModal(<ConfirmModal strTitle={`${o.name} connected`}
    strDescription={o.xr ? <div>{big()}
        <div><b>XR glasses passthrough.</b> Play your eGPU games in the glasses: the eGPU keeps rendering, the handheld sends the picture to the glasses ({modeText(o.detail ?? "")}) and the sound moves to the glasses' speakers. No HDMI-to-USB-C adapter on the eGPU needed.</div>
        <div style={{ opacity: 0.7, marginTop: "10px" }}>{ask}</div></div>
      : o.game ? ask : `${o.detail}\n\nShow Game Mode on ${o.name}? ${ask}`}
    strOKButtonText={o.game ? "OK" : o.xr ? "Show in the glasses" : "Switch"} strCancelButtonText="Stay here"
    onOK={async () => {
      if (o.game) return;
      const r = await setGameScreen(o.connector!);
      toaster.toast({ title: appName(), body: r.message }); }} />);
};
const ICONS: Record<string, string> = {
  display: `<svg viewBox="0 0 120 48" width="96" height="38" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><rect x="28" y="4" width="64" height="34" rx="3"/><path d="M52 44 H68 M60 38 V44"/></svg>`,
  handheld: `<svg viewBox="0 0 120 48" width="96" height="38" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><rect x="16" y="6" width="88" height="36" rx="9"/><rect x="34" y="11" width="52" height="26" rx="2"/><circle cx="25" cy="18" r="3"/><circle cx="95" cy="30" r="3"/></svg>`,
};
// front view used for every pair of XR glasses in the screen list (picture supplied by the project author)
const XR_FRONT = "data:image/webp;base64,UklGRqAZAABXRUJQVlA4WAoAAAAQAAAA7wAAbAAAQUxQSA4LAAARsMD+nyK31ax1d7YcMiQuOBwH/CBioeiFOYVwHCyHCnmWHZDKTMEHjoqhol1uAw9DZW4YrbqRUajz+fTfGcne/c9//rMqt4oIiJIk1W3mUIGxpdwu6GnnB8TvkoXjhELhSCTcFCHHcv42snYSQpGkpKTExEg4FEpwgupruEXaFVl9Rk6fuWh5/t0PbPzHUzv2vFJU9OqrL7+0Y/vmBzasvm725KHZHdsmOwElISm9U/bgibOXrt7w4MaC5/YUvfX2W2++WfTy7h3Pbt/04F15q5bOnDC0T1ZmeouwXUIt2nb60/AZ1+U9/HThgQ+PXSitaYjFQZHChVi06tuTn+x96oEV1wzumBLiK+YkZ/adsvyhZ9/96FRJVbQRpCKGhFh9den5Yx/tf7ng/tsXTxv2x47pyYzaw60zs4fPuCF/y4sHPjnzXU3MReS41ADPelJ6LY9Vnji4I29qdithOxI7jbpp897jpVGvbildw5BS+k1vqP7u1Ef7dm/Mz5k4MKsd3XAnuW3WoClLN2x9+eDxkuoGkEbeGktuSjda/J+NSwemOtZmdOb49a+fqgEDe00991sej1Zc/Hz/jsdyc8b17pCSmIDQalDO+oK3Pzlf2QD+QbQkT/dRqDjy8LgMGz1Zi575uo5tjKXkcRzqS08dfaMgb2qGh+w3KuLS3F5bE6zmk0cnZjhC8E0wp8PsHWfjSjEOrWS0oHm2/7t/EylF+BBafEuS9dV9eO/w1lytVsM3HYuZ9VidadB8eFP7m5rDqrQzM3iru2WvL7mC48DYZ/mbZTZ6JPNMqxgtxOyYG/iQKnb0jl4hwzPeiE1nwc5hmTlVqJ8nxHIIPs0zGM49dU1Hckekx5LCMtm8/wSf2HIh1skAAWYN1XBiz5rxPVIiDn4WSOkxeW3h+Ti9B6C5HzyaAhHxXCHuV0FZ12OI4cBL5dZdOFq0/eENt91w3ZLrlv/13q0vH7lYL5v3H0N8qwaCdUI8wEkgZrr0XX012ebNwVy1l+BM/A2OeIhIEJSRzZE2BHgKQDBYL5r5vgvwBmsBgxd3CPGgEQDsMweM9UpyLc0KN2YpNq92pzRL2cIMMDyAyOagpSR5OoPwZnSpEHkEgKkGuh0mxRfMgJegNGqvFuI2UwfZK9OcaU2m9QNTVY4W4npi8vzb8f8BhqTZcYOFLOknxIwGunEAAdgsyRt23GBxvKsQw6s5Zw+fNZoSnI26rn3UwVQhss5KLj95h8NvjAewZi4+UVEtVtniCBF5VgFhN+B2nZInOuuB4eAvffqMxDQRhE+p0hGiKXp/pKShRLb9BreAzxAzfTqAHyAs1bneG+Fe/7zQaPYM1AZgijcl0BPoDSoFlXtnhP13v91nb/24jrto5xHmBuo8nhiDpeAGmcaTe1YO0j29S5tXTCxgCuot5oSvUAEyriGYDkOAujxOe6SzJm5nR8eHWo8LNPmg8Y9RG5KkMZTs1GHi4/cup3gvMBHdelx/Nh7ZoLGTlieajzFoNgYQzzt51G+sXlReEYwL6gJioVYxUBxEMDYPHy4XvAqwHDlDVg8XxFjNqQEIB0WfHf7UAfzJeZRYRJebpY2pTzOoDKnge6lTS5pN4MMlAOjXqdIlOwZABG3xsj2BSvqHiiaZlAV4DcLcwPJCQLIADbL2+H9eerZg27aCnYWHLsYlAdAnAbQ2cBJfTP8C/ylFSt8riuKoxhI9aIagofHVyR1ahRMcx0kIJaZk33YOKUDDpdCsiBd5qY8gx3WNYOe2BMfvKlrwI4zckaKTOq2cvu8i+WM52Hp9MIVOn0tWLmY1s5rmA55KsX6Mw7sUXQ5ganS43GwSdFIOKkZz8fVMcdH6KcL11dVRum8ULXpJPJ5D4wJhEH9nATDnKOp1p0c9bv0MoafD19J0QY+NFFgal3qbcL1h1ri56PYwX3Vg+flTUF9cQSD0lEJkaLL0qcFaHkj3LQzvmDCwnGPv8SnDM0DU62Y9RXOBQ9Ga06ibJZ689aCZsT8sVZuFCSmHTF7i0nUAjuuB6kR8kaCQXawwXAwXUwOuDpeVxhxhFJtMcRF8lpA250LzKxqyOJtEi/16/HKwZGwiS3qbMa+B56wHgOLT6hXs7/AnqTFKvZlM0/qQDq1/uI2YBDQ3wwLqv63N6HlBAsNBWgP48K2ns8zVIDcIGtc2YGNIBdOAGKAbCiMeM/2l5NvKEBfR5tWvQzfuzWlphr1+Mn1svegWvak+DX5lOEY+xWYKw7iTAqLFv743Dw2uS/cGfX2qM3Vs9ypMG6ZCO7g+afpJbnyMkxd7mDK5nqvPI8O7HvWQRclFvRqhan0YudLBMtXgT16bEs9W9yab0uGE5AD8aNwhjKsWmSeozGzQC/OBDKvrWkPeKRCMHiaBCa6LOUESjDqir+omkMkuliTw6YoLR/DIpoNpNY5VptkD4qpWPpaG3iv/EH95Jf3g/C5yKUsoqAvghfme7MtMc/qXSq8o800TAcCLLru7DLTeFEM1uS4iwZ81+PVZgHAf6OhpeUAx3WmDq8eXAWoI3o7uaGfyg9zHq5Gm11YNBi0wJ54jGOJOCVyPCnFcHAAC6tjMVkZak8a/iH7JgEjQACTAFHmxJwej2L531wCoGZpZ5le8zlht5peKYh+SPx3z14WJHKQd1Txs4J9jROS3fzaX+7CiikCMB/Bq4vXjZsESD0vy0cJsAX0SGlRByJxBpVI7UNi6/nTYkcV/5GF0lY0Hhah8dPEjq/4izInsUjoIuwugAoEH9WKEh1b7lKWnwZ4pgBTcLfViEsvwVkpi0c4lD8BE43zBFCuB0VxiEoB44UXWTOD5z67dhIq2/7DWxztx0eOcZFuXLt4HUifzyB1R5poVlz/kY4KL0D8VF8A052TZcJN/XNTIxSrv5ywV8MstHyrYYtglybDfcKI2hkzAG30vIOOrw1Kn2p0kAlNx6z3WXQiukgc4rmujAqyvarRgjEHfyQBRf53gI7WIOL7eHv762QgnCY8T4FaJuSK3J5mhK33OKDKIcmBbigcK1uh0VIHWN2t9H3ShHBhNMllUiw8wIBisS/e+MdcRvDG2VPLW9DFRZ0Zqp5EwLOFHAZ9NXIMMFFRha8GMs6I2EJ9RJdMJe43xZ57VYDKVTPUezRbsEc6v9xWbf0Zdmk/x1HiFDP8GNC0gYDYS6pM+wkJE1pQr26jzVwsb0WE3aAfYs2XOg5d0/91fWAln2hfK9FNgKFceHiXsROrGqKLoZETVbbtC2IqeW8uVBFuo6r93tCY36fpTFn8VreDwzERhL0IjdpVJK5qliu6fHBEWI3tLqZ2GUo0frbhc2I2koQ98HvX+Ao+zR5a/NS/NstzQ0M1ngLtDKSh+JedyEYDImPzwodK4UiyypWpSW/q/OwclB0Ctk3VD4fkYRS1Q1craYy/f2DNRBCVS+i1+9N1jpVHX+3NLSZSqFNR/+8H2mwakBEZtUs+5T+w7Uw0asYAV6VUbry0+siN3bIewCFgkX9F78vKHdu395FRJdX1DHJB/yoNYtLr0wucHdj543eieKU7g1HYaOn/9U+99cqaksj4GHqXeH7jGG2rLi48ffmVb/oJRPVJCIrARatGu4x+Hjpsx94bb1uTm5q/Lu2PFdXOnDu+TldEiwFpFKLld5+xBE65dsnpN/oa77r5zXd6aVUuuGT2gZ2ZKWPxIDc3lqCN+3g4nIMn/0OI4zg/wUfgHten8SDkT/8AOkuM4P8CnHucHZU90rB5Xfoy9tKPJ+bG1ced7CwM7fvBqJ4D8PBMCVlA4IGwOAAAwQgCdASrwAG0APjEWiUOiISETWGYEIAMEsYbdjEAZAY4AWYBo6Tupfk72H/R/3D9fcgsbPtw/ofd38IvWT+iPYI/Xfpr+Zn9qv2597P8QPeH/fvUA/oH+A61X9r/Yf/YD02v3A+GX+0f9H9wvaVwenS3xB873zaYVza5vEFlwX3n9C6aD4Q1vSgB4q+kL6v9hf9dOtJ6KP7Om/n4BpekDGLXdaQ2OpvozdvxS1Ud7Hq25EN8ud/t4RZfAidmNUzEiVGmP2vRWUYoGdjYt6WFssR1NLvxYxcC4SB09TlSWHGc2+I8/stzLBX12H+O+MTpn7rhdtBJtGWOm09IRruRjS0fCx1JITaiVvfKT9GsVuXR2shcuT1DFpNvRmeklWrWQkgof9pMJmcwJfIWcgRaAGLVgv9zt50zkvO7bKnhOJayL071ry1g7mJFho2emIxjrme/1IFx9GwBl0/oZ0p81WNEgrfEbVoU7QRT1k7a3zxQkz9vAGnEWY/9yzbyD5XHS+pucPFnH0b5VbEvmTIFJfucaV5TRoVEJCkSLwq19VdanFhmsFUoa/3gG5gsBQ2Zu2OBI0lhi2nr0x6nU/Yn/5sOr8PKQzmGMkiaGuZyQ0HVaTmT4yaoDuvXAl5J8L4/7NN79I1IGEY9p/N4dud8zten1KsphkTdOMRvnrTMylUzp0MqOqLWmQh4VnyZFnb2HCErhLKvmgdqAAP7q0f33/+/13/9pd+s8rQ+VSSn1MZ+xittFEhtBp5MfID0XfVyy8+//P3I8y+Ka/1EHzuj6uxOd7Y9Aw+nHnzxNJ6UFu5lep6TpAZv/s9qnyssCA5babAFQMQB5rVNgkFMvSo7AklFt1aEhGxPL4IO9tf5vyrV1go+57daxzum5YaquywL5qGcIOGlh7GztVfAgnU/6PdPwyPbpQd2onQgp22T1LPqyb0QMTwnFRW96kbK4E+v2xqlNO9eE1ACK/0jc92LcYnVqLQSHaeNtHRa8gUY9HdgVm4c8+aafL0z1ufxl7ojNupWlKh6v+/iLl4c+I4uiJkpRTrNizmH9CHFjI7gqmUHKCA7fiXmbC1hC7CdW7Xkabtp+/W0i47KIMPmS1lppjJdaMYhszBpZ53bx9x9LmCm+6/OspyDpl3Lm4Ft0ytxnzGSAiBgOcEd1axQZdT+2jLXMewuF8u/O+m6FY4F9Djmv9CaIa80XazF1nxCWN3Uxe8bBho4e5ee9zhLJhmXZf8VU35jv52LzcKsIs0BS+zO/Bjz6ABo5u88m4qBLusdXrC4GeBrG0VPRGnaYdMRJXP1TV8G81CNYEa1daeh9ly9/j/0uX/Bjii4uR6pxgPnI4ep4+6dTaw+hKtar/wJoUo2pvwCizIRu0pt7SL0Lfy8IQRhJOdxTuzhge3Pvd7gr4mVUboVrMdp+qaaBja0XsdFpYV8M5mMhObPP6k9o2j1s8HU6hxvfk5hEBVGim3ONm6AKeTbk7QIt9ExHzTkCY8VW5s5KbfzEnDqG0zoD2B05sdwgdQj5L6iwPHXNDhgBxpDQLfcPQbgHyBd8FtJyWG6Bo7vvxEsFnBnE0u1rlqyzAfWcPH4cbcxc3Oy9k1/xYBNqwXQ6qW7XMFIe7V+n7KPxH8WqGoZ1uc3h8nVimiiVoBWmttl04df8qVH23hk8kc7mqvORcjuXl0dM3858NdSdomARhN/84LVniXpulZgwCca+dV3TW3/bXv0TYirE78y7vOeyy7SymNbPS4UZNxyjk83rb2iDyiEQREvtmTQQzlyT9rDeyJMEHMUMJmfFbpwvugwo/vN+EqtNe9S0ACpeyab91QY+eCk7Lo5Pd5Qq31HE7QXbqcrzEUzNxZt+soxvTFCyGYRvWCamfcfKiL4Qykxf3meeCAJSvklyalxdnLklFkl3U6jq+QEJQ+MGtFCoQxQ65c+Tk14rjxDn42nM0eucJhgnJs4vRRM4P7PPXb/mgf1AR+ehNXDTR8zcEDzfzarXBTz/5TSETv3QK3WhuyltTdxnnOMi6TRuMsLA6+dj3bgVGSkGx9p9odKZX7iAFuQ8n1rShE0O9zWkqmDL/ZSeWE8sHotjcob4KRpWJE1iJjqhs77kXmWOrLk09YB6lMIzq1BlEmYLZFFZff2iVYbz/JEp5JBZ4qQIPXQ32PT7LUebSTxqD5tj998P/k+CMM84Oa6PixG9RYbS0Y1DjLtTmQOx7CsxVIZrkzmOyPYHKf9AywNQsHiBPZDGTQWetGxvji9lv8AeRcs8/58RzUxPOrO1ZXDLzfrK0byhxsIQMVirPD/wGclavDif8L6UM+eIJBKa0GUbBTz/F3m8VXJz1XP75RSEL/GL5EXB4UXy2RfPfzdM7PF/t/01vJX4G0d7Q38NDrZ6aMn5Y2IP2JrS5rdHPSjp2eh8yda8Xf9TicKJysio1Ye6dpKhemctTz0paEBpKsUXGO95kr/M26ru1YF9V8Hq05Yz+5LxIveerXe/bphyVbkrAo7oimR7u6VunERjI9Vz85Gq2qrUrG4k8I2Ng24atNLqYkCk8oRn2lWCabwCtf/CCLxhD2tOniIEEBFx9oD9DgcPyXydCbI52C+IlsULrsDMajz8aRNUJRlmVluLMuVcy8SmGKRRsbvzrprL/W4m73wvMWveDCirM284cV9gaFG0v1+Xy7i0pZl5w5BX+Ff6CwJNKhmujz178u/y7jejl6uNc3U0wKWHkTT8+zDqZpZdwOD7v36g23YwXMgUcvBQYJJXtNRQkxvvptt7uQdwnzH2cuXs4KzqJuYx7xaWOYRq8MbEtmTW1qJ++YCPp2x0YIADTfYdfOIWFNBXYgF7Yv7Ktc2/DXc+ll4LqlBqqLijMrLZ7Cp7tx6OKra/UUJsJbBtAjWcs4F//wONvsUDQN/n/+AVjJJnledf+PU8nw1136sH45KAVML6rWoVjXSVdwZFRg6HkWm88bFRLRubox00vfgz26ylrso9LXkqyYCGe7kQrzNMa6RaKP/9AdEnTlEurs5NMgNWebs4SZad/7tat2Q8kX91DTNTuK9/e4TPiOUK6sbZUOqbdRhJZmZtoz/mSp3L2bYGJC7d+xVnbpyLTnn428iM/dRNGw7pFfCXJuxoqtizgivjJC1gMz8Xtg9Z4vKu0+SUlF4ZTF4yg5ZOvWlY4MXBFUyjUoSsYAxeozyE578VEqhb9bTdQfXr6zXzw2kJc43n0pNSIx+0z8lTMuqowm8v757syrc4h/aE6+d1x9vAwrhJEmOd22a6x/j+QoPLUE8TcaseMk454qGooai0qRULvKh0YgWvt90uj/dhIuTq0Vk1RWiIiNyPTMSdeFgf7MTvfv4sbpeHn6snS+PmU2DFDPstr7OZYhStuWX2ynnE6dZeUqjhRRZiilASsYd7q52BnWHwdIotpY53SHFQOXkUc/TAL/i48+SPqRi1vFtqNU5R4bv+AowhOvtNY/du4P5s7AyL++b+B/mMx503+CTTjQMeEQTFRCOdjO+6O4Nz+pJuFxf+M/6RUC0Mt65BKgFLOJrsNFLZKoRnV8+pzZbD7eeR1KtqImtAKkEIvlavKIoJeDyf8s3rdHNomY8MCllJyA7F5gWa+AahXpZ0JVfUG/BwI86di87IzK3xGCZQEfeuhb4YZWytj9R8jygY4R2oNQNFYVXLbVJ5UKRTmeEvNyeekOmY2+w644B8BsDZsWizDdFLtCyTL5Sivv91hvPNlRWV4vgjmW1bb80TgGIPewuSYJVm5wagreBWztblCN44gf/W31U81VnSzB7jZlw2Gd5c6ESEQUdTLdSVC9hKpuit0AbJEemu6yE/IPdHy+FxZUG1fYUX2PsMhVydateJl+5hjsbKz0EWZBLF9bFwXJ2uCGQfO9R0pvkskACCA9orQH4druNdqaVmzkjxzU2jbv34enMQ2QXDGm6cBFtGCnJ82jTC2tMsFekc5cJz79GmyGCmYcs+fTjDd9MZlyJrmlW0Qjtac4RG5dE+D1Q3VxEt6DsCBvwYIoozXJ/hNtERvmHOl7HsAyXaESzYnxMnDg8/PtOTuenUpUxA7MDyHXBqXivP+YcIvtNLNDI80JB3qPbLwxIL2ox8Sr+4uLBOxU6xGuzxwhTpWjkyDFoABfyr8vim2ouqamV+UNnVSz1vv9256DVj249XesOL1gbumTqwiZljMrsy3D4ORjx5OnFE9hlG/3/OoXAEBUmFQWizB8BnBzdT//6c87aRCTxLQozsyhYKGBpmjEsnxRXiSVR8e85LcAdwiuane4x3UvQ8iZTMqYOibTqg+D7xHVu2fnLuGZq3etVT/j7X5g0gkE6lprsia+ZUaeaaGdK/48Fd4Wm8db+N1Srt2IYayk0rGSqNaOospvi36Dz+agKyANa5NMoJrK4ikADv0XtqART7kEer5WMcaQS/P8MaeoJ1M3A7wr/M6YhywbUlP8tlUlifH28KSoTA0qZBJszVLkyZ1b2G4l4eOdBR6M5tgmKMxrU5szU4JvLTwlCiPaMx7dPttUoA9K8gG7xZ7exkp6P5xhsGBmdrLiMHAI73KGEOEhovAoEuPEx1cP+ZZuhi2dlbd0G+Q/LJM9vK6nz92I2LfZngUtUItRDYee0sqUg4iBWxPeUDnfkFr26BulTF5gbD8zSbgoKg5AmcDBi8fWk3EvjgDucylLBl4F0B3HSabZfh3eZPih8v7boxP0Wj0IHgEykRGVCbP4XLz3VNC0GHRACZaUqnq1S6kZIlJt3OOAhe3z8n9AXJa684gyANmoySpckNBLNRmvR2zoArTN85WEvVHlzhsQ7GghOGXM4lnMjR+WYAZz789v+kUghSvmAUragW5vP/rLCfz3rUynhQjw/d/eqP2LNtWMc/4bXjw/Om/DJ/ct5u5iBNitt/r5d27a/MgfxiaAAAAAAAAAAAAAAAAA==";
// this handheld's own outline when its DMI name is known (main.py HANDHELD_ART); else the generic one above
let HH_NAME = "";   // the exact handheld the outline shows (e.g. "Lenovo Legion Go S"), "" with the generic outline
getHandheldArt().then((a) => { if (a?.svg) { ICONS.handheld = a.svg; HH_NAME = a.name; } }).catch(() => {});
const SCR = (inner: string) => `<svg viewBox="0 0 120 56" width="96" height="45" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${inner}</svg>`;
const SCREEN_ICONS = {
  tv: SCR(`<rect x="14" y="3" width="92" height="42" rx="1.5"/><path d="M28 45 L22 53 H30 M92 45 L98 53 H90"/>`),
  superwide: SCR(`<path d="M4 7 Q60 2 116 7 V38 Q60 33 4 38 Z"/><path d="M60 36 V48 M48 50 H72"/>`),
  ultrawide: SCR(`<rect x="19" y="4" width="82" height="34" rx="2"/><path d="M60 38 V48 M48 50 H72"/>`),
  monitor: SCR(`<rect x="27" y="3" width="66" height="38" rx="3"/><path d="M60 41 V50 M48 52 H72"/>`),
};
// a screen's picture from what it reports (any brand): shape from its resolution, TV from its name, or HDMI and 40" or more
const screenIcon = (model: string, detail: string) => {
  const m = detail.match(/(\d+)x(\d+)/); const r = m ? Number(m[1]) / Number(m[2]) : 16 / 9;
  const inch = Number(detail.match(/(\d+)"/)?.[1] ?? 0);
  if (r >= 3.2) return SCREEN_ICONS.superwide;
  if (r >= 2.2) return SCREEN_ICONS.ultrawide;
  if (/\bTV\b/i.test(model) || (/HDMI/.test(detail) && inch >= 40)) return SCREEN_ICONS.tv;
  return SCREEN_ICONS.monitor;
};
const glassesIcon = (_brand?: string) => ICONS.display;   // glasses without a picture: a plain screen
// The glasses' own product picture for the plug-in pop-up, from the maker's shop, loaded when shown (not shipped in the
// plugin); glasses without one, or offline, show XR_FRONT. white: the picture has a white background, cut out below.
const SHOP = "https://cdn.shopify.com/s/files/1/";
const XR_PHOTOS: [RegExp, string, boolean?, boolean?][] = [
  [/viture.*luma/i, "0762/8760/7065/files/nav-glasses-luma-series.png"],
  [/viture.*pro/i, "0762/8760/7065/files/nav-glasses-viture-pro-2.png"],
  [/viture/i, "0762/8760/7065/files/nav-glasses-the-beast.png"],
  [/rog/i, "0832/4671/1067/files/XREAL_ROG___2400x2400_09.jpg", true],
  [/xreal|nreal/i, "0832/4671/1067/files/R-6V-N-Gina-04.png"],
  [/rayneo|tcl|nxtwear/i, "0688/8642/9983/files/PP1-air_4_pro_e44fd4cd-68af-4ebc-8314-2a86c80eec11.png", false, true],   // crop: the shop logo above
  [/rokid/i, "0628/5636/4211/files/001_3d8988bd-fbc0-4eb7-be8b-e63bf17b612f.jpg", true],
];
const glassesPhoto = (brand?: string, model?: string) => {
  const m = XR_PHOTOS.find(([re]) => re.test(`${brand ?? ""} ${model ?? ""}`));
  return m ? { url: `${SHOP}${m[1]}?width=600`, white: !!m[2], crop: !!m[3] } : { url: XR_FRONT, white: false, crop: false };
};
// White around the glasses -> transparent: flood fill from the picture's edges over near-white, so a white-background
// picture sits on the dark pop-up like the others (white inside the glasses, e.g. reflections, is not reached).
const cutWhite = (url: string) => new Promise<string>((ok, fail) => {
  const img = new Image(); img.crossOrigin = "anonymous";
  img.onerror = fail;
  img.onload = () => {
    const c = document.createElement("canvas"), W = c.width = img.naturalWidth, H = c.height = img.naturalHeight;
    const g = c.getContext("2d")!; g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, W, H), p = d.data, seen = new Uint8Array(W * H), st: number[] = [];
    const lo = (k: number) => Math.min(p[k * 4], p[k * 4 + 1], p[k * 4 + 2]);
    const bg = (k: number) => lo(k) > 205 && Math.max(p[k * 4], p[k * 4 + 1], p[k * 4 + 2]) - lo(k) < 20;
    // edge pixels are part white: fade them and take the white back out of their colour, so no light halo is left
    const clear = (k: number) => {
      const a = Math.max(0, Math.min(255, (247 - lo(k)) * 8)); p[k * 4 + 3] = a;
      if (a > 0 && a < 255) for (let i = 0; i < 3; i++) p[k * 4 + i] = Math.max(0, Math.round((p[k * 4 + i] - 255 * (1 - a / 255)) / (a / 255)));
    };
    for (let x = 0; x < W; x++) st.push(x, (H - 1) * W + x);
    for (let y = 0; y < H; y++) st.push(y * W, y * W + W - 1);
    while (st.length) {
      const k = st.pop()!; if (seen[k] || !bg(k)) continue; seen[k] = 1;
      clear(k);
      const x = k % W; if (x > 0) st.push(k - 1); if (x < W - 1) st.push(k + 1); if (k >= W) st.push(k - W); if (k < W * (H - 1)) st.push(k + W);
    }
    // background showing through gaps in the frame (between the arms, above the lenses): enclosed pure-white areas
    // too, when bigger than a highlight
    const pure = (k: number) => lo(k) > 240 && Math.max(p[k * 4], p[k * 4 + 1], p[k * 4 + 2]) - lo(k) < 12;
    for (let k0 = 0; k0 < W * H; k0++) {
      if (seen[k0] || !pure(k0)) continue;
      const area: number[] = [], q = [k0]; seen[k0] = 2;
      while (q.length) {
        const k = q.pop()!; area.push(k); const x = k % W;
        for (const n of [x > 0 ? k - 1 : -1, x < W - 1 ? k + 1 : -1, k - W, k + W]) if (n >= 0 && n < W * H && !seen[n] && bg(n)) { seen[n] = 2; q.push(n); }
      }
      if (area.length > W * H / 2000) for (const k of area) clear(k);
    }
    // the outermost 2 px of the glasses are still a light grey blend with the white: fade those by how light they are
    for (let pass = 0; pass < 2; pass++) {
      const rim: number[] = [];
      for (let k = W; k < W * (H - 1); k++) {
        const x = k % W; if (x === 0 || x === W - 1 || p[k * 4 + 3] < 255 || lo(k) < 120) continue;
        if (p[(k - 1) * 4 + 3] < 128 || p[(k + 1) * 4 + 3] < 128 || p[(k - W) * 4 + 3] < 128 || p[(k + W) * 4 + 3] < 128) rim.push(k);
      }
      for (const k of rim) {
        const a = Math.max(0, Math.min(255, Math.round((250 - lo(k)) * 2))); p[k * 4 + 3] = a;
        if (a > 0 && a < 255) for (let i = 0; i < 3; i++) p[k * 4 + i] = Math.max(0, Math.round((p[k * 4 + i] - 255 * (1 - a / 255)) / (a / 255)));
      }
    }
    g.putImageData(d, 0, 0); ok(c.toDataURL("image/png"));
  };
  img.src = url;
});
const Pic = ({ url, white, crop, width, minH = 180 }: { url: string; white?: boolean; crop?: boolean; width: number; minH?: number }) => {
  const [src, setSrc] = useState(white ? "" : url);
  useEffect(() => { if (white) cutWhite(url).then(setSrc, () => setSrc(XR_FRONT)); }, [url, white]);
  const own = src !== XR_FRONT;
  return <img src={src || undefined} onError={() => setSrc(XR_FRONT)} style={{ width: `${width}px`, height: "auto", display: "block", minHeight: src ? undefined : `${minH}px`,
    ...(own && crop ? { aspectRatio: "4 / 3", objectFit: "cover", objectPosition: "50% 85%" } : {}),
    ...(own && url !== XR_FRONT ? { filter: "drop-shadow(0 0 14px rgba(150,180,255,0.22))" } : {}) }} />;   // a soft glow keeps dark glasses visible on the dark pop-up
};
// "3840x1200 @ 60 Hz" -> "Ultrawide 32:9 · 3840x1200 @ 60 Hz" when the screen is that wide (glasses switched to ultrawide)
const modeText = (detail: string) => { const m = detail.match(/(\d+)x(\d+) @ \d+ Hz/); if (!m) return "";
  return (Number(m[1]) / Number(m[2]) >= 3 ? "Ultrawide 32:9 · " : "") + m[0]; };
// every screen Game Mode can go to while the eGPU is attached: the handheld itself, screens on its USB-C (XR glasses),
// and the eGPU's monitors/TVs (an off TV only when TV control can switch it on)
const screenTargets = (s: Status, tvWakes: boolean) => [
  { name: "eDP-1", label: "the handheld screen", detail: "Games still run on the eGPU", icon: ICONS.handheld, xr: false },
  ...(s.handheld_displays ?? []).map((d) => ({ name: d.name, label: d.model || d.name, xr: !!d.xr, icon: d.xr ? glassesIcon(d.brand) : screenIcon(d.model || "", d.detail || ""), photo: d.xr ? glassesPhoto(d.brand, d.model) : null,   // that model's own picture, as in the pop-up
    detail: `${d.xr ? "XR glasses passthrough" : "External display on the handheld's USB-C"} · ${modeText(d.detail)} · games run on the eGPU` })),
  ...s.displays.filter((d) => d.state !== "off" || tvWakes).map((d) => ({ name: d.name, label: d.model || d.name, xr: false, icon: screenIcon(d.model || "", d.detail || ""),
    detail: d.state === "off" ? "Off: choosing it turns it on" : d.detail })),
];
const screenState: Record<string, string> = { "in-use": "on", "other-input": "other input", standby: "asleep", off: "off" };
const vt = (v: string) => (v.match(/\d+/g) ?? ["0"]).slice(0, 3).reduce((a, x) => a * 1000 + Number(x), 0);

// NV GPU Buddy mode (experimental, a BUILT-IN NVIDIA card): the same plugin under its own name, without the eGPU parts.
// Every `nvb` branch below is for that mode only; an eGPU install never reports the track and renders as before.
const APP_NAME = { v: "EGPU Buddy" };
const appName = () => APP_NAME.v;
const PLUGIN_VERSION = "0.7.223";

const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
// The percentage follows real stages (and real compile output); the running clock shows it is alive between stage changes.
const Progress = ({ pct, title, step, started, expect }: { pct: number; title: string; step: string; started?: number; expect?: string }) => (
  <div style={{ width: "100%", boxSizing: "border-box", padding: "4px 0" }}>
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "4px" }}><span>{title}</span><span>{Math.round(pct)}%</span></div>
    <div style={{ width: "100%", height: "6px", borderRadius: "3px", background: "rgba(255,255,255,0.15)", overflow: "hidden" }}>
      <div style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: "100%", background: "#1a9fff", transition: "width .4s" }} />
    </div>
    <div style={{ fontSize: "12px", marginTop: "4px", whiteSpace: "normal" }}>{step}</div>
    <div style={{ fontSize: "11px", opacity: 0.75, marginTop: "2px", whiteSpace: "normal" }}>{started ? `${mmss(Date.now() / 1000 - started)} elapsed` : ""}{expect ? ` · usually ${expect}` : ""}</div>
    <div style={{ fontSize: "11px", opacity: 0.75, marginTop: "2px", whiteSpace: "normal" }}>You can close this menu: it continues, and a notification appears when it is done.</div>
  </div>
);

// one line per row: values are kept short below, and anything still too long for a narrow screen ends in "…" instead of
// breaking mid-word onto a second line ("RTX 5 / 060 Ti", seen on a 5120x1440 monitor and on the handheld panel)
const Row = ({ k, v }: { k: string; v: string }) => (
  <PanelSectionRow><Field label={k} focusable={false} bottomSeparator="none"><span style={{ fontSize: "12px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", display: "block", maxWidth: "100%" }}>{v || "—"}</span></Field></PanelSectionRow>
);
// the screen's own name ("X49 V") instead of its connector ("DP-7") where the EDID gives one
const screenName = (s: Status) => s.output.startsWith("eDP") ? "the handheld screen" : [...s.displays, ...(s.handheld_displays ?? [])].find((d) => d.name === s.output)?.model || s.output;
const gpuName = (n?: string) => (n ?? "").replace(/^NVIDIA\s+(GeForce\s+)?/i, "");
// "alsa_output.pci-0000_03_00.1.HiFi__HDMI1__sink" -> "eGPU HDMI 1"; the built-in card -> "Built-in"
const audioName = (sink: string, bdf: string) => {
  if (!sink) return "";
  const port = sink.match(/(HDMI|DP)(\d*)/i);
  const busDev = bdf.replace(/^0000:/, "").replace(/\.\d$/, "").replace(":", "_");
  if (busDev && sink.includes(busDev)) return `eGPU${port ? ` ${port[1].toUpperCase()}${port[2] ? " " + port[2] : ""}` : ""}`;
  if (/bluez/i.test(sink)) return "Bluetooth";
  if (/usb/i.test(sink)) return "USB audio";
  if (/pro-output|analog|speaker/i.test(sink)) return "Built-in";
  return sink.replace(/^alsa_output\.(pci-0000_)?/, "").replace(/\.(pro-output-0|.*__sink)$/, "");
};

function stateLine(s: Status): string {
  if (!s.present) return s.driver_loaded ? "eGPU off the bus (driver still loaded)" : "No eGPU attached";
  if (s.game_mode) return s.on_egpu ? `Attached — Game Mode on ${screenName(s)}` : s.egpu_handheld ? `Attached — Game Mode on ${screenName(s)}, games on the eGPU` : "eGPU present — Game Mode on the handheld screen";
  return "eGPU present (Desktop)";
}

// Beta driver trial: a progress screen that opens by itself whenever Game Mode starts while a trial runs (it restarts
// twice: onto the handheld at the Safe Detach, onto the monitor at the attach), and once more with the result.
let trialOpen = false;
function TrialModal({ closeModal }: { closeModal?: () => void }) {
  const [t, setT] = useState<Trial | null>(null);
  useEffect(() => { let alive = true; const tick = async () => { try { const x = await getTrial(); if (alive) setT(x); } catch { /* backend restarting */ } };
    tick(); const i = setInterval(tick, 1000); return () => { alive = false; clearInterval(i); }; }, []);
  const done = !!t && !t.running;
  const back = !!t && (t.state === "reverting" || t.state === "reverted");
  const close = () => { trialOpen = false; if (done) ackTrial(); closeModal?.(); };
  return (
    <ConfirmModal strTitle={!t ? "NVIDIA driver" : done ? (t.state === "kept" ? `Driver ${t.to} installed` : t.state === "reverted" ? `Back on driver ${t.from}` : "Driver switch failed") : back ? `Returning to driver ${t.from}` : `Installing driver ${t.to}`}
      strDescription={!t ? "…" : done
        ? <div style={{ fontSize: "14px", color: t.state === "kept" ? "#4caf50" : t.state === "failed" ? "#ff6b6b" : "#f0b429" }}>{t.message}</div>
        : <Progress pct={t.progress} title={back ? "Reverting" : "Installing"} step={t.step} started={t.started} expect={back ? "3-5 minutes" : "5-20 minutes"} />}
      bAlertDialog strOKButtonText={done ? "OK" : "Working… (B hides this)"} bOKDisabled={!done} onOK={close} onCancel={close} closeModal={close} />
  );
}
// The connected card does not run on the installed driver (0.7.334): asked by itself once per Game Mode start, and from the
// button in Setup & updates. One press installs the right driver through the same switch, with its automatic return.
const SERIES = "RTX 50, 40, 30, 20 and GTX 16";
const fitDialog = (t: Trial, done?: () => void, run?: (fn: () => Promise<Result>) => void) => {
  const go = async (fn: () => Promise<Result>) => { done?.(); if (run) { run(fn); return; } const r = await fn(); toaster.toast({ title: appName(), body: r.message, duration: 10000 }); };
  const how = `The driver is downloaded from NVIDIA and built on this device (10-20 minutes, about 6 GB free space needed), then the eGPU is attached with it and checked. If it does not come up, driver ${t.installed} comes back by itself. Keep the charger and the eGPU connected.`;
  if (t.fit === "unsupported") showModal(<ConfirmModal strTitle="This card is not supported" strDescription={`The connected NVIDIA card is older than EGPU Buddy's drivers. Supported: ${SERIES}, and GTX 10 (testing). You can unplug the eGPU.`} bAlertDialog strOKButtonText="OK" onOK={() => done?.()} onCancel={() => done?.()} />);
  else if (t.fit === "needs-main") showModal(<ConfirmModal strTitle="This card needs the main driver" strDescription={`The GTX 10 series driver ${t.installed} is installed, and the connected card is newer. It needs driver ${t.main}.\n\n${how}`}
    strOKButtonText={`Install driver ${t.main}`} strCancelButtonText="Later" onOK={() => go(startTrial)} onCancel={() => done?.()} />);
  else showModal(<ConfirmModal strTitle={`Your ${t.card || "GTX 10 card"} needs another driver`} strDescription={`The installed driver ${t.installed} only runs ${SERIES} cards. GTX 10 series cards need NVIDIA's driver ${t.gtx10}. This is new in EGPU Buddy and still being tested.\n\n${how}`}
    strOKButtonText={`Install driver ${t.gtx10}`} strCancelButtonText="Later" onOK={() => go(startGtx10)} onCancel={() => done?.()} />);
};
const fitLine = (t: Trial) => t.fit === "needs-580" ? `Your ${t.card} needs driver ${t.gtx10}` : t.fit === "needs-main" ? `The connected card needs driver ${t.main}` : t.fit === "unsupported" ? "The connected card is not supported" : "";
let fitAsked = "";
const maybeShowTrial = async () => {
  if (trialOpen) return;
  const t = await getTrial();
  const recent = t.started && Date.now() / 1000 - t.started < 7200;
  if (recent && (t.running || (["kept", "reverted", "failed"].includes(t.state) && !t.acked))) { trialOpen = true; showModal(<TrialModal />); return; }
  if (t.fit_offer && fitAsked !== `${t.fit} ${t.card}`) { fitAsked = `${t.fit} ${t.card}`; trialOpen = true; fitDialog(t, () => { trialOpen = false; }); return; }
  // 0.7.300: driver 620 is the main driver. A 610 / 615 machine is asked once per Game Mode start (Later = next time), only on
  // the eGPU's screen with no game running (the backend checks that); any outcome of the switch ends the asking.
  if (t.switch_offer && !switchAsked) {
    switchAsked = true; trialOpen = true;
    showModal(<ConfirmModal strTitle={`Switch to NVIDIA driver ${t.main}?`}
      strDescription={`Driver ${t.main} is now EGPU Buddy's main driver: most testers run it without problems. The eGPU is safely detached, the driver is downloaded from NVIDIA (about 530 MB) and built on this device (10-20 minutes, about 6 GB free space needed), then the eGPU is attached with it and checked. If it does not come up, your current driver ${t.main_update ? t.installed : t.current === "fallback" ? t.fallback : t.old} is put back and attached again by itself, also after a reset or hang. Keep the charger and the eGPU connected. Later: asked again next time; you can also switch any time in Setup & updates.`}
      strOKButtonText="Switch now" strCancelButtonText="Later"
      onOK={async () => { trialOpen = false; const r = await startTrial(); toaster.toast({ title: appName(), body: r.message, duration: 10000 }); }}
      onCancel={() => { trialOpen = false; }} />);
  }
};
let switchAsked = false;   // per plugin load: a new Game Mode session (Steam restart) asks again

// Steam menu fix for Big Art mode (NVIDIA eGPU only, opt-in): asked once per Game Mode start while Big Art is on and the
// fix is off (an attach restarts Game Mode, so a new attach asks again); and when it is on but this Steam started without
// it (after an update or an attach), a Game Mode restart is offered once. The backend decides: NVIDIA route, no game.
let suiAsked = false, suiPendingAsked = false, suiOpen = false;
const maybeOfferSteamUi = async () => {
  if (suiOpen || trialOpen) return;
  const o = await getSteamUi();
  if (o.offer && !suiAsked) {
    suiAsked = true; suiOpen = true;
    showModal(<ConfirmModal strTitle="Fix the Big Art menu on the NVIDIA eGPU?"
      strDescription="Big Art mode is on. On an NVIDIA eGPU, Steam's own interface compositor cannot start, so the main menu slides in over a black bar. EGPU Buddy can supply what it is missing (on the NVIDIA GPU, no Steam file is changed). Game Mode restarts once to apply it. You can switch it off any time in Setup."
      strOKButtonText="Turn on and restart" strCancelButtonText="Not now"
      onOK={async () => { suiOpen = false; const r = await setSteamUi(true); toaster.toast({ title: appName(), body: r.message });
        if (r.ok && r.restart) { const g = await restartGamemode(); toaster.toast({ title: appName(), body: g.message }); } }}
      onCancel={() => { suiOpen = false; }} />);
  } else if (o.pending && !suiPendingAsked) {
    suiPendingAsked = true; suiOpen = true;
    showModal(<ConfirmModal strTitle="Steam menu fix: restart Game Mode?"
      strDescription="The Steam menu fix for Big Art mode is on, but Steam was started without it (after an update or a new attach). Restarting Game Mode applies it."
      strOKButtonText="Restart Game Mode" strCancelButtonText="Later"
      onOK={async () => { suiOpen = false; const g = await restartGamemode(); toaster.toast({ title: appName(), body: g.message }); }}
      onCancel={() => { suiOpen = false; }} />);
  }
};

// Intel MSI Claw / Acer Predator Atlas 8 without ClawDeck: offered once per plugin load (Not now = never again), from
// ClawDeck's official GitHub release through Decky's own installer with GitHub's checksum. The backend decides (Intel only).
// Acer Predator Atlas 8 on SteamOS / CachyOS without InputPlumber Atlas 8 support: Bazzite's stopgap controller
// config, asked once (either answer is final). The backend decides (Atlas 8, not Bazzite, no native config).
const getAtlas8FixOffer = callable<[], { offer?: boolean }>("get_atlas8_fix_offer");
const setAtlas8Fix = callable<[boolean], Result>("set_atlas8_fix");
let atlasAsked = false;
const maybeOfferAtlas8Fix = async () => {
  if (atlasAsked || suiOpen || trialOpen) return;
  atlasAsked = true;
  if (!(await getAtlas8FixOffer()).offer) return;
  showModal(<ConfirmModal strTitle="Fix the Atlas 8 controller?"
    strDescription="This system's InputPlumber does not support the Acer Predator Atlas 8 controller yet. EGPU Buddy can add the controller setup Bazzite uses: hold the left Task button for the Steam menu and hold the right Predator button for Quick Access. The controller no longer freezes after you press Guide, M1, M2 or the trigger-lock switches; that part is already on. When an InputPlumber update adds support for the Atlas 8, EGPU Buddy removes its copy and the update takes over. The controller restarts for a second."
    strOKButtonText="Turn on" strCancelButtonText="Not now"
    onOK={async () => { const r = await setAtlas8Fix(true).catch(() => ({ ok: false } as Result)); toaster.toast({ title: appName(), body: r.ok ? "Atlas 8 controller fix on." : "Could not turn on the Atlas 8 controller fix." }); }}
    onCancel={() => { setAtlas8Fix(false).catch(() => {}); }} />);
};

// Startup settings (kernel parameters) on AMD / Intel installs: written only when the user agrees (GitHub #19). The backend
// lists them (egpu-kernel-cmdline --choices); NVIDIA installs get an empty list and never see this.
const setKernelChoices = callable<[Record<string, boolean>], Result>("set_kernel_choices");
const KERNEL_TEXT: Record<string, [string, string]> = {
  "pci": ["Reserve memory space for the eGPU", "Without it the eGPU may not start, or run slower."],
  "noaer": ["Ignore small connection errors", "Stops minor errors from resetting the connection. Needs the memory space setting."],
  "pcie_aspm=off": ["Keep the graphics card link awake", "Prevents dropouts. Can use slightly more battery."],
  "thunderbolt.clx=0": ["Keep the USB4 connection awake", "Prevents dropouts. Can use slightly more battery."],
  "thunderbolt.host_reset=0": ["Keep the USB4 connection at startup", "Helps the eGPU start when it is connected at power-on."],
  "iommu=pt": ["Direct memory access", "Can be faster. Easy Anti-Cheat's system check can fail with it."],
  "pcie_ports=native": ["Let Linux handle plugging and unplugging", "Without it, unplugging the eGPU may not be noticed."],
  "xe.max_vfs=0": ["Intel Arc startup fix", "Without it an Intel Arc eGPU may not start."],
};
const KERNEL_BLOCKED: Record<string, string> = {   // why iommu=pt cannot be switched on (egpu-kernel-cmdline, dma_blocker)
  "amd_iommu=off": "Not needed: this system has memory translation turned off.",
  "iommu.passthrough=0": "Not available: your own setting asks for the opposite, often for anti-cheat.",
};
const KernelModal = ({ choices, ok, then, closeModal }: { choices: KernelChoice[]; ok: string; then?: () => void; closeModal?: () => void }) => {
  const asking = choices.some((c) => c.state === "ask");
  const rows = choices.filter((c) => c.state !== "blocked" && (!asking || c.state === "ask"));
  const blocked = choices.filter((c) => c.state === "blocked");
  const [on, setOn] = useState<Record<string, boolean>>(Object.fromEntries(rows.map((c) => [c.id, c.state !== "no"])));
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const save = async (v: Record<string, boolean>) => {
    setBusy(true); setErr("");
    const r = await setKernelChoices(v).catch((e) => ({ ok: false, message: `${e}` } as Result));
    setBusy(false);
    if (!r.ok) { setErr(r.message || "Could not save."); return; }
    toaster.toast({ title: appName(), body: r.message }); closeModal?.(); then?.();
  };
  const off = rows.filter((c) => !on[c.id]).length;
  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <div style={{ fontSize: "20px", fontWeight: 700, marginBottom: "6px" }}>{asking ? `EGPU Buddy wants to change ${rows.length} startup setting${rows.length > 1 ? "s" : ""}` : "Startup settings"}</div>
      <div style={{ fontSize: "13px", opacity: 0.8, marginBottom: "8px" }}>They keep the eGPU connection stable. Turn off any you do not want. Your choice is remembered for later updates and takes effect after a restart.</div>
      {rows.map((c) => <ToggleField key={c.id} label={`${(KERNEL_TEXT[c.id] ?? [c.id])[0]}`} description={`${KERNEL_TEXT[c.id]?.[1] ?? ""} (${c.id === "pci" ? "pci=realloc=on,\u2026" : c.id === "noaer" ? "pci=\u2026,noaer" : c.id})`}
        checked={on[c.id]} disabled={busy} onChange={(v) => setOn({ ...on, [c.id]: v })} />)}
      {blocked.map((c) => <ToggleField key={c.id} label={(KERNEL_TEXT[c.id] ?? [c.id])[0]} description={`${KERNEL_BLOCKED[c.by ?? ""] ?? "Not available on this system."} (${c.by})`} checked={false} disabled />)}
      {off > 0 && <div style={{ fontSize: "13px", color: "#ffc82c", margin: "8px 0" }}>{off} turned off. Without {off > 1 ? "them" : "it"} the eGPU can drop out, freeze the system or fail to start. You can change this later in Setup &amp; updates.</div>}
      {err && <div style={{ fontSize: "13px", color: "#ff6b6b", margin: "8px 0" }}>{err}</div>}
      <Focusable style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
        <DialogButton disabled={busy} onClick={() => save(on)}>{busy ? "Saving\u2026" : ok}</DialogButton>
        {asking && <DialogButton disabled={busy} onClick={() => save(Object.fromEntries(rows.map((c) => [c.id, false])))}>Keep all of mine</DialogButton>}
        <DialogButton disabled={busy} onClick={closeModal}>Cancel</DialogButton>
      </Focusable>
    </ModalRoot>
  );
};
const getKernelAsk = callable<[], KernelChoice[]>("get_kernel_ask");
const maybeAskKernel = async () => {   // after an update that ran by itself (or from the desktop app)
  if (suiOpen || trialOpen) return;
  const choices = await getKernelAsk();
  if (choices.length) showModal(<KernelModal choices={choices} ok="Apply" />);
};

const getClawdeckOffer = callable<[], { device?: string; version?: string; url?: string; hash?: string }>("get_clawdeck_offer");
const dismissClawdeckOffer = callable<[], Result>("dismiss_clawdeck_offer");
let clawAsked = false;
const maybeOfferClawdeck = async () => {
  if (clawAsked || suiOpen || trialOpen) return;
  clawAsked = true;
  const o = await getClawdeckOffer();
  const be = (window as any).DeckyBackend;
  if (!o.url || !be?.call) return;
  showModal(<ConfirmModal strTitle={`Install ClawDeck for the ${o.device}?`}
    strDescription={`ClawDeck (by IHulkSmashI) adds what Linux lacks on this handheld: power profiles and TDP, fans, the VRR range, the extra buttons and XeSS on Intel's XMX cores. It works alongside EGPU Buddy: while a game runs on the eGPU, EGPU Buddy keeps ClawDeck's Intel graphics driver out of that game. Version ${o.version} is downloaded from ClawDeck's official GitHub page and checked; Decky asks you to confirm.`}
    strOKButtonText="Install from GitHub" strCancelButtonText="Not now"
    onOK={async () => { try { await be.call("utilities/install_plugin", o.url, "ClawDeck", o.version, o.hash, 0); } catch { toaster.toast({ title: appName(), body: "Could not start the ClawDeck install." }); } }}
    onCancel={() => { dismissClawdeckOffer().catch(() => {}); }} />);
};

// ROG Ally / XG Mobile: the page (main, details, setup, NVIDIA settings) is kept for the plugin's lifetime, so a re-render
// of the panel does not drop the user back on the main page. Set from the status (ally_xgm); elsewhere it always opens on main.
// Setup > Games (every option OFF by default): each GPU keeps its own shaders / game settings, shader list, own QAM tab
type GpuKeep = { available: boolean; shader_keep: boolean; game_presets_on: boolean; qam_tab: boolean; qam_tab_egpu_only: boolean; mode: string; start: string;
  presets: { appid: string; name: string; path: string }[] };
type ShaderRow = { appid: string; name: string; shared: number; amd: number; nvidia: number };
const getGpuKeep = callable<[], GpuKeep>("get_gpu_keep");
const setGpuKeep = callable<[string, boolean], Result>("set_gpu_keep");
const getShaders = callable<[], { games: ShaderRow[]; game_running: boolean }>("get_shaders");
const deleteShaders = callable<[string, string], Result>("delete_shaders");
const addPreset = callable<[string], Result>("add_preset");
const removePreset = callable<[string, string], Result>("remove_preset");
const mb = (b: number) => b >= 1 << 30 ? `${(b / (1 << 30)).toFixed(1)} GB` : `${Math.round(b / (1 << 20))} MB`;
// EGPU Buddy's own Quick Access tab, the way Decky adds its own (Decky's internal tabs hook, as DeckyHub does). Decky
// renamed or without it: nothing happens and the plugin stays in Decky's list as always.
const QAM_TAB_ID = 0x45474255;   // "EGBU": clear of Steam's tabs and Decky's 999
function QamPanel() {
  return (<><div className={staticClasses.Title} style={{ position: "sticky", top: 0, paddingRight: 16 }}>{appName()}</div>
    <Focusable style={{ paddingTop: 16 }}><Content /></Focusable></>);
}
// Decky's tabs hook appends its whole tab list to Steam's tab array whenever the number of Decky tabs there differs from
// its list, without taking the old ones out, and Steam keeps that array between redraws: every show / hide of our tab
// (the toggle, "only while an eGPU is attached", a plugin update) stacked another copy of Decky's tab and ours in the
// sidebar (Czeladnik, 0.7.315: a column of plug and GPU icons). Wrapped once per hook instance, only where our tab is used:
// when the counts differ, the old Decky entries are taken out first, so Decky adds one set.
const fixTabsRender = (h: any) => {
  if (!h || h.__egpuDedup || typeof h.render !== "function") return;
  const orig = h.render;
  h.render = function (existing: any[], visible: boolean) {
    try {
      if (Array.isArray(existing) && Array.isArray(this.tabs)
          && existing.filter((t) => t?.decky).length !== this.tabs.length) {
        for (let i = existing.length - 1; i >= 0; i--) if (existing[i]?.decky) existing.splice(i, 1);
      }
    } catch { /* leave Decky's own behaviour */ }
    return orig.call(this, existing, visible);
  };
  h.__egpuDedup = true;
};
const qamTab = (on: boolean) => { const h = (window as any).__TABS_HOOK_INSTANCE;
  if (typeof h?.add !== "function" || typeof h?.removeById !== "function") return;
  fixTabsRender(h);
  h.removeById(QAM_TAB_ID); if (on) h.add({ id: QAM_TAB_ID, title: null, content: <QamPanel />, icon: <BsGpuCard /> }); };
// the tab's options (read at load and on each change) and, with "only with an eGPU", the bus check every 5 s
const tabPref = { on: false, egpuOnly: false, shown: false };
const tabSync = async () => { const want = tabPref.on && (!tabPref.egpuOnly || (await getKeepAwake()).egpu);
  if (want !== tabPref.shown) { tabPref.shown = want; qamTab(want); } };
const tabPrefs = (g: GpuKeep) => { tabPref.on = !!g.qam_tab; tabPref.egpuOnly = !!g.qam_tab_egpu_only;
  if (tabPref.on) fixTabsRender((window as any).__TABS_HOOK_INSTANCE);   // copies left by earlier versions go at the next redraw
  return tabSync(); };
const keepPage: { on: boolean; tab: "main" | "details" | "setup" | "nvidia" | "amd" | "tv" | "shaders" | "presets" } = { on: false, tab: "main" };
// ROG Ally / XG Mobile: opening an NVIDIA settings dropdown remounts the menu there, which dropped the picked value before
// Apply (SilverplayerX, 0.7.226: "nothing can be changed"). Kept here like the page, on that machine only.
const keepNv: { v: Record<string, string | number> | null } = { v: null };
// Everything both looks share: the live state, the actions and the longer blocks. Classic (the one long side panel) passes
// nothing and loads what its tab shows; the new look (panel + full pages) names what it shows in `need`, is always
// "visible" on a full page, and never greys out the control the controller is on while a change is applied.
// the new look builds one page at a time: each starts with the values read last, then reads them again
const kept: Record<string, unknown> = {};
function useKept<T>(key: string, on: boolean) {
  const [v, set] = useState<T | null>(on ? (kept[key] as T) ?? null : null);
  return [v, (x: T | null) => { if (on) kept[key] = x; set(x); }] as const;
}
type Need = "live" | "gfx" | "awake" | "details" | "gk" | "shaders" | "mm" | "vram" | "lab" | "drv" | "card";
function useBuddy(modern?: { need: Need[]; full: boolean }) {
  const qaVisible = useQuickAccessVisible(), visible = modern?.full || qaVisible;
  const needs = modern?.need.join(" ") ?? "";
  const wants = (n: Need) => visible && !!modern?.need.includes(n);
  const [tab, setTab_] = useState<"main" | "details" | "setup" | "nvidia" | "amd" | "tv" | "shaders" | "presets">(keepPage.on ? keepPage.tab : "main");
  const setTab = (t: "main" | "details" | "setup" | "nvidia" | "amd" | "tv" | "shaders" | "presets") => { ui(`page ${keepPage.tab} -> ${t}`); keepPage.tab = t; setTab_(t); };
  useEffect(() => { ui(`menu mounted on page ${keepPage.on ? keepPage.tab : "main"} (kept: ${keepPage.on})`); return () => ui(`menu unmounted (page ${keepPage.tab})`); }, []);
  useEffect(() => { ui(`panel ${visible ? "open" : "closed"} (page ${keepPage.tab})`); }, [visible]);
  const [nv, setNv] = useKept<NvSettings | null>("nv", !!modern);
  const [nvEdit, setNvEdit_] = useState<Record<string, string | number> | null>(keepPage.on ? keepNv.v : null);
  const setNvEdit = (v: Record<string, string | number> | null) => { if (keepPage.on) keepNv.v = v; setNvEdit_(v); };
  const [live, setLive_] = useKept<LiveSettings | null>("live", !!modern);
  const [amd, setAmdS] = useKept<AmdSettings | null>("amd", !!modern);
  const [amdEdit, setAmdEdit] = useState<Record<string, string | number> | null>(null);
  const [ags, setAgs] = useKept<GameNv | null>("ags", !!modern);
  const [pr, setPr] = useState<ProtonStatus | null>(null);
  const [gs, setGs] = useKept<GameNv | null>("gs", !!modern);
  const [logOpen, setLogOpen] = useState<"" | "setup" | "trial">("");   // logs stay folded away unless asked for
  const [su, setSu] = useKept<Setup | null>("su", !!modern);
  const [up, setUp] = useKept<Upd | null>("up", !!modern);
  const [tv, setTv] = useKept<{ enabled: boolean; paired: string[] } | null>("tv", !!modern);
  const [trm, setTrm] = useKept<TvRemote | null>("trm", !!modern);
  const [vram, setVram] = useKept<VramPatch | null>("vram", !!modern);
  const [cecAdv, setCecAdv] = useState(false);
  const [lab, setLab] = useKept<NvLab | null>("lab", !!modern);   // NVIDIA settings > Advanced Tinkering, loaded when opened
  const [drv, setDrv] = useKept<DrvLab | null>("drv", !!modern);   // Driver Lab: versions + last check, loaded when opened
  const [drvPick, setDrvPick] = useState("");
  const [perGame, setPerGame] = useState(false);   // the per-game picker is shown only when asked for
  const [labScope, setLabScope] = useState("");   // "" = all games, else a Steam appid (per-game experiments)
  const loadDrv = async () => { const v = await nvLabCmd(["driver", "versions"]), st = await nvLabCmd(["driver", "status"]); setDrv({ ...(v.data ?? {}), ...(st.data ?? {}) }); };
  const [vers, setVers] = useState<{ installed: string; versions: string[] } | null>(null);   // "Install another version"
  const [pickVer, setPickVer] = useState("");   // "CEC advanced" folded by default
  const [tpad, setTpad] = useKept<{ enabled: boolean; active: boolean; speed?: number; invert?: boolean; three?: boolean; keep_screen?: boolean } | null>("tpad", !!modern);
  const [ad, setAd] = useKept<Addons | null>("ad", !!modern);
  const [mm, setMm] = useKept<ModManiac | null>("mm", !!modern);
  useEffect(() => { if (wants("mm") || (visible && tab === "setup")) getModManiac().then(setMm).catch(() => setMm(null)); }, [visible, tab, needs]);
  const [usb4, setUsb4] = useState<{ name?: string; per_lane?: number; lanes?: number; total?: number; slow?: boolean }>({});
  const [report, setReport] = useState<{ code: string; file: string; url: string } | null>(null);
  const [share, setShare] = useState<{ ok: boolean; url?: string; minutes?: number; message?: string } | null>(null);
  const [gr, setGr] = useKept<{ enabled: boolean } | null>("gr", !!modern);
  const [sui, setSui] = useKept<SteamUi | null>("sui", !!modern);
  const [lpad, setLpad] = useKept<{ available: boolean; enabled: boolean } | null>("lpad", !!modern);
  const [gk, setGk] = useKept<GpuKeep | null>("gk", !!modern);
  const [shaders, setShaders] = useKept<{ games: ShaderRow[]; game_running: boolean } | null>("shaders", !!modern);
  useEffect(() => { if (wants("gk") || (visible && ["setup", "shaders", "presets"].includes(tab))) getGpuKeep().then(setGk).catch(() => setGk(null)); }, [visible, tab, needs]);
  useEffect(() => { if (wants("shaders") || (visible && tab === "shaders")) getShaders().then(setShaders).catch(() => setShaders(null)); }, [visible, tab, needs]);
  const [awake, setAwake] = useKept<{ enabled: boolean; active: boolean; egpu: boolean; prev: number[] } | null>("awake", !!modern);
  useEffect(() => { if (wants("awake") || (visible && tab === "setup")) getKeepAwake().then(setAwake).catch(() => setAwake(null)); }, [visible, tab, needs]);
  useEffect(() => { if (wants("vram") || (visible && tab === "setup")) getVramPatch().then(setVram).catch(() => setVram(null)); }, [visible, tab, needs]);
  const [tr, setTr] = useKept<Trial | null>("tr", !!modern);
  const staleChecked = useRef(false);
  const [s, setS] = useKept<Status | null>("s", !!modern);
  const [scr, setScr] = useKept<Screen[] | null>("scr", !!modern);
  const [msg, setMsg] = useState("");
  const [busyNow, setBusy] = useState(false);
  const busy = busyNow && !modern;
  const [pl, setPl] = useState<number | null>(null);
  const [off, setOff] = useState(0);
  const [clk, setClk] = useState<number | null>(null);
  const [pt, setPt] = useState<number | null>(null);   // ASUS XG Mobile power target (W)
  const [xoff, setXoff] = useState<[number, number] | null>(null);
  const [intro, setIntro] = useState<{ src: string; fading: boolean } | null>(null);   // XG Mobile intro, once
  const introAsked = useRef(false);   // ASUS XG Mobile core / memory clock offsets (MHz)   // laptop-class GPUs: a GPU clock limit is their power control

  const refresh = async () => { try { const st = await getStatus(); keepPage.on = !!st?.ally_xgm; setS(st); setSu(await getSetup()); const u = await getUpdate(); setUp(u); setTv(await getTvControl()); setTrm(await getTvRemote()); setTpad(await getTouchpad()); setLpad(await getLegionPad().catch(() => null)); const a = await getAddons(); setAd(a); setUsb4(a.usb4 ? await getUsb4() : {}); setGr(await getGameRes()); setTr(await getTrial()); setSui(await getSteamUi());
    // the hourly check only counts awake time: after a night of sleep the status is stale, so re-check on open (wall clock)
    if (!staleChecked.current && (!u.checked || Date.now() / 1000 - u.checked > 600)) { staleChecked.current = true; checkUpdate(false); }
  } catch (e) { setMsg(`status error: ${e}`); } };
  // the install's brand, for what the new look loads: live picture settings and NVIDIA settings on NVIDIA installs only, as in
  // the classic look; the AMD card and Adrenaline settings on AMD / Intel installs
  const vend = !modern || !su?.installed_version ? "" : su.installed_vendor === "amd" ? "amd" : "nvidia";
  useEffect(() => { if (wants("lab") && vend === "nvidia") getNvLab().then(setLab).catch(() => setLab(null)); if (wants("drv")) loadDrv().catch(() => setDrv(null)); }, [visible, needs, vend]);
  // NVIDIA settings: read when Setup or the page opens (they also scan the Steam library for games' own dxvk.conf)
  useEffect(() => { if ((wants("gfx") && vend === "nvidia") || (visible && (tab === "setup" || tab === "nvidia"))) getNvidia().then((n) => { setNv(n); if (tab === "setup") setNvEdit(null); }).catch(() => setNv(null)); }, [visible, tab, needs, vend]);
  // Adrenaline Settings (AMD / Intel install): read when Setup opens, and every 3 s on the page (the card's live readouts)
  useEffect(() => { const page = (wants("gfx") || wants("card")) && vend === "amd"; if (!visible || (tab !== "setup" && tab !== "amd" && !page)) return; const f = () => getAmd().then(setAmdS).catch(() => setAmdS(null)); f();
    if (tab !== "amd" && !page) return; const g = () => getAmdGame().then(setAgs).catch(() => setAgs(null)); g();
    const t = setInterval(() => { f(); g(); }, 3000); return () => clearInterval(t); }, [visible, tab, needs, vend]);
  useEffect(() => { if (wants("gfx") || (visible && tab === "amd")) getProton().then(setPr).catch(() => setPr(null)); }, [visible, tab, needs]);
  useEffect(() => { if (((wants("live") && vend === "nvidia") || (visible && tab === "nvidia")) && s?.game_mode) getLive().then(setLive_).catch(() => setLive_(null)); }, [visible, tab, needs, vend, s?.game_mode]);
  useEffect(() => { if (visible && tab === "nvidia") getProton().then(setPr).catch(() => setPr(null)); }, [visible, tab, needs]);
  // the live status follows the game while the page is open (every 3 s; read-only)
  useEffect(() => { if (!(wants("gfx") && vend === "nvidia") && (!visible || tab !== "nvidia")) return; const f = () => getNvGame().then(setGs).catch(() => setGs(null)); f(); const t = setInterval(f, 3000); return () => clearInterval(t); }, [visible, tab, needs, vend]);
  // DDC/CI reads are slow-ish and some screens dislike polling: read once when details open
  useEffect(() => { if (wants("details") || (visible && tab === "details")) getScreens().then(setScr).catch(() => setScr(null)); }, [visible, tab, needs]);
  useEffect(() => { if (!visible) return; refresh(); const t = setInterval(refresh, su?.busy ? 1000 : 3000); return () => clearInterval(t); }, [visible, su?.busy]);

  // Bazzite: with OpenGamepadUI running, Steam's running-app entry can be OpenGamepadUI itself; there the backend's check decides
  const gameUp = !!(s?.game_running || (!s?.ogui && Router.MainRunningApp));
  // ROG Ally / XG Mobile (s.ally_xgm, the CLAUDE.md gate): a setting's control stays enabled while it is applied. Disabling the
  // control the controller is on moves Steam's focus to the top of the panel, so after every change the user had to scroll
  // back (SilverplayerX, 0.7.221). A second press while one runs is ignored instead. Everywhere else: as before.
  const keepFocus = !!s?.ally_xgm || !!modern;
  const lock = busy && !keepFocus;
  const running = useRef(false);
  const run = async (fn: () => Promise<Result>) => { if (keepFocus && running.current) { ui("change ignored: one is still running"); return; } running.current = true;
    const t0 = Date.now(); ui(`change started (page ${keepPage.tab})`);
    setBusy(true); try { const r = await fn(); setMsg(r.message); if (modern && !r.ok && r.message) toaster.toast({ title: appName(), body: r.message }); ui(`change done in ${Date.now() - t0} ms: ${r.ok ? "ok" : "failed"} ${String(r.message ?? "").slice(0, 120)}`); } catch (e) { setMsg(`${e}`); ui(`change error: ${e}`); } finally { running.current = false; setBusy(false); refresh(); } };
  // the small settings button in a screen's corner: resolution, refresh rate, preferred screen
  const gear = (conn: string, label: string, pos: Record<string, string> = {}) => (
    <DialogButton style={{ ...pos, width: "32px", minWidth: "32px", height: "32px", padding: 0, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}
      disabled={busy} onClick={() => showModal(<ScreenSettingsModal conn={conn} label={label} game={gameUp} apply={run} />)}><FaCog /></DialogButton>);

  const nvb = s?.track === "nv-gpu-buddy" || su?.track === "nv-gpu-buddy";
  APP_NAME.v = nvb ? "NV GPU Buddy" : "EGPU Buddy";
  const tel = s?.telemetry ?? {};
  // the card's own range, never a number of ours; not read yet = no slider
  const plMin = Math.ceil(Number(tel["power.min_limit"] ?? NaN)), plMax = Math.floor(Number(tel["power.max_limit"] ?? NaN));
  const plStep = (plMax - plMin) % 5 ? 1 : 5;   // the card's highest value stays reachable
  const plNow = pl ?? Math.round(Number(tel["power.limit"] ?? plMax));
  // laptop-class GPUs (ASUS XG Mobile) report the limits as [N/A]: the dock firmware owns the power, nvidia-smi -pl cannot set it
  const plOk = [plMin, plMax, plNow].every(Number.isFinite) && plMax > plMin;
  // ASUS XG Mobile: the cap the GPU really runs at (enforced.power.limit, queried only for it) where power.limit is [N/A]
  const xg = !!s?.dock?.includes("XG Mobile");
  const xgCap = xg && !Number.isFinite(Number(tel["power.limit"])) && Number.isFinite(Number(tel["enforced.power.limit"])) ? Math.round(Number(tel["enforced.power.limit"])) : null;
  // laptop-class GPUs: the clock limit spans 600 MHz to the GPU's own maximum (clocks.max.graphics)
  const clkMax = Math.round(Number(tel["clocks.max.graphics"]) || 0), clkMin = Math.min(600, clkMax);
  // ASUS XG Mobile: power target 40 W to its cap (at the cap = no target), fan mode and lights through egpu-xgm
  const xgTop = Math.round(Number(tel["enforced.power.limit"])) || 115;
  const xgLive = s?.xgm?.live ?? {};
  const ptNow = pt ?? (s?.xgm?.power_target || xgTop);
  const xoffNow: [number, number] = xoff ?? [s?.xgm?.offset?.[0] ?? 0, s?.xgm?.offset?.[1] ?? 0];
  const lightOn = s?.xgm?.light !== false;
  // the XG Mobile intro: the first time the plugin shows the XG Mobile controls, once. Marked shown only when it has played
  // to the end or was tapped away, so closing the panel early shows it again next time
  const introTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endIntro = () => { if (introTimer.current) clearTimeout(introTimer.current); introTimer.current = null
    setIntro((i) => i && { ...i, fading: true }); xgmIntroDone().catch(() => {})
    setTimeout(() => setIntro(null), 600); };
  useEffect(() => {
    if (!visible) {   // the panel closed before the intro ended: not counted, it plays again the next time
      if (introTimer.current) { clearTimeout(introTimer.current); introTimer.current = null; introAsked.current = false
        setIntro(null); }
      return;
    }
    if (introAsked.current || !s?.present || !s.driver_loaded || !s.dock?.includes("XG Mobile") || !s.xgm || s.xgm.intro_seen_plugin) return;
    introAsked.current = true;
    // a distinct URL per play (a media type parameter): Chromium shares one animation timeline per image URL, so a
    // repeat after the panel was closed would start mid-way. Plain data: URLs, like the plugin's other pictures
    xgmIntro().then((d) => {
      if (d) { setIntro({ src: d.replace("data:image/webp;", `data:image/webp;play=${Date.now()};`), fading: false }); introTimer.current = setTimeout(endIntro, 7100); } }).catch(() => {});
  }, [s, visible]);
  const lightFx = (fx?: string, rgb?: string, speed?: string) => run(() => xgmSet("light-effect", `${fx || s?.xgm?.effect || "static"}:${rgb || s?.xgm?.color || "ff0000"}:${speed || s?.xgm?.speed || "normal"}`));
  const clkNow = clk ?? (Math.round(Number(tel["clock_limit"])) || clkMax);   // the applied limit (kept by the helper), else none
  const controlsOk = !!(s?.present && s?.driver_loaded && (s?.on_egpu || nvb));
  // "mounted" for uninstall purposes: the driver is loaded, so /usr cannot be written and the
  // extension cannot be unmerged. Detaching is what clears it.
  const egpuMounted = !!(s?.driver_loaded);
  const tvWakes = !!tv?.enabled && !!tv?.paired.length;   // TV control can switch a TV that is off on
  const askUninstall = () => showModal(<ConfirmModal strTitle={`Uninstall ${appName()}?`} bDestructiveWarning strOKButtonText="Uninstall"
    strDescription={nvb ? "The system integration is removed and the machine goes back to how it was. The NVIDIA driver the machine had before NV GPU Buddy comes back (on SteamOS: none, it has no NVIDIA driver of its own)."
      : (egpuMounted ? "The eGPU is safely detached first: Game Mode moves to the handheld screen for a few seconds. " : "") + "Then the system integration is removed and the machine goes back to how it was."}
    onOK={() => run(uninstallSystem)} />);
  const WHAT = nvb ? "Installs NVIDIA settings and their game loader, power and clock controls, the Big Art menu fix, the desktop app, and EGPU Buddy's patched NVIDIA driver with its userspace pinned to it. No eGPU parts. Backups are kept." : "Installs the hot-plug scripts, the Game Mode session, the GBM gamescope, the boot policy, the desktop app, the patched hot-unplug driver with the NVIDIA userspace pinned to it, and the kernel parameters. Backups are kept.";
  // Before installing: other eGPU tools that change the same settings (primary GPU, Game Mode session, boot GPU) conflict
  // with EGPU Buddy. Offer to remove them with their own uninstaller; installing alongside them stays possible.
  const withConflictCheck = (next: () => void) => {
    getConflicts().then((cs) => {
      if (!cs?.length) { next(); return; }
      const rm = cs.filter((c) => c.removable);   // a driver built into the system image cannot be removed from here
      const text = cs.map((c) => `${c.name}${c.url ? ` (${c.url})` : ""}: ${c.why}. Found: ${c.evidence.slice(0, 3).join(", ")}`).join("\n\n");
      showModal(<ConfirmModal strTitle={cs.length > 1 ? "Conflicts found" : `${cs[0].name} found`} bDestructiveWarning
        strDescription={text + "\n\nRunning EGPU Buddy alongside leads to black screens, a GPU that does not switch, or a driver without the eGPU fixes."
          + (rm.length ? ` Uninstall ${rm.map((c) => c.name).join(" and ")} now (with ${rm.length > 1 ? "their" : "its"} own uninstaller), then install EGPU Buddy? A reboot is recommended afterwards.` : "")}
        strOKButtonText={rm.length ? "Uninstall, then continue" : "Continue anyway"} strMiddleButtonText={rm.length ? "Keep and continue" : undefined} strCancelButtonText="Cancel"
        onOK={() => rm.length ? run(async () => { const r = await removeConflicts(rm.map((c) => c.id)); next(); return r; }) : next()}
        onMiddleButton={rm.length ? next : undefined} />);
    }).catch(next);
  };
  // AMD / Intel: startup settings nobody has agreed to yet are asked about first
  const withKernelAsk = (next: () => void) => su?.kernel_choices?.some((c) => c.state === "ask")
    ? showModal(<KernelModal choices={su.kernel_choices} ok="Update" then={next} />) : next();
  const confirmInstall = (title: string, go: () => Promise<Result>, detachGo?: () => Promise<Result>) =>
    withKernelAsk(() => withConflictCheck(() => confirmInstallNow(title, go, detachGo)));
  const confirmInstallNow = (title: string, go: () => Promise<Result>, detachGo?: () => Promise<Result>) => {
    const needAccept = !!(su?.untested && !su.accepted_untested);
    if (detachGo && up?.needs_detach && !needAccept) {   // SteamOS with the eGPU in use: the update cannot be written until it is detached
      showModal(<ConfirmModal strTitle={`${title}: the eGPU is in use`} strOKButtonText="Detach and update" bDestructiveWarning
        strDescription={"The eGPU is detached first: Game Mode moves to the handheld screen and the monitor loses signal. Leave the cable plugged in. Then the update installs" + (su?.slow_build ? " (a driver rebuild can take 10-20 minutes; keep the charger connected)" : "") + ". When it is done the eGPU is attached again by itself and Game Mode returns to its screen. A notification tells you each step."}
        onOK={() => run(detachGo)} />);
      return;
    }
    const time = ` Expected time: ${su?.expect ?? "several minutes"}.` + (su?.slow_build ? " The driver is built on /home; the system partition is not touched. Keep the charger connected and the eGPU unplugged." : "") + " You can close the menu meanwhile; a notification appears when it is done.";
    const disclaimer = needAccept ? `NOT TESTED ON THIS HARDWARE: ${su!.untested!.split("\n").join("; ")}. This project was verified on Legion Go 1 and 2 and the ROG Xbox Ally X, with RTX 30 / 50 and RX 6800 XT / RX 9070 XT eGPUs, on CachyOS, SteamOS and Bazzite (TESTED.md). Here it may not work, may leave the screen dark, or may need a reboot to recover. You install and test it at your own risk.\n\n` : "";
    showModal(<ConfirmModal strTitle={needAccept ? `${title} (untested hardware)` : title} strDescription={disclaimer + WHAT + (su?.cmdline_missing && !su.cmdline_pending ? ` Startup settings it adds: ${su.cmdline_missing.trim().split(/\s+/).join(", ")}.` : "") + time} strOKButtonText={needAccept ? "I accept the risk" : "Continue"}
      onOK={() => run(async () => { if (needAccept) await acceptUntested(); return go(); })} />);
  };
  // setup state comes from the SYSTEM, not from the last run: it is the same after closing the menu, a Decky restart or a reboot
  const driverMissing = !!(su?.slow_build && su.installed_version && su.helpers_present && su.driver_ready === false && !su.driver_building);
  const behind = !!(su?.installed_version && vt(su.installed_version) < vt(su.payload_version));
  const needsInstall = !!(su && !su.unsupported && (!su.helpers_present || !su.installed_version || behind || (!!su.cmdline_missing && !su.cmdline_pending) || driverMissing));
  // offered whenever a newer release exists and setup is complete, including half way through an earlier update (plugin
  // newer than its system files): hiding it there left users with no way forward
  const updateReady = !!(up?.available && vt(up.available) > vt(PLUGIN_VERSION) && (!needsInstall || (behind && !!su?.helpers_present)));
  // First install: which eGPU decides whether the NVIDIA driver is built. A connected eGPU answers it; otherwise ask.
  // Later installs and updates keep the choice made (install.sh remembers it).
  const installFor = (v: "nvidia" | "amd") => confirmInstall(v === "amd" ? "Install for an AMD / Intel eGPU" : "Install for an NVIDIA eGPU", () => installSystem(false, v));
  const installClick = () => {
    if (su?.installed_version) { confirmInstall("Update the system files", () => installSystem(false), () => updateDetached("")); return; }
    // NV GPU Buddy (experimental): only on a machine egpu-detect sees as a desktop / laptop with a BUILT-IN NVIDIA card, or a
    // desktop with no card yet - never a handheld. Two confirmations; the default way out is the normal eGPU install.
    const m = su?.machine ?? "";
    if (/^(nv-desktop|nv-laptop|pc-no-nv)/.test(m)) {
      const card = m === "pc-no-nv";
      const what = m.startsWith("nv-laptop") ? "a laptop with a built-in NVIDIA card" : card ? "a desktop PC with no NVIDIA card yet" : "a desktop PC with a built-in NVIDIA card";
      showModal(<ConfirmModal strTitle={`This looks like ${what}`}
        strDescription={`EGPU Buddy has an experimental mode for it, NV GPU Buddy: NVIDIA settings, power and clocks, the Big Art menu fix, screens and keep awake, with no eGPU features. It installs EGPU Buddy's patched NVIDIA driver in place of the system's.${card ? " The driver is installed now, so the card works from its first boot: shut down, fit it, start up." : ""} Not tested on desktop PCs or laptops yet.`}
        strOKButtonText="NV GPU Buddy (experimental)" strMiddleButtonText="Normal eGPU install" strCancelButtonText="Cancel"
        onMiddleButton={() => installFor("nvidia")}
        onOK={() => setTimeout(() => showModal(<ConfirmModal strTitle="Confirm: not a handheld" bDestructiveWarning
          strDescription="NV GPU Buddy is for desktop PCs and laptops. A handheld with an eGPU needs the normal eGPU install. Is this a desktop PC or a laptop?"
          strOKButtonText="Yes, install NV GPU Buddy" strCancelButtonText="No"
          onOK={() => confirmInstall("Install NV GPU Buddy", () => installSystem(false, card ? "nv-gpu-buddy-card" : "nv-gpu-buddy"))} />), 300)} />);
      return;
    }
    // first install: always ask (an eGPU that happens to be plugged in is only mentioned, never decides on its own)
    const bus = su?.egpu_on_bus;
    const seen = bus === "nvidia" ? " An NVIDIA eGPU is connected right now." : (bus === "amd" || bus === "intel") ? ` An ${bus === "amd" ? "AMD" : "Intel"} eGPU is connected right now.` : "";
    showModal(<ConfirmModal strTitle="Which GPU type will you use?"
      strDescription={`NVIDIA: builds the NVIDIA driver (several minutes). AMD / Intel: no driver build (beta).${seen} The eGPU does not need to be plugged in. You can switch later in Setup & updates.`}
      strOKButtonText="NVIDIA" strMiddleButtonText="AMD / Intel (beta)" strCancelButtonText="Cancel"
      onOK={() => installFor("nvidia")} onMiddleButton={() => installFor("amd")} />);
  };
  const noticeRows = (offer = true) => { return (<>
          {su?.unsupported && <PanelSectionRow><div style={{ fontSize: "12px", color: "#ff6b6b" }}>{su.unsupported}</div></PanelSectionRow>}
          {su?.gamescope_carrying && (
            <PanelSectionRow><div style={{ fontSize: "12px", padding: "6px", borderRadius: "4px", background: "rgba(255, 196, 0, 0.12)" }}>
              <b>SteamOS changed its Game Mode (update or channel switch).</b> EGPU Buddy is carrying its Game Mode fixes over to gamescope {su.gamescope_carrying.to}{su.gamescope_carrying.started ? ` (started ${Math.max(0, Math.round((Date.now() / 1000 - su.gamescope_carrying.started) / 60))} min ago, about 10-15 min` : " (about 10-15 min"}{su.gamescope_carrying.try && su.gamescope_carrying.try !== "1" ? `, try ${su.gamescope_carrying.try} of 3` : ""}). Game Mode keeps working meanwhile. Please wait for it: keep the device on and plugged in, and do not update SteamOS or switch its channel again until it says it is done.
            </div></PanelSectionRow>
          )}
          {su?.driver_building && !su.busy && (
            <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>{su.driver_building.includes("prebuild") ? "A SteamOS update is ready: EGPU Buddy is preparing the eGPU driver for it. Restart once it says it is done." : "SteamOS changed the kernel: EGPU Buddy is building the eGPU driver for it in the background (a few minutes). The eGPU works again by itself when it is done; nothing to install."}</div></PanelSectionRow>
          )}
          {needsInstall && su && !su.busy && su.rc !== 0 && (
            <>
              <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>{su.installed_version && !su.helpers_present ? "System files are missing (OS update)." : behind ? `Plugin ${su.payload_version} is in; its system files finish installing by themselves (after any running game is closed), or press Update system integration.` : driverMissing ? "The NVIDIA driver is not installed. Keep the eGPU unplugged." : su.installed_version ? "Setup is incomplete." : "Not installed yet. Install asks which GPU type you use: NVIDIA, or AMD / Intel (beta)."}</div></PanelSectionRow>
              <PanelSectionRow><ButtonItem layout="below" disabled={busy} onClick={() => installClick()}>{behind && su.helpers_present ? "Update system integration" : su.installed_version ? "Repair system integration" : "Install system integration"}</ButtonItem></PanelSectionRow>
            </>
          )}
          {offer && updateReady && !su?.busy && <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>Version {up!.available} is available.</div></PanelSectionRow>}
          {offer && updateReady && !su?.busy && <ReleaseNotes label={`What's new in ${up!.available}`} />}
          {offer && updateReady && !su?.busy && <PanelSectionRow><ButtonItem layout="below" disabled={busy || gameUp} onClick={() => up?.needs_detach ? confirmInstall(`Update to ${up!.available}`, () => updateInPlace(up!.available), () => updateDetached(up!.available)) : withKernelAsk(() => run(() => updateInPlace(up!.available)))}>Update to {up!.available}</ButtonItem></PanelSectionRow>}
          {up?.state && <PanelSectionRow><div style={{ fontSize: "12px", color: up.state.includes("failed") ? "#ff6b6b" : undefined, opacity: up.state.includes("failed") ? 1 : 0.8 }}>{up.state}</div></PanelSectionRow>}
          {su?.busy && <PanelSectionRow><Progress pct={su.progress} title={(su.step.startsWith("update") || up?.state.startsWith("installing")) ? "Updating" : "Installing"} step={su.step} started={su.started} expect={su.expect} /></PanelSectionRow>}
          {su && !su.busy && su.rc === 0 && (
            <>
              {su.needs_reboot ? (
                <>
                  <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>
                    {su.egpu_on_bus
                      ? "Installed. One reboot activates the kernel parameters \u2014 the eGPU can stay plugged in."
                      : "Installed. One reboot activates the kernel parameters. DO NOT CONNECT THE eGPU UNTIL AFTER THAT REBOOT \u2014 the protections that stop a cable event resetting the machine are kernel parameters, and they are not active yet."}
                  </div></PanelSectionRow>
                  <PanelSectionRow><ButtonItem layout="below" onClick={() => run(rebootSystem)}>Reboot the system</ButtonItem></PanelSectionRow>
                </>
              ) : (
                <>
                  {su.gm_restart ? (<>
                    <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>Installed. A few changed files are only read when Game Mode starts: they apply at the next start, or restart it now.</div></PanelSectionRow>
                    <PanelSectionRow><ButtonItem layout="below" disabled={busy || gameUp} onClick={() => run(restartGamemode)}>Restart Game Mode now</ButtonItem></PanelSectionRow>
                  </>) : <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>Installed. Nothing else to do.</div></PanelSectionRow>}
                </>
              )}
            </>
          )}
          {su && !su.busy && su.cmdline_pending && su.rc !== 0 && (
            <>
              <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>Reboot to activate the kernel parameters (eGPU unplugged).</div></PanelSectionRow>
              <PanelSectionRow><ButtonItem layout="below" disabled={busy || gameUp} onClick={() => run(rebootSystem)}>Reboot the system</ButtonItem></PanelSectionRow>
            </>
          )}
          {su && !su.unsupported && !su.busy && su.rc !== null && su.rc !== 0 && <PanelSectionRow><div style={{ fontSize: "12px", color: "#ff6b6b" }}>{su.setup_error || (su.rc === 21 ? (nvb ? "The NVIDIA card is in use, so the update is staged: it installs by itself at the next reboot." : "Nothing was changed: the eGPU driver is in use. Safe Detach, unplug the eGPU, then try again.") : su.rc === 20 ? "Everything is installed except the NVIDIA driver, which could not be built. Keep the eGPU unplugged, check the internet connection and press Repair. Details: Show setup & updates." : `Install failed (rc ${su.rc}). Log: /tmp/egpu-buddy-setup.log`)}</div></PanelSectionRow>}
  </>); };
  const reportRows = () => { return (<>
              <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={async () => { setReport(null); setShare(null); try { setReport(await makeReport()); } catch { setMsg("Could not make the report."); } }}>Save support report to Desktop</ButtonItem></PanelSectionRow>
              {report && (<>
                <PanelSectionRow><div style={{ fontSize: "12px" }}>Scan with your phone to open a new GitHub issue with the report summary filled in. The full report is saved as <b>{report.file}</b>: attach it to the issue.</div></PanelSectionRow>
                <PanelSectionRow><div style={{ width: "240px", margin: "0 auto", background: "#fff", borderRadius: "4px" }} dangerouslySetInnerHTML={{ __html: qrSvg(report.url) }} /></PanelSectionRow>
                <Row k="Code" v={report.code} />
                {/* Send to phone: the full report straight to a phone on the same Wi-Fi, for users who cannot reach the desktop */}
                <PanelSectionRow><ButtonItem layout="below" onClick={async () => { try { setShare(await shareReport(report.code)); } catch { setShare({ ok: false, message: "Could not share the report." }); } }}>Send full report to phone</ButtonItem></PanelSectionRow>
                {share && !share.ok && <PanelSectionRow><div style={{ fontSize: "12px" }}>{share.message}</div></PanelSectionRow>}
                {share?.ok && share.url && (<>
                  <PanelSectionRow><div style={{ fontSize: "12px" }}>Phone on the same Wi-Fi: scan to download the full report, then attach it to the issue or send it on Discord. The link works for {share.minutes} minutes, for this file only.</div></PanelSectionRow>
                  <PanelSectionRow><div style={{ width: "240px", margin: "0 auto", background: "#fff", borderRadius: "4px" }} dangerouslySetInnerHTML={{ __html: qrSvg(share.url) }} /></PanelSectionRow>
                </>)}
              </>)}
              <PanelSectionRow><div style={{ fontSize: "11px", opacity: 0.75 }}>{nvb ? "One file with everything NV GPU Buddy logs (versions, GPU, screens, Game Mode, NVIDIA settings and the system log), saved in the Desktop folder. Also in Desktop Mode: \"Support report\" in the NV GPU Buddy app." : "One file with everything EGPU Buddy logs (versions, GPU and link, screens, Game Mode, attach, Safe Detach, driver trial and the system log), saved in the Desktop folder. Also in Desktop Mode: \"Support report\" in the EGPU Buddy app."} No serial numbers, Wi-Fi names, IP addresses or user names.</div></PanelSectionRow>
  </>); };
  const xgRows = () => { if (!s) return null; return (<>
              {intro && (<PanelSectionRow><img src={intro.src} onClick={endIntro}
                style={{ width: "100%", display: "block", borderRadius: "4px", transition: "opacity 0.6s", opacity: intro.fading ? 0 : 1 }} /></PanelSectionRow>)}
              {!plOk && (<>
              <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>NVIDIA does not let the driver set this GPU's power limit (its cap is {xgTop} W). A power target below it makes EGPU Buddy hold the GPU there by limiting its clock{xgLive.target && xgLive.cap ? ` (now ${xgLive.cap} MHz)` : ""}.</div></PanelSectionRow>
              <PanelSectionRow>
                <SliderField label={ptNow >= xgTop ? "Power target: none" : "Power target (W)"} value={ptNow} min={40} max={xgTop} step={5} showValue onChange={setPt} />
              </PanelSectionRow>
              <PanelSectionRow><ButtonItem layout="below" disabled={lock || (!keepFocus && pt === null)} onClick={() => { if (keepFocus && pt === null) return; const w = ptNow >= xgTop ? 0 : ptNow; setPt(null); run(() => xgmPower(w)); }}>Apply power target</ButtonItem></PanelSectionRow>
              </>)}
              <PanelSectionRow>
                <DropdownItem label="Fan mode" selectedOption={s.xgm?.fan ?? "auto"} disabled={lock}
                  rgOptions={[["auto", "Auto (the XG Mobile's own)"], ["quiet", "Quiet"], ["balanced", "Balanced"], ["performance", "Performance"], ["max", "Max"],
                    ...(s.xgm?.curve ? [["custom", "Custom (made in the desktop app)"]] : [])].map(([data, label]) => ({ data, label }))}
                  onChange={(o) => run(() => xgmFan(String(o.data)))} />
              </PanelSectionRow>
              <PanelSectionRow><ToggleField label="Lights" checked={lightOn} disabled={lock} onChange={(v) => run(() => xgmLight(v))} /></PanelSectionRow>
              {lightOn && (<>
              <PanelSectionRow>
                <DropdownItem label="Light effect" selectedOption={s.xgm?.effect ?? "static"} disabled={lock}
                  rgOptions={[["static", "Static"], ["breathe", "Breathe"], ["cycle", "Color cycle"], ["rainbow", "Rainbow"], ["strobe", "Strobe"]].map(([data, label]) => ({ data, label }))}
                  onChange={(o) => lightFx(String(o.data))} />
              </PanelSectionRow>
              <PanelSectionRow>
                <DropdownItem label="Light color" selectedOption={s.xgm?.color ?? "ff0000"} disabled={lock}
                  rgOptions={XGM_COLORS.map(([data, label]) => ({ data, label }))} onChange={(o) => lightFx("", String(o.data))} />
              </PanelSectionRow>
              <PanelSectionRow>
                <DropdownItem label="Light speed" selectedOption={s.xgm?.speed ?? "normal"} disabled={lock}
                  rgOptions={[["slow", "Slow"], ["normal", "Normal"], ["fast", "Fast"]].map(([data, label]) => ({ data, label }))} onChange={(o) => lightFx("", "", String(o.data))} />
              </PanelSectionRow>
              <PanelSectionRow>
                <SliderField label="Light brightness" value={s.xgm?.brightness ?? 3} min={0} max={3} step={1} notchCount={4} notchTicksVisible showValue disabled={lock}
                  onChange={(v) => run(() => xgmSet("brightness", String(v)))} />
              </PanelSectionRow>
              </>)}
              <PanelSectionRow>
                <SliderField label="Core clock offset (MHz)" value={xoffNow[0]} min={-300} max={300} step={15} showValue onChange={(v) => setXoff([v, xoffNow[1]])} />
              </PanelSectionRow>
              <PanelSectionRow>
                <SliderField label="Memory clock offset (MHz)" value={xoffNow[1]} min={-1000} max={1500} step={50} showValue onChange={(v) => setXoff([xoffNow[0], v])} />
              </PanelSectionRow>
              <PanelSectionRow><ButtonItem layout="below" disabled={lock || (!keepFocus && xoff === null)} onClick={() => { if (keepFocus && xoff === null) return; const [c, m] = xoffNow; setXoff(null); run(() => xgmSet("offset", `${c}:${m}`)); }}>Apply clock offsets</ButtonItem></PanelSectionRow>
              {!controlsOk && msg && <PanelSectionRow><div style={{ fontSize: "12px" }}>{msg}</div></PanelSectionRow>}
  </>); };
  const powerRows = () => (<>
          {!s?.present ? null : controlsOk ? (
            <PanelSection title="Power controls">
              {plOk ? (<>
              <PanelSectionRow>
                <SliderField label="Power limit (W)" value={plNow} min={plMin} max={plMax} step={plStep} showValue onChange={setPl} />
              </PanelSectionRow>
              <PanelSectionRow><ButtonItem layout="below" disabled={lock || (!keepFocus && pl === null)} onClick={() => (keepFocus && pl === null) ? undefined : run(() => setPowerLimit(plNow))}>Apply power limit</ButtonItem></PanelSectionRow>
              </>) : (
              <>
              {!xg && tel.name && <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>This GPU does not take a power limit from the driver (a laptop-class GPU, as in an ASUS XG Mobile): the dock sets its power{xgCap !== null ? ` (cap now ${xgCap} W${Number.isFinite(plMax) ? `, at most ${Math.round(plMax)} W` : ""})` : ""}. Limit its clock instead to lower power and heat.</div></PanelSectionRow>}
              {!xg && clkMax > 0 && (<>
              <PanelSectionRow>
                <SliderField label="Max GPU clock (MHz)" value={clkNow} min={clkMin} max={clkMax} step={15} showValue onChange={setClk} />
              </PanelSectionRow>
              <PanelSectionRow><ButtonItem layout="below" disabled={lock || (!keepFocus && clk === null)} onClick={() => (keepFocus && clk === null) ? undefined : run(() => setClockLimit(clkNow))}>Apply clock limit</ButtonItem></PanelSectionRow>
              </>)}
              </>
              )}
              {!xg && (<>
              <PanelSectionRow>
                <SliderField label="Core clock offset (MHz)" value={off} min={-300} max={300} step={15} showValue onChange={setOff} />
              </PanelSectionRow>
              <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => run(() => setCoreOffset(off))}>Apply offset</ButtonItem></PanelSectionRow>
              </>)}
              <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => { setOff(0); setPl(null); setClk(null); setPt(null); setXoff(null); run(resetClocks); }}>Reset clocks</ButtonItem></PanelSectionRow>
              {msg && <PanelSectionRow><div style={{ fontSize: "12px" }}>{msg}</div></PanelSectionRow>}
            </PanelSection>
          ) : (
            <PanelSection title="Power controls"><PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>{nvb ? "Available when the NVIDIA driver is loaded." : "Available when Game Mode runs on the eGPU. On the handheld GPU, Game Mode's own performance menu applies."}</div></PanelSectionRow></PanelSection>
          )}
  </>);
  const shaderRows = () => { return (<>
          <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>Per game: shared (both GPUs use it), handheld (AMD) and eGPU (NVIDIA). Deleting is safe: Steam builds them again, which takes time at the next start.{shaders?.game_running ? " Exit the game to delete." : ""}</div></PanelSectionRow>
          {!shaders && <PanelSectionRow><div className={staticClasses.Text}>Reading…</div></PanelSectionRow>}
          {shaders && !shaders.games.length && <PanelSectionRow><div className={staticClasses.Text}>No shader caches.</div></PanelSectionRow>}
          {shaders?.games.map((g) => <PanelSectionRow key={g.appid}>
            <DropdownItem layout="below" label={`${g.name} · ${mb(g.shared + g.amd + g.nvidia)}`} disabled={busy || shaders.game_running}
              description={`Shared ${mb(g.shared)} · handheld ${mb(g.amd)} · eGPU ${mb(g.nvidia)}`} selectedOption="keep"
              rgOptions={[{ data: "keep", label: "Keep" }, { data: "amd", label: "Delete handheld (AMD)" }, { data: "nvidia", label: "Delete eGPU (NVIDIA)" },
                { data: "shared", label: "Delete shared" }, { data: "all", label: "Delete all for this game" }]}
              onChange={(o) => { if (o.data === "keep") return; showModal(<ConfirmModal strTitle={`Delete shaders: ${g.name}`} strDescription={`${o.label}. Steam builds them again at the next start.`}
                onOK={() => run(async () => { const r = await deleteShaders(g.appid, o.data); setShaders(await getShaders()); return r; })} />); }} />
          </PanelSectionRow>)}
  </>); };
  const presetRows = () => { if (!gk?.available) return null; return (<>
          <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>Pick a game's settings file (graphics or video settings, often in its Proton prefix under compatdata). Never pick save files. At each switch the file is saved for the GPU you leave and the copy for the GPU you use is put back; the first time there is no copy, so the file stays as it is.</div></PanelSectionRow>
          {gk.presets.map((x) => <PanelSectionRow key={x.appid + x.path}><ButtonItem layout="below" disabled={busy} description={x.path}
            onClick={() => run(async () => { const r = await removePreset(x.appid, x.path); setGk(await getGpuKeep()); return r; })}>{x.name}: remove</ButtonItem></PanelSectionRow>)}
          <PanelSectionRow><ButtonItem layout="below" disabled={busy} onClick={async () => { try { const f = await openFilePicker(FileSelectionType.FILE, gk.start, true, true);
            run(async () => { const r = await addPreset(f.realpath || f.path); setGk(await getGpuKeep()); return r; }); } catch { /* picker closed */ } }}>Add a settings file</ButtonItem></PanelSectionRow>
  </>); };
  const labRows = () => { if (!lab) return null; return (<>
            <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>Experiments, off by default, separate from the settings above (those always win). Games only; no driver, Proton or game file is changed. Turning this off removes every experiment.</div></PanelSectionRow>
            {lab.report.map((l, i) => <PanelSectionRow key={"r" + i}><div style={{ fontSize: "12px" }}>• {l}</div></PanelSectionRow>)}
            <PanelSectionRow><ToggleField label="Advanced Tinkering" checked={lab.master} disabled={lock} onChange={(v) => run(async () => { const r = await setNvLab("master", v); setLab(await getNvLab()); return r; })} /></PanelSectionRow>
            {lab.master && <PanelSectionRow><ToggleField label="Per game (optional)" description="Off: the switches below apply to every game. On: pick a game and give it switches of its own, on top of the all-games ones."
              checked={labScope !== "" || perGame} onChange={(v) => { setPerGame(v); if (!v) setLabScope(""); }} /></PanelSectionRow>}
            {lab.master && (perGame || labScope !== "") && <PanelSectionRow><DropdownItem label="Apply to" disabled={lock} selectedOption={labScope}
              rgOptions={[{ data: "", label: "All games" }, ...(lab.games ?? []).map(([id, name]) => ({ data: id, label: name + (lab.per_game?.[id]?.length ? " •" : "") }))]}
              onChange={(o) => setLabScope(String(o.data))} /></PanelSectionRow>}
            {lab.master && lab.labs.map((x) => { const on = labScope ? !!lab.per_game?.[labScope]?.includes(x.key) : x.on;
              return <PanelSectionRow key={x.key}><ToggleField label={x.label + " · needs testing"} checked={on} disabled={lock || (!!x.why_not && !on)}
              description={(x.why_not ? `Not on this setup: ${x.why_not}. ` : "") + x.desc + (labScope ? " This game only, added to the all-games ones." : "") + " Applies at the next game launch."}
              onChange={(v) => run(async () => { const r = labScope ? await nvLabCmd(["game", labScope, x.key, v ? "on" : "off"]) : await setNvLab(x.key, v); setLab(await getNvLab()); return { ok: r.ok, message: r.message ?? "" }; })} /></PanelSectionRow>; })}
  </>); };
  const labScreenRows = () => { if (!lab) return null; return (<>
              <PanelSectionRow><div style={{ fontSize: "13px", fontWeight: 600 }}>Screens (read only)</div></PanelSectionRow>
              {(lab.displays ?? []).map((d, i) => <PanelSectionRow key={"d" + i}><div style={{ fontSize: "12px" }}>{d}</div></PanelSectionRow>)}
  </>); };
  const undervoltRows = () => { return (<>
                <PanelSectionRow><div style={{ fontSize: "13px", fontWeight: 600 }}>Undervolt (experimental)</div></PanelSectionRow>
                <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>A positive core offset with a lower top clock: the GPU reaches the same clock at a lower voltage, so less power and heat for the same FPS. Start small (+60 MHz, top clock about 150 MHz under its maximum), record a game in Performance Lab before and after, and raise step by step; a game that crashes or shows artefacts means one step back. Not kept: a restart, Safe Detach or "Reset clocks" (Power controls) clears it.</div></PanelSectionRow>
                <PanelSectionRow><SliderField label="Core clock offset (MHz)" value={off} min={0} max={300} step={15} showValue onChange={setOff} /></PanelSectionRow>
                {clkMax > 0 && <PanelSectionRow><SliderField label="Top GPU clock (MHz)" value={clkNow} min={Math.max(clkMin, clkMax - 900)} max={clkMax} step={15} showValue onChange={setClk} /></PanelSectionRow>}
                <PanelSectionRow><ButtonItem layout="below" disabled={lock || clkMax <= 0} onClick={() => run(async () => {
                  const a = await setCoreOffset(off); if (!a.ok) return a;
                  const b = await setClockLimit(clkNow); return { ok: b.ok, message: b.ok ? `Undervolt: core +${off} MHz, top clock ${clkNow} MHz (until restart or Reset clocks)` : b.message };
                })}>Apply undervolt</ButtonItem></PanelSectionRow>
                <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => { setOff(0); setClk(null); run(resetClocks); }}>Undo (reset clocks)</ButtonItem></PanelSectionRow>
                {clkMax <= 0 && <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.7 }}>Needs the eGPU attached (its top clock is read from the driver).</div></PanelSectionRow>}
  </>); };
  const perfRows = () => { if (!lab) return null; return (<>
              <PanelSectionRow><div style={{ fontSize: "13px", fontWeight: 600 }}>Performance Lab</div></PanelSectionRow>
              <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>Records the next game you start for 60 s with MangoHud's log (no overlay): average FPS, 1% low, frame time, GPU load, clock, power, temperature. Change one thing, record again, compare.</div></PanelSectionRow>
              <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => run(async () => { const r = await nvLabCmd(["perf", lab.perf?.armed ? "cancel" : "arm"]); setLab(await getNvLab()); return { ok: r.ok, message: r.message ?? "" }; })}>
                {lab.perf?.armed ? "Cancel the recording" : "Record the next game (60 s, from 90 s after it starts)"}</ButtonItem></PanelSectionRow>
              {(lab.perf?.runs ?? []).map((x, i) => <PanelSectionRow key={"p" + i}><div style={{ fontSize: "12px" }}><b>{x.game}</b> · {x.when}<br />
                {x.fps} FPS avg · 1% low {x.low1} · 99% frame time {x.p99_ms} ms{x.gpu_load != null ? ` · GPU ${x.gpu_load}% ${x.clock ?? "?"} MHz ${x.power ?? "?"} W ${x.temp ?? "?"} °C` : ""}
                {(x.findings ?? []).map((f, j) => <div key={j} style={{ marginTop: "4px" }}><span style={{ color: f.level === "problem" ? "#ff8a65" : f.level === "limit" ? "#f0b429" : "#81c784" }}>{f.level === "problem" ? "⚠" : f.level === "limit" ? "◆" : "✓"} {f.text}</span>{f.hint ? <div style={{ opacity: 0.7 }}>{f.hint}</div> : null}</div>)}
                {x.measured === false && <div style={{ opacity: 0.6 }}>(recorded before the GPU sampler: frame times only)</div>}</div></PanelSectionRow>)}
              {!!lab.perf?.runs?.length && <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => run(async () => { const r = await nvLabCmd(["perf", "clear"]); setLab(await getNvLab()); return { ok: r.ok, message: r.message ?? "" }; })}>Delete the recordings</ButtonItem></PanelSectionRow>}
  </>); };
  const driverLabRows = () => { if (!drv) return null; return (<>
                <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>Carries EGPU Buddy's driver patches (made for {drv.baseline || "?"}) over to a newer NVIDIA release with no AI and no person: each patch applies exactly, or is merged, or is placed by a pre-written rule for what it means; anything else is flagged, never guessed. Then a check of the code that runs when the eGPU is removed{drv.can_build ? ", optionally a build against this kernel" : ""}. Nothing is installed. A = ready to try, B = needs a review by hand, C = blocked.</div></PanelSectionRow>
                <PanelSectionRow><ButtonItem layout="below" disabled={lock || drv.proof_state === "running"} onClick={() => run(async () => { const r = await nvLabCmd(["driver", "proof"]); setTimeout(loadDrv, 15000); return { ok: r.ok, message: r.message ?? "" }; })}>{drv.proof_state === "running" ? "Replaying the last driver update…" : "Replay the last driver update (proof)"}</ButtonItem></PanelSectionRow>
                {drv.proof && <PanelSectionRow><div style={{ fontSize: "12px" }}>{drv.proof.error ? `Proof failed: ${drv.proof.error}` : <>
                  <b>{drv.proof.from} → {drv.proof.to}: {drv.proof.automatic} of {drv.proof.total} steps without a person</b>{drv.proof.same_code_as_hand_port ? "; the result is the same code as the hand-made port." : `; differs from the hand-made port in ${drv.proof.differences?.length ?? "?"} files.`}
                  <div style={{ opacity: 0.75 }}>{drvMethods(drv.proof.patches)}</div></>}</div></PanelSectionRow>}
                <PanelSectionRow><ToggleField label="Check new NVIDIA releases by itself" description="Daily: every new release is carried over, checked and built as above; the result is kept here, in the support report and as the beta in Setup &amp; updates. Never installs." checked={!!drv.watch} disabled={lock}
                  onChange={(v) => run(async () => { const r = await nvLabCmd(["driver", "watch", v ? "on" : "off"]); await loadDrv(); return { ok: r.ok, message: r.message ?? "" }; })} /></PanelSectionRow>
                {!!drv.history?.length && <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>{drv.history.slice(-5).reverse().map((h, i) => <div key={i}>{new Date(h.t * 1000).toLocaleDateString()} · {h.version}: class {h.class} ({h.by === "watch" ? "by itself" : "checked"})</div>)}</div></PanelSectionRow>}
                {drv.error && <PanelSectionRow><div style={{ fontSize: "12px" }}>Could not list NVIDIA releases: {drv.error}</div></PanelSectionRow>}
                {!drv.error && !drv.versions?.length && <PanelSectionRow><div style={{ fontSize: "12px" }}>No NVIDIA release newer than {drv.baseline} yet.</div></PanelSectionRow>}
                {!!drv.versions?.length && <>
                  <PanelSectionRow><DropdownItem label="NVIDIA release" rgOptions={drv.versions.map((v) => ({ data: v, label: v }))} selectedOption={drvPick || drv.versions[0]} onChange={(o) => setDrvPick(String(o.data))} /></PanelSectionRow>
                  <PanelSectionRow><ButtonItem layout="below" disabled={lock || drv.state === "running"} onClick={() => run(async () => { const r = await nvLabCmd(["driver", "check", drvPick || drv.versions![0]]); setTimeout(loadDrv, 2000); return { ok: r.ok, message: r.message ?? "" }; })}>Check (about 50 MB download)</ButtonItem></PanelSectionRow>
                  {drv.can_build && <PanelSectionRow><ButtonItem layout="below" disabled={lock || drv.state === "running"} onClick={() => run(async () => { const r = await nvLabCmd(["driver", "check", drvPick || drv.versions![0], "--build"]); setTimeout(loadDrv, 2000); return { ok: r.ok, message: r.message ?? "" }; })}>Check and build (a few minutes, busy CPU)</ButtonItem></PanelSectionRow>}
                </>}
                {drv.state === "running" && <PanelSectionRow><div style={{ fontSize: "12px" }}>Checking {drv.version}: {drv.step}… <ButtonItem layout="below" onClick={loadDrv}>Refresh</ButtonItem></div></PanelSectionRow>}
                {drv.state === "done" && drv.report && <PanelSectionRow><div style={{ fontSize: "12px" }}><b>{drv.version}: class {drv.report.class}</b> · {drv.report.summary}
                  <div style={{ opacity: 0.75 }}>{drvMethods(drv.report.patches)}</div>
                  {drv.report.patches.filter((x) => x.why?.length).map((x, i) => <div key={"w" + i} style={{ opacity: 0.8 }}>{x.patch.slice(0, 3)}: {x.why!.join("; ")}</div>)}
                  {drv.report.audit.map((x, i) => <div key={i} style={{ opacity: 0.8 }}>{x.file}: {x.new.length} new, {x.gone.length} gone</div>)}</div></PanelSectionRow>}
                {drv.state === "done" && <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => run(async () => { const r = await nvLabCmd(["driver", "discard"]); await loadDrv(); return { ok: r.ok, message: r.message ?? "" }; })}>Clear the Driver Lab</ButtonItem></PanelSectionRow>}
                {drv.can_build && <>
                  <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>Driver trial: the driver in use rebuilt with any lab patches (none yet = an identical rebuild, a rehearsal of the whole path), installed with the same Safe Detach, attach, health check and automatic return as a driver switch. About 10-20 minutes; the eGPU is detached meanwhile. It is never recorded as the driver to use: a reinstall brings the normal build.</div></PanelSectionRow>
                  <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => showModal(<ConfirmModal strTitle="Start a Driver Lab trial?" strDescription="Safe Detach, rebuild of the driver in use (10-20 minutes), attach and health check. If the eGPU does not come up, the normal build is put back by itself, also after a restart. Close any game first."
                    strOKButtonText="Start the trial" bDestructiveWarning onOK={() => run(() => driverLabTrial(true))} />)}>Start a driver trial</ButtonItem></PanelSectionRow>
                  <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => run(() => driverLabTrial(false))}>Return to the normal driver build</ButtonItem></PanelSectionRow>
                </>}
  </>); };
  const modRows = () => { return (<>
          {mm?.available && (() => { const others = mm.plugins.filter((p) => !p.disabled).length;
            return <>
              <PanelSectionRow><ToggleField label="Mod Maniac diagnostic help" checked={mm.on} disabled={busy}
                description={mm.on ? `On: ${mm.disabled_by_us.length} other plugin(s) are switched off for testing. Turn off to bring exactly those back.` : "For heavily modded setups: switches every other Decky plugin off for a clean test and lists what to try for the mods and Proton builds found. Nothing is uninstalled."}
                onChange={(v) => showModal(<ConfirmModal strTitle={v ? "Switch the other plugins off?" : "Switch the plugins back on?"}
                  strDescription={v ? `${others} other Decky plugin(s) are switched off (Decky's own "disable", nothing is removed) and Decky restarts: this menu closes for a few seconds. Plugins you had off already stay off. Turning this off brings back exactly the ones it switched off.` : `${mm.disabled_by_us.length} plugin(s) come back and Decky restarts: this menu closes for a few seconds.`}
                  strOKButtonText={v ? "Switch them off" : "Switch them on"} onOK={() => run(async () => { const r = await setModManiac(v); return r; })} />)} /></PanelSectionRow>
              {/* a nod to tester SilverplayerX, whose 18 plugins and 25 tweaks started this page: counts what is installed, changes nothing */}
              <PanelSectionRow><ToggleField label="Silver Player rank" checked={!!mm.silver}
                description="Just for fun, named after the tester who brought 18 plugins and 25 tweaks to one bug hunt. Counts every mod found and gives this setup a rank. Changes nothing."
                onChange={async (v) => { await setAddon("silver", v); setMm(await getModManiac()); }} /></PanelSectionRow>
              {mm.silver && <PanelSectionRow><div style={{ fontSize: "12px", padding: "8px 10px", borderRadius: "6px", background: "rgba(192,192,192,0.12)", border: "1px solid rgba(192,192,192,0.35)" }}>
                <div style={{ fontWeight: 700, fontSize: "14px", color: mm.rank === "Silver Player" ? "#d8dde3" : undefined }}>{mm.rank === "Silver Player" ? "\u{1F948} " : ""}{mm.rank} · {mm.count} mods</div>
                <div style={{ opacity: 0.8 }}>{mm.parts?.plugins ?? 0} plugins · {mm.parts?.proton ?? 0} Proton builds · {mm.parts?.launch ?? 0} launch commands · {mm.parts?.system ?? 0} system changes</div>
                <div style={{ opacity: 0.7, marginTop: "2px" }}>{mm.rank === "Silver Player" ? "Top rank (16 or more). Respect. Also: a lot of suspects when something breaks." : mm.rank === "Mod Maniac" ? "6 to 15 mods. Silver Player starts at 16." : mm.rank === "Tinkerer" ? "1 to 5 mods. Mod Maniac starts at 6." : "Nothing but EGPU Buddy. Easy to diagnose."}</div>
              </div></PanelSectionRow>}
              {mm.on && <>
                <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.85 }}>Test now: does the problem still happen with the plugins off? Then send a support report (Details). Plugins switched off: {mm.disabled_by_us.join(", ") || "none"}.</div></PanelSectionRow>
                {mm.advice.map((a, i) => <PanelSectionRow key={i}><div style={{ fontSize: "12px" }}>
                  <div style={{ fontWeight: 600, color: a.level === "test" ? "#f0b429" : undefined }}>{a.title}</div>
                  <div style={{ opacity: 0.8 }}>{a.detail}</div></div></PanelSectionRow>)}
              </>}
            </>; })()}
  </>); };
  const vramRows = () => { return (<>
          {vram?.available && (() => {
            // chosen vs built vs running: the choice changes nothing until the driver is rebuilt, and a loaded module never changes
            const want = vram.on, built = vram.built === "applied", rb = vram.rebuild;
            const st = rb === "running" ? "Driver rebuild running…"
              : rb === "failed" ? "The driver rebuild failed: see /var/log/egpu-driver-rebuild.log."
              : vram.built.startsWith("skipped") ? `Not applied: ${vram.built.replace(/^skipped: /, "")}.`
              : want && built ? (vram.active ? "Active now." : "Built into the installed driver: used the next time the eGPU is plugged in, or after a restart.")
              : want ? "Pending: rebuild the driver to apply it."
              : built ? (vram.active ? "Turned off, still in the running driver: rebuild the driver to remove it." : "Turned off: rebuild the driver to remove it.")
              : "";
            return <>
              <PanelSectionRow><ToggleField label="Test patch for vram" checked={want} disabled={busy || rb === "running"}
                description={`Off by default. Experimental memory-mapping stability fix for the NVIDIA driver (NVIDIA's open pull request #1542, not merged by NVIDIA yet): when the driver fails to add a memory mapping, it no longer damages its own table, which can freeze the screen or crash when a game exits. Meant for testing VRAM tools such as xmem; it is not a performance boost and does not change how memory is used. Needs a driver rebuild (10-20 minutes).${st ? " " + st : ""}`}
                onChange={(v) => run(async () => { const r = await setVramPatch(v); setVram(await getVramPatch()); return r; })} /></PanelSectionRow>
              {want !== built && rb !== "running" && !vram.built.startsWith("skipped") && <PanelSectionRow><ButtonItem layout="below" disabled={busy || !vram.version_ok}
                onClick={() => showModal(<ConfirmModal strTitle="Rebuild the NVIDIA driver?" strDescription={`The NVIDIA driver ${vram.driver} is built again on this device ${want ? "with" : "without"} the test patch for vram (10-20 minutes, keep the charger in; games keep running on the current driver). The new driver is used the next time the eGPU is plugged in, or after a restart.`}
                  strOKButtonText="Rebuild now" strCancelButtonText="Later" onOK={() => run(async () => { const x = await rebuildDriver(); setVram(await getVramPatch()); return x; })} />)}>
                {vram.version_ok ? "Rebuild the NVIDIA driver" : `Update the driver to ${vram.driver} first`}</ButtonItem></PanelSectionRow>}
            </>; })()}
  </>); };
  const askAttach = () => showModal(<ConfirmModal strTitle="Attach the eGPU" strDescription="Game Mode restarts on the eGPU display: the screen goes dark for a few seconds. When it is back, reopen this menu to see the result." strOKButtonText="Attach" onOK={() => run(() => attach(false))} />);
  const askDetach = () => showModal(<ConfirmModal strTitle="Safe Detach" strDescription="Game Mode moves to the handheld screen and the eGPU is removed from the bus: the screen goes dark for a few seconds and the monitor loses signal. Do not unplug yet. When the handheld screen is back, reopen this menu: it says when it is safe to unplug the cable." strOKButtonText="Detach" bDestructiveWarning onOK={() => run(safeDetach)} />);
  const askScreen = (t: { name: string; label: string; detail: string }) => showModal(<ConfirmModal strTitle={`Show Game Mode on ${t.label}`} strDescription={`${t.detail}\n\nGame Mode restarts on that screen (the current one goes dark for a few seconds). Switch back the same way.`}
                strOKButtonText="Switch" onOK={() => run(() => setGameScreen(t.name))} />);
  const askBeta = () => tr && showModal(<ConfirmModal strTitle={`Try beta driver ${tr.beta_ready}`}
                strDescription={`Beta, not tested by EGPU Buddy: NVIDIA's newest driver ${tr.beta_ready} with EGPU Buddy's patches, carried over by the Driver Lab.${tr.beta_dev ? " It is NVIDIA's developer beta: it can miss fixes the main driver has." : ""} The eGPU is safely detached, the driver is downloaded from NVIDIA (about 530 MB) and built on this device (10-20 minutes, about 6 GB free space needed while building), then the eGPU is attached with it and checked. If it does not come up, the driver you are on now comes back by itself. You can go back to the main driver ${tr.main} at any time.`}
                strOKButtonText="Try it" bDestructiveWarning onOK={() => run(startBeta)} />);
  const askMain = () => tr && showModal(<ConfirmModal strTitle={`Switch to driver ${tr.main}`}
                strDescription={`The eGPU is safely detached, the NVIDIA driver ${tr.main} is downloaded from NVIDIA (about 530 MB) and built on this device (10-20 minutes, about 6 GB free space needed while building), then the eGPU is attached with it and checked. If it does not come up, the driver you are on now (${tr.main_update ? tr.installed : tr.current === "fallback" ? tr.fallback : tr.old}) is put back and attached again by itself. If the machine resets or hangs during the switch, it is put back at the next boot, before the eGPU is used. Keep the charger and the eGPU connected. Everything is logged to /var/log/egpu-driver-trial.log.`}
                strOKButtonText="Switch now" bDestructiveWarning onOK={() => run(startTrial)} />);
  const askBack = () => { if (!tr) return; const back = tr.back;
                showModal(<ConfirmModal strTitle={`Return to ${back}`} strDescription={`The eGPU is safely detached, the driver ${back} is put back (offline, a few minutes) and the eGPU is attached again.${tr.current === "gtx10" ? " A GTX 10 series card does not run on it: connect the other card afterwards." : ""}`}
                  strOKButtonText="Return" onOK={() => run(revertTrial)} />); };
  const setNvCec = (v: boolean) => run(async () => {
            const r = await setTvOption("nvidia_dp_cec", v); setTrm(await getTvRemote());
            // a driver built before the CEC patch: offer to build it again now (the patch is in every build from now on)
            if (v && !trm?.nv_cec?.supported && trm?.nv_cec?.rebuild !== "running") {
              showModal(<ConfirmModal strTitle="Rebuild the NVIDIA driver with CEC?" strDescription="Your patched NVIDIA driver was built before CEC support was added. EGPU Buddy can build it again now with CEC (10-20 minutes, keep the charger in; games keep running on the current driver). The new driver is used the next time the eGPU is plugged in, or after a restart." strOKButtonText="Rebuild now" strCancelButtonText="Later"
                onOK={() => run(async () => { const x = await rebuildDriver(); setTrm(await getTvRemote()); return x; })} />);
            }
            return r; });
  const nvCur: Record<string, string | number> = nvEdit ?? nv?.settings ?? {};
  // every pick saves at once: a pick waiting for Apply was lost when the menu closed
  const saveNv = (n: Record<string, string | number>) => { setNvEdit(n); run(async () => { const r = await setNvidia(n); if (r.ok) { setNv(await getNvidia()); setNvEdit(null);
    return { gear, ok: true, message: "Saved: games get it at their next launch (a running game keeps its settings until restarted)." }; } return r; }); };
  const amdCur: Record<string, string | number> = amdEdit ?? amd?.settings ?? {};
  // every pick saves at once: a pick waiting for Apply was lost when the menu closed
  const saveAmd = (n: Record<string, string | number>) => { setAmdEdit(n); run(async () => { const r = await setAmd(n); if (r.ok) { setAmdEdit(null); setAmdS(await getAmd()); } return r; }); };
  const amdOnce = !!(amd?.game_mode && amd.loader !== "loaded" && amd.enabled);   // saved, but Steam started without the loader
  const amdCard = amd?.card ?? {}, c = amdCard;
  const amdCaps = c.cap_min != null && c.cap_max != null && c.cap_max > c.cap_min
    ? Array.from(new Set([...Array.from({ length: 11 }, (_, i) => Math.round((c.cap_min! + (c.cap_max! - c.cap_min!) * i / 10) / 5) * 5), c.cap_default ?? c.cap_max!, c.cap ?? c.cap_max!]))
      .filter((w) => w >= c.cap_min! && w <= c.cap_max!).sort((a, b) => a - b) : [];
  const gmRow = () => { return (<>
          {s?.gm_status?.state && s.gm_status.state !== "ATTACHED" && s.gm_status.state !== "IDLE" && <PanelSectionRow><div style={{ fontSize: "13px", fontWeight: 600, color: s.gm_status.state === "SAFE_COMPLETE" || s.gm_status.state === "DETACHED" ? "#4caf50" : s.gm_status.state.includes("DO_NOT") || s.gm_status.state === "FAILED" ? "#ff6b6b" : "#f0b429" }}>{s.gm_status.state === "SAFE_COMPLETE" || s.gm_status.state === "DETACHED" ? "Safe to unplug the cable." : s.gm_status.message}</div></PanelSectionRow>}
  </>); };
  const resultRows = () => { return (<>
          {tr?.message && (tr.running || tr.state === "reverted" || tr.state === "failed") && <PanelSectionRow><div style={{ fontSize: "12px", color: tr.state === "failed" ? "#ff6b6b" : "#f0b429" }}>NVIDIA driver: {tr.message}</div></PanelSectionRow>}
          {msg && <PanelSectionRow><div style={{ fontSize: "12px" }}>{msg}</div></PanelSectionRow>}
          {/* Install and uninstall run as background jobs. Without their progress and result HERE, the
              main page said "uninstall started" and never changed, and the only way to learn whether it
              had finished or failed was to go digging two pages deep. */}
          {su?.step && <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.85 }}>{su.step}</div></PanelSectionRow>}
          {su?.busy === false && su?.rc === 0 && !su?.installed_version &&
            <PanelSectionRow><div style={{ fontSize: "12px", color: "#4caf50" }}>Uninstalled. The machine is back to how it was.</div></PanelSectionRow>}
  </>); };
  const nvExtraRows = () => { if (!nv) return null; return (<>
          {nvCur.low_latency === "ultra" && pr && !pr.ready && <>
            <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.85 }}>Ultra needs Proton 10, GE-Proton 10 or Proton Experimental (installed now: {pr.tools.map((t) => t.name).join(", ") || "none found"}). {pr.install?.message ?? ""}</div></PanelSectionRow>
            <PanelSectionRow><ButtonItem layout="below" disabled={lock || pr.install?.state === "running"} onClick={() => run(async () => { const r = await installProton(); setTimeout(async () => setPr(await getProton()), 3000); return r; })}>
              {pr.install?.state === "running" ? "Installing GE-Proton…" : "Install latest GE-Proton"}</ButtonItem></PanelSectionRow></>}
          {nvCur.low_latency === "ultra" && pr?.ready && <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>Ultra: pick {pr.tools.filter((t) => t.ok).map((t) => t.name).join(" or ")} for the game (Properties &gt; Compatibility), or for every game in Steam Settings &gt; Compatibility. {pr.install?.state === "done" ? pr.install.message : ""}</div></PanelSectionRow>}
          {(() => { const once = s?.game_mode && nv.loader !== "loaded" && !!nv.enabled;   // the loader is not in this Game Mode yet: one restart
            return once && <PanelSectionRow><ButtonItem layout="below" disabled={lock || gameUp} onClick={() => run(() => applyNvidia())}>
              {gameUp ? "Exit the game (one-time restart)" : nvb ? "Apply (one-time Steam restart)" : "Apply (one-time Game Mode restart)"}</ButtonItem></PanelSectionRow>; })()}
  </>); };
  const amdExtraRows = () => { if (!amd) return null; return (<>
          {(amdCur.afmf ?? "off") !== "off" && !amd.afmf?.installed && <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => run(async () => { const r = await amdAfmf(true); setAmdS(await getAmd()); return r; })}>
            Install Fluid Motion Frames (afmf-linux {amd.afmf?.version})</ButtonItem></PanelSectionRow>}
          {amd.afmf?.lsfg && (amdCur.afmf ?? "off") !== "off" && <PanelSectionRow><div style={{ fontSize: "12px", color: "#ffb36b" }}>lsfg-vk is installed: it is kept out of games while Fluid Motion Frames is on (the two hang together).</div></PanelSectionRow>}
          {String(amdCur.fsr4 ?? "").startsWith("4.1.2") && !amd.fsr4_412?.installed && <>
            <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.85 }}>{amd.fsr4_412?.state === "running" ? amd.fsr4_412.message : `FSR 4.1.2 comes inside AMD's Windows driver package: about 1 GB is downloaded from AMD once, the FSR file is kept (85 MB) and the rest deleted.${amd.fsr4_412?.state === "failed" ? ` ${amd.fsr4_412.message}` : ""}`}</div></PanelSectionRow>
            {amd.fsr4_412?.state !== "running" && <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => run(async () => { const r = await amdFsr4(true); setAmdS(await getAmd()); return r; })}>Download FSR 4.1.2</ButtonItem></PanelSectionRow>}</>}
          {amd.fsr4_412?.installed && !String(amdCur.fsr4 ?? "").startsWith("4.1.2") && <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => run(async () => { const r = await amdFsr4(false); setAmdS(await getAmd()); return r; })}>Remove FSR 4.1.2 (frees 85 MB)</ButtonItem></PanelSectionRow>}
          {amdCur.fsr4 === "latest" && pr && !pr.tools.some((t) => /GE-Proton/i.test(t.name)) && <>
            <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.85 }}>FSR 4 upgrade needs GE-Proton (none installed). {pr.install?.message ?? ""}</div></PanelSectionRow>
            <PanelSectionRow><ButtonItem layout="below" disabled={lock || pr.install?.state === "running"} onClick={() => run(async () => { const r = await installProton(); setTimeout(async () => setPr(await getProton()), 3000); return r; })}>
              {pr.install?.state === "running" ? "Installing GE-Proton…" : "Install latest GE-Proton"}</ButtonItem></PanelSectionRow></>}
          {amdCur.fsr4 === "latest" && pr?.tools.some((t) => /GE-Proton/i.test(t.name)) && <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>FSR 4: pick {pr.tools.filter((t) => /GE-Proton/i.test(t.name)).map((t) => t.name).slice(-1)[0]} for the game (Properties &gt; Compatibility). {pr.install?.state === "done" ? pr.install.message : ""}</div></PanelSectionRow>}
          {amdOnce && <PanelSectionRow><ButtonItem layout="below" disabled={lock || !!amd.game} onClick={() => run(() => applyAmd())}>
            {amd.game ? "Exit the game (one-time restart)" : "Apply (one-time Game Mode restart)"}</ButtonItem></PanelSectionRow>}
  </>); };
  const setVrr = (v: boolean) => run(async () => { const was = live?.vrr ?? 0; const r = await setLive("vrr", v ? 1 : 0); setLive_(await getLive());
              if (r.ok && v) showModal(<KeepVrr onDone={async (kept) => { if (kept) await confirmLive(); else await setLive("vrr", was); setLive_(await getLive()); setMsg(kept ? "Variable refresh rate kept." : "Variable refresh rate switched back."); }} />);
              return r; });
  const setAwakeNow = (v: boolean) => run(async () => { const r = await setKeepAwake(v); const a = await getKeepAwake(); setAwake(a);
              await (v ? steamSleep(0, 0) : steamSleep(a.prev[0], a.prev[1])); return r; });
  const setBestRes = (v: boolean) => run(async () => { const r = await setGameRes(v); setGr(await getGameRes()); return r; });
  const setBigArt = (v: boolean) => run(async () => { const r = await setSteamUi(v); setSui(await getSteamUi()); if (r.ok && r.restart) { const g = await restartGamemode(); return { ok: true, message: `${r.message} ${g.message}` }; } return r; });
  const setLiveNow = (k: string, v: number) => run(async () => { const r = await setLive(k, v); setLive_(await getLive()); return r; });
  // An AMD or Intel eGPU needs neither the patched nvidia-open build (the long part of an install)
  // nor the GBM-scanout gamescope (that exists only to fix the NVIDIA scan-out corruption).
  // Everything else - hot-plug attach, safe detach, cable-pull recovery, the session fallback,
  // audio follow - is vendor-neutral and is still installed.

  return {
    setAwakeNow, setBestRes, setBigArt, needs, wants, tab, setTab_, setTab, nv, setNv, nvEdit, setNvEdit_, setNvEdit, live, setLive_, amd, setAmdS, amdEdit, setAmdEdit, ags, setAgs, pr,
    setPr, gs, setGs, logOpen, setLogOpen, su, setSu, up, setUp, tv, setTv, trm, setTrm, vram, setVram, cecAdv, setCecAdv, lab, setLab, drv, setDrv,
    drvPick, setDrvPick, perGame, setPerGame, labScope, setLabScope, loadDrv, vers, setVers, pickVer, setPickVer, tpad, setTpad, ad, setAd, mm, setMm,
    usb4, setUsb4, report, setReport, share, setShare, gr, setGr, sui, setSui, lpad, setLpad, gk, setGk, shaders, setShaders, awake, setAwake, tr, setTr,
    staleChecked, s, setS, scr, setScr, msg, setMsg, busyNow, setBusy, busy, pl, setPl, off, setOff, clk, setClk, pt, setPt, xoff, setXoff, intro,
    setIntro, introAsked, refresh, vend, gameUp, keepFocus, lock, running, run, gear, nvb, tel, plMin, plStep, plNow, plOk, xg, xgCap, clkMax, xgTop, xgLive,
    ptNow, xoffNow, lightOn, introTimer, endIntro, lightFx, clkNow, controlsOk, egpuMounted, tvWakes, askUninstall, WHAT, withConflictCheck,
    withKernelAsk, confirmInstall, confirmInstallNow, driverMissing, behind, needsInstall, updateReady, installFor, installClick, noticeRows, reportRows,
    xgRows, powerRows, shaderRows, presetRows, labRows, labScreenRows, undervoltRows, perfRows, driverLabRows, modRows, vramRows, askAttach, askDetach,
    askScreen, askBeta, askMain, askBack, setNvCec, nvCur, saveNv, amdCur, saveAmd, amdOnce, amdCard, amdCaps, gmRow, resultRows, nvExtraRows,
    amdExtraRows, setVrr, setLiveNow, plMax, clkMin,
  };
}
type Buddy = ReturnType<typeof useBuddy>;

// The classic look: one side panel with a page switcher (Setup > "New look" off)
function Classic() {
  const {
    tab, setTab, nv, setNv, setNvEdit, live, setLive_, amd, setAmdS, setAmdEdit, ags, gs, logOpen, setLogOpen, su, up, tv, trm, setTrm, cecAdv, setCecAdv,
    lab, setLab, drv, setDrv, loadDrv, vers, setVers, pickVer, setPickVer, tpad, setTpad, ad, usb4, gr, sui, lpad, setLpad, gk, setGk,
    awake, tr, s, scr, setScr, msg, setMsg, busy, refresh, gameUp, keepFocus, lock, run, gear, nvb, tel, xg, xgCap, xgLive, tvWakes,
    askUninstall, confirmInstall, behind, installFor, noticeRows, reportRows, xgRows, powerRows, shaderRows, presetRows, labRows, labScreenRows,
    undervoltRows, perfRows, driverLabRows, modRows, vramRows, askAttach, askDetach, askScreen, askBeta, askMain, askBack, setNvCec, nvCur, saveNv,
    amdCur, saveAmd, amdCard, amdCaps, gmRow, resultRows, nvExtraRows, amdExtraRows, setVrr, setAwakeNow, setBestRes, setBigArt,
  } = useBuddy();

  return (
    <>
      <PanelSection>
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={() => setTab(tab === "main" ? "details" : "main")}>{tab === "main" ? "Show details" : "Back to main"}</ButtonItem>
        </PanelSectionRow>
        {tab !== "setup" && (
          <PanelSectionRow>
            <ButtonItem layout="below" onClick={() => setTab("setup")}>Setup &amp; updates</ButtonItem>
          </PanelSectionRow>
        )}
        {/* NVIDIA settings one press from the front page (every NVIDIA install, both app variants) */}
        {tab !== "amd" && su?.installed_version && su.installed_vendor === "amd" && (
          <PanelSectionRow>
            <ButtonItem layout="below" onClick={() => { setAmdEdit(null); setTab("amd"); }}>Adrenaline Settings</ButtonItem>
          </PanelSectionRow>
        )}
        {tab !== "nvidia" && su?.installed_version && su.installed_vendor !== "amd" && (
          <PanelSectionRow>
            <ButtonItem layout="below" onClick={() => { setNvEdit(null); setTab("nvidia"); }}>NVIDIA settings</ButtonItem>
          </PanelSectionRow>
        )}
        {tab === "main" && !!trm?.routes.length && (
          <PanelSectionRow>
            <ButtonItem layout="below" onClick={() => setTab("tv")}>TV controls</ButtonItem>
          </PanelSectionRow>
        )}
      </PanelSection>
      {tab === "main" && (
        <PanelSection title={nvb ? "GPU" : "eGPU"}>
          <PanelSectionRow><div className={staticClasses.Text}>{s ? (nvb ? `${gpuName(tel["name"]) || "NVIDIA GPU"} · ${s.driver_loaded ? `driver ${tel["driver_version"] ?? ""}` : "driver not loaded"}${s.game_mode ? "" : " · Desktop"}` : stateLine(s)) : "Loading…"}</div></PanelSectionRow>
          {noticeRows()}
          {!nvb && !!s?.resets?.count && <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>This device was reset by its hardware {s.resets.count === 1 ? "once" : `${s.resets.count} times`} while the eGPU was connected (last: {s.resets.last}). Always use Safe Detach before unplugging.</div></PanelSectionRow>}
          {s && !s.game_mode && <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>In Desktop mode use the {appName()} desktop app.</div></PanelSectionRow>}
          {!nvb && gameUp && s?.game_mode && <PanelSectionRow><div style={{ fontSize: "12px", color: "#f0b429" }}>A game is running. Exit it first to switch screens, attach or detach the eGPU: each of these restarts Game Mode.</div></PanelSectionRow>}
          {!nvb && <>
          {s?.attach_pending && <PanelSectionRow><div style={{ fontSize: "12px" }}>eGPU plugged in. Close the game, then press Attach.</div></PanelSectionRow>}
          <PanelSectionRow>
            <ButtonItem layout="below" disabled={busy || !s?.game_mode || gameUp || (s?.present && (s?.on_egpu || s?.egpu_handheld))} onClick={askAttach}>Attach eGPU</ButtonItem>
          </PanelSectionRow>
          {s?.game_mode && (s.on_egpu || s.egpu_handheld) && !s.output.startsWith("eDP") && su?.installed_vendor !== "amd" && (
            <PanelSectionRow><Focusable flow-children="row" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "13px" }}>
              <span>Game Mode is on {screenName(s)}</span>{gear(s.output.split(",")[0], screenName(s))}</Focusable></PanelSectionRow>)}
          {s?.game_mode && (s.on_egpu || s.egpu_handheld) && screenTargets(s, tvWakes).filter((t) => t.name !== s.output).map((t) => (
            <PanelSectionRow key={t.name}><Focusable flow-children="row" style={{ position: "relative" }}><ButtonItem layout="below" disabled={busy || gameUp}
              onClick={() => askScreen(t)}>
                {/* picture above the text: beside it, the text was squeezed into a narrow column */}
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}><span style={{ flex: "0 0 auto" }}>{(t as any).photo ? <Pic {...(t as any).photo} width={96} minH={40} /> : <span dangerouslySetInnerHTML={{ __html: t.icon }} />}</span>
                  {/* the handheld: bigger outline, its exact model under it, smaller text */}
                  {t.name === "eDP-1" && HH_NAME && <div style={{ fontSize: "10px", opacity: 0.6, marginTop: "-4px" }}>{HH_NAME}</div>}
                  <div style={{ textAlign: "center", fontSize: t.name === "eDP-1" ? "12px" : undefined }}>Show Game Mode on {t.label}{t.xr && <span style={{ fontSize: "10px", background: "#1a9fff", borderRadius: "2px", padding: "0 4px", marginLeft: "6px" }}>XR</span>}
                    <div style={{ fontSize: "11px", opacity: 0.7 }}>{t.detail}</div></div></div></ButtonItem>
              {t.name !== "eDP-1" && su?.installed_vendor !== "amd" && gear(t.name, t.label, { position: "absolute", top: "6px", right: "6px" })}</Focusable></PanelSectionRow>
          ))}
          <PanelSectionRow>
            <ButtonItem layout="below" disabled={busy || !s?.game_mode || !s?.present || gameUp} onClick={askDetach}>Safe Detach</ButtonItem>
          </PanelSectionRow>
          {gmRow()}
          </>}
          {resultRows()}
          <PanelSectionRow><ButtonItem layout="below" disabled={busy || !!su?.busy} onClick={() => run(() => checkUpdate(false))}>Check for updates</ButtonItem></PanelSectionRow>
          {su?.installed_version && <PanelSectionRow><ButtonItem layout="below" disabled={busy || !!su?.busy} onClick={async () => setVers(vers ? null : await getVersions())}>{vers ? "▾" : "▸"} Install another version</ButtonItem></PanelSectionRow>}
          {vers && (vers.versions.length ? <>
            <PanelSectionRow><DropdownItem label="Version (last 5)" rgOptions={vers.versions.map((v) => ({ data: v, label: v }))} selectedOption={pickVer || vers.versions[0]} onChange={(o) => setPickVer(String(o.data))} /></PanelSectionRow>
            <PanelSectionRow><ButtonItem layout="below" disabled={busy || !!su?.busy} onClick={() => { const v = pickVer || vers.versions[0];
              showModal(<ConfirmModal strTitle={`Install ${v}?`} strDescription={`EGPU Buddy ${v} replaces ${vers.installed}: system files and plugin. The NVIDIA driver is not changed. Takes a minute or two; the plugin reloads.`} strOKButtonText="Install" strCancelButtonText="Cancel"
                onOK={() => run(() => installVersion(v))} />); }}>{`Install ${pickVer || vers.versions[0]}`}</ButtonItem></PanelSectionRow>
          </> : <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>{(vers as { error?: string }).error || "No other versions yet: from this version on, each new release is added here (up to 5)."}</div></PanelSectionRow>)}
          {su?.installed_version && (
            <>
              <PanelSectionRow>
                <ButtonItem layout="below" disabled={busy || !!su?.busy} onClick={askUninstall}>Uninstall</ButtonItem>
              </PanelSectionRow>
            </>
          )}
          <PanelSectionRow><div style={{ fontSize: "11px", opacity: 0.7 }}>{appName()} {PLUGIN_VERSION}{nvb ? " (experimental)" : ""}{su && !su.installed_version ? " · not installed" : ""} · {up ? (up.available ? `update ${up.available} available` : up.checked ? "up to date" : "update check pending") : "…"}{up?.auto_update ? " · auto-update on" : " · auto-update off"}</div></PanelSectionRow>
        </PanelSection>
      )}
      {tab === "details" && !s && (
        <PanelSection title={nvb ? "GPU details" : "eGPU details"}>
          <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>No eGPU connected. Setup, updates and uninstall are still available above.</div></PanelSectionRow>
        </PanelSection>
      )}
      {tab === "details" && s && (
        <>
          <PanelSection title={nvb ? "GPU details" : "eGPU details"}>
            {!s.present ? (
              <>
                <PanelSectionRow><div className={staticClasses.Text}>{nvb ? "No NVIDIA card found (the driver is ready for one)." : "eGPU not connected."}</div></PanelSectionRow>
                <Row k="Session" v={s.game_mode ? "Game Mode on handheld" : "Desktop"} />
              </>
            ) : (
            <>
              {/* the dock on its own row: "ASUS ROG XG Mobile · RTX 5070 Ti Laptop GPU" on one row was cut off on the panel */}
              {s.dock && <Row k="Dock" v={s.dock} />}
              <Row k="GPU" v={gpuName(tel["name"]) || (s.present ? s.bdf : "absent")} />
              <Row k="Driver" v={s.driver_loaded ? `nvidia ${tel["driver_version"] ?? ""}` : "not loaded"} />
              <Row k="PCIe" v={s.present ? `${s.link.speed} x${s.link.width}` : ""} />
              {!nvb && ad?.usb4 && usb4.total !== undefined && (
                <PanelSectionRow><div style={{ padding: "6px 8px", borderRadius: "4px", fontSize: "12px",
                  background: usb4.slow ? "#3a2a14" : "#1a3a57", border: `1px solid ${usb4.slow ? "#e3a33b" : "#1a9fff"}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ fontWeight: 600 }}>USB4 link</span><b>{usb4.total} Gb/s · {usb4.lanes} × {usb4.per_lane}</b></div>
                  <div style={{ opacity: 0.85, marginTop: "2px" }}>{usb4.slow ? (usb4.lanes! < 2 ? "1 lane: check the cable or port" : "slow link: check the cable or port") : usb4.name}</div>
                </div></PanelSectionRow>
              )}
              <Row k="Session" v={nvb ? (s.game_mode ? "Game Mode" : "Desktop") : s.game_mode ? (s.on_egpu ? `Game Mode on ${screenName(s)}` : s.egpu_handheld ? `${s.output.startsWith("eDP") ? "Handheld" : screenName(s)} + eGPU` : "Game Mode on panel") : "Desktop"} />
              {/* one row per screen: a joined list got cut off on the panel */}
              {(scr?.length ? scr : s.displays.map((d) => ({ connector: d.name, name: d.model, state: d.enabled ? "" : "off" }))).map((x) => (
                <Row key={x.connector} k={x.name || x.connector}
                  v={[screenState[x.state], x.connector.startsWith("HDMI") ? "HDMI" : x.connector.startsWith("DP") ? "DisplayPort" : x.connector].filter(Boolean).join(" · ")} />
              ))}
              {scr?.some((x) => x.ddc) && <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => run(async () => { const r = await wakeScreens(); getScreens().then(setScr).catch(() => {}); return r; })}>Wake screens</ButtonItem></PanelSectionRow>}
              <Row k="Audio" v={nvb ? audioName(s.audio_sink, s.bdf).replace(/^eGPU/, "GPU") : audioName(s.audio_sink, s.bdf)} />
              <Row k="Temp" v={tel["temperature.gpu"] ? `${tel["temperature.gpu"]} °C` : ""} />
              <Row k="Power" v={tel["power.draw"] ? (Number.isFinite(Number(tel["power.limit"])) ? `${Math.round(Number(tel["power.draw"]))} / ${Math.round(Number(tel["power.limit"]))} W` : xgLive.target ? `${Math.round(Number(tel["power.draw"]))} / ${xgLive.target} W target` : xgCap !== null ? `${Math.round(Number(tel["power.draw"]))} / ${xgCap} W cap` : `${Math.round(Number(tel["power.draw"]))} W`) : ""} />
              <Row k="Core / mem" v={tel["clocks.gr"] ? `${tel["clocks.gr"]} / ${tel["clocks.mem"]} MHz` : ""} />
              <Row k="VRAM" v={tel["memory.used"] ? `${tel["memory.used"]} / ${tel["memory.total"]} MiB` : ""} />
              <Row k="Load" v={tel["utilization.gpu"] ? `${tel["utilization.gpu"]} %` : ""} />
              <Row k="Fan" v={tel["fan.speed"] && Number.isFinite(Number(tel["fan.speed"])) ? `${tel["fan.speed"]} %` : (tel["name"] && s.dock ? (xg ? `${s.xgm?.fan ?? "auto"} mode (set in the XG Mobile; its speed is not readable)` : "run by the dock (not readable on Linux)") : "")} />
            </>
            )}
          </PanelSection>
          {(
            <PanelSection title="Support report">
          {reportRows()}
            </PanelSection>
          )}
          {s.present && xg && s.driver_loaded && (
            <PanelSection title="XG Mobile">
          {xgRows()}
            </PanelSection>
          )}
          {powerRows()}
        </>
      )}
      {tab === "setup" && <PanelSection title="Look"><PanelSectionRow><LookSwitch /></PanelSectionRow></PanelSection>}
      {tab === "setup" && (
        <PanelSection title="System integration">
          {su?.unsupported && <PanelSectionRow><div style={{ fontSize: "12px", color: "#ff6b6b" }}>{su.unsupported}</div></PanelSectionRow>}
          <PanelSectionRow><div style={{ fontSize: "12px" }}>
            {su ? (su.installed_version ? (behind ? "Installed — press Install to finish updating" : "Installed") : "Not installed") : "…"}
          </div></PanelSectionRow>
          {su?.untested && <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>Hardware: {su.untested.split("\n").join("; ")}. {su.accepted_untested ? "Risk notice accepted." : "Risk notice not accepted yet."}</div></PanelSectionRow>}
          {su?.cmdline_missing && <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>Kernel parameters not active: {su.cmdline_missing}</div></PanelSectionRow>}
          {!!su?.kernel_choices?.length && <PanelSectionRow><ButtonItem layout="below" disabled={busy || !!su.busy} onClick={() => showModal(<KernelModal choices={su!.kernel_choices!} ok="Apply" />)}>Startup settings</ButtonItem></PanelSectionRow>}
          <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>Reinstalls everything the first run installs. Safe to run again.</div></PanelSectionRow>
          {su?.busy && <PanelSectionRow><Progress pct={su.progress} title="Installing" step={su.step} started={su.started} expect={su.expect} /></PanelSectionRow>}
          {su && !su.unsupported && !su.busy && su.rc !== null && <PanelSectionRow><div style={{ fontSize: "12px", color: su.rc === 0 ? "#4caf50" : "#ff6b6b" }}>{su.rc === 0 ? "Finished." : su.setup_error || `Failed (rc ${su.rc}).`}</div></PanelSectionRow>}

          {nvb ? (<>
            <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.85 }}>NV GPU Buddy (experimental): EGPU Buddy for a built-in NVIDIA card. eGPU features are not part of this mode, and it only takes the updates marked for it.</div></PanelSectionRow>
            <PanelSectionRow><ButtonItem layout="below" disabled={busy || !!su?.busy} onClick={() => confirmInstall("Reinstall / update NV GPU Buddy", () => installSystem(false))}>Reinstall / update system integration</ButtonItem></PanelSectionRow>
          </>) : (<>
          {/* The choice is made UP FRONT, not detected. The point of this app is that it is set up in
              advance so the eGPU mounts by itself when it is finally connected - so on a machine that
              has never been set up there is usually nothing plugged in to detect, and asking is the only
              honest thing to do. Detection is used afterwards only to catch a wrong answer. */}
          {!su?.installed_version && (
            <PanelSectionRow>
              <div style={{ fontSize: "12px", opacity: 0.9 }}>
                <b>Which eGPU will you connect?</b> Pick one now - it only decides whether the NVIDIA driver is
                built. The eGPU does not need to be plugged in, and you can run the other install later if you
                change cards.
              </div>
            </PanelSectionRow>
          )}

          <PanelSectionRow>
            <ButtonItem layout="below" disabled={busy || !!su?.busy} onClick={() => su?.installed_version && su.installed_vendor !== "amd" ? confirmInstall("Reinstall / update", () => installSystem(false)) : installFor("nvidia")}>
              {su?.installed_version ? (su.installed_vendor === "amd" ? "Switch to the NVIDIA install (builds the driver)" : "Reinstall / update system integration") : "NVIDIA eGPU - install (builds the driver)"}
            </ButtonItem>
          </PanelSectionRow>
          {!su?.installed_version && (
            <PanelSectionRow>
              <div style={{ fontSize: "11px", opacity: 0.7 }}>
                Builds the patched NVIDIA driver and the gamescope scan-out fix. Takes several minutes.
              </div>
            </PanelSectionRow>
          )}

          <PanelSectionRow>
            <ButtonItem layout="below" disabled={busy || !!su?.busy} onClick={() => installFor("amd")}>
              {su?.installed_version ? (su.installed_vendor === "amd" ? "Reinstall / update (AMD / Intel, beta)" : "Switch to the AMD / Intel install (beta; removes the NVIDIA driver)") : "AMD / Intel eGPU (beta) - install (no driver build)"}
            </ButtonItem>
          </PanelSectionRow>
          <PanelSectionRow>
            <div style={{ fontSize: "11px", opacity: 0.7 }}>
              Skips the NVIDIA driver build and the NVIDIA-only gamescope fix. Keeps hot-plug, safe detach,
              cable-pull recovery, audio follow and the flood protections. Beta: not yet tested on real AMD or
              Intel hardware.
            </div>
          </PanelSectionRow>

          {su?.installed_version && su.installed_vendor === "amd" && su.egpu_on_bus === "nvidia" && (
            <PanelSectionRow>
              <div style={{ fontSize: "12px", color: "#ffb300" }}>
                An NVIDIA eGPU is connected, but this machine was set up with the AMD install, which skips the
                NVIDIA driver. Run the NVIDIA install above to add it.
              </div>
            </PanelSectionRow>
          )}
          {su?.installed_version && su.installed_vendor !== "amd" && (su.egpu_on_bus === "amd" || su.egpu_on_bus === "intel") && (
            <PanelSectionRow>
              <div style={{ fontSize: "12px", color: "#ffb300" }}>
                A non-NVIDIA eGPU is connected. The NVIDIA driver this install built is not used by it - the
                AMD / Intel install above suits this machine better.
              </div>
            </PanelSectionRow>
          )}
          </>)}
          <PanelSectionRow>
            <ButtonItem layout="below" disabled={busy || !!su?.busy || !su?.installed_version} onClick={askUninstall}>Uninstall system integration</ButtonItem>
          </PanelSectionRow>
          {su?.log && <PanelSectionRow><ButtonItem layout="below" onClick={() => setLogOpen(logOpen === "setup" ? "" : "setup")}>{logOpen === "setup" ? "Hide install log" : "Show install log"}</ButtonItem></PanelSectionRow>}
          {su?.log && logOpen === "setup" && <PanelSectionRow><div style={{ fontSize: "10px", whiteSpace: "pre-wrap", opacity: 0.8 }}>{su.log}</div></PanelSectionRow>}
        </PanelSection>
      )}
      {tab === "setup" && tr?.available && (
        <PanelSection title="NVIDIA driver">
          <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.85 }}>
            Supported cards: {SERIES} (driver {tr.main}); GTX 10 (driver {tr.gtx10}, testing).
          </div></PanelSectionRow>
          {tr.fit && <PanelSectionRow><div style={{ fontSize: "12px", color: "#f0b429" }}>{fitLine(tr)}.</div></PanelSectionRow>}
          {(tr.fit === "needs-580" || tr.fit === "needs-main") && <PanelSectionRow><ButtonItem layout="below" disabled={busy || tr.running || !!su?.busy || gameUp || !s?.game_mode}
            onClick={() => fitDialog(tr, undefined, run)}>Install the driver for this card</ButtonItem></PanelSectionRow>}
          <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.85 }}>
            Main driver: {tr.main}.{tr.current === "beta" && tr.beta_now ? ` Beta: ${tr.beta_now}.` : ""} Running now: {tr.installed || "not installed"}.
          </div></PanelSectionRow>
          <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.85 }}>
            {tr.current === "gtx10" ? `You are on the GTX 10 series driver (testing). NVIDIA CEC, the VRAM test patch and the Driver Lab belong to the main driver and are not available on it.`
              : tr.current === "beta" ? `You are on the beta driver ${tr.beta_now}: NVIDIA's newest release with EGPU Buddy's patches carried over by the Driver Lab. "Switch to driver ${tr.main}" goes back to the main driver.`
              : tr.beta_ready ? `Beta: NVIDIA ${tr.beta_ready}. The Driver Lab carried EGPU Buddy's patches over to it and built it on this device. Not tested by EGPU Buddy yet; if it does not come up, your current driver comes back by itself.`
              : tr.beta ? `Beta: NVIDIA ${tr.beta}, found by the Driver Lab's daily check: ${tr.beta_class === "A" ? "EGPU Buddy's patches carry over (the recipe is being prepared)" : tr.beta_class === "B" ? "the patches apply, a review by hand is needed" : "the patches do not carry over yet"}.`
              : tr.watch ? "Beta: none. The Driver Lab checks NVIDIA for a newer driver every day." : "Beta: none. Turn on the Driver Lab's release watch (NVIDIA settings > Advanced Tinkering) to check NVIDIA for newer drivers every day."}
          </div></PanelSectionRow>
          {tr.beta_ready && tr.current !== "beta" && tr.current !== "gtx10" && !tr.fit && (
            <PanelSectionRow><ButtonItem layout="below" disabled={busy || tr.running || !!su?.busy || gameUp || !s?.game_mode}
              onClick={askBeta}>Try beta driver {tr.beta_ready}</ButtonItem></PanelSectionRow>
          )}
          {tr.message && <PanelSectionRow><div style={{ fontSize: "12px", color: tr.state === "failed" ? "#ff6b6b" : tr.state === "kept" ? "#4caf50" : "#f0b429" }}>{tr.message}</div></PanelSectionRow>}
          {(tr.current !== "main" || tr.main_update) && !tr.fit && !(tr.current === "gtx10" && tr.card) && (
            <PanelSectionRow><ButtonItem layout="below" disabled={busy || tr.running || !!su?.busy || gameUp || !s?.game_mode}
              onClick={askMain}>Switch to driver {tr.main}</ButtonItem></PanelSectionRow>
          )}
          {tr.current === "gtx10" && !!tr.back && !tr.fit && (
            <PanelSectionRow><ButtonItem layout="below" disabled={busy || tr.running || gameUp || !s?.game_mode}
              onClick={askBack}>{`Return to the previous driver ${tr.back}`}</ButtonItem></PanelSectionRow>
          )}
          {/* 610 / 615 are no longer offered (owner, 2026-12-02): a return only to the 620 build an update replaced */}
          {tr.current === "main" && !!tr.back && /^620\./.test(tr.back) && tr.back !== tr.main && (
            <PanelSectionRow><ButtonItem layout="below" disabled={busy || tr.running || gameUp || !s?.game_mode}
              onClick={askBack}>{`Return to the previous driver ${tr.back}`}</ButtonItem></PanelSectionRow>
          )}
          {tr.log && <PanelSectionRow><ButtonItem layout="below" onClick={() => setLogOpen(logOpen === "trial" ? "" : "trial")}>{logOpen === "trial" ? "Hide driver log" : "Show driver log"}</ButtonItem></PanelSectionRow>}
          {tr.log && logOpen === "trial" && <PanelSectionRow><div style={{ fontSize: "10px", whiteSpace: "pre-wrap", opacity: 0.8 }}>{tr.log}</div></PanelSectionRow>}
        </PanelSection>
      )}
      {tab === "setup" && !nvb && s?.present && s.game_mode && (
        <PanelSection title="Game screen">
          <PanelSectionRow><DropdownItem label="Play games on" disabled={busy || gameUp}
            selectedOption={s.output && s.output !== "*" ? s.output : "eDP-1"}
            rgOptions={screenTargets(s, tvWakes).map((t) => ({ data: t.name, label: t.name === "eDP-1" ? "Handheld screen (games on the eGPU)" : t.label }))}
            onChange={(o) => { if (o.data !== s.output) run(() => setGameScreen(o.data)); }} /></PanelSectionRow>
          <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>{gameUp ? "Exit the game first: switching screens restarts Game Mode." : "Switching restarts Game Mode on the chosen screen (dark for a few seconds)."}</div></PanelSectionRow>
          <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>XR glasses passthrough: glasses plugged into the handheld's USB-C show your eGPU games, with no HDMI-to-USB-C adapter on the eGPU needed.</div></PanelSectionRow>
        </PanelSection>
      )}
      {tab === "setup" && awake && (
        <PanelSection title="Sleep">
          <PanelSectionRow><ToggleField label="Keep awake" disabled={!awake.egpu && !awake.enabled} description={`Off by default. On: while the eGPU is plugged in, the machine never goes to sleep by itself (Steam's sleep timers are set to Never and put back when you switch it off). The Sleep button still works, and screens still turn off when idle and wake on mouse, keyboard or controller. Without an eGPU it pauses and comes back with the eGPU.${awake.enabled && !awake.egpu ? " Paused: no eGPU plugged in." : ""}`}
            checked={awake.enabled} onChange={setAwakeNow} /></PanelSectionRow>
        </PanelSection>
      )}
      {tab === "setup" && gr && (
        <PanelSection title="Games">
          <PanelSectionRow><ToggleField label="Best resolution and refresh rate on every screen" description="On by default. Steam runs big external screens (XR glasses in ultrawide, 1440p, 4K) at 1920x1080 and starts games there with black bars. With this on, Game Mode uses each screen's highest resolution and refresh rate, follows the glasses into and out of ultrawide, and games start at the screen's size. Games you set yourself are left alone; switching this off leaves Steam's settings as they are." checked={gr.enabled} onChange={setBestRes} /></PanelSectionRow>
        </PanelSection>
      )}
      {tab === "setup" && !nvb && gk?.available && (() => {
        const tog = (key: string, v: boolean) => run(async () => { const r = await setGpuKeep(key, v); const g = await getGpuKeep(); setGk(g); await tabPrefs(g); return r; });
        return (<PanelSection title="eGPU and handheld (needs testing)">
          <PanelSectionRow><ToggleField label="Keep each GPU's shaders" checked={gk.shader_keep} disabled={busy} onChange={(v) => tog("shader_keep", v)}
            description="Off by default. Steam deletes the other GPU's compiled shaders on every switch between the eGPU and the handheld, so games show Processing Vulkan shaders again. On: each GPU keeps its own, and the memory Steam leaves behind at each restart is cleared. Takes effect at the next Game Mode start." /></PanelSectionRow>
          <PanelSectionRow><ButtonItem layout="below" onClick={() => setTab("shaders")}>Shader caches</ButtonItem></PanelSectionRow>
          <PanelSectionRow><ToggleField label="Game settings per GPU" checked={gk.game_presets_on} disabled={busy} onChange={(v) => tog("game_presets_on", v)}
            description="Off by default. On: the settings files you pick for a game are kept once for the eGPU and once for the handheld, and swapped at each switch (for example High on the eGPU, Low on the handheld)." /></PanelSectionRow>
          {gk.game_presets_on && <PanelSectionRow><ButtonItem layout="below" onClick={() => setTab("presets")}>Settings files ({gk.presets.length})</ButtonItem></PanelSectionRow>}
          <PanelSectionRow><ToggleField label="EGPU Buddy tab in Quick Access" checked={gk.qam_tab} disabled={busy} onChange={(v) => tog("qam_tab", v)}
            description="Off by default. On: EGPU Buddy gets its own icon in the Quick Access menu, next to Decky's. It stays in Decky's list too." /></PanelSectionRow>
          {gk.qam_tab && <PanelSectionRow><ToggleField label="Only while an eGPU is attached" checked={gk.qam_tab_egpu_only} disabled={busy} onChange={(v) => tog("qam_tab_egpu_only", v)}
            description="Off by default. On: the icon shows when an eGPU is plugged in and goes away when it is not." /></PanelSectionRow>}
        </PanelSection>);
      })()}
      {tab === "shaders" && (
        <PanelSection title="Shader caches">
          <PanelSectionRow><ButtonItem layout="below" onClick={() => setTab("setup")}>Back to setup</ButtonItem></PanelSectionRow>
          {shaderRows()}
        </PanelSection>
      )}
      {tab === "presets" && gk && (
        <PanelSection title="Game settings per GPU">
          <PanelSectionRow><ButtonItem layout="below" onClick={() => setTab("setup")}>Back to setup</ButtonItem></PanelSectionRow>
          {presetRows()}
        </PanelSection>
      )}
      {tab === "setup" && nv?.available && (
        <PanelSection title="NVIDIA settings (experimental)">
          <PanelSectionRow><ButtonItem layout="below" onClick={() => { setNvEdit(null); setTab("nvidia"); }}>Open NVIDIA settings</ButtonItem></PanelSectionRow>
          <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>{nv.active ? "Some settings are changed from their defaults." : "All on their defaults: nothing is changed."}</div></PanelSectionRow>
        </PanelSection>
      )}
      {tab === "nvidia" && nv?.available && (() => {
        const cur = nvCur;
        return (<PanelSection title="NVIDIA settings (experimental)">
          <PanelSectionRow><ButtonItem layout="below" onClick={() => setTab("setup")}>Back to setup</ButtonItem></PanelSectionRow>
          {gs?.running && (() => { const st = Object.values(gs.settings ?? {}), on = st.filter((x) => x.state === "active").length, set = st.filter((x) => x.state !== "default").length;
            return <PanelSectionRow><div style={{ fontSize: "12px", padding: "6px 8px", borderRadius: "4px", background: "#1a3a57", border: "1px solid #1a9fff" }}>
              <b>Running: {gs.game}</b><div style={{ opacity: 0.85, marginTop: "2px" }}>{set ? `${on} of ${set} changed setting${set > 1 ? "s" : ""} active in this game.` : "Every setting is on its default."}</div></div></PanelSectionRow>; })()}
          <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>{nvb ? "Global settings for every game Steam starts on the NVIDIA GPU; a setting on its default changes nothing." : "Global settings for every game that renders on the NVIDIA eGPU. Games on the handheld's own GPU never get them; a setting on its default changes nothing."}</div></PanelSectionRow>
          {NV_ROWS.map((r) => <PanelSectionRow key={r.key}><DropdownItem layout="below" label={r.label} description={r.key === "power" ? r.desc : `Next game launch. ${r.desc}`} disabled={lock}
            selectedOption={cur[r.key] ?? r.opts[0][0]} rgOptions={r.opts.map(([d, l]) => ({ data: d, label: l }))}
            onChange={(o) => { if (keepFocus) ui(`nvidia pick ${r.key} = ${o.data}`); saveNv({ ...cur, [r.key]: o.data }); }} />
            {gs?.running && <GameState st={gs.settings?.[r.key]} />}</PanelSectionRow>)}
          {nvExtraRows()}
          {msg && <PanelSectionRow><div style={{ fontSize: "12px" }}>{msg}</div></PanelSectionRow>}
          {gameUp && <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.85 }}>A game is running: it keeps its settings until you start it again. For an instant change use System settings (live) below.</div></PanelSectionRow>}
          <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>{nv.loader === "loaded" ? "Changes apply the next time a game starts; no restart." : nvb ? "First time only: Steam restarts once so it starts with the settings loader. After that, changes apply at the next game launch." : "First time only: Game Mode restarts once so Steam starts with the settings loader. After that, changes apply at the next game launch."}</div></PanelSectionRow>
          <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => saveNv({ ...(nv.defaults ?? {}) })}>Restore defaults</ButtonItem></PanelSectionRow>
          {nv.enabled && <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => run(async () => { const r = await nvidiaOff(); setNv(await getNvidia()); setNvEdit(null); return r; })}>Turn off completely</ButtonItem></PanelSectionRow>}
          {!!nv.games?.length && <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>{nv.games.length} game(s) ship their own dxvk.conf; it is read after these settings, so its options win: {nv.games.map((g) => g.game + (g.overridden.length ? ` (own ${g.overridden.join(", ")})` : "")).join(" · ")}</div></PanelSectionRow>}
          <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={async () => setLab(lab ? null : await getNvLab())}>{lab ? "▾" : "▸"} Advanced Tinkering (lab)</ButtonItem></PanelSectionRow>
          {lab && <>
          {labRows()}
            {lab.master && <>
          {labScreenRows()}
              {!xg && <>
          {undervoltRows()}
              </>}
          {perfRows()}
              {tr?.current !== "gtx10" && <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={async () => { if (drv) setDrv(null); else await loadDrv(); }}>{drv ? "▾" : "▸"} Driver Lab</ButtonItem></PanelSectionRow>}
              {drv && <>
          {driverLabRows()}
              </>}
              <PanelSectionRow><div style={{ fontSize: "11px", opacity: 0.6 }}>Planned, not in this version: {lab.planned.join(" · ")}.</div></PanelSectionRow>
            </>}
          </>}
          <PanelSectionRow><div style={{ fontSize: "11px", opacity: 0.65 }}>* Experimental. Done with what Linux offers: DXVK and vkd3d-proton (Proton games), the NVIDIA driver's own options and NVIDIA's clock control, handed to each game as it starts (Steam games and non-Steam games added to Steam). A game's own launch options and dxvk.conf always win; EGPU_NVT_OFF=1 as a launch option keeps one game out. Not yet: FXAA, texture filtering quality, page flipping.</div></PanelSectionRow>
        </PanelSection>);
      })()}
      {tab === "nvidia" && sui?.available && (
        <PanelSection title="Steam menu">
          <PanelSectionRow><ToggleField label={nvb ? "Big Art mode menu fix (NVIDIA)" : "Big Art mode menu fix (NVIDIA eGPU)"} description={`Off by default. On ${nvb ? "an NVIDIA GPU" : "the NVIDIA eGPU"} Steam's interface compositor cannot start, so in Big Art mode the main menu slides in over a black bar. On: ${appName()} supplies what it is missing, on the NVIDIA GPU; no Steam file is changed. Applies when ${nvb ? "Steam restarts" : "Game Mode restarts"}.${sui.enabled && sui.route ? (sui.active ? " Active now." : " Not active yet: restart Game Mode.") : ""}${sui.gpu_webviews === false ? (sui.enabled ? " Steam's GPU drawing for its interface is off (Steam turns it off after its interface crashes): turned back on at the next Game Mode start." : " Steam's GPU drawing for its interface is off: turning the fix on also turns it back on.") : ""}`}
            checked={!!sui.enabled} onChange={setBigArt} /></PanelSectionRow>
        </PanelSection>
      )}
      {tab === "amd" && amd?.available && (() => {
        const cur = amdCur, c = amdCard, caps = amdCaps;
        return (<PanelSection title="Adrenaline Settings (experimental)">
          <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>Global settings for every game that renders on the AMD eGPU{c.name ? ` (${c.name})` : ""}. Games on the handheld's own GPU never get them; a setting on its default changes nothing.</div></PanelSectionRow>
          {ags?.running && (() => { const st = Object.values(ags.settings ?? {}), on = st.filter((x) => x.state === "active").length, set = st.filter((x) => x.state !== "default").length;
            return <PanelSectionRow><div style={{ fontSize: "12px", padding: "6px 8px", borderRadius: "4px", background: "#57301a", border: "1px solid #ff6a1a" }}>
              <b>Running: {ags.game}</b><div style={{ opacity: 0.85, marginTop: "2px" }}>{set ? `${on} of ${set} changed setting${set > 1 ? "s" : ""} active in this game.` : "Every setting is on its default."}</div></div></PanelSectionRow>; })()}
          {AMD_ROWS.filter((r) => r.key !== "afmf_search" || (cur.afmf ?? "off") !== "off").map((r) => <PanelSectionRow key={r.key}><DropdownItem layout="below" label={r.label} description={`Next game launch. ${r.desc}`} disabled={lock}
            selectedOption={cur[r.key] ?? r.opts[0][0]} rgOptions={r.opts.filter(([d]) => d !== "al2" || amd.al2 || cur[r.key] === "al2").map(([d, l]) => ({ data: d, label: l }))}
            onChange={(o) => saveAmd({ ...cur, [r.key]: o.data })} />
            {ags?.running && <GameState st={ags.settings?.[r.key]} />}</PanelSectionRow>)}
          {amdExtraRows()}
          <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>{amd.loader === "loaded" ? "Changes apply the next time a game starts; no restart." : "First time only: Game Mode restarts once so Steam starts with the settings loader. After that, changes apply at the next game launch."}</div></PanelSectionRow>
          <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => saveAmd({ ...(amd.defaults ?? {}) })}>Restore defaults</ButtonItem></PanelSectionRow>
          {amd.afmf?.ours && (cur.afmf ?? "off") === "off" && <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => run(async () => { const r = await amdAfmf(false); setAmdS(await getAmd()); return r; })}>Remove Fluid Motion Frames</ButtonItem></PanelSectionRow>}
          {amd.enabled && <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => run(async () => { const r = await amdOff(); setAmdEdit(null); setAmdS(await getAmd()); return r; })}>Turn off completely</ButtonItem></PanelSectionRow>}
          {msg && <PanelSectionRow><div style={{ fontSize: "12px" }}>{msg}</div></PanelSectionRow>}
          {caps.length > 1 && <PanelSectionRow><DropdownItem layout="below" label="Power limit" disabled={lock}
            description={`Instant. Within the card's own range (${c.cap_min}-${c.cap_max} W). The card goes back to its default (${c.cap_default ?? "?"} W) when it is unplugged or the machine restarts.`}
            selectedOption={c.cap} rgOptions={caps.map((w) => ({ data: w, label: `${w} W${w === c.cap_default ? " (default)" : ""}` }))}
            onChange={(o) => run(async () => { const r = await setAmdCap(o.data); setAmdS(await getAmd()); return r; })} /></PanelSectionRow>}
          {c.name && <>
            <PanelSectionRow><Field label="Smart Access Memory" focusable>{(c.bar_mb ?? 0) > 256 ? `On · ${Math.round((c.bar_mb ?? 0) / 1024)} GB window` : `Off · ${c.bar_mb ?? "?"} MB window`}</Field></PanelSectionRow>
            <PanelSectionRow><Field label="Clock / memory" focusable>{(c.sclk || "?").replace(/mhz/i, " MHz")} / {(c.mclk || "?").replace(/mhz/i, " MHz")}</Field></PanelSectionRow>
            <PanelSectionRow><Field label="Temperature · power" focusable>{c.temp ?? "?"} °C · {c.power ?? "?"} W</Field></PanelSectionRow>
          </>}
          {!c.name && <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>No AMD eGPU attached: the card's power limit and readouts show here when it is.</div></PanelSectionRow>}
          <PanelSectionRow><div style={{ fontSize: "11px", opacity: 0.65 }}>* Experimental. Done with what Linux offers: Mesa's own driver options, DXVK and vkd3d-proton (Proton games), handed to each game Steam starts on the AMD eGPU. A game's own launch options and dxvk.conf always win; EGPU_NVT_OFF=1 as a launch option keeps one game out. Frame limit, tearing, VRR, HDR, scaling (FSR / integer) and sharpness are in Steam's own Performance menu, so they are not repeated here.</div></PanelSectionRow>
        </PanelSection>);
      })()}
      {tab === "amd" && amd && !amd.available && <PanelSection title="Adrenaline Settings"><PanelSectionRow><div style={{ fontSize: "12px" }}>Not installed yet: update EGPU Buddy (Setup &amp; updates).</div></PanelSectionRow><PanelSectionRow><ButtonItem layout="below" onClick={() => setTab("main")}>Back</ButtonItem></PanelSectionRow></PanelSection>}
      {tab === "nvidia" && live?.available && (
        <PanelSection title="System settings (live)">
          <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>Instant, also in a running game. These are Steam's own Game Mode settings (the same switches as its Performance menu), for every game on this screen; Steam's per-game profiles can set them back.</div></PanelSectionRow>
          <PanelSectionRow><DropdownItem label="Frame limit" description="System setting · instant" selectedOption={live.fps ?? 0}
            rgOptions={[0, 30, 40, 45, 60, 72, 90, 120, 144].map((f) => ({ data: f, label: f ? `${f} FPS` : "Off" }))}
            onChange={(o) => run(async () => { const r = await setLive("fps", o.data); setLive_(await getLive()); return r; })} /></PanelSectionRow>
          <PanelSectionRow><ToggleField label="Allow tearing" description="System setting · instant. Vertical sync off for the whole screen." checked={!!live.tearing}
            onChange={(v) => run(async () => { const r = await setLive("tearing", v ? 1 : 0); setLive_(await getLive()); return r; })} /></PanelSectionRow>
          <PanelSectionRow><ToggleField label="Variable refresh rate" description="System setting · instant, on screens that support it (testing on NVIDIA). Turning it on asks to keep it; without an answer it switches back in 15 s." checked={!!live.vrr}
            onChange={setVrr} /></PanelSectionRow>
          <PanelSectionRow><SliderField label="Upscaling sharpness" description="System setting · instant, with Steam's FSR or NIS scaling filter (0 = sharpest)." value={live.sharpness ?? 2} min={0} max={20} step={1}
            onChange={(v) => run(async () => { const r = await setLive("sharpness", v); setLive_(await getLive()); return r; })} /></PanelSectionRow>
        </PanelSection>
      )}
      {tab === "setup" && (
        <PanelSection title="Updates">
          {su?.slow_build && <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>Updating SteamOS or switching it to Beta / Preview can undo EGPU Buddy's Game Mode fixes for a while: the new SteamOS brings its own gamescope. EGPU Buddy's guard carries them over by itself after the next start (about 10-15 minutes; the main page shows it while it works).</div></PanelSectionRow>}
          <PanelSectionRow><ToggleField label="Automatic updates" description="Off (default): a new release is only announced here and you decide when to install it. On: it installs by itself when no game is running." checked={!!up?.auto_update} onChange={(v) => run(() => setAutoUpdate(v))} /></PanelSectionRow>
          <PanelSectionRow><ButtonItem layout="below" disabled={busy || !!su?.busy} onClick={() => run(() => checkUpdate(false))}>Check for updates now</ButtonItem></PanelSectionRow>
          <ReleaseNotes label={up?.available ? `What's new in ${up.available}` : "Release notes"} />
          <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>{up ? (up.available ? `Available: ${up.available}` : (up.checked ? "Up to date." : "Not checked yet.")) + (up.last_error ? ` ${up.last_error}` : "") : "…"}</div></PanelSectionRow>
        </PanelSection>
      )}
      {tab === "setup" && (
        <PanelSection title="Extras (testing)">
          <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>All off by default.</div></PanelSectionRow>
          {modRows()}
          {!nvb && <PanelSectionRow><ToggleField label="USB4 link speed" description="Adds a USB4 row to the Details tab and warns about a slow cable or port." checked={!!ad?.usb4} onChange={(v) => run(async () => { const r = await setAddon("usb4", v); await refresh(); return r; })} /></PanelSectionRow>}
          <PanelSectionRow><ToggleField label="Handheld screen as touchpad" description={`Off by default. While the handheld screen is off because another screen is in use (XR glasses, a monitor or a TV, with or without an eGPU), the whole touchscreen works as a touchpad: pointer, tap to click (two fingers: right click), two-finger scroll, three-finger drag or double tap to drag. Game Mode and the desktop. Desktop only: four fingers up or down show the window previews, a long swipe left or right switches desktop, five fingers spread out show the desktop and pinched in bring the windows back.${tpad?.active ? " Active now." : ""}`} checked={!!tpad?.enabled} onChange={(v) => run(async () => { const r = await setTouchpad(v); setTpad(await getTouchpad()); return r; })} /></PanelSectionRow>
          {tpad?.enabled && <>
            <PanelSectionRow><SliderField label="Touchpad speed" value={tpad?.speed ?? 2} min={0.5} max={4} step={0.25} showValue editableValue={false} onChange={(v) => { setTpad({ ...tpad, speed: v }); clearTimeout(tpSpeedT); tpSpeedT = setTimeout(() => setTouchpadOption("speed", v.toFixed(2)), 600); }} /></PanelSectionRow>
            <PanelSectionRow><ToggleField label="Invert scroll direction" checked={!!tpad?.invert} onChange={(v) => run(async () => { const r = await setTouchpadOption("invert", v ? "on" : "off"); setTpad(await getTouchpad()); return r; })} /></PanelSectionRow>
            <PanelSectionRow><ToggleField label="Three-finger drag" description="Off: double tap to drag instead (tap, touch again and move to grab; lift to let go, or put the finger back within a moment to carry on)." checked={tpad?.three !== false} onChange={(v) => run(async () => { const r = await setTouchpadOption("drag", v ? "three" : "tap"); setTpad(await getTouchpad()); return r; })} /></PanelSectionRow>
            <PanelSectionRow><ToggleField label="Keep the screen on for touch" description="For touchscreens that stop working while their screen is off. With an eGPU, instead of switching it off, the handheld screen shows a dark touchpad picture at the lowest brightness, in Game Mode and on the desktop. Without an eGPU it stays off. On LCD screens the backlight still glows a little in the dark; OLED screens stay black." checked={!!tpad?.keep_screen} onChange={(v) => run(async () => { const r = await setTouchpadOption("keepscreen", v ? "on" : "off"); setTpad(await getTouchpad()); return r; })} /></PanelSectionRow>
          </>}
          {lpad?.available && <PanelSectionRow><ToggleField label="Legion Go 2 controller touchpad in Game Mode" description="Off by default. In Game Mode the controller's right touchpad moves the pointer as it does on the desktop, with tap to click. Steam receives the touchpad but moves no pointer with it in Game Mode; this moves the pointer itself. The desktop is unchanged." checked={!!lpad?.enabled} onChange={(v) => run(async () => { const r = await setLegionPad(v); setLpad(await getLegionPad()); return r; })} /></PanelSectionRow>}
          <PanelSectionRow><ToggleField label="TV control tricks" description={`Off by default. Choosing the TV for Game Mode turns it on and switches it to the ${nvb ? "GPU" : "eGPU"}'s HDMI input; while it shows live TV or another input, the desktop leaves it out. LG webOS TVs over the network for now.`} checked={!!tv?.enabled} onChange={(v) => run(() => setTvControl(v))} /></PanelSectionRow>
          {tv?.enabled && (<>
            <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>{tv.paired.length ? `Paired: ${tv.paired.join(", ")}` : "No TV paired yet."}</div></PanelSectionRow>
            <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => { setMsg("Choose Allow on the TV's prompt…"); run(pairTv); }}>{tv.paired.length ? "Pair again" : "Find and pair TV"}</ButtonItem></PanelSectionRow>
          </>)}
          {(tv?.enabled || trm?.cec_remote) && <PanelSectionRow><ToggleField label="Turn the TV off at Safe Detach" description={'Off by default. Puts the TV to standby just before the eGPU lets go of it: through CEC when "TV remote" is on, or over the network for a paired LG TV (works with NVIDIA cards too). Not on a cable pull.'} checked={!!trm?.off_at_detach} onChange={(v) => run(async () => { const r = await setTvOption("off_at_detach", v); setTrm(await getTvRemote()); return r; })} /></PanelSectionRow>}
          {(tv?.enabled || trm?.cec_remote || trm?.off_at_poweroff) && <PanelSectionRow><ToggleField label="Turn the TV off at power-off" description={"Off by default. Puts the TV to standby when the device powers off (not on a restart): through CEC, or over the network for a paired LG TV."} checked={!!trm?.off_at_poweroff} onChange={(v) => run(async () => { const r = await setTvOption("off_at_poweroff", v); setTrm(await getTvRemote()); return r; })} /></PanelSectionRow>}
          {(trm?.cec_here || trm?.cec_remote) && <PanelSectionRow><ToggleField label="TV remote (CEC)" description={'Off by default. Adds "TV controls" to the main page: TV volume and mute over CEC (SteamOS\'s CEC service, or the adapter directly). Shown when the TV can be reached over CEC: an AMD card\'s HDMI or CEC-capable adapter, or a USB-CEC adapter in the TV\'s cable (any eGPU, NVIDIA too). Remote part based on cec-mote by xXJSONDeruloXx.'} checked={!!trm?.cec_remote} onChange={(v) => run(async () => { const r = await setTvOption("cec_remote", v); setTrm(await getTvRemote()); return r; })} /></PanelSectionRow>}
          {(trm?.cec_remote || trm?.no_wake_tv || trm?.no_tv_sleep || trm?.stream_no_wake) && <PanelSectionRow><ButtonItem layout="below" onClick={() => setCecAdv(!cecAdv)}>{(cecAdv ? "▾" : "▸") + " CEC advanced"}</ButtonItem></PanelSectionRow>}
          {(trm?.cec_remote || trm?.no_wake_tv || trm?.no_tv_sleep || trm?.stream_no_wake) && cecAdv && (<>
            <PanelSectionRow><ToggleField label="Don't turn the TV on when the device wakes" description={"Off by default. Valve's CEC service turns the TV on every time the device wakes from sleep, also when a phone starting Remote Play or another stream wakes it. This stops that; choosing the TV for Game Mode and the TV remote still turn it on."} checked={!!trm?.no_wake_tv} onChange={(v) => run(async () => { const r = await setTvOption("no_wake_tv", v); setTrm(await getTvRemote()); return r; })} /></PanelSectionRow>
            <PanelSectionRow><ToggleField label="Don't let the TV put the device to sleep" description={"Off by default. With Steam's CEC settings, the TV or monitor going to standby puts the device to sleep, also on the desktop while sleep is blocked there. This stops that; the device still sleeps on its own settings."} checked={!!trm?.no_tv_sleep} onChange={(v) => run(async () => { const r = await setTvOption("no_tv_sleep", v); setTrm(await getTvRemote()); return r; })} /></PanelSectionRow>
            <PanelSectionRow><ToggleField label="Keep the TV off during Steam Link and Moonlight streams" description={"Off by default. A Home press sent from Steam Link or Moonlight wakes the TV like a press on the device. While a stream runs, Valve's CEC service is paused, so nothing turns the TV on; it comes back when the stream ends."} checked={!!trm?.stream_no_wake} onChange={(v) => run(async () => { const r = await setTvOption("stream_no_wake", v); setTrm(await getTvRemote()); return r; })} /></PanelSectionRow>
          </>)}
          {trm?.cec_here && trm?.cec_hint && <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>{`Your TV: ${trm.cec_hint}. Without it the TV answers but ignores TV on, input and volume over CEC.`}</div></PanelSectionRow>}
          {(trm?.nv_cec?.nvidia && !nvb && tr?.current !== "gtx10") && <PanelSectionRow><ToggleField label="NVIDIA CEC (DisplayPort adapter)" description={`Off by default. Lets the NVIDIA card carry HDMI-CEC through a CEC-capable DisplayPort-to-HDMI adapter (EGPU Buddy's patched driver), so "TV remote (CEC)" works on NVIDIA too. Takes effect the next time the eGPU is plugged in.${trm?.nv_cec?.loaded ? " Active now." : ""}${trm?.nv_cec?.rebuild === "running" ? " Driver rebuild running…" : trm?.nv_cec?.rebuild === "done" ? " Driver rebuilt with CEC." : trm?.nv_cec?.rebuild === "failed" ? " The driver rebuild failed: see /var/log/egpu-driver-rebuild.log." : ""}`} checked={!!trm?.nv_cec?.on} onChange={setNvCec} /></PanelSectionRow>}
          {vramRows()}
        </PanelSection>
      )}
      {tab === "tv" && (
        <PanelSection title="TV controls">
          {/* Steam's own full-width buttons, one per row: side-by-side buttons overlapped in the Quick Access menu */}
          <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => run(() => tvKey("up"))}>Volume up</ButtonItem></PanelSectionRow>
          <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => run(() => tvKey("down"))}>Volume down</ButtonItem></PanelSectionRow>
          <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => run(() => tvKey("mute"))}>Mute</ButtonItem></PanelSectionRow>
          <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => run(() => tvKey("on"))}>TV on</ButtonItem></PanelSectionRow>
          <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => run(() => tvKey("off"))}>TV off</ButtonItem></PanelSectionRow>
          <PanelSectionRow><ButtonItem layout="below" disabled={lock} onClick={() => run(() => tvKey("input"))}>Switch TV to the {nvb ? "GPU" : "eGPU"}</ButtonItem></PanelSectionRow>
          <PanelSectionRow><div style={{ fontSize: "11px", opacity: 0.75 }}>{trm?.routes.includes("cec") ? "Through CEC (SteamOS's CEC service)." : "Over the network (paired LG TV)."}</div></PanelSectionRow>
          <PanelSectionRow><ButtonItem layout="below" onClick={() => setTab("main")}>Back</ButtonItem></PanelSectionRow>
        </PanelSection>
      )}
    </>
  );
}

// ---- The new look (owner, 2027-01-01): the basics in the side panel, everything else on full pages --------------------
// One menu page per subject on Decky's own route, with Steam's settings menu (SidebarNavigation); long tools open as a page
// of their own, so B goes back a step. Controls are Steam's own, for the controller. Without a full page (Decky's route hook
// or Steam's menu missing after a Steam update) the same pages open inside the side panel. Settings: "ui_style".
type UiStyle = { style: "new" | "classic"; ask: boolean };
const getUiStyle = callable<[], UiStyle>("get_ui_style");
const saveUiStyle = callable<[string], Result>("set_ui_style");
const look: { v: "" | "new" | "classic"; subs: Set<() => void> } = { v: "", subs: new Set() };
const showLook = (v: "new" | "classic") => { look.v = v; look.subs.forEach((f) => f()); };
const setLook = async (v: "new" | "classic") => { const r = await saveUiStyle(v).catch((e) => ({ ok: false, message: `${e}` } as Result));
  if (r.ok) showLook(v); else toaster.toast({ title: appName(), body: r.message }); return r; };
const PAGE = "/egpu-buddy", MORE = "/egpu-buddy-more";
let fullPages = false;   // set when the plugin loads
type PageId = "overview" | "screens" | "graphics" | "handheld" | "settings";
type PartId = PageId | "power" | "games" | "updates";   // pieces of the pages
type MoreId = "tv" | "lab" | "help" | "shaders" | "presets" | "experiments" | "undervolt" | "perf" | "driver";
const PAGE_NEEDS: Record<PageId | MoreId, Need[]> = { overview: ["details", "card"], screens: ["live"], graphics: ["gfx", "card", "gk"], handheld: ["gk", "awake"], settings: [],
  tv: [], lab: ["lab", "vram"], help: ["mm"], shaders: ["shaders"], presets: ["gk"], experiments: ["lab"], undervolt: [], perf: ["lab"], driver: ["drv"] };
const MORE_TITLE: Record<MoreId, string> = { tv: "TV settings", lab: "Lab", help: "Help and support report", shaders: "Shader caches", presets: "Settings files", experiments: "Game experiments", undervolt: "Undervolt", perf: "Performance Lab", driver: "Driver Lab" };
type Open = (id: PageId | MoreId) => void;
const openFull: Open = (id) => { Navigation.CloseSideMenus(); Navigation.Navigate(id in MORE_TITLE ? `${MORE}/${id}` : `${PAGE}/${id}`); };

const SMALL = { fontSize: "13px", opacity: 0.8 };
const Sec = ({ title, children }: { title?: string; children?: ReactNode }) => (
  <DialogControlsSection>{title && <DialogControlsSectionHeader>{title}</DialogControlsSectionHeader>}{children}</DialogControlsSection>);
const Btn = ({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) => (
  <DialogButton style={{ width: "auto", minWidth: 0, padding: "8px 16px", fontSize: "14px", whiteSpace: "nowrap" }} disabled={disabled} onClick={onClick}>{children}</DialogButton>);
// a row with one or more buttons: left / right moves between them
const Act = ({ label, desc, children }: { label: ReactNode; desc?: ReactNode; children?: ReactNode }) => (
  <Field label={label} description={desc} childrenContainerWidth="max"><Focusable flow-children="row" style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>{children}</Focusable></Field>);
const Go = ({ label, desc, note, onClick }: { label: string; desc?: string; note?: string; onClick: () => void }) => <Act label={label} desc={desc}><Btn onClick={onClick}>{note ? `${note}  ›` : "Open  ›"}</Btn></Act>;
// text that can be longer than the screen: the controller can stop on it, so the page scrolls to it
const Log = ({ text }: { text: string }) => <Focusable onActivate={() => {}} style={{ fontSize: "12px", whiteSpace: "pre-wrap", opacity: 0.85, padding: "8px" }}>{text}</Focusable>;
const Stats = ({ items }: { items: [string, string][] }) => (<div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "8px", margin: "8px 0" }}>
  {items.filter(([, v]) => v).map(([k, v]) => <div key={k} style={{ background: "rgba(255,255,255,0.05)", borderRadius: "4px", padding: "8px 12px" }}>
    <div style={{ fontSize: "12px", opacity: 0.65 }}>{k}</div><div style={{ fontSize: "17px" }}>{v}</div></div>)}</div>);
const mhz = (x?: string) => (x || "?").replace(/mhz/i, " MHz");
const FPS = [0, 30, 40, 45, 60, 72, 90, 120, 144].map((f) => ({ data: f, label: f ? `${f} FPS` : "Off" }));

const attachedNow = (c: Buddy) => !!(c.s?.game_mode && (c.s.on_egpu || c.s.egpu_handheld));
// always shown: without the eGPU in use, the handheld is marked and the eGPU's screens seen last stay visible, greyed out
type Seen = Pick<Status, "displays" | "handheld_displays">;
const SEEN = "egpu-buddy-screens";
const seenScreens = (s: Status): Seen => { try {
  if (s.present && s.displays.length) { localStorage.setItem(SEEN, JSON.stringify({ displays: s.displays, handheld_displays: [] })); return s; }
  const v = JSON.parse(localStorage.getItem(SEEN) ?? ""); if (Array.isArray(v.displays)) return v; } catch { /* nothing seen yet */ } return { displays: [], handheld_displays: [] }; };
// one card per screen Game Mode can use, with what the earlier look showed (picture, exact model, mode, settings button),
// the one in use marked. Side panel: one below the other. Full page: three beside each other
const Tiles = ({ c, small }: { c: Buddy; small?: boolean }) => {
  const { s, su } = c; if (!s || c.nvb) return null;
  const live = attachedNow(c), from = live ? s : { ...s, ...seenScreens(s) }, now = live ? s.output.split(",")[0] : "eDP-1", all = screenTargets(from, live ? c.tvWakes : true), n = small ? 1 : 3, rows = [];
  for (let i = 0; i < all.length; i += n) rows.push(all.slice(i, i + n));
  const mode = (d?: string) => (d ?? "").replace(/(\d+)x(\d+)/, "$1 × $2");
  return (<>{rows.map((r, i) => <Focusable key={i} flow-children="row" style={{ display: "flex", gap: "8px", margin: "8px 0" }}>
    {r.map((t) => { const on = t.name === now, photo = (t as any).photo, hh = t.name === "eDP-1", d = [...from.displays, ...(from.handheld_displays ?? [])].find((x) => x.name === t.name) as Partial<Status["displays"][0]> | undefined;
      const info = mode(hh ? s.panel?.replace(/^eDP-\d+ · /, "") : d?.detail);
      const note = on ? "In use now" : !live ? "Needs the eGPU" : hh ? "Games still run on the eGPU" : d?.state === "off" ? "Off: choosing it turns it on" : d?.state === "standby" ? "Asleep" : d?.state === "other-input" ? "On another input" : t.xr ? "XR glasses · games run on the eGPU" : "";
      return (<Focusable key={t.name} flow-children="row" style={{ position: "relative", flex: 1, minWidth: 0 }}>
        <DialogButton disabled={!on && (c.gameUp || !live)} onClick={() => { if (!on) c.askScreen(t); }}
          style={{ width: "100%", height: "100%", minWidth: 0, padding: "10px 8px", border: `2px solid ${on ? "#1a9fff" : "transparent"}`, textAlign: "center", whiteSpace: "normal" }}>
          <div style={{ minHeight: small ? "45px" : `${90 / (hh ? 1.15 : 1.6)}px`, display: "flex", alignItems: "center", justifyContent: "center", zoom: small || hh ? 1.15 : 1.6 }}>{photo ? <Pic {...photo} width={96} minH={40} /> : <span dangerouslySetInnerHTML={{ __html: t.icon }} />}</div>
          <div style={{ fontSize: "14px", lineHeight: 1.3, marginTop: "4px" }}>{hh ? HH_NAME || "Handheld screen" : t.label}</div>
          {info && <div style={{ fontSize: small ? "12px" : "11px", lineHeight: 1.35, opacity: 0.85 }}>{info}</div>}
          {note && <div style={{ fontSize: "11px", lineHeight: 1.35, opacity: on ? 1 : 0.65, color: on ? "#59bf40" : undefined }}>{note}</div>}
        </DialogButton>
        {live && !hh && su?.installed_vendor !== "amd" && c.gear(t.name, t.label, { position: "absolute", top: "6px", right: "6px" })}</Focusable>); })}</Focusable>)}
    {!live && <div style={{ fontSize: "12px", opacity: 0.8, marginBottom: "8px" }}>{s.present ? "Attach the eGPU to play on another screen." : "Connect the eGPU to play on another screen."}</div>}</>);
};
// attached: Safe Detach. Plugged in but not in use: both, as either can be wanted. Not plugged in: Attach
const AttachOrDetach = ({ c }: { c: Buddy }) => { const { s } = c, can = !!s?.game_mode && !c.gameUp, used = !!(s?.present && (s.on_egpu || s.egpu_handheld)), B = { flex: 1, minWidth: 0 };
  return (<Focusable flow-children="row" style={{ display: "flex", gap: "8px" }}>
    {!used && <DialogButton style={B} disabled={!can} onClick={c.askAttach}>Attach eGPU</DialogButton>}
    {s?.present && <DialogButton style={B} disabled={!can} onClick={c.askDetach}>Safe Detach</DialogButton>}</Focusable>); };
const headline = (c: Buddy) => { const { s, tel, amdCard: a } = c; if (!s) return { on: false, line: "Loading…", sub: "" };
  const name = gpuName(tel["name"]) || a.name || s.dock || "";
  const on = c.nvb ? !!s.driver_loaded : s.present && (s.on_egpu || !!s.egpu_handheld);
  return { on, line: c.nvb ? name || "NVIDIA GPU" : stateLine(s), sub: [c.nvb ? "" : name, tel["temperature.gpu"] ? `${tel["temperature.gpu"]} °C` : "", Number(tel["power.draw"]) ? `${Math.round(Number(tel["power.draw"]))} W` : ""].filter(Boolean).join(" · ") }; };
const Head = ({ c }: { c: Buddy }) => { const h = headline(c); return (<div style={{ padding: "8px 12px", background: "rgba(255,255,255,0.05)", borderRadius: "4px" }}>
  <div style={{ fontSize: "15px" }}><span style={{ color: h.on ? "#59bf40" : "#8b929a" }}>{"\u25CF"}</span> {h.line}</div>{h.sub && <div style={{ fontSize: "12px", opacity: 0.7 }}>{h.sub}</div>}</div>); };
const LookSwitch = () => <ToggleField label="New look" description="Off: the earlier single side panel. Nothing else changes." checked={look.v !== "classic"}
  onChange={async (v) => { const r = await setLook(v ? "new" : "classic"); if (r.ok && !v) toaster.toast({ title: appName(), body: "The earlier look is back. The switch is in Setup & updates." }); }} />;

const LiveRows = ({ c, short }: { c: Buddy; short?: boolean }) => { const { live } = c; if (!live?.available) return null;
  return (<><DropdownItem label="Frame limit" selectedOption={live.fps ?? 0} rgOptions={FPS} onChange={(o) => c.setLiveNow("fps", o.data)} />
    <ToggleField label="Variable refresh rate" description={short ? undefined : "Asks to keep it; without an answer it switches back in 15 seconds"} checked={!!live.vrr} onChange={c.setVrr} />
    {!short && <><ToggleField label="Allow tearing" description="Vertical sync off for the whole screen" checked={!!live.tearing} onChange={(v) => c.setLiveNow("tearing", v ? 1 : 0)} />
      <SliderField label="Upscaling sharpness" description="With Steam's FSR or NIS scaling filter. 0 is sharpest" value={live.sharpness ?? 2} min={0} max={20} step={1} showValue onChange={(v) => c.setLiveNow("sharpness", v)} /></>}</>); };
const AwakeRow = ({ c, short }: { c: Buddy; short?: boolean }) => { const { awake } = c; if (!awake) return null;
  return <ToggleField label="Keep awake" disabled={!awake.egpu && !awake.enabled} checked={awake.enabled}
    description={short ? undefined : `While the eGPU is plugged in, the device never goes to sleep by itself. The Sleep button still works.${awake.enabled && !awake.egpu ? " Paused: no eGPU plugged in." : ""}`} onChange={c.setAwakeNow} />; };
const TvRemoteRow = ({ c }: { c: Buddy }) => { const { trm } = c, gpu = c.nvb ? "GPU" : "eGPU";
  return !trm?.routes.length ? null : (<><Focusable flow-children="row" style={{ display: "flex", gap: "8px", margin: "8px 0" }}>
        {([["Volume −", "down"], ["Volume +", "up"], ["Mute", "mute"], ["TV on", "on"], ["TV off", "off"], [`Use ${gpu}`, "input"]] as const).map(([l, k]) => <DialogButton key={k} style={{ flex: 1, minWidth: 0, padding: "10px 4px", fontSize: "14px" }} onClick={() => c.run(() => tvKey(k))}>{l}</DialogButton>)}</Focusable>
        <div style={SMALL}>{trm.routes.includes("cec") ? "Through the cable (CEC)." : "Over the network (paired LG TV)."}</div></>); };
const tvOpt = (c: Buddy, key: string) => (v: boolean) => c.run(async () => { const r = await setTvOption(key, v); c.setTrm(await getTvRemote()); return r; });
const keepOpt = (c: Buddy, key: string) => (v: boolean) => c.run(async () => { const r = await setGpuKeep(key, v); const g = await getGpuKeep(); c.setGk(g); await tabPrefs(g); return r; });
const padOpt = (c: Buddy, key: string, on: string, off: string) => (v: boolean) => c.run(async () => { const r = await setTouchpadOption(key, v ? on : off); c.setTpad(await getTouchpad()); return r; });

// one line per NVIDIA / AMD setting; the classic look keeps the longer texts
const SHORT: Record<string, string> = { low_latency: "Fewer frames waiting (DirectX 9-12). Ultra: DirectX 11 games, needs a recent Proton", power: "Instant. Holds the GPU clock up while a game runs", vsync: "Tearing in Game Mode also needs Allow tearing",
  fps_limit: "DirectX 9-12 games. Steam's own limit works too; the lower one wins", aniso: "", sharpen: "Vulkan and OpenGL games", shader_cache: "Larger means less stutter in big games", gl_threaded: "OpenGL games only",
  anti_lag: "DirectX 9-11. Anti-Lag 2: games that have it built in", fsr4: "Games with FSR 3.1 get FSR 4 instead", afmf: "Doubles the frames shown. Best with 60 or more real FPS; adds a little latency", afmf_search: "High follows fast motion better, at a little more GPU cost" };
const GameBanner = ({ g, amd }: { g: GameNv | null; amd?: boolean }) => { if (!g?.running) return null;
  const st = Object.values(g.settings ?? {}), on = st.filter((x) => x.state === "active").length, set = st.filter((x) => x.state !== "default").length;
  return <div style={{ fontSize: "13px", padding: "8px 12px", marginBottom: "8px", borderRadius: "4px", background: amd ? "#57301a" : "#1a3a57", border: `1px solid ${amd ? "#ff6a1a" : "#1a9fff"}` }}>
    <b>Running: {g.game}</b> · {set ? `${on} of ${set} changed setting${set > 1 ? "s" : ""} active` : "every setting is on its default"}. A change applies the next time the game starts.</div>; };

const PARTS: Record<PartId, (c: Buddy, open: Open) => ReactNode> = {
  overview: (c) => { const { s, tel, su, amdCard: a, ad, usb4 } = c; const W = (k: string) => Math.round(Number(tel[k]));
    return (<>
      <Sec><Head c={c} />{!c.nvb && <div style={{ marginTop: "8px" }}><AttachOrDetach c={c} /></div>}{c.gmRow()}
        {c.gameUp && !c.nvb && <div style={{ ...SMALL, color: "#f0b429", marginTop: "6px" }}>A game is running. Exit it first to switch screens, attach or detach the eGPU.</div>}</Sec>
      {!c.nvb && <Sec title="Play on"><Tiles c={c} /></Sec>}
      {s?.present && <Sec title="Right now"><Stats items={[["GPU load", tel["utilization.gpu"] ? `${tel["utilization.gpu"]} %` : ""], ["Temperature", tel["temperature.gpu"] || a.temp ? `${tel["temperature.gpu"] || a.temp} °C` : ""],
        ["Power", tel["power.draw"] ? `${W("power.draw")}${Number.isFinite(W("power.limit")) ? ` / ${W("power.limit")}` : ""} W` : a.power ? `${a.power} W` : ""],
        ["Video memory", tel["memory.used"] ? `${(Number(tel["memory.used"]) / 1024).toFixed(1)} / ${Math.round(Number(tel["memory.total"]) / 1024)} GB` : ""],
        ["Core / memory clock", tel["clocks.gr"] ? `${tel["clocks.gr"]} / ${tel["clocks.mem"]} MHz` : a.sclk ? `${mhz(a.sclk)} / ${mhz(a.mclk)}` : ""], ["Fan", Number.isFinite(Number(tel["fan.speed"] || NaN)) ? `${tel["fan.speed"]} %` : ""],
        ["PCIe", s.link.speed ? `${s.link.speed} x${s.link.width}` : ""], ["USB4 link", !c.nvb && ad?.usb4 && usb4.total !== undefined ? `${usb4.total} Gb/s${usb4.slow ? " (slow)" : ""}` : ""]]} />
        {!c.nvb && ad?.usb4 && usb4.slow && <div style={{ ...SMALL, color: "#e3a33b" }}>The USB4 link is slow: check the cable or port.</div>}</Sec>}
      {s && <Sec title="Details">
        {s.dock && <Field label="Dock" focusable>{s.dock}</Field>}
        {s.present && <Field label="Driver" focusable>{su?.installed_vendor === "amd" ? (s.driver_loaded ? "loaded" : "not loaded") : s.driver_loaded ? `NVIDIA ${tel["driver_version"] ?? ""}` : "not loaded"}</Field>}
        {(c.scr ?? []).map((x) => <Field key={x.connector} focusable label={x.name || x.connector}>{[screenState[x.state], x.connector.startsWith("HDMI") ? "HDMI" : x.connector.startsWith("DP") ? "DisplayPort" : x.connector].filter(Boolean).join(" · ")}</Field>)}
        <Field label="Sound goes to" focusable>{audioName(s.audio_sink, s.bdf).replace(/^eGPU/, c.nvb ? "GPU" : "eGPU") || "?"}</Field>
        {!c.nvb && !!s.resets?.count && <Field label="Resets" focusable description={<>This device was reset by its hardware {s.resets.count === 1 ? "once" : `${s.resets.count} times`} while the eGPU was connected (last: {s.resets.last}). Always use Safe Detach before unplugging.</>} />}
        {c.scr?.some((x) => x.ddc) && <Act label="A screen stays dark" desc="Wakes a connected screen that shows no picture"><Btn onClick={() => c.run(async () => { const r = await wakeScreens(); getScreens().then(c.setScr).catch(() => {}); return r; })}>Wake screens</Btn></Act>}</Sec>}</>); },
  screens: (c, open) => { const { s, su, gr, sui, live } = c, t = s && !c.nvb && s.present && s.game_mode ? screenTargets(s, c.tvWakes) : [];
    return (<>
      {!c.nvb && <Sec title="Play on"><Tiles c={c} /></Sec>}
      {(!!t.length || gr) && <Sec title="Resolution">
        {gr && <ToggleField label="Best resolution and refresh rate on every screen" description="Games also start at the size of the screen. Games you set yourself are left alone" checked={gr.enabled} onChange={c.setBestRes} />}
        {!!t.length && <div style={{ ...SMALL, marginTop: "8px" }}>XR glasses on the handheld's USB-C show your eGPU games, without an adapter on the eGPU.</div>}</Sec>}
      {live?.available && <Sec title="Picture: instant, also in a running game"><LiveRows c={c} /></Sec>}
      {sui?.available && su?.installed_vendor !== "amd" && <Sec title="Steam menu"><ToggleField label="Big Art menu fix" description="Removes the black bar beside the main menu on an NVIDIA GPU. Restarts Game Mode" checked={!!sui.enabled} onChange={c.setBigArt} /></Sec>}
      <Sec title="TV"><TvRemoteRow c={c} /><Go label="TV settings" desc="Turn the TV on and off with the device, volume, pairing" onClick={() => open("tv")} /></Sec>
      {!t.length && !live?.available && <div style={SMALL}>More picture options show here while the {c.nvb ? "GPU" : "eGPU"} is attached in Game Mode.</div>}</>); },
  graphics: (c) => { const { su, nv, amd, ags, gs } = c;
    if (!su) return null;
    if (!su.installed_version) return <div style={SMALL}>Graphics settings show here after the installation (see Settings).</div>;
    if (su.installed_vendor === "amd") return !amd?.available ? <div style={SMALL}>{amd ? "Not installed yet: update EGPU Buddy (Settings)." : "Loading…"}</div> : (<>
      <GameBanner g={ags} amd /><Sec>{AMD_ROWS.filter((r) => r.key !== "afmf_search" || (c.amdCur.afmf ?? "off") !== "off").map((r) => <div key={r.key}><DropdownItem label={r.label} description={SHORT[r.key] || undefined}
        selectedOption={c.amdCur[r.key] ?? r.opts[0][0]} rgOptions={r.opts.filter(([d]) => d !== "al2" || amd.al2 || c.amdCur[r.key] === "al2").map(([d, l]) => ({ data: d, label: l }))} onChange={(o) => c.saveAmd({ ...c.amdCur, [r.key]: o.data })} />
        {ags?.running && <GameState st={ags.settings?.[r.key]} />}</div>)}</Sec>
      {c.amdExtraRows()}
      <Sec><Act label="All settings" desc="Saved at once, used at the next game start. Only games on the AMD eGPU get them"><Btn onClick={() => c.saveAmd({ ...(amd.defaults ?? {}) })}>Restore defaults</Btn>
        {amd.enabled && <Btn onClick={() => c.run(async () => { const r = await amdOff(); c.setAmdEdit(null); c.setAmdS(await getAmd()); return r; })}>Turn off completely</Btn>}</Act>
        {amd.afmf?.ours && (c.amdCur.afmf ?? "off") === "off" && <Act label="Fluid Motion Frames" desc="Installed, not in use"><Btn onClick={() => c.run(async () => { const r = await amdAfmf(false); c.setAmdS(await getAmd()); return r; })}>Remove</Btn></Act>}
        <div style={{ ...SMALL, marginTop: "8px" }}>Experimental. A game's own launch options and dxvk.conf always win.</div></Sec></>);
    return !nv?.available ? <div style={SMALL}>{nv ? "Not installed yet: see Settings." : "Loading…"}</div> : (<>
      <GameBanner g={gs} /><Sec>{NV_ROWS.map((r) => <div key={r.key}><DropdownItem label={r.label} description={SHORT[r.key] || undefined} selectedOption={c.nvCur[r.key] ?? r.opts[0][0]} rgOptions={r.opts.map(([d, l]) => ({ data: d, label: l }))}
        onChange={(o) => c.saveNv({ ...c.nvCur, [r.key]: o.data })} />{gs?.running && <GameState st={gs.settings?.[r.key]} />}</div>)}</Sec>
      {c.nvExtraRows()}
      <Sec><Act label="All settings" desc={`Saved at once, used at the next game start.${c.nvb ? "" : " Only games on the eGPU get them"}`}><Btn onClick={() => c.saveNv({ ...(nv.defaults ?? {}) })}>Restore defaults</Btn>
        {nv.enabled && <Btn onClick={() => c.run(async () => { const r = await nvidiaOff(); c.setNv(await getNvidia()); c.setNvEdit(null); return r; })}>Turn off completely</Btn>}</Act>
        {!!nv.games?.length && <div style={{ ...SMALL, marginTop: "8px" }}>{nv.games.length} game(s) ship their own dxvk.conf, which wins: {nv.games.map((g) => g.game + (g.overridden.length ? ` (own ${g.overridden.join(", ")})` : "")).join(" · ")}</div>}
        <div style={{ ...SMALL, marginTop: "8px" }}>Experimental. A game's own launch options and dxvk.conf always win.</div></Sec></>); },
  power: (c) => { const { s, su, tel, amd, amdCard: a } = c, isAmd = su?.installed_vendor === "amd";
    return (<>
      {isAmd ? <Sec title="Power and clocks">
        {c.amdCaps.length > 1 && <DropdownItem label="Power limit" description={`Instant, ${a.cap_min}-${a.cap_max} W. Back to ${a.cap_default ?? "?"} W when the card is unplugged or the device restarts`} selectedOption={a.cap}
          rgOptions={c.amdCaps.map((w) => ({ data: w, label: `${w} W${w === a.cap_default ? " (default)" : ""}` }))} onChange={(o) => c.run(async () => { const r = await setAmdCap(o.data); c.setAmdS(await getAmd()); return r; })} />}
        {a.name ? <><Field label="Smart Access Memory" focusable>{(a.bar_mb ?? 0) > 256 ? `On · ${Math.round((a.bar_mb ?? 0) / 1024)} GB window` : `Off · ${a.bar_mb ?? "?"} MB window`}</Field>
          <Field label="Clock / memory" focusable>{mhz(a.sclk)} / {mhz(a.mclk)}</Field><Field label="Temperature · power" focusable>{a.temp ?? "?"} °C · {a.power ?? "?"} W</Field></>
          : <div style={SMALL}>{amd ? "No AMD eGPU attached: its power limit and readings show here when it is." : "Loading…"}</div>}</Sec>
      : c.controlsOk && c.plOk && !c.xg ? <Sec title="Power and clocks">
        <Stats items={[["Power", tel["power.draw"] ? `${Math.round(Number(tel["power.draw"]))} W` : ""], ["Temperature", tel["temperature.gpu"] ? `${tel["temperature.gpu"]} °C` : ""], ["Core clock", tel["clocks.gr"] ? `${tel["clocks.gr"]} MHz` : ""], ["Fan", Number.isFinite(Number(tel["fan.speed"] || NaN)) ? `${tel["fan.speed"]} %` : ""]]} />
        <SliderField label="Power limit (W)" description="Less power means less heat and noise" value={c.plNow} min={c.plMin} max={c.plMax} step={c.plStep} showValue onChange={c.setPl} />
        <SliderField label="Core clock offset (MHz)" value={c.off} min={-300} max={300} step={15} showValue onChange={c.setOff} />
        <Act label="Changes" desc="Nothing changes until you press Apply"><Btn onClick={() => c.run(async () => { const x = await setPowerLimit(c.plNow); if (!x.ok) return x; const y = await setCoreOffset(c.off); return y.ok ? { ok: true, message: `${x.message} ${y.message}` } : y; })}>Apply</Btn>
          <Btn onClick={() => { c.setOff(0); c.setPl(null); c.setClk(null); c.run(resetClocks); }}>Reset clocks</Btn></Act></Sec>
      : s?.present ? <>{c.xg && s.driver_loaded && <PanelSection title="XG Mobile">{c.xgRows()}</PanelSection>}{c.powerRows()}</>
      : <div style={SMALL}>Power and clock controls show here while the {c.nvb ? "GPU is in use" : "eGPU is attached"}.</div>}</>); },
  games: (c, open) => { const { gk } = c; return !gk?.available || c.nvb ? null : (<Sec title="eGPU and handheld kept apart">
    <ToggleField label="Keep each GPU's shaders" description="Stops Steam from preparing them again after every switch. From the next Game Mode start. Still being tested" checked={gk.shader_keep} onChange={keepOpt(c, "shader_keep")} />
    <Go label="Shader caches" desc="See the size per game and delete what you don't need" onClick={() => open("shaders")} />
    <ToggleField label="Different game settings per GPU" description="For example High on the eGPU and Low on the handheld. Still being tested" checked={gk.game_presets_on} onChange={keepOpt(c, "game_presets_on")} />
    {gk.game_presets_on && <Go label="Settings files" desc="The files that are swapped at each switch" note={`${gk.presets.length} file${gk.presets.length === 1 ? "" : "s"}`} onClick={() => open("presets")} />}</Sec>); },
  handheld: (c) => { const { tpad, lpad, gk } = c; return (<>
    {c.awake && <Sec title="Sleep"><AwakeRow c={c} /></Sec>}
    <Sec title="Touchpad">
      <ToggleField label="Handheld screen as touchpad" description={`While you use another screen, the dark handheld screen moves the pointer.${tpad?.active ? " Active now." : ""}`} checked={!!tpad?.enabled} onChange={(v) => c.run(async () => { const r = await setTouchpad(v); c.setTpad(await getTouchpad()); return r; })} />
      {tpad?.enabled && <>
        <SliderField label="Speed" value={tpad.speed ?? 2} min={0.5} max={4} step={0.25} showValue editableValue={false} onChange={(v) => { c.setTpad({ ...tpad, speed: v }); clearTimeout(tpSpeedT); tpSpeedT = setTimeout(() => setTouchpadOption("speed", v.toFixed(2)), 600); }} />
        <ToggleField label="Invert scroll direction" checked={!!tpad.invert} onChange={padOpt(c, "invert", "on", "off")} />
        <ToggleField label="Three-finger drag" description="Off: double tap to drag instead" checked={tpad.three !== false} onChange={padOpt(c, "drag", "three", "tap")} />
        <ToggleField label="Keep the screen on for touch" description="For touchscreens that stop working while their screen is off: shows a dark picture instead" checked={!!tpad.keep_screen} onChange={padOpt(c, "keepscreen", "on", "off")} /></>}
      {lpad?.available && <ToggleField label="Legion Go 2 controller touchpad in Game Mode" description="Moves the pointer, with tap to click" checked={!!lpad.enabled} onChange={(v) => c.run(async () => { const r = await setLegionPad(v); c.setLpad(await getLegionPad()); return r; })} />}</Sec>
    {!c.nvb && gk?.available && <Sec title="Quick Access menu">
      <ToggleField label="EGPU Buddy has its own icon" description="It also stays in Decky's list" checked={gk.qam_tab} onChange={keepOpt(c, "qam_tab")} />
      {gk.qam_tab && <ToggleField label="Only while an eGPU is attached" checked={gk.qam_tab_egpu_only} onChange={keepOpt(c, "qam_tab_egpu_only")} />}</Sec>}</>); },
  updates: (c) => { const { su, up, tr, vers, s } = c, wait = !!su?.busy, drvWait = !!tr?.running || wait || c.gameUp || !s?.game_mode;
    return (<>
      <Sec title={appName()}>
        <Field label="Installed" focusable>{su?.installed_version || "not installed"}{up ? (up.available ? ` · ${up.available} available` : up.checked ? " · up to date" : "") : ""}</Field>
        <ToggleField label="Automatic updates" description="Installs new versions by itself when no game is running" checked={!!up?.auto_update} onChange={(v) => c.run(() => setAutoUpdate(v))} />
        <Act label="Check for updates" desc={up?.last_error || undefined}><Btn disabled={wait} onClick={() => c.run(() => checkUpdate(false))}>Check now</Btn><Btn onClick={() => showModal(<NotesModal />)}>{up?.available ? "What's new" : "Release notes"}</Btn></Act>
        {su?.installed_version && !vers && <Act label="Install another version" desc="One of the last five"><Btn disabled={wait} onClick={() => { getVersions().then(c.setVers).catch(() => {}); }}>Choose</Btn></Act>}
        {vers && !vers.versions.length && <Field label="Install another version" focusable>No other versions yet</Field>}
        {vers && !!vers.versions.length && <DropdownItem label="Install another version" description="Replaces the system files and the plugin; the NVIDIA driver is not changed" disabled={wait} selectedOption="" rgOptions={[{ data: "", label: "Choose a version" }, ...vers.versions.map((v) => ({ data: v, label: v }))]}
          onChange={(o) => { const v = String(o.data); if (v) showModal(<ConfirmModal strTitle={`Install ${v}?`} strDescription={`EGPU Buddy ${v} replaces ${vers.installed}: system files and plugin. The NVIDIA driver is not changed. Takes a minute or two; the plugin reloads.`} strOKButtonText="Install" strCancelButtonText="Cancel" onOK={() => c.run(() => installVersion(v))} />); }} />}
        {su?.slow_build && <div style={{ ...SMALL, marginTop: "8px" }}>After a SteamOS update EGPU Buddy carries its Game Mode fixes over by itself (about 10-15 minutes after the next start).</div>}</Sec>
      {tr?.available && <Sec title="NVIDIA driver">
        <Field label="Running now" description={tr.current === "gtx10" ? "The GTX 10 series driver (testing). NVIDIA CEC and the Driver Lab need the main driver" : `Main driver: ${tr.main}`} focusable>{tr.installed || "not installed"}</Field>
        <Field label="Supported cards" description={`GTX 10 with driver ${tr.gtx10} (testing)`} focusable>{SERIES}</Field>
        {tr.fit && (tr.fit === "unsupported" ? <Field label="Connected card" focusable>Not supported</Field>
          : <Act label={fitLine(tr)} desc="Built on this device, 10-20 minutes. The current one comes back by itself if it fails"><Btn disabled={drvWait} onClick={() => fitDialog(tr, undefined, c.run)}>Install</Btn></Act>)}
        {(tr.current !== "main" || tr.main_update) && !tr.fit && !(tr.current === "gtx10" && tr.card) && <Act label="Main driver" desc="Built on this device, 10-20 minutes. The current one comes back by itself if it fails"><Btn disabled={drvWait} onClick={c.askMain}>Switch to {tr.main}</Btn></Act>}
        {tr.current === "gtx10" || tr.fit ? null : tr.beta_ready && tr.current !== "beta" ? <Act label="Beta driver" desc="NVIDIA's newest with EGPU Buddy's patches. Not tested by EGPU Buddy yet"><Btn disabled={drvWait} onClick={c.askBeta}>Try {tr.beta_ready}</Btn></Act>
          : <Field label="Beta driver" description={tr.current === "beta" ? "In use now" : tr.beta ? `NVIDIA ${tr.beta} was found; ${tr.beta_class === "A" ? "it is being prepared" : tr.beta_class === "B" ? "it needs a review by hand" : "the patches do not carry over yet"}` : tr.watch ? "NVIDIA is checked for a newer driver every day" : "Driver Lab (below, under Lab) can check for a newer driver every day"} focusable>{tr.beta_now || tr.beta || "None"}</Field>}
        {tr.current === "gtx10" && !!tr.back && !tr.fit && <Act label="Previous driver" desc="For RTX and GTX 16 cards. Put back without a download, a few minutes"><Btn disabled={!!tr.running || c.gameUp || !s?.game_mode} onClick={c.askBack}>Return to {tr.back}</Btn></Act>}
        {tr.current === "main" && !!tr.back && /^620\./.test(tr.back) && tr.back !== tr.main && <Act label="Previous driver" desc="Put back without a download, a few minutes"><Btn disabled={!!tr.running || c.gameUp || !s?.game_mode} onClick={c.askBack}>Return to {tr.back}</Btn></Act>}
        {tr.log && <Act label="Driver log"><Btn onClick={() => c.setLogOpen(c.logOpen === "trial" ? "" : "trial")}>{c.logOpen === "trial" ? "Hide" : "Show"}</Btn></Act>}
        {tr.log && c.logOpen === "trial" && <Log text={tr.log} />}</Sec>}</>); },
  settings: (c, open) => { const { su } = c, wait = !!su?.busy, inst = !!su?.installed_version, amdInst = su?.installed_vendor === "amd";
    const wrong = inst && !c.nvb && (amdInst ? su?.egpu_on_bus === "nvidia" : su?.egpu_on_bus === "amd" || su?.egpu_on_bus === "intel");
    return (<>
      {PARTS.updates(c, open)}
      <Sec title="Installation">
        <Field label={inst ? (c.behind ? "Installed, an update still has to finish" : "Installed") : "Not installed"} focusable
          description={[inst && !c.nvb ? `Set up for ${amdInst ? "an AMD / Intel" : "an NVIDIA"} eGPU` : c.nvb ? "NV GPU Buddy (experimental): for a built-in NVIDIA card" : "", su?.untested ? `Hardware: ${su.untested.split("\n").join("; ")}` : "", su?.cmdline_missing ? `Startup settings not active: ${su.cmdline_missing}` : ""].filter(Boolean).join(". ")} />
        {wrong && <div style={{ ...SMALL, color: "#ffb300" }}>The connected eGPU is another brand than this install. Change it below.</div>}
        {inst ? <>
          <Act label="Repair or reinstall" desc="Safe to run again. Your settings stay"><Btn disabled={wait} onClick={() => amdInst ? c.installFor("amd") : c.confirmInstall("Reinstall / update", () => installSystem(false))}>Reinstall</Btn></Act>
          {!c.nvb && <Act label="eGPU brand" desc={amdInst ? "NVIDIA builds its driver (several minutes)" : "AMD / Intel is in beta and removes the NVIDIA driver"}><Btn disabled={wait} onClick={() => c.installFor(amdInst ? "nvidia" : "amd")}>Switch to {amdInst ? "NVIDIA" : "AMD / Intel"}</Btn></Act>}
        </> : <Act label="Install" desc="Asks which GPU type you use"><Btn disabled={wait || !!su?.unsupported} onClick={c.installClick}>Install</Btn></Act>}
        {!!su?.kernel_choices?.length && <Act label="Startup settings" desc="What EGPU Buddy adds to the system start"><Btn disabled={wait} onClick={() => showModal(<KernelModal choices={su.kernel_choices!} ok="Apply" />)}>Open  ›</Btn></Act>}
        {su?.log && <Act label="Install log"><Btn onClick={() => c.setLogOpen(c.logOpen === "setup" ? "" : "setup")}>{c.logOpen === "setup" ? "Hide" : "Show"}</Btn></Act>}
        {su?.log && c.logOpen === "setup" && <Log text={su.log} />}</Sec>
      <Sec title="More">
        <LookSwitch />
        <Go label="Help and support report" desc="Send a report, find the cause of a problem, release notes" onClick={() => open("help")} />
        <Go label="Lab" desc="Experiments for the curious. All off until you turn them on" onClick={() => open("lab")} /></Sec>
      {inst && <Sec title="Remove"><Act label={`Uninstall ${appName()}`} desc="Puts the device back to how it was"><Btn disabled={wait} onClick={c.askUninstall}>Uninstall</Btn></Act></Sec>}</>); },
};
const MORES: Record<MoreId, (c: Buddy, open: Open) => ReactNode> = {
  tv: (c) => { const { tv, trm, nvb } = c, gpu = nvb ? "GPU" : "eGPU", more = !!(trm?.cec_remote || trm?.no_wake_tv || trm?.no_tv_sleep || trm?.stream_no_wake);
    return (<>
      <Sec title="Connection">
        <ToggleField label="TV control over the network" description={`Choosing the TV turns it on and picks the ${gpu}'s input. LG webOS TVs for now`} checked={!!tv?.enabled} onChange={(v) => c.run(() => setTvControl(v))} />
        {tv?.enabled && <Act label="Paired TV" desc={tv.paired.length ? tv.paired.join(", ") : "None yet. Choose Allow on the TV when it asks"}><Btn onClick={() => { c.setMsg("Choose Allow on the TV's prompt…"); c.run(pairTv); }}>{tv.paired.length ? "Pair again" : "Find and pair"}</Btn></Act>}
        {(trm?.cec_here || trm?.cec_remote) && <ToggleField label="TV remote through the cable (CEC)" description={trm?.cec_here && trm.cec_hint ? `Your TV: ${trm.cec_hint}` : "Volume, mute and input. Based on cec-mote by xXJSONDeruloXx"} checked={!!trm?.cec_remote} onChange={tvOpt(c, "cec_remote")} />}
        {trm?.nv_cec?.nvidia && !nvb && c.tr?.current !== "gtx10" && <ToggleField label="NVIDIA CEC" description={`Needs a DisplayPort-to-HDMI adapter that supports CEC. Used the next time the eGPU is plugged in.${trm.nv_cec.loaded ? " Active now." : ""}${trm.nv_cec.rebuild === "running" ? " Driver rebuild running…" : trm.nv_cec.rebuild === "failed" ? " The driver rebuild failed: send a support report." : ""}`} checked={!!trm.nv_cec.on} onChange={c.setNvCec} />}</Sec>
      {(tv?.enabled || trm?.cec_remote || trm?.off_at_poweroff) && <Sec title="Turn the TV off">
        {(tv?.enabled || trm?.cec_remote) && !nvb && <ToggleField label="At Safe Detach" description="Not on a cable pull" checked={!!trm?.off_at_detach} onChange={tvOpt(c, "off_at_detach")} />}
        <ToggleField label="When the device powers off" description="Not on a restart" checked={!!trm?.off_at_poweroff} onChange={tvOpt(c, "off_at_poweroff")} /></Sec>}
      {more && <Sec title="Keep the TV from reacting">
        <ToggleField label="Don't turn the TV on when the device wakes" checked={!!trm?.no_wake_tv} onChange={tvOpt(c, "no_wake_tv")} />
        <ToggleField label="Don't let the TV put the device to sleep" checked={!!trm?.no_tv_sleep} onChange={tvOpt(c, "no_tv_sleep")} />
        <ToggleField label="Keep the TV off during Steam Link and Moonlight" checked={!!trm?.stream_no_wake} onChange={tvOpt(c, "stream_no_wake")} /></Sec>}</>); },
  lab: (c, open) => { const { lab, ad, su } = c, nvidia = !!su?.installed_version && su.installed_vendor !== "amd", n = lab?.labs.filter((x) => x.on).length ?? 0; return (<>
    <div style={SMALL}>Experiments. All off until you turn them on.</div>
    {nvidia && !lab && <div style={SMALL}>Loading…</div>}
    {nvidia && lab && <Sec title="NVIDIA">
      <ToggleField label="Advanced Tinkering" description="Allows the experiments below. Off removes every one of them" checked={lab.master} onChange={(v) => c.run(async () => { const r = await setNvLab("master", v); c.setLab(await getNvLab()); return r; })} />
      {lab.master && <><Go label="Game experiments" desc="For all games or for one game" note={n ? `${n} on` : "None on"} onClick={() => open("experiments")} />
        {!c.xg && <Go label="Undervolt" desc="The same speed with less power and heat" onClick={() => open("undervolt")} />}
        <Go label="Performance Lab" desc="Records 60 seconds of a game so you can compare changes" note={lab.perf?.runs?.length ? `${lab.perf.runs.length}` : undefined} onClick={() => open("perf")} />
        {c.tr?.current !== "gtx10" && <Go label="Driver Lab" desc="Checks whether EGPU Buddy's patches work with newer drivers" onClick={() => open("driver")} />}</>}</Sec>}
    {nvidia && c.vram?.available && <PanelSection title="Driver test">{c.vramRows()}</PanelSection>}
    {!c.nvb && <Sec title="Connection"><ToggleField label="USB4 link speed" description="Shows the speed on Overview and warns about a slow cable or port" checked={!!ad?.usb4} onChange={(v) => c.run(() => setAddon("usb4", v))} /></Sec>}</>); },
  help: (c) => (<><PanelSection title="Support report">{c.reportRows()}</PanelSection>{c.mm?.available && <PanelSection title="Find the cause">{c.modRows()}</PanelSection>}
    <Sec title="About"><Act label={`${appName()} ${PLUGIN_VERSION}`} desc="Free and open source"><Btn onClick={() => showModal(<NotesModal />)}>Release notes</Btn></Act></Sec></>),
  shaders: (c) => c.shaderRows(), presets: (c) => c.presetRows() ?? "Loading…", experiments: (c) => c.labRows() ?? "Loading…",
  undervolt: (c) => c.undervoltRows(), perf: (c) => c.perfRows() ?? "Loading…", driver: (c) => c.driverLabRows() ?? "Reading NVIDIA's release list…",
};
// no "separator" and visible: true on every page: Steam leaves out a separator before pages without it, and then the
// highlight lands one tab below the page that is shown
const MENU: [PageId, string, IconType][] = [["overview", "Overview", FaHome], ["screens", "Screens & TV", FaDesktop], ["graphics", "Graphics", FaGamepad], ["handheld", "Handheld", FaHandPointer], ["settings", "Settings", FaCog]];
const PAGES: Record<PageId, (c: Buddy, open: Open) => ReactNode> = { ...PARTS, graphics: (c, open) => <>{PARTS.graphics(c, open)}{PARTS.power(c, open)}{PARTS.games(c, open)}</> };
const pageTitle = (id: PageId | MoreId, c?: Buddy) => id === "graphics" && c?.su ? (c.su.installed_vendor === "amd" ? "Adrenaline settings" : "NVIDIA settings") : MORE_TITLE[id as MoreId] ?? MENU.find(([x]) => x === id)![1];
// built from its own live state: only the open page exists, so only what it shows is read
function PageBody({ id, open, full }: { id: PageId | MoreId; open: Open; full: boolean }) {
  useLook();   // the "New look" switch redraws
  const c = useBuddy({ need: PAGE_NEEDS[id], full });
  const notices = id === "overview" || id === "settings";
  return (<>{notices && c.noticeRows(id === "settings")}{id in MORES ? MORES[id as MoreId](c, open) : PAGES[id as PageId](c, open)}
    {notices ? c.resultRows() : c.msg && <div style={{ ...SMALL, margin: "10px 0" }}>{c.msg}</div>}</>);
}
const DOT = <span style={{ position: "absolute", top: "-3px", right: "-6px", width: "8px", height: "8px", borderRadius: "50%", background: "#ffa500" }} />;   // an update is waiting
function FullPage() {
  const [nvb, setNvb] = useState(APP_NAME.v === "NV GPU Buddy"), [amd, setAmd] = useState<boolean | null>(null), [upd, setUpd] = useState(false);
  useEffect(() => { getSetup().then((x) => { setNvb(x.track === "nv-gpu-buddy"); if (x.installed_version) setAmd(x.installed_vendor === "amd"); }).catch(() => {}); getUpdate().then((u) => setUpd(!!u.available && vt(u.available) > vt(PLUGIN_VERSION))).catch(() => {}); }, []);
  const pages = MENU.map(([id, title, Icon]) => ({ visible: true, title: id === "graphics" && amd !== null ? (amd ? "Adrenaline" : "NVIDIA") : id === "handheld" && nvb ? "Device" : title,
      icon: id === "settings" && upd ? <span style={{ position: "relative" }}><Icon />{DOT}</span> : <Icon />, route: `${PAGE}/${id}`, content: <PageBody key={id} id={id} open={openFull} full /> }));
  return <SidebarNavigation title={appName()} showTitle pages={pages} />;
}
const MorePage = ({ id }: { id: MoreId }) => (<div style={{ marginTop: "40px", height: "calc(100% - 80px)", overflowY: "auto", padding: "16px 24px", boxSizing: "border-box" }}>
  <div className={staticClasses.Title} style={{ marginBottom: "12px" }}>{MORE_TITLE[id]}</div><Focusable><PageBody id={id} open={openFull} full /></Focusable></div>);
// Decky keeps these routes until they are removed; anything missing after a Steam or Decky update: pages open in the panel
const addPages = () => { try { if (!SidebarNavigation) return; routerHook.addRoute(PAGE, () => <FullPage />);
  (Object.keys(MORE_TITLE) as MoreId[]).forEach((id) => routerHook.addRoute(`${MORE}/${id}`, () => <MorePage id={id} />)); fullPages = true; } catch { fullPages = false; } };
const dropPages = () => { try { routerHook.removeRoute(PAGE); Object.keys(MORE_TITLE).forEach((id) => routerHook.removeRoute(`${MORE}/${id}`)); } catch { /* never added */ } };

function Panel() {
  useLook();
  const [here, setHere] = useState<(PageId | MoreId)[]>([]);   // only without full pages: the page shown in the panel
  const c = useBuddy({ need: here.length ? [] : ["live", "awake", "card"], full: false }), { s, su, trm } = c, inst = !!su?.installed_version;
  // Steam opens the menu scrolled to the button used last, which hides the screens: always start at the top
  const top = useRef<HTMLDivElement>(null), visible = useQuickAccessVisible();
  useEffect(() => { if (!visible || !s || here.length) return;
    const up = () => { let e: HTMLElement | null = top.current; while (e && !/auto|scroll/.test(getComputedStyle(e).overflowY)) e = e.parentElement; if (e) e.scrollTop = 0; };
    const t = [0, 120, 350].map((ms) => setTimeout(up, ms)); return () => t.forEach(clearTimeout); }, [visible, !!s]);
  const open: Open = (id) => fullPages ? openFull(id) : setHere([...here, id]);
  if (here.length) { const id = here[here.length - 1]; return (<PanelSection title={pageTitle(id, c)}><PanelSectionRow><ButtonItem layout="below" onClick={() => setHere(here.slice(0, -1))}>Back</ButtonItem></PanelSectionRow><PageBody key={id} id={id} open={open} full={false} /></PanelSection>); }
  if (!s) return <PanelSection><PanelSectionRow><Head c={c} /></PanelSectionRow></PanelSection>;   // all at once: blocks that arrive later push the panel down, past the screens
  const upd = !!(c.up?.available && vt(c.up.available) > vt(PLUGIN_VERSION));
  const links: [PageId, string, IconType][] = [["graphics", su?.installed_vendor === "amd" ? "Adrenaline" : inst ? "NVIDIA" : "Graphics", FaGamepad], ["screens", "Screens & TV", FaDesktop], ["handheld", c.nvb ? "Device" : "Handheld", FaHandPointer], ["settings", "Settings", FaCog]];
  // overflowAnchor: a block that arrives later must not push the top (the screens) out of view
  return (<div ref={top} style={{ overflowAnchor: "none" }}>
    <PanelSection>
      <PanelSectionRow><Head c={c} /></PanelSectionRow>
      {c.noticeRows()}
      {s && !s.game_mode && <PanelSectionRow><div style={{ fontSize: "12px", opacity: 0.8 }}>In Desktop mode use the {appName()} desktop app.</div></PanelSectionRow>}
      {!c.nvb && c.gameUp && s?.game_mode && <PanelSectionRow><div style={{ fontSize: "12px", color: "#f0b429" }}>Exit the game to switch screens, attach or detach.</div></PanelSectionRow>}
      {!c.nvb && s?.attach_pending && <PanelSectionRow><div style={{ fontSize: "12px" }}>eGPU plugged in. Close the game, then press Attach.</div></PanelSectionRow>}
    </PanelSection>
    {!c.nvb && <PanelSection title="Play on">
      <Tiles c={c} small />
      <PanelSectionRow><AttachOrDetach c={c} /></PanelSectionRow>
      {c.gmRow()}
    </PanelSection>}
    {c.resultRows()}
    {(c.live?.available || c.awake || !!trm?.routes.length) && <PanelSection title="Quick settings">
      <LiveRows c={c} short /><AwakeRow c={c} short />
      {!!trm?.routes.length && <PanelSectionRow><div style={{ fontSize: "13px", margin: "6px 0" }}>TV volume</div><Focusable flow-children="row" style={{ display: "flex", gap: "8px" }}>
        {([["−", "down"], ["+", "up"], ["Mute", "mute"]] as const).map(([l, k]) => <DialogButton key={k} style={{ flex: 1, minWidth: 0, padding: "8px 4px" }} onClick={() => c.run(() => tvKey(k))}>{l}</DialogButton>)}</Focusable></PanelSectionRow>}
    </PanelSection>}
    <PanelSection title="More settings">
      {[0, 2].map((i) => <PanelSectionRow key={i}><Focusable flow-children="row" style={{ display: "flex", gap: "8px", margin: "4px 0" }}>
        {links.slice(i, i + 2).map(([id, label, Icon]) => <DialogButton key={id} style={{ flex: 1, minWidth: 0, padding: "10px 8px", fontSize: "13px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", whiteSpace: "nowrap" }} onClick={() => open(id)}>
          <Icon style={{ flex: "0 0 auto" }} />{label}{id === "settings" && upd && <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#ffa500" }} />}</DialogButton>)}</Focusable></PanelSectionRow>)}
      <PanelSectionRow><LookSwitch /></PanelSectionRow>
    </PanelSection>
  </div>);
}
const useLook = () => { const [, tick] = useState(0); useEffect(() => { const f = () => tick((n) => n + 1); look.subs.add(f); return () => { look.subs.delete(f); }; }, []); return look.v; };
function Content() { const v = useLook(); return v === "new" ? <Panel /> : v === "classic" ? <Classic /> : null; }

// after the update that brings the new look: asked once, on an existing install, with no game or install running
let lookAsked = false;
const maybeOfferLook = async () => {
  if (lookAsked || suiOpen || trialOpen || Router.MainRunningApp || !(await getUiStyle()).ask) return;
  lookAsked = suiOpen = true;
  const done = (v: "new" | "classic") => async () => { suiOpen = false; const r = await setLook(v); if (r.ok && v === "new" && fullPages) openFull("overview"); };
  showModal(<ConfirmModal strTitle={`Try the new ${appName()} look?`}
    strDescription="The basics stay in the side panel. Everything else moves to full pages with a menu, so there is much less scrolling. Your settings stay as they are, and you can switch back any time with the New look switch at the bottom of the side panel."
    strOKButtonText="Try the new look" strCancelButtonText="Keep the current look" onOK={done("new")} onCancel={done("classic")} />);
};

// the panel's title: "NV GPU Buddy" in that mode (read once when Decky loads the plugin)
function Title() {
  const [n, setN] = useState(appName());
  useEffect(() => { getSetup().then((x) => { if (x?.track === "nv-gpu-buddy") { APP_NAME.v = "NV GPU Buddy"; setN(APP_NAME.v); } }).catch(() => {}); }, []);
  return <div className={staticClasses.Title}>{n}</div>;
}

export default definePlugin(() => {
  ui("plugin frontend loaded");
  getGpuKeep().then(tabPrefs).catch(() => {});
  addPages();
  getUiStyle().then((x) => showLook(x.style)).catch(() => showLook("classic"));
  // Keep awake: Steam's own sleep timers stay at Never while it is on and an eGPU is mounted. No eGPU: paused (timers put
  // back, sleep block dropped) but the user's choice stays on, and it resumes when the eGPU is back (also after a reboot).
  // ponytail: 3 minutes of no eGPU before pausing — the Thunderbolt link can take minutes to come up after boot/replug
  let neverSet = false, goneSince = 0, restored = false;
  const awakeCheck = async () => { const a = await getKeepAwake(); if (!a.enabled) { neverSet = false; goneSince = 0; restored = false; return; }
    if (a.egpu) { goneSince = 0; restored = false; if (!a.active) await setKeepAwake(true); if (!neverSet) { await steamSleep(0, 0); neverSet = true; } return; }
    goneSince = goneSince || Date.now();
    if (!restored && Date.now() - goneSince > 180000) { await pauseKeepAwake(); await steamSleep(a.prev[0], a.prev[1]); neverSet = false; restored = true; } };
  awakeCheck().catch(() => {});
  // the finish line must reach the user even when the menu was closed or Decky restarted (plugin update) meanwhile
  const notices = setInterval(async () => { try { const t = await popNotice(); if (t) toaster.toast({ title: appName(), body: t, duration: 15000 }); } catch { /* backend not up yet */ }
    try { await maybeShowTrial(); } catch { /* backend not up yet */ }
    try { await maybeOfferScreen(); } catch { /* backend not up yet */ }
    try { await maybeOfferSteamUi(); } catch { /* backend not up yet */ }
    try { await maybeAskKernel(); } catch { /* backend not up yet */ }
    try { await maybeOfferLook(); } catch { /* backend not up yet */ }
    try { await maybeOfferClawdeck(); } catch { /* backend not up yet */ }
    try { await maybeOfferAtlas8Fix(); } catch { /* backend not up yet */ }
    try { await awakeCheck(); } catch { /* backend not up yet */ }
    try { if (tabPref.on && tabPref.egpuOnly) await tabSync(); } catch { /* backend not up yet */ }
    try { const ch = await gameResSync(); for (const [id, res] of Object.entries(ch)) (window as any).SteamClient?.Apps?.SetAppResolutionOverride(Number(id), res); } catch { /* backend not up yet */ } }, 5000);
  // a game starting: match its Steam game resolution to the screen Game Mode is on (Setup option, on by default)
  const sc = (window as any).SteamClient, details = () => (window as any).appDetailsStore;
  // a screen or mode change (another screen, XR glasses switched to ultrawide): its best mode, after Steam settles
  let modeTimer: any = null;
  const modes = sc?.System?.DisplayManager?.RegisterForStateChanges?.(() => { clearTimeout(modeTimer); modeTimer = setTimeout(() => applyBestScreenModes().catch(() => {}), 2000); });
  setTimeout(() => applyBestScreenModes().catch(() => {}), 3000);
  const launches = sc?.Apps?.RegisterForGameActionStart?.(async (_id: number, appid: string, action: string) => {
    if (!/launch/i.test(String(action))) return;
    try {
      const id = Number(appid), r = await gameResFor(id, details()?.GetAppDetails(id)?.strResolutionOverride ?? "");
      if (r.set) sc.Apps.SetAppResolutionOverride(id, r.set);
    } catch { /* backend not up yet */ }
  });
  return {
  name: "EGPU Buddy",
  title: <Title />,
  content: <Content />,
  icon: <FaPlug />,
  onDismount() { dropPages(); if (tabPref.shown || tabPref.on) qamTab(false); clearInterval(notices); launches?.unregister?.(); modes?.unregister?.(); clearTimeout(modeTimer); },
};
});
