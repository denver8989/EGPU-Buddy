#!/usr/bin/env bash
# Execute the actual preflight and final dialog fragments with stub tools.
set -euo pipefail
cd "$(dirname "$0")/.."
check=$(sed -n '/^want(){/p' install.sh)
check+=$'\n'$(sed -n '/^miss=""; for c in setpci:/,/^STOCK=/{ /^STOCK=/!p; }' install.sh)
frontend=installer/steamos-egpu-buddy
finish=$(sed -n '/^if \[ "\$rc" = 0 \]; then$/,$p' "$frontend")
[[ $check == *modetest* && $finish == *'Installed:'* ]]
# Use the installer's real component selector, without running any installer.
eval "$(sed -n '/^want(){/p' "$frontend")"
msg(){ echo "success"; }
err(){ echo "failure"; }
zenity(){
  printf '%s\n' "$@"
  return 1  # Closing the warning must not turn a successful install into failure.
}
verify_guidance(){
  [[ $1 == *"internal display"* && $1 == *"sudo rpm-ostree install drm-utils"* && $1 == *"reboot"* ]]
}
LOG=fixture
for IS_BAZZITE in 0 1; do
  for present in 0 1; do
    unset -f modetest || :
    if [ "$present" = 1 ]; then modetest(){ return 1; }; fi
    for sel in core,session session; do
      COMPONENTS=$sel
      hint=$(PATH=/nonexistent eval "$check")
      if [ "$present" = 1 ]; then
        [[ $hint != *modetest* ]]
      elif [ "$IS_BAZZITE" = 1 ]; then
        [[ $hint == *'modetest(drm-utils)'* ]]
      else
        [[ $hint == *'modetest(libdrm)'* ]]
      fi
      if [ "$IS_BAZZITE:$present:$sel" = 1:0:core,session ]; then
        verify_guidance "$hint"
      else
        [[ $hint != *rpm-ostree* ]]
      fi
      for GUI in 0 1; do
        for rc in 0 1; do
          result=$(PATH=/nonexistent eval "$finish")
          if [ "$rc" = 1 ]; then
            [[ $result == failure ]]
          elif [ "$IS_BAZZITE:$present:$sel:$GUI" = 1:0:core,session:1 ]; then
            [[ $result == *--warning* && $result == *success ]]
            verify_guidance "$result"
          else
            [[ $result == success ]]
          fi
        done
      done
    done
  done
done
