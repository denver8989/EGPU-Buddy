#!/usr/bin/env bash
# Execute only the runtime tool check, with an empty PATH or a stand-in tool.
set -eu
cd "$(dirname "$0")/.."
check=$(sed -n '/^miss=""; for c in setpci:/,/^\[ -z "\$miss" \]/p' install.sh)
[[ $check == *modetest* ]]
for IS_BAZZITE in 0 1; do
  unset -f modetest || :
  hint=$(PATH=/nonexistent eval "$check")
  expected=libdrm
  if [[ $IS_BAZZITE == 1 ]]; then expected=drm-utils; fi
  [[ $hint == *"modetest($expected)"* ]] || { echo "$hint"; exit 1; }
  modetest(){ return 1; }  # Only availability should matter.
  hint=$(PATH=/nonexistent eval "$check")
  [[ $hint != *modetest* ]]
done
