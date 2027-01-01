# GTX 10 series driver (NVIDIA 580.196.11)

Only for GTX 10 series cards (GT 1010 to GTX 1080 Ti). EGPU Buddy's main driver uses NVIDIA's open kernel modules, which need
a GSP processor; these cards have none, and 580 is NVIDIA's last driver branch for them.

- Nothing of NVIDIA's is stored here. The device downloads the installer from NVIDIA, checks its sha256, patches and builds it.
- NVIDIA's closed core files are used byte for byte as shipped. Only the kernel interface source around them (MIT) is patched.
- `101`, `102`, `103`, `105`: from the AUR `nvidia-580xx-utils` recipe (modeset default, cursor crash, kernel 7.4, suspend).
- `160`: EGPU Buddy's unplug handling (`160` / `165` / `166` / `167` of the main driver), carried over. After a cable pull every
  entry into the closed display core is refused until nvidia-modeset is loaded again, and GPU references are counted and handed back.
- Sleep: 580 has no kernel suspend notifiers, so the library package switches NVIDIA's suspend / resume services on.
- Not on this driver: NVIDIA CEC, the VRAM test patch, Driver Lab (their patches are for the open modules).
- The package keeps the name `nvidia-open-egpu-dkms` so the switch, self-heal and uninstall treat it like any other version.

Chosen by `egpu-driver-trial start-580` (plugin) or by a new install with such a card connected; never by an update.
