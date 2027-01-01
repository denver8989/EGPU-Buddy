#!/bin/bash
# SteamOS EGPU Buddy self-heal. Runs as root at boot (egpu-buddy-selfheal.service; unit in /etc, script here in
# /home: both survive an OS update that replaces /usr). If the root-side integration is missing or outdated it is
# re-applied from this payload; pacman packages and kernel modules are restored from the caches kept here.
set -u
HERE=$(cd "$(dirname "$0")" && pwd); VER=$(cat "$HERE/VERSION" 2>/dev/null || echo dev)
# NV GPU Buddy track (experimental, built-in NVIDIA card): its own self-heal; every eGPU install carries on below unchanged
[ "$(cat /etc/nv-egpu-buddy/track 2>/dev/null)" = nv-gpu-buddy ] && [ -f "$HERE/install-nv-gpu-buddy.sh" ] && exec bash "$HERE/install-nv-gpu-buddy.sh" --selfheal
USER_NAME=$(stat -c %U "$HERE"); log(){ logger -t egpu-buddy-selfheal "$*"; echo "$*"; }
# in /var/log, not /tmp: /tmp is emptied at every reboot, and "why did the eGPU stop working after the update" is asked
# after a reboot. Kept small: the previous log is kept as .1 once it passes 1 MB.
SLOG=/var/log/egpu-buddy-selfheal.log
[ "$(stat -c %s "$SLOG" 2>/dev/null || echo 0)" -gt 1048576 ] && mv -f "$SLOG" "$SLOG.1"
echo "=== $(date '+%F %T') self-heal (payload $VER, kernel $(uname -r)) ===" >> "$SLOG"
[ "$(id -u)" = 0 ] || { echo "run as root"; exit 1; }
ro=$(command -v steamos-readonly || true)
. "$HERE/packaging/buddy-paths.sh"
# Older plugin versions kept their update backup INSIDE homebrew/plugins; Decky loads every folder there as a plugin and ran
# the backup (= the old version) instead of the updated one. Remove such copies at every boot and reload Decky if any existed.
UH=$(getent passwd "$USER_NAME" | cut -d: -f6); stray=0
for d in "$UH"/homebrew/plugins/EGPU-Buddy.bak*; do [ -d "$d" ] && { rm -rf "$d"; stray=1; log "removed stray plugin copy $d"; }; done
[ "$stray" = 1 ] && systemctl try-restart plugin_loader.service >/dev/null 2>&1
# Bazzite: an extension with its own usr/local hides EGPU Buddy's programs; lay /var/usrlocal back first (the unit does this
# too, but an install from before it existed only gets the unit from the repair below, which needs /usr/local writable)
[ -f "$HERE/usrlocal-keep.sh" ] && bash "$HERE/usrlocal-keep.sh"
need=0
[ -x $BUDDY_PREFIX/sbin/nv-egpu-buddy-privileged ] && [ -x $BUDDY_PREFIX/sbin/egpu-hotplug-mount.sh ] || need=1
[ "$(cat /etc/nv-egpu-buddy/version 2>/dev/null)" = "$VER" ] || need=1
[ "${SELFHEAL_FORCE:-0}" = 1 ] && need=1
# SteamOS can replace /etc while the same version of Buddy survives on /opt.
if [ -n "$ro" ] && [ "$need" = 0 ]; then
  if [ -d /etc/atomic-update.conf.d ] && [ ! -s /etc/atomic-update.conf.d/egpu-buddy.conf ]; then need=1; fi
  while IFS= read -r -d '' f; do
    case "$f" in */egpu-conditional-session.service|*/README) continue;; esac
    dest=${f#"$HERE/system"}
    [ -f "$dest" ] || { log "missing $dest"; need=1; break; }
  done < <(find "$HERE/system/etc" -type f -print0)
fi
if [ $need = 1 ]; then
  # This is also how a STAGED update lands: the plugin unpacks a newer payload here when the eGPU
  # was in use and the driver extension could not be replaced.
  # Nothing is displaying yet at this point, so there is no session to disturb and nothing to unplug.
  log "root integration missing or outdated (have '$(cat /etc/nv-egpu-buddy/version 2>/dev/null)', payload $VER): installing"
  if [ -z "$ro" ] && command -v pacman >/dev/null 2>&1 && [ -d "$HERE/pkgcache" ]; then
    for p in "$HERE"/pkgcache/*.pkg.tar.*; do [ -f "$p" ] || continue
      n=$(basename "$p" | sed -E 's/-[^-]+-[^-]+-[^-]+\.pkg\.tar\..*$//'); pacman -Q "$n" >/dev/null 2>&1 || { log "restoring package $n"; pacman -U --noconfirm --ask 4 "$p" >/dev/null 2>&1 || log "failed: $n"; }
    done
  fi
  EGPU_TARGET_USER=$USER_NAME EGPU_AUTO_YES=1 EGPU_COMPONENTS=core,session,gamescope,bootpolicy,desktopapp EGPU_PREBUILT_GAMESCOPE="$HERE/prebuilt/gamescope-gbm" \
    EGPU_ACCEPT_UNTESTED=1 EGPU_DEFER_GAMESCOPE_BUILD=1 bash "$HERE/install.sh" >>$SLOG 2>&1 && log "repair done" || log "repair reported errors (see $SLOG)"
  # Bazzite: /usr/local is a link to the writable /var/usrlocal, where EGPU Buddy's programs live. A system extension that
  # carries its own usr/local folder hides that link once merged: /usr/local turns read-only and empty, every EGPU Buddy
  # program is "No such file or directory" and the repair above cannot write (1khanfusion, 2026-12-02, after a new
  # "easyanticheat_eos" extension appeared). Say which extension does it. Read-only; nothing is changed.
  if grep -qsiE '^(ID|NAME)="?bazzite' /etc/os-release && [ -d /var/usrlocal ] && [ "$(readlink -f /usr/local)" != /var/usrlocal ]; then
    hide=""
    for x in /etc/extensions/* /run/extensions/* /var/lib/extensions/* /usr/lib/extensions/*; do
      [ -e "$x" ] || continue
      if [ -d "$x" ]; then [ -e "$x/usr/local" ] && hide="$hide ${x##*/}"
      elif command -v systemd-dissect >/dev/null 2>&1; then timeout 20 systemd-dissect --list "$x" 2>/dev/null | grep -qE '^usr/local(/|$)' && hide="$hide ${x##*/} ($x)"; fi
    done
    log "Bazzite: /usr/local no longer leads to /var/usrlocal (it is $(readlink -f /usr/local)), so EGPU Buddy's programs cannot be found or reinstalled.${hide:+ System extension(s) that bring their own usr/local:$hide.} Remove that extension (or ask its maker to leave usr/local out), then restart."
  fi
