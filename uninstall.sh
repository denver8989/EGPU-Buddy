#!/usr/bin/env bash
# Remove SteamOS-EGPU-Buddy files, restoring the newest .bak-egpu-buddy-* backup where one exists.
# Does NOT remove the patched NVIDIA driver package (pacman -R nvidia-open-egpu; reinstall nvidia-open-dkms) or the
# gamescope-gbm build (~/.local/gamescope-gbm, ~/build/gamescope-gbm) - delete those by hand if wanted.
set -uo pipefail
ROOT=$(cd "$(dirname "$0")" && pwd)
if [ "$(id -u)" = 0 ]; then USER_NAME=${EGPU_TARGET_USER:-${SUDO_USER:-}}; [ -n "$USER_NAME" ] && [ "$USER_NAME" != root ] || { echo "running as root: set EGPU_TARGET_USER=<login user>"; exit 1; }; sudo(){ "$@"; }; AS_ROOT=1; else USER_NAME=${SUDO_USER:-$USER}; AS_ROOT=0; fi
USER_HOME=$(getent passwd "$USER_NAME" | cut -d: -f6); USER_UID=$(id -u "$USER_NAME")
# NV GPU Buddy track (experimental, built-in NVIDIA card): its own uninstall; every eGPU install carries on below unchanged
[ "$(cat /etc/nv-egpu-buddy/track 2>/dev/null)" = nv-gpu-buddy ] && [ -f "$ROOT/install-nv-gpu-buddy.sh" ] && exec bash "$ROOT/install-nv-gpu-buddy.sh" --uninstall
# Protect a personal session hook before the recursive cleanup of Buddy's directory.
if grep -qsiE '^(ID|NAME)="?bazzite' /etc/os-release &&
   [ "$(cat /etc/nv-egpu-buddy/gpu-vendor 2>/dev/null)" = amd ] &&
   [ "$(cat /etc/nv-egpu-buddy/track 2>/dev/null)" != nv-gpu-buddy ]; then
  hook="$USER_HOME/.local/lib/nv-egpu-buddy/bazzite-session-env"
  if [ -L "$hook" ] || { [ -e "$hook" ] && { [ ! -f "$hook" ] ||
       ! grep -qsE '^(_egpu_bz_generic\(\) \{|_egpu_bz\(\)\{)' "$hook"; }; }; then
    echo "Move your custom hook or link outside Buddy's directory before uninstalling: $hook" >&2
    exit 1
  fi
