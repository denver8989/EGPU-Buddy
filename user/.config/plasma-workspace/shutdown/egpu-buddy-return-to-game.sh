#!/bin/bash
# EGPU Buddy: Plasma runs this when the desktop session ends, before the login manager picks the next session.
# SteamOS and CachyOS only. Keep the desktop fallback through Buddy's own relogins and cable pulls.
# Why: on the desktop with the eGPU attached, EGPU Buddy pins the next login to the desktop (zzs-egpu-buddy-session.conf),
# so a cable pull that kills the desktop brings the desktop back instead of Game Mode. SteamOS 3.9.5's "Return to Gaming
# Mode" writes no login setting at all: it just logs out and lets the system default (Game Mode) apply - which the pin
# outranked, so it came straight back to the desktop (ROG Xbox Ally X + XG Mobile, report on 0.7.195; the login-change log
# shows nothing written). A logout with the NVIDIA eGPU still alive and no EGPU Buddy job running is the user leaving the
# desktop: the pin goes, and the system's own choice applies. A cable pull (the card is gone) and EGPU Buddy's own
# relogins (attach, Safe Detach, desktop detach, recovery) keep it.
if ! command -v steamos-readonly >/dev/null 2>&1; then
  # CachyOS's Game Mode package (every eGPU brand, plasmalogin or sddm): the switch is written to zz-steamos-autologin.conf,
  # which our zzz- pin outranks (plasmalogin: since gamescope-session-cachyos 1.1.6-3, 2026-12-26). Released only when Game
  # Mode was asked for AFTER the pin was written: the package also writes that file at every desktop login, and an attach or
  # detach pins right before its own logout, which must come back to the desktop. Bazzite has neither file.
  [ -e /usr/lib/steamos/steam-set-session ] || exit 0
  case "$(systemctl show -p Id --value display-manager.service 2>/dev/null)" in
    plasmalogin.service) P=/etc/plasmalogin.conf.d ;; sddm.service) P=/etc/sddm.conf.d ;; *) exit 0 ;; esac
  grep -qs '^Session=gamescope' $P/zz-steamos-autologin.conf || exit 0
  [ $P/zz-steamos-autologin.conf -nt $P/zzz-egpu-buddy-session.conf ] || exit 0
  pgrep -f '/usr/local/sbin/(egpu-safe-detach|egpu-desktop-detach|egpu-surprise-recover|egpu-generic detach)' >/dev/null 2>&1 && exit 0
  # (attach jobs are not in the list: one can linger for minutes after leaving Game Mode, and the time check covers them)
  [ -e /run/nvegpu/gm-detach-pending ] && exit 0
  timeout 5 sudo -n /usr/local/sbin/nv-egpu-buddy-privileged session-fallback game >/dev/null 2>&1 &&
    logger -t egpu-buddy "Return to Gaming Mode: the desktop login pin was released" 2>/dev/null
  exit 0
fi
if [ "$(cat /etc/nv-egpu-buddy/gpu-vendor 2>/dev/null)" = amd ]; then
  [ "$(cat /etc/nv-egpu-buddy/track 2>/dev/null)" != nv-gpu-buddy ] || exit 0
  [ ! -e /etc/nv-egpu-buddy/boot-desktop ] && [ ! -e /run/nvegpu/gm-detach-pending ] || exit 0
  grep -qsE '^Session=plasma(wayland)?[.]desktop$' /etc/sddm.conf.d/{zzs,zzz}-egpu-buddy-session.conf || exit 0
  read -r previous 2>/dev/null < /run/nvegpu/generic-attach-session || exit 0
  [ -n "$previous" ] && [ -n "${XDG_SESSION_ID:-}" ] && [ "$previous" != "$XDG_SESSION_ID" ] || exit 0
  read -r bdf 2>/dev/null < /run/nvegpu/generic-attached || exit 0
  [[ $bdf =~ ^[[:xdigit:]]{4}:[[:xdigit:]]{2}:[[:xdigit:]]{2}\.[0-7]$ ]] || exit 0
  dock=/sys/bus/pci/devices/$bdf
  vendor=$(cat "$dock/vendor" 2>/dev/null)
  case "$vendor" in 0x1002|0x8086) ;; *) exit 0 ;; esac
  [ "$(od -An -tx2 -N2 "$dock/config" 2>/dev/null | tr -d ' ')" = "${vendor#0x}" ] || exit 0
  [ ! -e /run/nvegpu/gm-detach-pending ] || exit 0
  timeout 5 sudo -n /usr/local/sbin/nv-egpu-buddy-privileged session-fallback game >/dev/null 2>&1 &&
    logger -t egpu-buddy "SteamOS: released the desktop login pin on logout" 2>/dev/null
  exit 0
fi
# the pin's name: zzs- on a ROG Ally / XG Mobile, zzz- on every other SteamOS machine (egpu-dm-session)
[ -f /etc/sddm.conf.d/zzs-egpu-buddy-session.conf ] || [ -f /etc/sddm.conf.d/zzz-egpu-buddy-session.conf ] || exit 0
pgrep -f '/usr/local/sbin/(egpu-hotplug-mount\.sh|egpu-safe-detach|egpu-desktop-detach|egpu-surprise-recover|egpu-gamemode-switch)' >/dev/null 2>&1 && exit 0
[ -e /run/nvegpu/gm-detach-pending ] && exit 0
alive=0
for d in /sys/bus/pci/devices/*; do
  [ "$(cat "$d/vendor" 2>/dev/null)" = 0x10de ] || continue
  case "$(cat "$d/class" 2>/dev/null)" in 0x0300*|0x0302*) ;; *) continue ;; esac
  # a config-space read reaches the card itself: a card that is gone answers ffff
  [ "$(od -An -tx2 -N2 "$d/config" 2>/dev/null | tr -d ' ')" = 10de ] && alive=1
done
[ "$alive" = 1 ] || exit 0
timeout 5 sudo -n /usr/local/sbin/nv-egpu-buddy-privileged session-fallback game >/dev/null 2>&1 &&
  logger -t egpu-buddy "desktop logout with the eGPU attached (Return to Gaming Mode): the desktop login pin was released, the system default (Game Mode) applies" 2>/dev/null
exit 0