fi
# SteamOS: the driver is a system extension on /home (the 5 GB system partition cannot hold it). Re-activate it now;
# when the OS update brought a new kernel, rebuild the modules for it in the background (needs the network, minutes).
_d=$(cat /etc/nv-egpu-buddy/driver-dir 2>/dev/null || echo nvidia-open-egpu); case "$_d" in /*) DRVDIR=$_d ;; *) DRVDIR="$HERE/packaging/$_d" ;; esac   # a Driver Lab beta: its own folder
[ -f "$DRVDIR/PKGBUILD" ] || DRVDIR="$HERE/packaging/nvidia-open-egpu"   # 610 unless a beta trial was kept
SX="$DRVDIR/install-steamos-sysext.sh"
if [ -n "$ro" ] && [ -x "$SX" ] && compgen -G "/home/.egpu-buddy*" >/dev/null; then   # 610 /home/.egpu-buddy, 615/620 /home/.egpu-buddy-NNN
  if bash "$SX" --activate >>$SLOG 2>&1; then log "driver extension active"
    # same kernel, different OS: the NVIDIA userspace in the image may not fit the new OS any more. Re-pack it in the
    # background (offline, about a minute: the modules are already built). The current image stays active meanwhile.
    if ! bash "$SX" --host-check >>$SLOG 2>&1; then
      log "OS changed since the driver extension was packed: re-packing it in the background"
      systemd-run --quiet --collect --unit=egpu-buddy-driver-repack --property=TimeoutStartSec=3600 --setenv=EGPU_DEFER_SWAP=1 \
        /bin/bash -c "bash '$SX' >>$SLOG 2>&1" || log "could not start the re-pack"
    fi
  else
    log "driver extension has no modules for $(uname -r): rebuilding in the background"
    # The network wait accepts ANY HTTP answer: the package server's front page answers 401, and with curl -f that counted
    # as offline, so every boot waited the full 20 minutes before building (seen on a Legion Go 1 after SteamOS 3.8.28).
    systemd-run --quiet --collect --unit=egpu-buddy-driver-build --property=TimeoutStartSec=5400 /bin/bash -c \
      "for i in \$(seq 1 40); do curl -sI -o /dev/null --max-time 8 https://steamdeck-packages.steamos.cloud/ 2>/dev/null && break; sleep 30; done; EGPU_DEFER_SWAP=1 bash '$SX' --boot >>$SLOG 2>&1; \
       # the eGPU may have been plugged in WHILE the driver was building: the attach hook refused it \
       # then, and the user should not have to unplug and replug to finish what is now possible. \
       if modinfo -n nvidia >/dev/null 2>&1 && lspci -Dn 2>/dev/null | grep -qE '0300: 10de:'; then \
         echo 'driver build finished with an eGPU connected: attaching' >>$SLOG; \
         $BUDDY_PREFIX/sbin/egpu-hotplug-mount.sh >>$SLOG 2>&1; fi" \
      || log "could not start the background rebuild"
  fi
fi
# patched driver package: restore from cache (done above) or rebuild from the payload's PKGBUILD (source cached)
# Never on the AMD / Intel install: it has no NVIDIA driver to restore, and every boot tried to build one - its download of
# dkms / lld ran before the network was up and filled this log with "Could not resolve host" (Legion Go 1 + RX 9070, CachyOS)
if [ -z "$ro" ] && [ "$(cat /etc/nv-egpu-buddy/gpu-vendor 2>/dev/null)" != amd ] && command -v pacman >/dev/null 2>&1 && ! pacman -Q nvidia-open-egpu-dkms >/dev/null 2>&1 && [ -x "$DRVDIR/install-patched-nvidia.sh" ] && [ -f "/usr/lib/modules/$(uname -r)/build/Makefile" ]; then
  log "patched driver package missing: rebuilding from the payload"
  EGPU_TARGET_USER=$USER_NAME bash "$DRVDIR/install-patched-nvidia.sh" >>$SLOG 2>&1 && log "driver package rebuilt" || log "driver rebuild failed (see $SLOG)"
fi
# kernel modules for the running kernel: DKMS rebuild if possible, else the cached modules of this exact kernel
K=$(uname -r)
if [ -z "$ro" ] && [ ! -x /usr/local/sbin/egpu-bazzite-driver ] && [ "$(cat /etc/nv-egpu-buddy/gpu-vendor 2>/dev/null)" != amd ] && { ! modinfo -n nvidia >/dev/null 2>&1 || [ ! -f "/usr/lib/modules/$K/updates/dkms/nvidia.ko.zst" ]; }; then   # not on SteamOS/Bazzite: their extension carries the modules
  if command -v dkms >/dev/null 2>&1 && [ -f "/usr/lib/modules/$K/build/Makefile" ]; then
    log "no patched modules for $K: dkms autoinstall"; dkms autoinstall -k "$K" >/dev/null 2>&1 && log "dkms built for $K" || log "dkms build failed for $K"
  elif [ -d "$HERE/modcache/$K" ]; then
    log "no headers for $K: restoring cached modules"
    mkdir -p "/usr/lib/modules/$K/updates/dkms" && cp -a "$HERE/modcache/$K"/nvidia*.ko* "/usr/lib/modules/$K/updates/dkms/" && depmod -a "$K" && log "modules restored for $K"
  else
    log "no patched NVIDIA modules for kernel $K and no way to build or restore them; the eGPU will not attach on this kernel"
  fi
fi
# SteamOS: the GBM-scanout gamescope (the NVIDIA picture-corruption fix) must still run on this OS. If it cannot, or it
# kept crashing on this OS build, rebuild it in the background: egpu-gamescope-repair decides, builds at most once per OS
# build, and reloads Game Mode onto it when no game is running. Never in the boot path: the build takes 10-15 minutes.
# (Bazzite too: there it is rebuilt in a Fedora container after a Bazzite update it no longer fits)
if { [ -n "$ro" ] || grep -qsiE '^(ID|NAME)="?bazzite' /etc/os-release; } && [ -x $BUDDY_PREFIX/sbin/egpu-gamescope-repair ] && $BUDDY_PREFIX/sbin/egpu-gamescope-repair --needed >>$SLOG 2>&1; then
  systemctl start --no-block egpu-buddy-gamescope-repair.service >/dev/null 2>&1 && log "GBM-scanout gamescope needs a rebuild for this OS: started in the background"
fi
# Bazzite, switched to the AMD / Intel install: the old NVIDIA driver files, deleted once nothing has them merged
if [ "$(cat /etc/nv-egpu-buddy/gpu-vendor 2>/dev/null)" = amd ] && [ -d /var/lib/nvegpu/bazzite ] && [ ! -L /etc/extensions/egpu-nvidia ] \
   && ! systemd-sysext status 2>/dev/null | grep -qw egpu-nvidia; then
  rm -rf /var/lib/nvegpu/bazzite && log "removed the old NVIDIA driver files (AMD / Intel install)"
  rm -f /usr/local/sbin/egpu-bazzite-driver /etc/systemd/system/egpu-bazzite-driver-guard.service /etc/systemd/system/egpu-bazzite-boot-ok.service
fi
# Bazzite only (the tool exists only there): patched NVIDIA modules for a new kernel, a staged build taking over
# In the BACKGROUND: this service runs before the login screen, and a build takes 10-20 minutes (0.7.146 ran it here and
# held the boot at the logo). The boot guard already decided before the merge whether the build matches this boot.
[ -x /usr/local/sbin/egpu-bazzite-driver ] && { systemd-run --no-block --collect --quiet --unit=egpu-buddy-bazzite-driver-boot \
  --property=Wants=network-online.target --property=After=network-online.target \
  /usr/local/sbin/egpu-bazzite-driver --boot >/dev/null 2>&1 && log "bazzite driver: boot check started in the background"; }
# kernel parameters (bootloader config may have been regenerated)
$BUDDY_PREFIX/sbin/egpu-kernel-cmdline --repair 2>&1 | while read -r l; do log "kernel parameters: $l"; done
if grep -qsiE '^(ID|NAME)="?bazzite' /etc/os-release; then
  # Bazzite: rpm-ostree writes a whole new deployment and waits on its daemon (which may be busy updating at boot), so it
  # never runs in the boot path, and not at all when the parameters are already written and only wait for a reboot
  $BUDDY_PREFIX/sbin/egpu-kernel-cmdline --check >/dev/null 2>&1 || $BUDDY_PREFIX/sbin/egpu-kernel-cmdline --pending >/dev/null 2>&1 \
    || { systemd-run --no-block --collect --quiet --unit=egpu-buddy-kargs-boot $BUDDY_PREFIX/sbin/egpu-kernel-cmdline --apply >/dev/null 2>&1 \
         && log "kernel parameters missing: being written in the background; reboot needed"; }
elif ! "$BUDDY_PREFIX/sbin/egpu-kernel-cmdline" --check >/dev/null 2>&1; then
  _ko=$($BUDDY_PREFIX/sbin/egpu-kernel-cmdline --apply 2>&1) && log "kernel parameters re-applied; reboot needed" || log "kernel parameters missing and could not be activated"
  printf '%s\n' "$_ko" | tail -6 | while read -r l; do log "kernel parameters: $l"; done
fi
exit 0