fi
userctl(){ if [ "$AS_ROOT" = 1 ]; then runuser -u "$USER_NAME" -- env "XDG_RUNTIME_DIR=/run/user/$USER_UID" "DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/$USER_UID/bus" systemctl --user "$@"; else systemctl --user "$@"; fi; }
. "$ROOT/packaging/buddy-paths.sh"
restore_or_remove(){ # $1 dest ; run in the right privilege context
  # A backup is only worth restoring if it is something that was here BEFORE this project. Every
  # reinstall backs up the file it replaces, so after a few updates the newest backup is simply an
  # OLDER COPY OF OUR OWN FILE — and restoring that left thirteen of this project's scripts sitting
  # in /usr/local/sbin after a "successful" uninstall, plus thirty-five backup files. Uninstalling
  # has to leave the machine as it was found, so anything that is ours is removed, not restored.
  local d=$1 b; b=$(ls -t "$d".bak-egpu-buddy-* 2>/dev/null | head -1)
  if [ -n "$b" ] && ! grep -qsaiE 'egpu|nv-egpu-buddy' "$b"; then
    mv -f "$b" "$d" && echo "restored $d" || echo "COULD NOT RESTORE $d"
  else
    rm -f "$d"
    # say what actually happened: this printed "removed" for files it had not removed, and the
    # uninstall still finished rc=0, so a machine full of leftovers looked like a clean uninstall
    if [ -e "$d" ]; then echo "COULD NOT REMOVE $d (read-only filesystem?)"; UNINSTALL_INCOMPLETE=1
    else echo "removed  $d"; fi
  fi
  rm -f "$d".bak-egpu-buddy-* 2>/dev/null || true   # our own backups were never part of the system
}
runtime_leftovers(){
  printf '%s\n' \
    /etc/nv-egpu-buddy \
    /var/lib/nvegpu \
    "$USER_HOME/.local/gamescope-gbm" \
    "$USER_HOME"/.local/gamescope-egpu-* \
    "$USER_HOME/.cache/egpu-buddy" \
    "$USER_HOME/.local/lib/nv-egpu-buddy" \
    "$USER_HOME/.config/environment.d/10-egpu-gamescope-output.conf" \
    "$USER_HOME/.config/egpu-buddy/nvidia-tweaks.json" \
    "$USER_HOME/.config/egpu-buddy/nvidia-tweaks.applied.json" \
    "$USER_HOME/.config/egpu-buddy/nvidia-tweaks.env" \
    "$USER_HOME/.config/egpu-buddy/nvidia-lab.env" "$USER_HOME/.config/egpu-buddy/nvidia-lab.json" "$USER_HOME"/.config/egpu-buddy/nvidia-lab-*.env \
    "$USER_HOME/.local/state/egpu-buddy/perf-lab" "$USER_HOME/.local/state/egpu-buddy/driver-lab.json" "$USER_HOME/.cache/egpu-buddy/driver-lab" \
    "$USER_HOME/.config/egpu-buddy/nvidia-tweaks.dxvk.conf" \
    "$USER_HOME/.config/egpu-buddy/amd-tweaks.json" "$USER_HOME/.config/egpu-buddy/amd-tweaks.env" "$USER_HOME/.config/egpu-buddy/amd-tweaks.dxvk.conf" \
    "$USER_HOME/.config/egpu-buddy/steam-ui-fix" \
    "$USER_HOME/.config/egpu-buddy/steam-ui-fix.off" \
    "$USER_HOME/.config/cecd/config.d/zz-egpu-buddy.toml" \
    "$USER_HOME/.local/state/nv-egpu-buddy/steam-ui-fix.log" \
    "$USER_HOME/.local/state/nv-egpu-buddy/presets" "$USER_HOME/.local/state/nv-egpu-buddy/steam-shader-buckets.json" \
    "$USER_HOME/.local/state/nv-egpu-buddy/gpu-mode" "$USER_HOME/.local/state/nv-egpu-buddy/mode-keep.log" \
    "$USER_HOME/.cache/egpu-buddy/dxvk-conf-scan.json" "$USER_HOME/.cache/egpu-buddy/fsr4-get.json"
  # Fluid Motion Frames (afmf-linux), only when Adrenaline Settings installed it (a user's own copy stays)
  if [ -e "$USER_HOME/.config/egpu-buddy/afmf-installed" ]; then
    printf '%s\n' "$USER_HOME/.local/lib/afmf-linux" "$USER_HOME/.local/share/vulkan/implicit_layer.d/afmf-linux.json" "$USER_HOME/.config/egpu-buddy/afmf-installed"
  fi
}

# ROG Ally / XG Mobile: decided now, while egpu-detect and the XG Mobile marker still exist (both are removed below)
AX=0; { [ "$($BUDDY_PREFIX/sbin/egpu-detect --device 2>/dev/null)" = rog-ally ] || [ -e /var/lib/nvegpu/xg-mobile-seen ]; } && AX=1
# Mod Maniac diagnostic help was left on: the Decky plugins it switched off come back (Decky's own list), before the tool
# and its record are removed. Decky reads the list when it starts: restarted once at the very end.
MM_RESTORED=0
if [ "${1:-}" != "--verify" ] && [ -e /var/lib/nvegpu/mod-maniac.json ] && [ -x $BUDDY_PREFIX/sbin/egpu-mod-maniac ]; then   # --verify changes nothing
  if sudo $BUDDY_PREFIX/sbin/egpu-mod-maniac off "$USER_HOME" --no-restart; then MM_RESTORED=1; fi
