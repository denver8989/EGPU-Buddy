# EGPU Buddy: rules for every change

## Shared continuity — read before starting or resuming

Read `AGENT_HANDOFF.md`, `agent-context/ACTIVE_TASK.md`, and `AGENTS.md` before substantive work. They hold the shared task queue, ownership, approvals, validation gaps, and next actions for both Claude and Codex. Update them at meaningful checkpoints and before stopping; local Claude memory alone does not reach Codex Remote. The global `agent-handoff` helper targets a different repo; do not run it here. Preserve all unfinished tasks and other agents' dirty work. See `AGENTS.md` for the startup and transfer protocol.

Section 1 was agreed with the project owner on 2026-12-31. It replaces a stricter version from 2026-10-26 that an AI agent
wrote and presented as the owner's words. The other sections are working practice: if one of them gets in the way of a good
fix, say so and propose a change.

## 1. How fixes are scoped

1. **Card brand and system are two separate checks.** NVIDIA, AMD and Intel each have their own settings, and so do SteamOS,
   CachyOS and Bazzite. Nothing is "NVIDIA by default": code or settings that only one brand needs sit behind that brand's
   check, NVIDIA included. Combine a brand, a system and a device check only when the cause needs it.
2. **Fix a bug everywhere its cause exists**, not only on the device in the report. Say which setups were tested on real
   hardware and which were not.
3. **Don't break setups that work.** Changing one is fine with a reason and a test.
4. **A rule counts as the owner's only if the owner said it**, with the date next to it. Agents may propose rules, marked as
   proposals.

| Question | Check |
|---|---|
| Brand chosen at install | `/etc/nv-egpu-buddy/gpu-vendor`: `nvidia`, or `amd` for **both** AMD and Intel (python: `_installed_vendor()`) |
| AMD or Intel | PCI vendor of the eGPU: `0x1002` AMD, `0x8086` Intel, `0x10de` NVIDIA (names: `egpu_vendor_name` in `egpu-detect`) |
| Bazzite | `grep -qsiE '^(ID\|NAME)="?bazzite' /etc/os-release` (install.sh: `IS_BAZZITE=1`) |
| SteamOS | `command -v steamos-readonly >/dev/null 2>&1` |
| CachyOS | neither of the two above |
| ROG Ally / ASUS XG Mobile | `[ "$(/usr/local/sbin/egpu-detect --device 2>/dev/null)" = rog-ally ] \|\| [ -e /var/lib/nvegpu/xg-mobile-seen ]` |
| NV GPU Buddy track (EXPERIMENTAL: built-in NVIDIA card, desktop / laptop; own installer install-nv-gpu-buddy.sh) | `[ "$(cat /etc/nv-egpu-buddy/track 2>/dev/null)" = nv-gpu-buddy ]` |

Prefer a recorded fact or the user's choice over a guess. AMD / Intel attach and detach code lives in `egpu-generic`.

Known gaps against these rules (2026-12-31):
- Older code still treats NVIDIA as the default: a missing `gpu-vendor` file reads as `nvidia`, and some shared code has no
  brand check. Correct it when you work on it.
- AMD and Intel share one install choice and most settings.
- A first AMD / Intel install still adds `iommu=pt`, `pcie_aspm=off` and `thunderbolt.clx=0`, which come from the NVIDIA setup.
  One AMD setup (Legion Go S + RX 9060 XT, Bazzite) ran reliably without them (PR #18).

NV GPU Buddy is an alternate MODE of the same app (same version numbers), not an edition. It takes only releases whose
notes carry an "NV GPU Buddy:" line: Game Mode plugin and desktop app experience, NVIDIA settings / driver work and
fixes. eGPU hot-plug, dock and detach work never goes to it. Nothing built for it may change an eGPU install.

## 2. Before every commit

1. `git diff` and check which brands, systems and devices every changed line reaches. Is that where the cause exists?
2. `bash -n` every changed shell script; `python3 -c "import ast; ast.parse(open(f).read())"` for `main.py`;
   `npm run build` in `decky-plugin/egpu-buddy` for the plugin.
3. Exercise the new logic against a stand-in (fake sysfs, fake process, fake server) where it can be done in the
   container, and say in the reply what was and was not tested on real hardware.
4. The commit message and the release note name what the change reaches, for example "(all AMD eGPUs)" or "(Bazzite, every
   brand)", and what was tested on real hardware.

## 3. Never damage a working machine

- Never break boot. Nothing new runs in the boot path without a time limit and a way out.
- Avoid reboots. Prefer live changes (live sysext merge, SELinux modules, udev reload, session restart).
- Never re-authorize a dock or remove a PCI device that is in use. AMD: only when no AMD card is on the bus.
- Uninstall removes everything a change installs (units, drop-ins, SELinux modules, files).

## 4. How to work

- Diagnose from the support reports first. Read every section, not only the one the tester mentioned. Do not guess:
  if the reports cannot answer it, add targeted logging and say so.
- Do not reinvent: reuse what already works on another setup (e.g. the SDDM desktop detach made for the ROG Ally was
  reused on Bazzite).
- Do not release when the owner says not to release. Releases are published from master with `./release-local.sh` (same steps as `.github/workflows/release.yml`, no GitHub Actions: the owner's Actions minutes are limited, 2026-11-12). Do not start any workflow unless the owner asks; `./release-local.sh --check` builds without publishing.
- Credit testers by their Discord names in README.md / TESTED.md / CREDITS.md when the owner asks.
- Replies to the owner: short and plain. Messages for testers: a short Discord-ready paragraph.

## Testers and their setups

| Tester | Hardware | Setup |
|---|---|---|
| (owner) | Legion Go 2 + AORUS RTX 5060 Ti, SteamOS / CachyOS; Legion Go 1 + AG03 RTX 3080 | NVIDIA, SteamOS + CachyOS |
| 1khanfusion | Legion Go 2 (Z2) + AORUS RTX 5060 Ti, Bazzite 44 | NVIDIA, Bazzite |
| SilverplayerX | ROG Xbox Ally X + ASUS XG Mobile 2025 (RTX 5070 Ti Laptop), SteamOS beta, Odyssey G9 49" | NVIDIA, SteamOS, ROG Ally / XG Mobile |
| RetroMann | Legion Go 1 + AOOSTAR AG02 + RX 6800 XT, SteamOS 3.9, MSI MP275 | AMD, SteamOS |
| Labaman (GitHub) | Legion Go S + AOOSTAR AG02 + RX 9060 XT, Bazzite 45 | AMD, Bazzite |
