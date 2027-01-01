#!/usr/bin/env bash
# Run only inside an isolated mount, PID and network namespace.   test_steamos_readonly.sh [amd|nvidia]: the install under test
set -eu
brand=${1:-amd}
cd "$(dirname "$0")/.."
for layout in clean legacy; do
  local_mount=(--tmpfs /usr/local --remount-ro /usr/local)
  if [ "$layout" = legacy ]; then local_mount=(--ro-bind "$PWD/system/usr/local" /usr/local); fi
  bwrap --unshare-all --die-with-parent --uid 0 --gid 0 --clearenv \
  --tmpfs /usr --ro-bind /usr/bin /usr/bin --ro-bind /usr/lib /usr/lib --ro-bind /usr/share /usr/share --symlink lib /usr/lib64 --symlink bin /usr/sbin "${local_mount[@]}" --remount-ro /usr --setenv layout "$layout" --setenv brand "$brand" \
  --symlink usr/bin /bin --symlink usr/bin /sbin --symlink usr/lib /lib --symlink usr/lib /lib64 \
  --dev /dev --proc /proc --tmpfs /opt --ro-bind "$PWD" /src --chdir /src \
  --setenv PATH /mock:/usr/bin --setenv HOME /home/deck --setenv USER deck \
  /bin/bash -eu <<'SANDBOX'
mkdir -p /mock /etc/atomic-update.conf.d /etc/systemd/system /var/log /tmp /run /sys /home/deck
echo ID=steamos >/etc/os-release
echo 'deck:x:0:0::/home/deck:/bin/bash' >/etc/passwd
echo 'deck:x:0:' >/etc/group
for cmd in systemctl systemd-run udevadm modprobe lspci boltctl logger pacman-key pkill chown; do
  ln -s /usr/bin/true /mock/$cmd