fi
# ROG Ally / XG Mobile: the session's Steam LD_PRELOAD drop-in (NVIDIA settings loader next to Ally Companion's library)
if [ "$AX" = 1 ] && [ -e "$USER_HOME/.config/systemd/user/steam-launcher.service.d/zzzz-egpu-buddy-nvt.conf" ]; then
  rm -f "$USER_HOME/.config/systemd/user/steam-launcher.service.d/zzzz-egpu-buddy-nvt.conf"
  userctl daemon-reload >/dev/null 2>&1 || true
fi
# --verify: list anything this project left behind. Used to prove a clean uninstall
# before a from-scratch reinstall. Prints nothing and exits 0 when the machine is clean.
if [ "${1:-}" = "--verify" ]; then
  left=0
  if [ "$BUDDY_PREFIX" != /usr/local ] && [ -e /usr/local/sbin/nv-egpu-buddy-privileged ]; then
    echo "LEFT  legacy Buddy files on the system partition (/usr/local)"
    left=1
  fi
  for f in $(cd "$ROOT" && find system user -type f); do
    d=$(map_dest "$f"); [ -e "$d" ] && { echo "LEFT  $d"; left=1; }
  done
  for f in $BUDDY_PREFIX/sbin/egpu-* $BUDDY_PREFIX/sbin/nv-egpu-buddy-* $BUDDY_PREFIX/sbin/*.bak-egpu-buddy-*; do
    [ -e "$f" ] && { echo "LEFT  $f"; left=1; }
  done
  for d in $(runtime_leftovers) /etc/sudoers.d/zz-steamos-egpu-buddy /etc/sudoers.d/steamos-egpu-buddy \
           /etc/extensions/egpu-nvidia.raw /etc/extensions/egpu-nvidia /home/.egpu-buddy /home/.egpu-buddy-* \
           /etc/{plasmalogin,sddm}.conf.d/{zz,zzs,zzz}-egpu-buddy-session.conf; do
    [ -e "$d" ] && { echo "LEFT  $d"; left=1; }
  done
  grep -q '^sysext /usr ' /proc/mounts 2>/dev/null && { echo "LEFT  driver extension still merged into /usr"; left=1; }
  [ "$AX" = 1 ] && for d in "$USER_HOME/.config/systemd/user/gamescope-session.service.d/zzz-nv-egpu-buddy-ally.conf"; do
    [ -e "$d" ] && { echo "LEFT  $d"; left=1; }
  done
  grep -qE '^IgnorePkg.*\b(nvidia-utils|lib32-nvidia-utils|opencl-nvidia|lib32-opencl-nvidia)\b' /etc/pacman.conf 2>/dev/null &&
    { echo "LEFT  pacman.conf still pins NVIDIA packages (IgnorePkg)"; left=1; }
  # the boot configuration must be able to boot unattended and quietly, as it did before the install
  bcfg=$(ls /efi/EFI/steamos/grub.cfg /boot/efi/EFI/steamos/grub.cfg /boot/grub/grub.cfg 2>/dev/null | head -1)
  if [ -n "$bcfg" ] && sudo test -r "$bcfg"; then
    sudo grep -q 'steamenv_init' "$bcfg" 2>/dev/null || sudo grep -qE '^[[:space:]]*set timeout=' "$bcfg" 2>/dev/null ||
      { echo "LEFT  boot config would stop at a menu (no steamenv header and no timeout)"; left=1; }
  fi
  # The plugin and the installed copy it runs from are kept ON PURPOSE when the uninstall
  # came from the plugin (it cannot delete itself mid-run, and you need it to reinstall).
  for d in "$USER_HOME/homebrew/plugins/EGPU-Buddy" "$USER_HOME/.local/share/steamos-egpu-buddy"; do
    [ -e "$d" ] || continue
    if [ "${EGPU_KEEP_PLUGIN:-0}" = 1 ]; then echo "kept  $d (plugin uninstall keeps this so it can reinstall)"
    else echo "LEFT  $d"; left=1; fi
  done
  [ "$left" = 0 ] && echo "clean: nothing from this project is left on the system"
  exit $left
fi
# SteamOS: a merged driver extension makes /usr (with /usr/local) read-only; it goes away below anyway, so unmerge first
if { [ "$BUDDY_PREFIX" = /usr/local ] || [ -e /etc/extensions/egpu-nvidia ] || [ -e /etc/extensions/egpu-nvidia.raw ]; } && command -v steamos-readonly >/dev/null 2>&1 && grep -q '^sysext /usr ' /proc/mounts 2>/dev/null; then
  [ -d /sys/module/nvidia ] && { echo "The NVIDIA driver is loaded (eGPU in use). Safe Detach, unplug the eGPU, then uninstall again. Nothing was changed."; exit 21; }
  sudo systemd-sysext unmerge >/dev/null 2>&1 || { echo "could not unmerge the driver extension. Reboot with the eGPU unplugged and uninstall again. Nothing was changed."; exit 21; }
fi
# ROG Ally / XG Mobile only (every other machine unchanged): two files written at RUNTIME, so not in the install tree and
# left behind by the uninstall (ROG Xbox Ally X: after an uninstall and a restart the system looped and SteamOS was
# reinstalled). egpu-gamescope-repair's drop-in sorts after every other one and starts ~/.local/bin/nv-egpu-gamescope-session,
# which the uninstall deletes: Game Mode then failed at once on every login and the login manager started it again, for
# ever.
if [ "$AX" = 1 ]; then
  rm -f "$USER_HOME/.config/systemd/user/gamescope-session.service.d/zzz-nv-egpu-buddy-ally.conf"
fi
userctl disable --now egpu-stream-cec.service egpu-driver-lab-watch.timer 2>/dev/null; rm -f "$USER_HOME/.config/systemd/user/cecd.service.d/egpu-buddy-stream.conf"
userctl disable --now egpu-display-failover.service egpu-wake-guard.service egpu-screen-watch.service egpu-buddy-tray.service 2>/dev/null
# the experimental NVIDIA settings' clock hold back to the driver, while the helper is still here (normally it ends with the game)
userctl stop egpu-nvidia-perf.service >/dev/null 2>&1 || true
[ -e /run/nvegpu/perf-lock ] && sudo $BUDDY_PREFIX/sbin/nv-egpu-buddy-privileged nvidia-perf reset >/dev/null 2>&1
sudo pkill -f "who=EGPU Buddy keep awake" >/dev/null 2>&1 || true   # Keep awake sleep block
# Setup > Games "Keep each GPU's shaders": the folders kept aside go back into Steam's shadercache before the tool goes
[ -x "$USER_HOME/.local/bin/egpu-mode-keep" ] && EGPU_KEEP_HOME="$USER_HOME" python3 "$USER_HOME/.local/bin/egpu-mode-keep" --release 2>/dev/null || true
sudo "$BUDDY_PREFIX/sbin/egpu-dm-session" unpin >/dev/null 2>&1 || true
sudo rm -f /etc/{plasmalogin,sddm}.conf.d/{zz,zzs,zzz}-egpu-buddy-session.conf
cd "$ROOT"; find user -type f | while read -r f; do restore_or_remove "$(map_dest "$f")"; done
sudo bash -c "$(declare -f restore_or_remove); [ -e /etc/inputplumber/devices.d/70-egpu-buddy-acer-atlas8.yaml ] && $BUDDY_PREFIX/sbin/egpu-atlas8-inputplumber off >/dev/null 2>&1; systemctl disable egpu-mount.service egpu-boot-enumerate.service egpu-conditional-session.service egpu-buddy-selfheal.service egpu-buddy-resume.service egpu-amd-presleep.service egpu-dm-watch.path egpu-buddy-shutdown.service egpu-driver-trial-boot.service egpu-decky-guard.service egpu-flight-recorder.service egpu-buddy-gamescope-repair.path egpu-buddy-gamescope-repair.service egpu-buddy-gamescope-repair.timer egpu-driver-prebuild.timer egpu-driver-prebuild.service egpu-touchpad.service egpu-legion-pad.service egpu-usrlocal-keep.service egpu-usrlocal-keep.path 2>/dev/null; $(cd "$ROOT" && find system -type f | while read -r f; do printf 'restore_or_remove %q\n' "$(map_dest "$f")"; done); udevadm control --reload; systemctl daemon-reload"
[ "${EGPU_KEEP_PLUGIN:-0}" = 1 ] || sudo rm -rf "$USER_HOME/homebrew/plugins/EGPU-Buddy"
[ "${EGPU_KEEP_PLUGIN:-0}" = 1 ] || rm -rf "$USER_HOME/.local/share/steamos-egpu-buddy"; rm -f "$USER_HOME/.local/share/applications/egpu-safe-detach.desktop" "$USER_HOME/.local/share/applications/egpu-buddy-report.desktop" "$USER_HOME/Desktop/egpu-buddy-report.desktop" "$USER_HOME/.config/autostart/egpu-buddy-tray.desktop" "$USER_HOME/Desktop/egpu-buddy.desktop" "$USER_HOME/Desktop/egpu-safe-detach.desktop"; rm -rf "$USER_HOME/.local/share/egpu-buddy" "$USER_HOME/.local/bin/egpu-buddy" "$USER_HOME/.local/share/applications/egpu-buddy.desktop"
# Bazzite: the Game Mode hook (only our own sessions.d files) and the Bazzite gamescope build
for f in "$USER_HOME"/.config/gamescope-session-plus/sessions.d/steam "$USER_HOME"/.config/gamescope-session-plus/sessions.d/ogui-steam; do
  grep -q 'SteamOS EGPU Buddy' "$f" 2>/dev/null && rm -f "$f"; done
rm -f "$USER_HOME/.local/lib/nv-egpu-buddy/bazzite-session-env" "$USER_HOME/.local/lib/nv-egpu-buddy/egpu-kwin-env" "$USER_HOME/.config/systemd/user/plasma-kwin_wayland.service.d/10-egpu-buddy.conf"
if [ -x /usr/local/sbin/egpu-bazzite-driver ]; then   # Bazzite: back to Bazzite's own NVIDIA modules
  sudo /usr/local/sbin/egpu-bazzite-driver --remove; sudo semodule -r egpu-nvidia-sleep >/dev/null 2>&1; sudo rm -f /usr/local/sbin/egpu-bazzite-driver /etc/systemd/system/egpu-bazzite-driver-guard.service /etc/systemd/system/egpu-bazzite-boot-ok.service \
    /usr/local/sbin/nvidia-egpu-hotplug.sh /etc/udev/rules.d/90-nvidia-egpu-hotplug.rules /etc/modprobe.d/egpu-nvidia-open.conf \
    /etc/modprobe.d/egpu-bazzite-no-nouveau.conf
fi
if [ -e /etc/systemd/system/egpu-buddy-jobs.path ]; then   # Bazzite: the plugin's job runner and the qdbus6 shim
  sudo systemctl disable --now egpu-buddy-jobs.path >/dev/null 2>&1
  sudo rm -f /etc/systemd/system/egpu-buddy-jobs.path /etc/systemd/system/egpu-buddy-jobs.service /usr/local/sbin/egpu-buddy-jobs /usr/local/bin/qdbus6
  [ "$(readlink /usr/local/bin/qdbus 2>/dev/null)" = qdbus6 ] && sudo rm -f /usr/local/bin/qdbus
fi
[ -d $BUDDY_PREFIX/lib/egpu-buddy ] && sudo rm -rf $BUDDY_PREFIX/lib/egpu-buddy
# SteamOS: the driver extension and build root on /home, the OS-update keep-list, the GRUB drop-in (+ regenerate GRUB)
if compgen -G "/home/.egpu-buddy*" >/dev/null || [ -L /etc/extensions/egpu-nvidia ] || [ -L /etc/extensions/egpu-nvidia.raw ]; then
  echo "removing the NVIDIA driver extension (SteamOS)"
  # every driver has its own base (/home/.egpu-buddy, -615, -620): each tool removes its own, then whatever is left
  for t in "$ROOT"/packaging/nvidia-{open-egpu,legacy}*/install-steamos-sysext.sh; do [ -x "$t" ] && sudo bash "$t" --remove; done
  sudo rm -f /etc/extensions/egpu-nvidia /etc/extensions/egpu-nvidia.raw; sudo systemd-sysext refresh >/dev/null 2>&1 || true; sudo ldconfig 2>/dev/null || true; sudo rm -rf /home/.egpu-buddy /home/.egpu-buddy-*
