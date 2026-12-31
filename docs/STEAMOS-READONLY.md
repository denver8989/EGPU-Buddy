# SteamOS installation paths

The eGPU installer puts helpers in the root-owned `/opt/egpu-buddy` tree on the SteamOS offload mount. It stops if the mount is missing or unsafe. The archive still uses `system/usr/local`. Bazzite, CachyOS and the separate built-in NV GPU Buddy track keep their existing paths.

System services, udev rules and sudoers still live in `/etc`. The plugin and repair payload stay in the user home. Boot repair waits for the offload mount. Installation still requires administrator access and can change the boot configuration. Missing host packages such as `bolt` are reported but are not installed into the SteamOS image.

An older updater can unlock the root partition before it starts a newer installer. Use the new installer directly for the first migration. Existing copies in `/usr/local` stay on the old system image. The uninstaller removes the new files and reports old copies in `--verify`. Removing other eGPU tools and managing the built-in NVIDIA track are separate operations and can still unlock the system partition.

Before copying files, the SteamOS installer checks the mapped destinations for redirected paths and writable parent directories. Backups stay beside the installed files under `/opt/egpu-buddy`, `/etc` or the user home. The installer leaves older copies under `/usr/local` alone.

The SteamOS keep list includes Buddy’s systemd paths, timers and pacman hooks. Boot repair checks for missing core files under `/etc` even if the version and helpers under `/opt` survived an image update. The optional boot policy and sample hook documentation do not trigger a reinstall.

## Optional cleanup

Decky shows a one-time notice in Game Mode after migration. In Setup & updates, Keep files leaves the old copies in place and keeps removal available. Only confirming Remove old files temporarily disables read-only protection. The cleanup service checks the reviewed selection again and restores protection on exit. Unknown versions and modified backups stay in place.

The manifest lists SHA-256 hashes of installed files from 0.7.328 through 0.7.332, including the SteamOS session tracker substitution. Run `python3 tests/test_legacy_cleanup.py` to test selection and error handling with simulated protection.

## Verification

Run `bash tests/test_steamos_readonly.sh` on an Arch-based host with Bubblewrap and unprivileged user namespaces. The test isolates the network, devices and writable files. It checks clean and legacy layouts, local archive updates, simulated SteamOS keep rules, boot repair, uninstall, Decky paths and the NVIDIA core without a driver build. There is no bootloader in the fixture. Boot parameter warnings are expected.

On hardware, compare `steamos-readonly status`, boot settings and the selected display before and after each operation. Check a cold boot with a dock, hotplug, Game Mode, resume and Safe Detach. Test the NVIDIA extension separately with the driver loaded and unloaded.
