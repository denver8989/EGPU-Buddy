# Sourced by the installer, uninstaller and boot repair.
BUDDY_PREFIX=/usr/local
if command -v steamos-readonly >/dev/null 2>&1 && [ "$(cat /etc/nv-egpu-buddy/track 2>/dev/null)" != nv-gpu-buddy ]; then
  BUDDY_PREFIX=/opt/egpu-buddy
fi

map_dest(){
  case "$1" in
    system/usr/local/*) echo "$BUDDY_PREFIX/${1#system/usr/local/}";;
    system/*) echo "/${1#system/}";;
    user/*) echo "$USER_HOME/${1#user/}";;
  esac
}

buddy_check_prefix(){
  [ "$BUDDY_PREFIX" = /usr/local ] && return 0
  local unsafe
  # The offload mount must be present before creating any files below /opt.
  if ! mountpoint -q /opt || ! sudo test -w /opt || [ -L "$BUDDY_PREFIX" ] ||
     ! unsafe=$(find /opt -maxdepth 0 \( ! -uid 0 -o -perm /022 \) -print) || [ -n "$unsafe" ] ||
     ! sudo mkdir -p "$BUDDY_PREFIX" || ! sudo test -w "$BUDDY_PREFIX" ||
     ! unsafe=$(sudo find "$BUDDY_PREFIX" -xdev \( -type l -o ! -uid 0 -o -perm /022 \) -print -quit) ||
     [ -n "$unsafe" ]; then
    echo "SteamOS needs a writable, root-owned /opt/egpu-buddy on the /opt mount." >&2
    return 1
  fi
}

buddy_check_destinations(){
  local f d dir base
  for f in "$@"; do
    d=$(map_dest "$f")
    case "$f" in
      system/usr/local/*) base=$BUDDY_PREFIX;;
      system/etc/*) base=/etc;;
      user/*) base=$USER_HOME;;
      *) echo "Unsupported SteamOS destination: $d" >&2; return 1;;
    esac
    dir=$(realpath -m -- "${d%/*}") || return 1
    if [[ "$dir/" != "$base/"* || -L "$d" || -e "$d.bak-egpu-buddy-$TS" || -L "$d.bak-egpu-buddy-$TS" ]]; then
      echo "Unsafe SteamOS file or backup destination: $d" >&2
      return 1
    fi
    while [ ! -e "$dir" ]; do dir=${dir%/*}; [ -n "$dir" ] || return 1; done
    if [ ! -d "$dir" ] || [ ! -w "$dir" ]; then
      echo "SteamOS file and backup directory is not writable: $dir" >&2
      return 1
    fi
  done
}
