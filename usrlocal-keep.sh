#!/bin/bash
# Bazzite only. /usr/local is a link to the writable /var/usrlocal, where EGPU Buddy's programs live. A system extension
# that carries its own usr/local (Easy Anti-Cheat's "easyanticheat_eos", 2026-12) replaces that link once merged: every
# EGPU Buddy program is gone and nothing under /usr/local can be written. Lay /var/usrlocal back on top of what the
# extension brought, so both are there (EAC's file stays visible underneath; writes land in /var/usrlocal as before).
# Runs at boot right after the extensions are merged, and again when an extension is added or removed while running.
# Nothing is done when /usr/local is the normal link; removing the extension unmounts this along with the merge.
grep -qsiE '^(ID|NAME)="?bazzite' /etc/os-release && [ -d /var/usrlocal ] || exit 0
log(){ logger -t egpu-usrlocal-keep "$*"; echo "$*"; }
# at boot (and from the self-repair) the merge is already done; triggered while running, "systemd-sysext refresh" can come a
# few seconds after the image file appears
n=1; [ "${1:-}" = --unit ] && [ "$(systemctl is-system-running 2>/dev/null)" != starting ] && n=30
for _ in $(seq $n); do
  findmnt -n -o SOURCE /usr/local 2>/dev/null | grep -qx egpu-usrlocal && exit 0     # already laid back
  [ "$(readlink -f /usr/local)" != /var/usrlocal ] && [ -d /usr/local ] && break       # hidden by an extension
  [ $n = 1 ] && exit 0; sleep 1
done
[ "$(readlink -f /usr/local)" = /var/usrlocal ] && exit 0
# ponytail: /var/usrlocal stays reachable directly too; writing there while layered is fine for new files (overlayfs may
# not show an in-place change to a file the overlay already has open until it is reopened)
W=/var/lib/nvegpu/usrlocal-work; rm -rf "$W"; mkdir -p "$W"   # fresh: a work folder from an earlier mount (other extension version) is refused
if mount -t overlay egpu-usrlocal -o "lowerdir=/usr/local,upperdir=/var/usrlocal,workdir=$W" /usr/local; then
  log "a system extension hid /usr/local (EGPU Buddy's programs); /var/usrlocal laid back on top of it"
else log "a system extension hid /usr/local (EGPU Buddy's programs) and laying /var/usrlocal back on top failed"; exit 1; fi
