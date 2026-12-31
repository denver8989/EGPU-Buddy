"""Isolated gamescope-session-plus hook and installer fragments. No real GPU or sudo."""
from pathlib import Path
import re
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
HOOK = ROOT / "packaging/bazzite/egpu-amd-session-env"
CLIENTS = Path(".config/gamescope-session-plus/sessions.d")
HK = Path(".local/lib/nv-egpu-buddy/bazzite-session-env")


class Session(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        # never the real sudo / udevadm: the stand-in records the call and runs the "driver restart" of the test
        for name, body in [("sudo", 'echo "$*" >> "$HOME/sudo.log"; [ ! -e "$HOME/reprobe" ] || . "$HOME/reprobe"'), ("udevadm", ":")]:
            self.write("bin/" + name, "#!/bin/bash\n" + body)
            (self.root / "bin" / name).chmod(0o755)
        self.env = dict(PATH=tmp.name + "/bin:/usr/bin:/bin", HOME=tmp.name, USER_HOME=tmp.name,
                        XDG_RUNTIME_DIR=tmp.name, ROOT=str(ROOT), AS_ROOT="0")
        self.write("etc/os-release", "ID=bazzite")
        self.write("etc/nv-egpu-buddy/gpu-vendor", "amd")
        self.write("sys/class/drm/card12-eDP-2/status", "connected")
        self.write("sys/class/drm/card12-DP-2/status", "connected")
        self.write("dev/dri/card12", "")
        self.script = re.sub(r"/(?:etc|tmp|run|var|dev/dri|sys)/",
                             lambda m: tmp.name + m[0], HOOK.read_text())

    def write(self, name, value):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(value + "\n")

    def dock(self, card="card7", vendor="0x1002", device="0x7590", port="DP-8"):
        self.write("dev/dri/" + card, "")
        for key, value in [("removable", "removable"), ("vendor", vendor), ("device", device)]:
            self.write(f"sys/class/drm/{card}/device/{key}", value)
        self.write(f"sys/class/drm/{card}-{port}/status", "connected")
        self.write(f"sys/class/drm/{card}/device/drm/{card}/{card}-{port}/status", "connected")   # the same, seen from the card

    def shell(self, script, **env):
        return subprocess.check_output(["bash", "-eu", "-c", script], text=True,
                                       env=self.env | env, timeout=4).strip()

    def route(self, **env):
        # Child process sees only exported values, as Gamescope would.
        return self.shell("set -a\n" + self.script + """
set +a
bash -c 'echo "${VULKAN_ADAPTER:-}|${OUTPUT_CONNECTOR:-}"'
""", **env)

    def test_attach_and_loss(self):
        self.assertEqual(self.route(), "|")
        self.dock()
        self.assertEqual(self.route(), "1002:7590|DP-8,eDP-2")
        self.write("sys/class/drm/card7-DP-8/status", "disconnected")
        self.assertEqual(self.route(), "|")
        self.dock(card="card14", vendor="0x8086", device="0x56a0", port="HDMI-A-3")
        self.assertEqual(self.route(), "8086:56a0|HDMI-A-3,eDP-2")

    def legion(self):
        self.write("sys/class/dmi/id/product_name", "83N6")
        self.write("sys/class/drm/card12/device/vendor", "0x1002")
        self.write("sys/class/drm/card12/device/device", "0x15bf")

    def test_amd_panel_helper_follows_upstream_external_route(self):
        self.legion()
        self.dock()
        helper = self.root / "stub.py"
        self.script = self.script.replace("/usr/local/sbin/egpu-crtc-off.py", str(helper))
        self.write("stub.py", 'import sys\nassert sys.argv[1:] == ["--amd-session"]\nprint("hold")')
        def run():
            return self.shell(self.script + '\nwait\necho "$VULKAN_ADAPTER|$OUTPUT_CONNECTOR"',
                              INVOCATION_ID="a"*32)
        self.assertEqual(run(), "hold\n1002:7590|DP-8,eDP-2")
        self.write("var/lib/nvegpu/game-screen", "DP-99")
        self.assertEqual(run(), "hold\n1002:7590|DP-8,eDP-2")
        (self.root / "sys/class/dmi/id/product_name").unlink()
        self.handheld(device="0x150e")
        self.dock(device="0x73bf")
        self.assertEqual(run(), "hold\n1002:73bf|DP-8,eDP-2")
        self.dock(vendor="0x8086", device="0xe20b")
        self.assertEqual(run(), "hold\n8086:e20b|DP-8,eDP-2")
        self.handheld(vendor="0x8086", device="0x64a0")
        self.dock()
        self.assertEqual(run(), "hold\n1002:7590|DP-8,eDP-2")
        self.handheld()
        self.write("stub.py", "# previous helper")
        self.assertEqual(run(), "1002:7590|DP-8,eDP-2")
        self.write("sys/class/drm/card7-DP-8/status", "disconnected")
        self.assertEqual(run(), "1002:15bf|*,eDP-2")

    def test_external_helper_requires_explicit_panel_and_current_helper(self):
        self.legion()
        self.dock()
        helper = self.root / "stub.py"
        self.script = self.script.replace("/usr/local/sbin/egpu-crtc-off.py", str(helper))
        runner = self.root / "systemd-run"
        self.script = self.script.replace("/usr/bin/systemd-run", str(runner))
        self.write("systemd-run", '#!/bin/sh\necho "$@"')
        runner.chmod(0o755)
        self.write("stub.py", "# --amd-external")
        def run(invocation="a"*32):
            return self.shell(self.script + "\nwait", INVOCATION_ID=invocation)
        self.assertEqual(run(), "")
        self.write("var/lib/nvegpu/game-screen", "eDP-2")
        self.assertEqual(run("bad"), "")
        self.assertEqual(run(), "--user --no-block --collect --quiet --unit=egpu-amd-dp-" +
                         "a"*32 + " --setenv=EGPU_GAMESCOPE_INVOCATION=" + "a"*32 +
                         " /usr/bin/python3 -I -u " + str(helper) + " --amd-external")
        (self.root / "sys/class/dmi/id/product_name").unlink()
        self.handheld(device="0x150e")
        self.dock(device="0x73bf")
        self.assertIn("--amd-external", run())
        self.dock(vendor="0x8086", device="0xe20b")
        self.assertIn("--amd-external", run())
        self.dock()
        self.write("stub.py", "# EGPU_GAMESCOPE_INVOCATION")
        self.assertEqual(run(), "")
        self.write("stub.py", "# --amd-external")
        runner.unlink()
        self.assertEqual(run(), "")

    def test_legion_saved_screen(self):
        self.legion()
        self.dock()
        pick = "var/lib/nvegpu/game-screen"
        self.write(pick, "eDP-2")
        self.assertEqual(self.route(), "1002:15bf|eDP-2")
        status = "sys/class/drm/card7-DP-8/status"
        self.write(status, "disconnected")
        self.assertEqual(self.route(), "1002:15bf|eDP-2")
        self.write(pick, "DP-2")  # Still available on the built-in GPU.
        self.assertEqual(self.route(), "1002:15bf|DP-2,eDP-2")
        self.write(pick, "DP-8")
        self.assertEqual(self.route(), "1002:15bf|*,eDP-2")
        self.assertEqual(self.route(OUTPUT_CONNECTOR="custom"), "|custom")
        self.write(status, "connected")
        self.assertEqual(self.route(), "1002:7590|DP-8,eDP-2")

    def test_saved_screen_gone_other_connected(self):
        self.dock(port="DP-9")
        for legion in (False, True):
            if legion:
                self.legion()
            self.write("var/lib/nvegpu/game-screen", "DP-8")
            self.assertEqual(self.route(), "1002:7590|DP-9,eDP-2")

    def test_legion_detach_and_multiple_docks(self):
        self.legion()
        self.dock()
        self.write("sys/class/drm/card7-DP-8/status", "disconnected")
        for marker in ["egpu-detach-mode", "run/nvegpu/gm-detach-pending"]:
            self.write(marker, "")
            self.assertEqual(self.route(), "|")
            (self.root / marker).unlink()
        self.assertEqual(self.route(), "1002:15bf|*,eDP-2")
        self.dock(card="card8")
        self.write("sys/class/drm/card8-DP-8/status", "disconnected")
        self.assertEqual(self.route(), "|")

    def test_legion_without_monitor_then_reconnect(self):
        self.legion()
        self.assertEqual(self.route(), "|")
        self.dock()
        status = "sys/class/drm/card7-DP-8/status"
        self.write(status, "disconnected")
        self.assertEqual(self.route(), "1002:15bf|*,eDP-2")
        self.assertEqual(self.route(VULKAN_ADAPTER="custom"), "custom|")
        self.write(status, "connected")
        self.assertEqual(self.route(), "1002:7590|DP-8,eDP-2")

    def handheld(self, vendor="0x1002", device="0x15bf"):
        self.write("sys/class/drm/card12/device/vendor", vendor)
        self.write("sys/class/drm/card12/device/device", device)

    def test_no_monitor_any_card(self):
        for hv, hd in [("0x1002", "0x15bf"), ("0x1002", "0x150e"), ("0x8086", "0x64a0")]:
            for ev, ed in [("0x1002", "0x7590"), ("0x1002", "0x73bf"), ("0x1002", "0x7550"), ("0x8086", "0xe20b")]:
                with self.subTest(handheld=hd, egpu=ed):
                    self.handheld(hv, hd)
                    self.dock(vendor=ev, device=ed)
                    self.write("sys/class/drm/card7-DP-8/status", "disconnected")
                    self.assertEqual(self.route(), f"{hv[2:]}:{hd[2:]}|*,eDP-2")
        self.assertFalse((self.root / "sudo.log").exists())   # no monitor: the card is not touched
        for path, value in [("etc/nv-egpu-buddy/gpu-vendor", "nvidia"), ("etc/os-release", "ID=cachyos"), ("etc/nv-egpu-buddy/track", "nv-gpu-buddy")]:
            old = (self.root / path).read_text().strip() if (self.root / path).exists() else ""
            self.write(path, value)
            self.assertEqual(self.route(), "|")
            self.write(path, old)

    def test_handheld_usb_c_screen_picked(self):
        self.handheld()
        self.dock()
        self.write("var/lib/nvegpu/game-screen", "DP-2")
        self.assertEqual(self.route(), "1002:15bf|DP-2,eDP-2")

    def config(self, **env):
        return self.shell("set -a\n" + self.script + """
set +a
bash -c 'echo "$VULKAN_ADAPTER [${VKD3D_CONFIG-unset}] [${DXVK_CONFIG-unset}]"'
""", **env)

    def test_rx9070(self):
        self.handheld()
        self.dock()
        self.assertEqual(self.config(), "1002:7590 [unset] [unset]")      # other cards: nothing extra
        self.assertFalse((self.root / "sudo.log").exists())
        self.dock(device="0x7550")
        self.assertEqual(self.config(), "1002:7550 [] []")                # set but empty
        self.assertEqual((self.root / "sudo.log").read_text(), "-n /usr/local/sbin/egpu-generic rebar\n")
        self.assertEqual(self.config(DXVK_CONFIG="mine"), "1002:7550 [] [mine]")
        self.write("egpu-detach-mode", "")
        (self.root / "sudo.log").unlink()
        self.assertEqual(self.route(), "|")
        self.assertFalse((self.root / "sudo.log").exists())           # never during a Safe Detach

    def test_rx9070_comes_back_renamed(self):
        self.handheld()
        self.dock(device="0x7550")
        self.write("var/lib/nvegpu/game-screen", "DP-8")
        r = self.root
        self.write("reprobe", f"""rm -rf {r}/sys/class/drm/card7 {r}/sys/class/drm/card7-DP-8 {r}/dev/dri/card7
mkdir -p {r}/sys/class/drm/card9/device {r}/sys/class/drm/card9-DP-9; touch {r}/dev/dri/card9
cd {r}/sys/class/drm/card9/device; echo removable > removable; echo 0x1002 > vendor; echo 0x7550 > device
echo connected > {r}/sys/class/drm/card9-DP-9/status
mkdir -p {r}/sys/class/drm/card7/device/drm/card9/card9-DP-9; echo connected > {r}/sys/class/drm/card7/device/drm/card9/card9-DP-9/status""")
        self.assertEqual(self.route(), "1002:7550|DP-9,eDP-2")

    def test_missing_node_or_panel(self):
        self.dock()
        (self.root / "dev/dri/card7").unlink()
        self.assertEqual(self.route(), "|")
        self.dock()
        self.write("sys/class/drm/card12-eDP-2/status", "disconnected")
        self.assertEqual(self.route(), "|")

    def test_detach_while_present(self):
        self.dock()
        for marker in ["egpu-detach-mode", "run/nvegpu/gm-detach-pending"]:
            self.write(marker, "")
            self.assertEqual(self.route(VULKAN_ADAPTER="1002:7590", OUTPUT_CONNECTOR="DP-8"), "|")
            (self.root / marker).unlink()
            self.assertEqual(self.route(), "1002:7590|DP-8,eDP-2")

    def test_preferences(self):
        self.dock()
        self.write("sys/class/drm/card7-HDMI-A-2/status", "connected")
        self.assertEqual(self.route(VULKAN_ADAPTER="1002:15bf"), "1002:15bf|")
        self.assertEqual(self.route(OUTPUT_CONNECTOR="DP-2"), "|DP-2")
        self.write("var/lib/nvegpu/game-screen", "HDMI-A-2")
        self.assertEqual(self.route(), "1002:7590|HDMI-A-2,eDP-2")
        self.write("var/lib/nvegpu/game-screen", "eDP-2")
        self.assertEqual(self.route(), "|eDP-2")

    def test_fallbacks(self):
        self.dock(vendor="0x10de")
        self.assertEqual(self.route(), "|")
        self.dock()
        self.write("sys/class/drm/card7/device/removable", "fixed")
        self.assertEqual(self.route(), "|")
        self.dock()
        self.write("tmp/chimeraos-short-session-tracker", "1\n2\n3\n4")
        self.assertEqual(self.route(), "|")
        self.write("tmp/chimeraos-short-session-tracker", "1")
        self.assertEqual(self.route(), "1002:7590|DP-8,eDP-2")
        self.dock(card="card8")
        self.assertEqual(self.route(), "|")

    def test_platform(self):
        self.dock()
        for system, vendor in [("bazzite", "nvidia"), ("steamos", "amd"), ("cachyos", "amd")]:
            self.write("etc/os-release", "ID=" + system)
            self.write("etc/nv-egpu-buddy/gpu-vendor", vendor)
            self.assertEqual(self.route(), "|")

    def test_nv_track_with_stale_vendor(self):
        self.dock()
        self.write("etc/nv-egpu-buddy/track", "nv-gpu-buddy")
        self.assertEqual(self.route(), "|")

    def installer(self):
        src = (ROOT / "install.sh").read_text()
        block = src.split("# Bazzite AMD / Intel session integration", 1)[1].split("\n", 1)[1]
        block = block.split("\nfi\n", 1)[0] + "\nfi\n"
        script = 'umkdir(){ mkdir -p "$@"; }; uown(){ :; }; want(){ [[ $1 == "$PART" ]]; };\n' + block
        return script

    def check_removal(self):
        src = (ROOT / "uninstall.sh").read_text()
        body = src[src.index("# Protect a personal session hook"):src.index("userctl(){")]
        self.shell(body.replace("/etc/", str(self.root / "etc") + "/"))

    def test_preserve_unmanaged_hook(self):
        hook = self.root / HK
        hook.parent.mkdir(parents=True)
        target = self.root / "personal"
        for kind in ("link", "dangling", "regular"):
            with self.subTest(kind=kind):
                if kind == "regular":
                    hook.write_text("personal")
                else:
                    if kind == "link":
                        target.write_text("personal")
                    hook.symlink_to(target)
                note = self.shell(self.installer(), IS_BAZZITE="1", GPU_VENDOR="amd", PART="session")
                self.assertIn("your own file or link", note)   # kept, and the rest of the install goes on
                self.assertFalse((self.root / CLIENTS / "steam").exists())
                with self.assertRaises(subprocess.CalledProcessError):
                    self.check_removal()
                if kind == "regular":
                    self.assertEqual(hook.read_text(), "personal")
                else:
                    self.assertTrue(hook.is_symlink())
                    if kind == "link":
                        self.assertEqual(target.read_text(), "personal")
                        target.unlink()
                    else:
                        self.assertFalse(target.exists())
                hook.unlink()

    def test_session_files(self):
        script = self.installer()
        for bz, vendor, part in [("0", "amd", "session"), ("1", "nvidia", "session"), ("1", "amd", "core")]:
            self.shell(script, IS_BAZZITE=bz, GPU_VENDOR=vendor, PART=part)
            self.assertFalse((self.root / HK).exists())
        self.write(CLIENTS / "ogui-steam", "# personal")
        script = 'runuser(){ [[ $1 == -u && $2 == fixture && $3 == -- ]] || exit 1; shift 3; "$@"; };\n' + script
        for mode in ("0", "1"):
            msg = self.shell(script, IS_BAZZITE="1", GPU_VENDOR="amd", PART="session",
                             AS_ROOT=mode, USER_NAME="fixture")
            self.assertIn("your own file", msg)
            self.assertEqual((self.root / HK).read_bytes(), HOOK.read_bytes())
            self.assertIn(str(HK), (self.root / CLIENTS / "steam").read_text())
            if mode == "0":
                # Exercise only the NVIDIA hook writer in the temporary home.
                source = (ROOT / "install.sh").read_text()
                start = source.index('  HK=', source.index('  # hook: one line per Game Mode client'))
                nv = source[start:source.index('elif want gamescope;', start)]
                self.assertNotIn("sudo", nv)
                self.assertNotIn("systemctl", nv)
                self.shell('umkdir(){ mkdir -p "$@"; }; uown(){ :; }; BZ_GS=fixture;\n' + nv)
                self.assertIn("NVIDIA", (self.root / CLIENTS / "steam").read_text())
                self.assertNotEqual((self.root / HK).read_bytes(), HOOK.read_bytes())
        self.check_removal()
        cleanup = (ROOT / "uninstall.sh").read_text().split("# Bazzite: the Game Mode hook", 1)[1]
        fragment = "\n".join(cleanup.splitlines()[1:4])
        self.assertIn(str(HK), fragment)
        # Reject any removal outside the simulated home if upstream changes the fragment.
        self.shell("""
rm() {
    [[ $1 == -f ]] || exit 1
    shift
    for target in "$@"; do
        [[ $target == "$USER_HOME/"* && $target != *'/../'* ]] || exit 1
        [[ ! -f $target ]] || unlink "$target"
    done
}
""" + fragment)
        self.assertFalse((self.root / HK).exists())
        self.assertFalse((self.root / CLIENTS / "steam").exists())
        self.assertEqual((self.root / CLIENTS / "ogui-steam").read_text(), "# personal\n")


if __name__ == "__main__":
    unittest.main()