done
# SteamOS has gamescope installed and nothing else the installer asks about
printf '#!/bin/bash\ncase "$*" in "-Q gamescope") echo "gamescope 3.16.31-1";; *) exit 1;; esac\n' >/mock/pacman
chmod +x /mock/pacman
printf '#!/bin/bash\nif [ "$*" = "-nu 1000" ]; then echo deck; else exec /usr/bin/id "$@"; fi\n' >/mock/id
printf '#!/bin/bash\ncp "/tmp/release/${4##*/}" "$3"\n' >/mock/curl
chmod +x /mock/{id,curl}
printf '#!/bin/bash\nshift 3; exec "$@"\n' >/mock/runuser
printf '#!/bin/bash\necho "$@" >>/tmp/ro-calls; exit 1\n' >/mock/steamos-readonly
chmod +x /mock/{runuser,steamos-readonly}
export EGPU_TARGET_USER=deck EGPU_ACCEPT_UNTESTED=1 EGPU_AUTO_YES=0
export EGPU_COMPONENTS=core,session,bootpolicy,desktopapp
prefix=/opt/egpu-buddy
payload=$HOME/.local/share/steamos-egpu-buddy
helper=$prefix/sbin/egpu-generic
trap 'if [ -s /tmp/ro-calls ]; then cat /tmp/ro-calls; exit 1; fi' EXIT
install_buddy(){
  bash install.sh "$1" </dev/null >/tmp/install.log 2>&1 || { cat /tmp/install.log; exit 1; }
  test -x "$helper"
  cmp desktop-app/qrcode.js "$HOME/.local/share/egpu-buddy/qrcode.js"
  session=$HOME/.local/bin/nv-egpu-gamescope-session
  paths="$prefix/sbin:$prefix/bin:/usr/local/sbin:/usr/local/bin:/usr/bin:/bin"
  grep -Fq 'export PATH="$SHIM_DIR:'"$paths" "$session"
  if grep 'export PATH=' "$session" | grep -vF "$paths"; then exit 1; fi
  if [ "$layout" = clean ]; then test ! -e /usr/local/sbin; fi
  if grep -rIEn '/usr/local/sbin/(egpu-|nv-egpu-)' "$prefix" /etc/systemd /etc/udev "$HOME/.local/bin"; then exit 1; fi
  for file in "$prefix"/sbin/* "$HOME"/.local/bin/*; do
    if head -1 "$file" | grep -q '^#!.*bash'; then bash -n "$file"; fi
  done
  grep -q "$helper" /etc/udev/rules.d/96-egpu-generic.rules
  queued="/usr/bin/systemd-run --no-block --property=RequiresMountsFor=$prefix /usr/bin/env"
  grep -Fq "$queued $prefix/sbin/egpu-hotplug-mount.sh" /etc/udev/rules.d/99-egpu-hotplug-mount.rules
  grep -Fq "$queued $helper attach" /etc/udev/rules.d/96-egpu-generic.rules
  if grep -F "systemd-run --no-block $prefix/" /etc/udev/rules.d/*.rules; then exit 1; fi
  grep -q "$prefix/sbin/" /etc/sudoers.d/zz-steamos-egpu-buddy
  grep -q "$prefix" /etc/systemd/system/egpu-buddy-selfheal.service
  grep -q "$prefix" "$HOME/.local/share/egpu-buddy/egpu-buddy-server.py"
  grep -q "$prefix" "$HOME/.local/bin/nv-egpu-gamescope-session"
  bash install.sh --check "$1" </dev/null | grep -Fx '0 file(s) differ or are missing'
}
ln -s /usr/bin/false /mock/mountpoint
if bash install.sh --$brand </dev/null >/tmp/refused 2>&1; then exit 1; else test "$?" -eq 22; fi
grep -q 'needs a writable' /tmp/refused
test ! -e "$prefix"
rm /mock/mountpoint
ln -s /usr/local /etc/udev
if bash install.sh --$brand </dev/null >/tmp/refused 2>&1; then exit 1; fi
grep -q 'Unsafe SteamOS file or backup destination' /tmp/refused
test ! -e "$helper"
unlink /etc/udev
(
  . packaging/buddy-paths.sh
  USER_HOME=/src TS=fixture
  if buddy_check_destinations user/missing/file 2>/tmp/refused; then exit 1; fi
  grep -q 'not writable: /src' /tmp/refused
)
(PATH=/mock; . packaging/buddy-paths.sh; test "$BUDDY_PREFIX" = /opt/egpu-buddy)
(PATH=/empty; . packaging/buddy-paths.sh; test "$BUDDY_PREFIX" = /usr/local)
mkdir -p /etc/nv-egpu-buddy
echo nv-gpu-buddy >/etc/nv-egpu-buddy/track
(. packaging/buddy-paths.sh; test "$BUDDY_PREFIX" = /usr/local)
rm /etc/nv-egpu-buddy/track
install_buddy --$brand
python3 -B - <<'PYTHON'
import asyncio, os, runpy
from unittest.mock import Mock

os.rename('/opt/egpu-buddy', '/opt/hold')
plugin = runpy.run_path('decky-plugin/egpu-buddy/main.py')['Plugin']()
g = plugin.get_setup_status.__globals__
assert g['PREFIX'] == '/usr/local'
os.rename('/opt/hold', '/opt/egpu-buddy')
g['_settle_detach_status'] = Mock(side_effect=InterruptedError)
try:
    asyncio.run(plugin.get_status())
except InterruptedError:
    pass
g['_settle_detach_status'].assert_called_once()
assert g['GENERIC'] == '/opt/egpu-buddy/sbin/egpu-generic'
os.chmod('/opt', 0o777)
warning = asyncio.run(plugin.get_setup_status())['unsupported']
assert '/opt' in warning and 'root' in warning, warning
assert g['PREFIX'] == '/usr/local'
os.chmod('/opt', 0o755)
assert not asyncio.run(plugin.get_setup_status())['unsupported']
assert g['PRIV'] == '/opt/egpu-buddy/sbin/nv-egpu-buddy-privileged'
PYTHON
echo egpu-stale >"$helper"
mkdir /tmp/release
ver=$(cat VERSION)
tar -C "$HOME/.local/share" -czf "/tmp/release/EGPU-Buddy-$ver.tar.gz" steamos-egpu-buddy
(cd /tmp/release && sha256sum *.tar.gz >SHA256SUMS)
echo old >/etc/nv-egpu-buddy/version
"$prefix/sbin/egpu-buddy-update" "$ver" >/tmp/update.log || { cat /tmp/update.log; exit 1; }
grep -q '"state":"ok"' /run/nvegpu/update-status.json
grep -qx "$ver" /etc/nv-egpu-buddy/version
grep -qx egpu-stale "$helper".bak-egpu-buddy-*
test -z "$(find /usr/local -name '*.bak-egpu-buddy-*' -print -quit)"
bash install.sh --check --$brand </dev/null | grep -Fx '0 file(s) differ or are missing'
keep=/etc/atomic-update.conf.d/egpu-buddy.conf
watch=/etc/systemd/system/egpu-dm-watch.path
# Simulate the SteamOS keep rules for the files in Buddy's payload.
python3 - "$keep" <<'PYTHON'
import re, sys
from pathlib import Path
rules = Path(sys.argv[1]).read_text().splitlines()
rules += ["/etc/systemd/system/*.service", "/etc/systemd/system/*.service.d/**"]
for source in Path("system/etc").rglob("*"):
    if not source.is_file():
        continue
    dest = Path("/") / source.relative_to("system")
    if not any(re.fullmatch(re.escape(rule).replace(r"\*\*", ".*").replace(r"\*", "[^/]*"), str(dest)) for rule in rules):
        print("Lost after simulated update:", dest)
        dest.unlink()
PYTHON
kc=$prefix/sbin/egpu-kernel-cmdline
cp "$kc" /tmp/kernel-helper
printf '#!/bin/bash\necho "$1" >>/tmp/kernel-calls\n' >"$kc"
bash "$payload/selfheal.sh" >/tmp/after-update.log
cat /tmp/kernel-calls
test -f "$watch" || { echo "Selfheal missed the login watcher"; exit 1; }
grep -qx -- --check /tmp/kernel-calls
if grep -qx -- --apply /tmp/kernel-calls || grep -q 'repair done' /tmp/after-update.log; then exit 1; fi
cp /tmp/kernel-helper "$kc"
bash install.sh --check --$brand </dev/null | grep -Fx '0 file(s) differ or are missing'
for missing in "$watch" "$keep"; do
  rm "$missing"
  bash "$payload/selfheal.sh" > /tmp/repair.log
  grep -Fx 'repair done' /tmp/repair.log
  test -f "$watch"
  grep -Fxq "$watch" "$keep"
done
bash install.sh --check --$brand </dev/null | grep -Fx '0 file(s) differ or are missing'
rm "$helper" "$prefix/sbin/egpu-hotplug-mount.sh"
bash "$payload/selfheal.sh"
test -x "$helper"
mkdir -p /etc/sddm.conf.d
echo 'Session=plasma.desktop' >/etc/sddm.conf.d/zzz-egpu-buddy-session.conf
echo 'Session=gamescope-wayland.desktop' >/etc/sddm.conf.d/zz-steamos-autologin.conf
bash uninstall.sh >/tmp/uninstall.log 2>&1 || { tail /tmp/uninstall.log; exit 1; }
test ! -e /etc/sddm.conf.d/zzz-egpu-buddy-session.conf || { echo "Buddy session pin left behind"; exit 1; }
grep -qx 'Session=gamescope-wayland.desktop' /etc/sddm.conf.d/zz-steamos-autologin.conf
test ! -e "$helper"
test ! -e /etc/sudoers.d/zz-steamos-egpu-buddy
test ! -e "$prefix"
if [ "$layout" = legacy ]; then
  cmp /usr/local/sbin/egpu-generic /src/system/usr/local/sbin/egpu-generic
  bash uninstall.sh --verify > /tmp/verify && exit 1
  grep -q 'legacy' /tmp/verify
else
  bash uninstall.sh --verify
  install_buddy --nvidia
  grep -qx nvidia /etc/nv-egpu-buddy/gpu-vendor
fi
echo "SteamOS ($layout): install, update, boot repair and uninstall passed ($brand)"
SANDBOX
done
