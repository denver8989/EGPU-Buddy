#!/usr/bin/env python3
"""Best screen mode vs the user's own pick: runs the plugin's real applyBestScreenModes against a stand-in Steam.
Usage: test_screen_mode.py [other index.tsx]   (needs node and the plugin's node_modules)"""
import ast, re, subprocess, sys, tempfile
from pathlib import Path
P = Path(__file__).resolve().parents[1] / "decky-plugin/egpu-buddy"
src = Path(sys.argv[1] if len(sys.argv) > 1 else P / "src/index.tsx").read_text()
code = src[src.index("const pbFields ="):src.index("const setGameRes =")]
JS = r"""
const ts = require(process.argv[2] + "/node_modules/typescript"), fs = require("fs"), assert = require("assert");
const js = ts.transpileModule(fs.readFileSync(process.argv[3], "utf8"), { compilerOptions: { target: "es2020" } }).outputText;
const vi = (v) => { const o = []; while (v > 127) { o.push((v & 127) | 128); v = Math.floor(v / 128); } o.push(v); return o; };
const num = (n, v) => [...vi(n * 8), ...vi(v)], len = (n, b) => [...vi(n * 8 + 2), ...vi(b.length), ...b];
const MODES = [[1, 3840, 2160, 60], [2, 1920, 1080, 60], [3, 1920, 1080, 120]];
function steam(cur, override, cfg = {}) {
  const s = { cur, override, sets: [], runs: null };   // runs: Game Mode runs a requested mode as this other one
  const dm = { GetState: async () => ({ reply: Uint8Array.from(len(1, [...num(1, 7), ...len(3, [...Buffer.from("TV")]), ...num(5, 1), ...num(6, 0),
      ...num(7, s.override ? 1 : 0), ...num(10, s.cur), ...MODES.flatMap(([i, w, h, r]) => len(11, [...num(1, i), ...num(2, w), ...num(3, h), ...num(4, r)]))])).buffer }),
    SetMode: async (b) => { const id = Buffer.from(b, "base64")[3]; s.sets.push(id); s.cur = s.runs ?? id; s.override = true; } };
  s.apply = new Function("window", "getGameRes", js + "; return applyBestScreenModes;")({ SteamClient: { System: { DisplayManager: dm } } }, async () => ({ enabled: true, ...cfg }));
  return s; }
(async () => {
  let s = steam(2, false); await s.apply(); assert.deepEqual(s.sets, [1], "no mode chosen: the best one is set");
  await s.apply(); s.cur = 2; await s.apply(); assert.equal(s.cur, 2, "1080p picked after the plugin set 4K: kept");
  s = steam(1, true); await s.apply(); s.cur = 2; await s.apply(); await s.apply(); assert.deepEqual(s.sets, [], "4K from the start, then 1080p picked in Steam: kept");
  s = steam(1, true); await s.apply(); s.cur = 2; s.override = false; await s.apply(); assert.deepEqual(s.sets, [1], "fell back to 1080p by itself: 4K again");
  s = steam(2, false); s.runs = 3; await s.apply(); await s.apply(); assert.deepEqual(s.sets, [1], "a mode Game Mode runs differently is asked for once");
  s = steam(2, true, { skip_mode: true }); await s.apply(); assert.deepEqual(s.sets, [], "picked in Screen settings: left alone");
  console.log("frontend ok");
})().catch((e) => { console.error(e.message); process.exit(1); });
"""
with tempfile.TemporaryDirectory() as d:
    (Path(d) / "f.ts").write_text(code); (Path(d) / "t.js").write_text(JS)
    subprocess.run(["node", f"{d}/t.js", str(P), f"{d}/f.ts"], check=True, timeout=60)
    # backend: skip_mode follows the pick saved for the screen Game Mode is on
    main = (P / "main.py").read_text()
    fn = next(n for n in ast.walk(ast.parse(main)) if isinstance(n, ast.AsyncFunctionDef) and n.name == "get_game_res")
    import asyncio, os
    env = {"OUTPUT_CONNECTOR": "HDMI-A-1,DP-1"}
    ns = {"os": os, "_settings": lambda: {}, "_gamescope_env": lambda k: env.get(k, ""), "SCREEN_MODE": f"{d}/screen-mode-"}
    exec(ast.unparse(fn), ns)
    get = lambda: asyncio.run(ns["get_game_res"](None))["skip_mode"]
    assert get() is False
    Path(f"{d}/screen-mode-DP-1").write_text("1920 1080 60\n"); assert get() is False, "another screen's pick"
    Path(f"{d}/screen-mode-HDMI-A-1").write_text("1920 1080 60\n"); assert get() is True
    env.clear(); assert get() is False
print("ok")