fi
# beta driver trial: its own image + build root (SteamOS, /home/.egpu-buddy-615) and its records
sudo rm -rf /home/.egpu-buddy-615 /home/.egpu-buddy-620 /home/.egpu-buddy-580 /var/lib/nvegpu/gtx10-seen /var/lib/nvegpu/gtx10-checked /home/.egpu-buddy-[0-9]*.[0-9]* /var/lib/nvegpu/driver-trial /etc/nv-egpu-buddy/driver-dir /var/lib/nvegpu/driver-switch-615 /var/lib/nvegpu/driver-switch-615-done /var/lib/nvegpu/driver-switch-620 /var/lib/nvegpu/driver-switch-620-done /var/lib/nvegpu/driver-update-*-offered /etc/nv-egpu-buddy/vram-test-patch
sudo rm -f /etc/sudoers.d/steamos-egpu-buddy /etc/sudoers.d/zz-steamos-egpu-buddy
sudo rm -f /etc/atomic-update.conf.d/egpu-buddy.conf /etc/X11/xorg.conf.d/10-egpu-buddy-builtin-gpu.conf /etc/modprobe.d/zz-nvidia-egpu-pcie-gen3.conf /etc/modprobe.d/egpu-buddy-dp-cec.conf /var/lib/nvegpu/touchpad.json /etc/modprobe.d/zz-egpu-xgm-no-nouveau.conf /var/lib/nvegpu/xg-mobile-seen
# The install pins the NVIDIA userspace by adding it to pacman's IgnorePkg. Leaving that behind means
# the package manager keeps holding packages back for software that is no longer here — which is not
# "the machine as it was". Remove only the entries this project adds, never the whole line, and drop
# the line entirely if it was empty before.
if [ -f /etc/pacman.conf ] && grep -qE '^IgnorePkg' /etc/pacman.conf; then
  sudo cp -a /etc/pacman.conf "/etc/pacman.conf.bak-egpu-buddy-$(date +%Y%m%d-%H%M%S)"
  for pk in nvidia-utils lib32-nvidia-utils opencl-nvidia lib32-opencl-nvidia; do
    sudo sed -i -E "s/^(IgnorePkg[[:space:]]*=.*)[[:space:]]+$pk\b/\1/; s/^(IgnorePkg[[:space:]]*=)[[:space:]]*$pk\b/\1/" /etc/pacman.conf
  done
  # an IgnorePkg line left with nothing on it was not there before us
  sudo sed -i -E '/^IgnorePkg[[:space:]]*=[[:space:]]*$/d' /etc/pacman.conf
  echo "restored pacman.conf (NVIDIA package pins removed)"
fi
if [ -f /etc/default/grub.d/egpu-buddy.cfg ]; then sudo rm -f /etc/default/grub.d/egpu-buddy.cfg
  cfg=$(ls /efi/EFI/steamos/grub.cfg /boot/efi/EFI/steamos/grub.cfg /boot/grub/grub.cfg 2>/dev/null | head -1)
  # built aside and checked first (same as the install): a boot entry whose kernel exists, the old file kept as .bak-egpu-buddy
  _t=$(mktemp); _k=""
  if [ -n "$cfg" ] && _e=$(sudo grub-mkconfig -o "$_t" 2>&1 >/dev/null) && grep -q '^menuentry ' "$_t"; then
    for _c in $(grep -o '[^[:space:]"]*vmlinuz[^[:space:]"]*' "$_t") $(printf '%s\n' "$_e" | sed -n 's/^Found linux image: //p'); do
      { [ -e "${_c#/@}" ] || [ -e "/boot/${_c##*/}" ]; } && { _k=$_c; break; }; done
  fi
  [ -z "$_k" ] && [ -n "$cfg" ] && echo "boot configuration NOT rebuilt (the rebuilt one was not bootable); kept as it was"
  if [ -n "$_k" ] && sudo cp -a "$cfg" "$cfg.bak-egpu-buddy" && sudo sh -c "cat '$_t' > '$cfg.egpu-new' && mv -f '$cfg.egpu-new' '$cfg'"; then
    echo "kernel parameters removed from the boot configuration ($cfg)"
    # Uninstalling must leave the machine as it was found. grub-mkconfig on SteamOS produces a config
    # WITHOUT the steamenv header block, and without it the bootloader strips the verbosity parameters
    # and adds none back, and there is no timeout — so a boot comes up as a wall of console text and
    # stops at a menu, on a handheld with no keyboard. Removing this project must not leave that behind.
    if ! sudo grep -q 'steamenv_init' "$cfg" 2>/dev/null && sudo grep -q '^menuentry ' "$cfg" 2>/dev/null; then
      sudo awk 'BEGIN{done=0}
           /^menuentry / && !done {
             print "## start header steamenv sub block (restored on uninstall)"
             print "insmod steamenv"
             print "steamenv_loader_mode=auto"
             print "steamenv_kernel_mode=keep"
             print "steamenv_quiet=\"loglevel=3 splash quiet plymouth.ignore-serial-consoles fbcon=vc:4-6\""
             print "steamenv_noisy=\"loglevel=5 sysrq_always_enabled splash=verbose fbcon=nodefer\""
             print "steamenv_verbosity=\"\""
             print "timeout=0"
             print "timeout_style=menu"
             print "steamenv_init"
             print "## end steamenv header sub block"
             print ""
             done=1
           }
           {print}' "$cfg" > /tmp/egpu-grub-restored.$$ && sudo cp /tmp/egpu-grub-restored.$$ "$cfg" && rm -f /tmp/egpu-grub-restored.$$
      echo "restored SteamOS's boot header (quiet boot, no menu) — the machine boots as it did before"
    fi
    sudo grep -qE '^[[:space:]]*set timeout=' "$cfg" 2>/dev/null ||
      { sudo sed -i '1i set timeout=0' "$cfg"; sudo sed -i '1i set timeout_style=hidden' "$cfg"; }
  fi
  rm -f "$_t"
fi
sudo rm -f /etc/nv-egpu-buddy/version
# Everything else this project creates at RUNTIME rather than at install time. Without
# these a reinstall is not a fresh install: it inherits old state, an old gamescope and
# an old routing file. Listed in one place so --verify can check the same set.
runtime_leftovers | while read -r d; do sudo rm -rf "$d"; done
sudo rm -rf /var/log/egpu-*.log /var/log/egpu-buddy /run/nvegpu/* 2>/dev/null
if [ "$BUDDY_PREFIX" = /opt/egpu-buddy ]; then
  if [ -e /usr/local/sbin/nv-egpu-buddy-privileged ]; then
    echo "Legacy Buddy files in /usr/local are still on the system partition."
  fi
  sudo rmdir "$BUDDY_PREFIX"/{bin,sbin,lib,share/egpu-buddy,share} "$BUDDY_PREFIX" 2>/dev/null || true
fi
userctl daemon-reload
if [ "$MM_RESTORED" = 1 ]; then sudo systemd-run --collect --quiet --on-active=5 systemctl try-restart plugin_loader.service >/dev/null 2>&1 || true; fi
if [ -n "${UNINSTALL_INCOMPLETE:-}" ] || ls $BUDDY_PREFIX/sbin/egpu-* $BUDDY_PREFIX/sbin/nv-egpu-buddy-* >/dev/null 2>&1; then
  echo "WARNING: some files could not be removed. Check the paths above before retrying."
  echo "done, but INCOMPLETE — run uninstall.sh --verify to see what is left."
  exit 9
fi
echo "done. The stock gamescope-session / plasmalogin configuration is back in effect after a reboot."
