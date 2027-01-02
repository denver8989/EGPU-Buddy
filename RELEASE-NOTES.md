0.7.342 — Safe Detach messages can no longer be replaced by an older one.

- Fixed: in rare cases, a new message such as "Detaching" could be overwritten when an old "Safe to unplug" was cleared. (Every eGPU, every system.)
- Tested by Labaman on a Legion Go S with an RX 9060 XT: Safe Detach and reconnecting, in Game Mode and on the desktop, with the first version of this fix. The final version, and NVIDIA and Intel eGPUs: in a simulation only.
- Contributor: thank you to [Labaman](https://github.com/Labaman), who found and fixed it ([PR #24](https://github.com/denver8989/EGPU-Buddy/pull/24)).

0.7.341 — "Return to Gaming Mode" works after a pulled cable on SteamOS with an NVIDIA eGPU.

- Fixed: after pulling the eGPU's cable on the desktop, "Return to Gaming Mode" kept bringing the desktop back until a restart or until the eGPU was connected again. (SteamOS, NVIDIA eGPUs, every handheld. The ROG Ally and XG Mobile already had this fix.)
- Tested in a simulation only, not yet with a real cable pull on SteamOS.

0.7.340 — The power limit now follows your own card.

- Fixed: EGPU Buddy only accepted power limits from 100 to 320 W, whatever the card. The slider and the limit now use the card's own lowest and highest value. (NVIDIA; in the desktop app also AMD.)
- Fixed: asking for more or less than the card allows now tells you the card's range.
- Tested on an RTX 5060 Ti (150 to 180 W). Cards that allow more than 320 W: in a simulation only.
- Thank you to dragneel for the report.

0.7.339 — "Return to Gaming Mode" works again on SteamOS with an AMD or Intel eGPU.

- Fixed: with the eGPU connected on the desktop, "Return to Gaming Mode" could bring the desktop back instead. The same after a Safe Detach or a pulled cable. (SteamOS, AMD and Intel eGPUs.)
- Fixed: "Safe to unplug" could stay on screen after the eGPU was back in use. (Every eGPU, every system.)
- Tested by Labaman on a Legion Go S with an RX 9060 XT: Safe Detach, reconnecting, and switching between desktop and Game Mode. After a pulled cable: in a simulation only. Intel and NVIDIA: simulation only.
- Still open: pulling the cable of an AMD eGPU without Safe Detach can crash the system. Use Safe Detach first.
- Contributor: thank you to [Labaman](https://github.com/Labaman), who found and fixed both ([PR #23](https://github.com/denver8989/EGPU-Buddy/pull/23)).

0.7.338 — A paired LG TV is found again after its cable moves to another HDMI port.

- Fixed: after pairing an LG TV, moving the eGPU's cable to another HDMI port on the TV could leave the TV black on the desktop, because EGPU Buddy thought it was showing something else. It now notices the new port by itself. (Paired LG TVs, every graphics card.)
- Tested on an LG TV moved from HDMI 3 to HDMI 4: the new port is found and remembered.

0.7.337 — TV picture fix, newer NVIDIA driver, and a resolution you pick stays.

- New: a TV that was off when the eGPU connected could show a scrambled picture, because NVIDIA's driver kept a slow HDMI speed. EGPU Buddy now notices this in Game Mode and reconnects the eGPU once, when the TV is on and no game runs. The screen goes dark for about a minute. (NVIDIA, TV on the eGPU's own HDMI port.)
- New main driver: NVIDIA 620.85.02, offered once in Game Mode. If it does not come up, your current driver comes back by itself. (NVIDIA; not GTX 10.)
- New beta driver: NVIDIA 621.73.07, built on your device by the Driver Lab. It is NVIDIA's developer beta and can miss fixes the main driver has. (NVIDIA; not GTX 10.)
- Fixed: our driver packages left out some of NVIDIA's DLSS files that Arch's package has. They are in 620.85.02 and 621.73.07 now. (NVIDIA; not GTX 10.)
- Fixed: going back from a beta driver could be reported as failed after the main driver had moved on. (NVIDIA.)
- Fixed: picking 1080p in Steam's display settings on a 4K screen went back to 4K after two seconds. Your pick now stays until Game Mode restarts. (Game Mode, every graphics card.)
- Fixed: a resolution picked in EGPU Buddy's Screen settings also went back to the screen's best one. It now stays, also after a restart. (Game Mode, NVIDIA.)
- Tested: the TV reconnect ran on a Legion Go 2 with an RTX 5060 Ti and an LG TV, and the picture came back clean. Not tested yet: a TV that was really off when the eGPU connected.
- Tested: 620.85.02 runs on that same device (CachyOS). 621.73.07 builds there but has not run on a graphics card yet. Neither was built on Bazzite or SteamOS. The resolution fixes were tested in a simulation only.

What the new NVIDIA drivers bring

620.85.02 (main). NVIDIA only says "minor bug fixes and improvements". Comparing its open source code with 620.73.04, we found:
- DisplayPort: screen detection no longer waits on messages that were never sent, and stops early when a screen behind a DisplayPort tunnel no longer answers.
- Memory: a leak in the display code is fixed, and a failed memory mapping is now reported instead of ignored.
- Power: the code that lets an idle card go to sleep was reworked.
- Compute (CUDA): new handling for memory that keeps moving between the computer and the card.

Coming from 615, you also get what NVIDIA listed for 620.70.06:
- Better performance at very high frame rates on Wayland.
- Fixed: a hang in Assassin's Creed Shadows, and crashes in Final Fantasy VII Rebirth with VKD3D's descriptor heap option.
- Fixed: NVIDIA's frame rate limit with frame generation turned on.

621.73.07 (beta), from NVIDIA's developer notes for the 621 series:
- Fixed: GPU hangs around synchronization and compute work, and several swapchain and present issues.
- Better stability and speed for descriptor heaps, which newer VKD3D-Proton can use.
- Fewer needless shader cache misses, and fixes for ray tracing pipelines and mesh shaders.
- Fixed: several H.264, H.265, VP9 and AV1 video problems.
- New Vulkan extensions, among them VK_KHR_maintenance12 and VK_EXT_cooperative_vector.

0.7.336 — SteamOS stays read-only during installs and updates.

- Improved: on SteamOS, EGPU Buddy's own programs now live in a folder that system updates keep, and SteamOS no longer has to be unlocked to install or update. The first update from an older version may still unlock it once. (SteamOS, every graphics card.)
- Improved: the repair after a SteamOS update also notices missing settings files, and the plugin says so when the folder's permissions are wrong. (SteamOS.)
- Tested by Labaman on a Legion Go S with an AMD eGPU, including a real SteamOS update. NVIDIA on SteamOS: install, update, repair and uninstall in a simulation only, not on a device yet.
- Thanks to [Labaman](https://github.com/Labaman) for [PR #22](https://github.com/denver8989/EGPU-Buddy/pull/22).

0.7.335 — Fixes the 0.7.334 install stopping before the end.

- Fixed: installing or updating to 0.7.334 stopped near the end and reported a failure unless a GTX 10 series card had been connected before. Installing 0.7.335 completes it. (NVIDIA, every system.)
- GTX 10 series: a GTX 1080 Ti runs on the new driver (one tester, SteamOS). Still in testing.
- Thanks to [Labaman](https://github.com/Labaman): the install test in [PR #22](https://github.com/denver8989/EGPU-Buddy/pull/22) caught it.

0.7.334 — GTX 10 series cards (testing), and a clear message when a card needs another driver.

- New: GTX 10 series cards get their own NVIDIA driver (580). Connect the card in Game Mode and EGPU Buddy offers to install it; if it does not come up, your current driver comes back by itself. (GTX 10 series only.)
- New: a card that does not fit the installed driver gets a message with a one-press fix, in both directions. (NVIDIA.)
- New: the NVIDIA driver section lists the supported cards. (NVIDIA.)
- Updates never change your driver. RTX and GTX 16 cards stay on the one they have.
- Not on the GTX 10 driver: NVIDIA CEC, the VRAM test patch and the Driver Lab.
- Tested: the driver builds on CachyOS and for Bazzite, and the switch and the way back in a simulation. Not tested yet: a real GTX 10 card, and building it on a SteamOS device.
- Thanks to the AUR nvidia-580xx-utils maintainers, whose fixes the GTX 10 driver uses.

0.7.333 — New look for the Decky plugin, and Decky repairs itself on stable Steam too.

- New: the basics stay in the side panel, everything else is on full pages with five tabs, usable with the controller. You are asked once after the update. "New look" at the bottom of the side panel switches back any time. (Every graphics card and system.)
- New: screen cards with each screen's picture, model, resolution, refresh rate and settings button. The screens stay visible while the eGPU is unplugged.
- Fixed: Decky missing after Steam's December update. EGPU Buddy installs the Decky version that works after about 3 minutes in Game Mode, never during a game. Before, it only did this on beta channels. (Every graphics card and system.)
- Improved: Lab opens faster when there are Performance Lab recordings. (NVIDIA.)
- Tested on a Legion Go 2 with CachyOS, the screen cards with a simulated eGPU. Not tested yet on SteamOS, Bazzite, or AMD and Intel eGPUs.
- NV GPU Buddy: the new look, the Decky repair and the faster Lab.

0.7.332 — The desktop app's support report does what the plugin's does.

- New: "Support report" in the desktop app saves the report, then opens the GitHub issue (QR code or button), sends the report to your phone on the same Wi-Fi, or shows the file. (Every graphics card and system, NV GPU Buddy too.)
- Changed: the "Save EGPU Buddy report" icon is gone from the desktop. It stays in the app menu.

0.7.331 — Game Mode turns off the screen you are not using on AMD and Intel eGPUs.

- New: the handheld screen switches off when Game Mode is on the eGPU monitor, and stays off after waking. When Game Mode is on the handheld screen, a single DisplayPort monitor goes to sleep. (AMD and Intel eGPUs on AMD and Intel handhelds, every system; NVIDIA unchanged.)
- Improved: leftover HDR colours are cleared when the monitor goes back to SDR. (AMD eGPUs.)
- Tested on SteamOS with a Legion Go S and RX 9060 XT; an earlier version was tested on Bazzite with the same hardware. Intel eGPUs, CachyOS and the HDR part were tested in simulation only.
- Known: Game Mode can hang for about 10 seconds or crash while closing, for example when switching screens. This is a Gamescope bug that Valve fixed in version 3.17.1; older system versions still have it.
- Contributor: thank you to [Labaman](https://github.com/Labaman), who built and tested this ([PR #20](https://github.com/denver8989/EGPU-Buddy/pull/20)).

0.7.330 — Desktop Safe Detach works again on KDE Plasma 6.8.

- Fixed: Safe Detach on the desktop could freeze with every screen dark. The desktop now closes, the eGPU is removed, and the desktop starts again on the handheld screen. **Save your work first: open programs are closed.** (NVIDIA eGPUs, every system with KDE Plasma 6.8 or newer.)
- Fixed: Safe Detach could give up because something briefly read the eGPU at the wrong moment. (NVIDIA eGPUs, every system.)
- Fixed: a desktop restart could come back with no picture because of a setting left by the previous desktop. (All eGPUs, every system.)
- These three were tested in a virtual machine with KDE Plasma 6.8.4 on CachyOS and a stand-in graphics card, not yet with a real eGPU. If Safe Detach says "Do not unplug", please send a support report.
- Fixed: waking the device, or turning the monitor off and on, could restart Game Mode when the eGPU was connected at startup. Tested on SteamOS with a Legion Go S and RX 9060 XT after sleep, with the handheld screen selected; the rest in simulation. (AMD and Intel eGPUs, every system; NVIDIA unchanged.)
- Contributor: thank you to [Labaman](https://github.com/Labaman), who found and fixed the Game Mode restart ([PR #21](https://github.com/denver8989/EGPU-Buddy/pull/21)).

0.7.329 — The memory access startup setting is only offered where it does something.

- Improved: when `amd_iommu=off` or `iommu.passthrough=0` is set, "Direct memory access" (`iommu=pt`) is greyed out in Startup settings with the reason, and the app no longer asks about it or adds it. Tested on simulated systems. (AMD and Intel eGPUs, every system; NVIDIA unchanged.)
- Confirmed: the Startup settings window from 0.7.328 works on a Legion Go S with an RX 9060 XT on SteamOS.
- Thank you to [Labaman](https://github.com/Labaman) for the idea and the test ([#19](https://github.com/denver8989/EGPU-Buddy/issues/19)).

0.7.328 — Updates ask before changing startup settings, and a DisplayPort monitor wakes more reliably.

- New: an update no longer adds startup settings without asking. A window lists them, each with a switch, and your choice is remembered. Change it later under "Startup settings" in Setup & updates. Not tried on a real device yet. (AMD and Intel eGPUs, every system.)
- Improved: a DisplayPort monitor could stay dark after waking when the PC was busy. The app now waits for the desktop and tries once more if needed. Not confirmed on a real wake yet. (NVIDIA eGPUs, desktop.)
- Fixed: on systems that start with systemd-boot, the app could not save the startup settings the eGPU needs. After this update a restart may be needed. (All eGPUs.)
- Thank you to [Labaman](https://github.com/Labaman) for reporting the startup settings ([#19](https://github.com/denver8989/EGPU-Buddy/issues/19)).

0.7.327 — Bazzite with an AMD or Intel eGPU: your own memory protection setting is kept.

- Fixed: updates added `iommu=pt` even when you had set `iommu.passthrough=0`, which made Bazzite's anti-cheat check fail. If an earlier update already added it, it has to be removed once by hand. (Bazzite, AMD and Intel eGPUs; everything else unchanged.)
- Contributor: thank you to [Labaman](https://github.com/Labaman), who found and fixed this ([PR #18](https://github.com/denver8989/EGPU-Buddy/pull/18)).

0.7.326 — Bazzite: the current NVIDIA drivers, and NVIDIA settings that work in Game Mode.

- New: the main driver 620.73.04 and the beta 620.85.02 are now available on Bazzite. A device on 615 is offered the switch in Game Mode; if the new driver does not come up, the previous one is put back. Tested in a Bazzite container, not yet on a Bazzite handheld. (Bazzite, NVIDIA eGPUs.)
- Fixed: Smooth Motion, Reflex and the other NVIDIA settings did nothing in Game Mode. Reflex is for Vulkan games. (Bazzite, NVIDIA eGPUs.)
- Fixed: the handheld's screen could stay lit but black while Game Mode ran on the TV. (Bazzite, NVIDIA eGPUs.)
- Fixed: a support report could stop halfway because of one unreadable character in a log. (Everyone.)
- Thank you to SilverplayerX for the report.

0.7.325 — AMD and Intel eGPUs: no more needless desktop restart, and one screen at a time stays the rule.

- Fixed: turning the monitor off and on, or reconnecting it, could log you out of the desktop although it was already running on the eGPU. (AMD and Intel eGPUs.)
- Fixed: after reconnecting or swapping the monitor, the handheld's screen could stay on beside it and cost performance. Only the monitor stays on now. If you turned on both screens in KDE's settings, they stay on. (AMD and Intel eGPUs.)
- Fixed: Game Mode could start on the wrong graphics card. (Bazzite, AMD and Intel eGPUs over USB4.)
- Fixed: Game Mode could start with a black screen when the dock had no monitor. (AMD and Intel eGPUs.)
- Fixed: the RX 9070 and 9070 XT now get the same protection against freezes in Game Mode as on SteamOS and CachyOS. (Bazzite.)
- Contributor: thank you to [Labaman](https://github.com/Labaman), who found and fixed the needless logout ([PR #16](https://github.com/denver8989/EGPU-Buddy/pull/16)) and both Game Mode problems ([PR #17](https://github.com/denver8989/EGPU-Buddy/pull/17)).

0.7.324 — The desktop picks the right graphics card and screen after a detach, a crash or a missing monitor.

- Fixed: after a Safe Detach and plugging the eGPU back in, the desktop could still be drawn by the handheld's graphics. (Bazzite, AMD and Intel eGPUs.)
- Fixed: when the desktop started while the eGPU's monitor was off or unplugged, every screen could stay dark. It now starts on the handheld's screen. (Bazzite, NVIDIA eGPUs.)
- Fixed: the desktop could be drawn by the handheld's graphics after it had crashed following a Safe Detach. (SteamOS and CachyOS, AMD and Intel eGPUs.)
- Contributor: thank you to [Labaman](https://github.com/Labaman), who found and fixed the first one ([PR #15](https://github.com/denver8989/EGPU-Buddy/pull/15)).

0.7.323 — Bazzite: the installer names the right package for modetest.

- Fixed: when modetest was missing, the installer suggested the wrong package, and the graphical installer hid the warning. It now names drm-utils and shows how to install it; without it the handheld's screen can stay lit in Game Mode. (Bazzite only; SteamOS and CachyOS unchanged.)
- Contributor: thank you to [Labaman](https://github.com/Labaman), who found and fixed this ([PR #14](https://github.com/denver8989/EGPU-Buddy/pull/14)).

0.7.322 — Switching between Gaming Mode and the desktop on CachyOS: fixed for every eGPU.

- Fixed: after CachyOS's latest Game Mode session update, "Return to Gaming Mode" could just restart the desktop, or "Switch to Desktop" could come back to Game Mode. 0.7.321 covered only some NVIDIA setups; this covers NVIDIA, AMD and Intel eGPUs. (CachyOS; SteamOS and Bazzite unchanged.)

0.7.321 — Return to Gaming Mode works again on CachyOS; fixes for the 0.7.320 screen wake.

- Fixed: after CachyOS's latest Game Mode session update, "Return to Gaming Mode" with the eGPU attached only restarted the desktop. (CachyOS, NVIDIA eGPUs.)
- Fixed: since 0.7.320, switching the desktop to another screen (for example to the TV in the app) could leave that screen dark. (NVIDIA eGPUs, desktop.)
- Fixed: since 0.7.320, an HDMI TV could come back with a scrambled picture after the desktop turned it off when idle. HDMI screens are now left alone. (NVIDIA eGPUs, desktop.)
- Improved: a DisplayPort monitor that wakes to "no signal" gets its picture back in about 2 seconds instead of 12, so it no longer has time to fall asleep again. If yours still stays black after a long sleep, please send a support report. (NVIDIA eGPUs, desktop.)
- Fixed: at login, the TV and the monitor could both come on instead of only the chosen screen, and the tray icon could be missing. (NVIDIA eGPUs on Legion Go, SteamOS / CachyOS.)
- Fixed: updating from the desktop could leave a second copy of the app's background service restarting every few seconds. (NVIDIA eGPUs on Legion Go, SteamOS / CachyOS.)

0.7.320 — eGPU monitors wake from desktop screen-off with a picture.

- Fixed: after the desktop turned an eGPU monitor off when idle, moving the mouse woke it to "no signal" and it fell back asleep; only replugging the cable brought the picture back. EGPU Buddy now does that replug in software a few seconds after the screen wakes. (NVIDIA eGPUs, desktop; Game Mode unchanged.)

0.7.319 — Keep awake no longer keeps the screens on.

- Fixed: with Keep awake on, the desktop never turned the monitor off when idle. Keep awake now blocks only sleep: screens turn off after the desktop's normal idle time and wake on mouse, keyboard or controller, and the eGPU stays on in the chosen display mode. Game Mode unchanged. (Every setup with Keep awake on.)

0.7.318 — First support for Intel handhelds: MSI Claw 8 EX AI+ and Acer Predator Atlas 8 (testing).

- New: EGPU Buddy now finds the Intel graphics built into these handhelds wherever it only looked for AMD's (Safe Detach, cable-pull recovery, turning the handheld screen off, the backlight, Vulkan for Game Mode and the desktop). (Intel handhelds only; every AMD machine unchanged.)
- New: a one-time welcome at the first eGPU connection on an Intel handheld: Intel support is being tested, a support report helps. (Intel handhelds only.)
- New: on an Intel MSI Claw or Predator Atlas 8 without ClawDeck, EGPU Buddy offers to install it from ClawDeck's official GitHub page. While the eGPU renders (Game Mode or desktop), ClawDeck's Intel XMX driver stays out of games automatically, and comes back after a detach; a game where XMX was switched on by hand in ClawDeck still uses it. EGPU Buddy leaves the CPU power mode to ClawDeck. (Intel handhelds only.)
- Fixed: on the Predator Atlas 8, the Guide, M1/M2 buttons and the trigger-lock sliders could freeze the whole controller until sleep. (Atlas 8 on systems whose InputPlumber is older than 0.86; Bazzite and newer systems unchanged.)
- New: on the Predator Atlas 8 with SteamOS or CachyOS, EGPU Buddy offers Bazzite's controller setup once: hold the left Task button for the Steam menu, hold the right Predator button for Quick Access. It steps aside by itself when InputPlumber adds Atlas 8 support. (Atlas 8 on SteamOS / CachyOS only; every other machine unchanged.)

0.7.317 — NVIDIA eGPUs: full 16 GB graphics memory window on every plug-in; no more restart loop when booting with the eGPU connected; no more black monitor after switching to the eGPU desktop.

- Fixed: the NVIDIA driver grabbed the eGPU a fraction of a second after it was plugged in, before EGPU Buddy could make room for the full 16 GB memory window, so most sessions ran with 256 MB. The driver now waits for EGPU Buddy, which sets the full window first. (NVIDIA eGPUs.)
- Fixed: starting the machine with the eGPU connected could restart it over and over. The same early grab meant EGPU Buddy had to take the card back from the driver during start-up, and that is what reset the machine. (NVIDIA eGPUs.)
- Fixed: restarting with the eGPU connected could loop at power-on until the eGPU was unplugged and plugged back in. A restart now leaves the eGPU the way an unplug does: driver unloaded, card back to its stock memory window, connection closed; it attaches again by itself after start-up. (NVIDIA eGPUs.)
- Fixed: pulling the cable while a Safe Detach was still moving the desktop, then plugging back in, could crash the machine: the cable-pull recovery stood aside for the whole detach and left the old driver loaded. It now stands aside only for the detach's own removal step. (NVIDIA eGPUs.)
- Fixed: starting the machine with the eGPU connected left the handheld screen lit with the start-up picture, so the touchscreen-as-touchpad never switched on. The handheld screen now turns off like it does after a plug-in. (Touchpad option, NVIDIA eGPUs.)
- Fixed: a monitor on the eGPU could go black ("no signal") after the desktop moved to the eGPU, and come back only for moments. Each screen change re-ran the plug-in setup, which reset the eGPU's connection under the running screen. A running eGPU is now left alone. (NVIDIA eGPUs.)

0.7.316 — Quick Access tab: no more pile of icons; Bazzite: EGPU Buddy survives Easy Anti-Cheat's system extension; a warning when Easy Anti-Cheat is installed.

- Fixed: with the optional "EGPU Buddy tab in Quick Access" on, the Quick Access sidebar could fill up with copies of Decky's plug icon and EGPU Buddy's GPU icon. Decky added its tabs again each time ours was shown or hidden (switching the option, "Only while an eGPU is attached", a plugin update) without taking the old ones away. EGPU Buddy now clears them first; copies already there go at the next opening of the menu. (Only with that option on; nothing changes for anyone else.)
- Fixed: Bazzite: installing Easy Anti-Cheat (for Fortnite and other EAC games) hid every EGPU Buddy program. Its system extension brings its own /usr/local folder, which covered EGPU Buddy's. EGPU Buddy now lays its folder back on top at boot and whenever an extension is added, so both are there. The report says which extension did it. (Bazzite only; nothing changes when no extension does this.)
- New: a warning when Easy Anti-Cheat (Linux v2) is installed or its CachyOS boot entry is running. EGPU Buddy is not compatible with it: EAC games will not start with EGPU Buddy's driver and eGPU settings, and EAC's boot runs a stock driver without the hot-plug fixes. Also shown before an install and in the support report.
- Fixed: the handheld screen as a touchpad switched itself off one second after the screen went dark, every time (the graphics driver keeps a tiny minimum backlight and reports it, so the screen never counted as dark). It now stays on until the screen comes back. (Touchpad option only.)
- Fixed: the plugin's package now names its GitHub repository, so DeckyHub can recognise an installed EGPU Buddy and offer updates (#12). The plugin's store picture link works again.

0.7.315 — Driver settings: no more return to 615 / 610; the beta driver shows up right after an update.

- Changed: Setup & updates no longer offers a return to the older drivers 615 or 610. From the main driver, "Return" only appears to go back to the 620 build an update replaced. (NVIDIA installs.)
- Fixed: the beta driver (620.85.02) only appeared after the Driver Lab's daily check, up to a day later. The check now also runs right after each EGPU Buddy update.
- Fixed (SteamOS): an update that rebuilds the NVIDIA driver while the eGPU is in use now swaps the new driver in at the next restart, not under the running driver. (SteamOS only; CachyOS / Arch and Bazzite unchanged.)

0.7.314 — NVIDIA main driver 620.73.04, beta 620.85.02; new "Test patch for vram"; resolution per screen in the desktop app.

- New main driver: NVIDIA 620.73.04 with the eGPU patches. Machines on 620.70.06, 615 or 610 are offered the switch once in Game Mode; if it does not come up, the driver before comes back by itself. (NVIDIA installs on SteamOS / CachyOS / Arch; Bazzite unchanged.)
- Beta driver: 620.85.02, offered by the Driver Lab's daily check ("Try beta driver").
- New, off by default: Extras > "Test patch for vram". An experimental NVIDIA driver fix for memory-mapping freezes and crashes when a game exits (NVIDIA pull request #1542, not merged by NVIDIA yet). Not a performance boost. Needs a driver rebuild, shown in the option. (620 drivers; not on Bazzite.)
- New: the desktop app sets each screen's resolution and refresh rate, like the plugin. (NVIDIA reference path only; Bazzite, ROG Ally / XG Mobile and AMD unchanged.)
- New and untested on hardware: please send a support report if something looks wrong.

0.7.313 — Quick Access tab: own icon, and an option to show it only with an eGPU. Shader keeping improved.

- Changed: the Quick Access tab has its own GPU card icon (it was the same plug as Decky's).
- New: Setup > "Only while an eGPU is attached": the Quick Access icon shows only while an eGPU is plugged in. (Off by default.)
- Improved: "Keep each GPU's shaders" now also puts back Steam's list of games waiting for "Processing Vulkan shaders", so a switch no longer queues every game again. It also clears the memory Steam leaves behind each time it restarts (about 500 MB after a few switches). Ideas from avishai0258's eGPU Manager (MIT). (Only with that option on; off = unchanged.)

0.7.312 — New (off by default, needs testing): keep shaders per GPU, game settings per GPU, Quick Access tab.

- New: Setup > "Keep each GPU's shaders". Steam deletes the other GPU's compiled shaders at every switch between the eGPU and the handheld, so games show "Processing Vulkan shaders" again. With this on, each GPU keeps its own. (NVIDIA installs; off by default.)
- New: Setup > "Shader caches": every game's shader size (shared, handheld, eGPU), with delete.
- New: Setup > "Game settings per GPU": pick a game's settings file; a copy is kept for the eGPU and one for the handheld, swapped at each switch. (Off by default.)
- New: Setup > "EGPU Buddy tab in Quick Access": its own icon next to Decky's. (Off by default.)
- All three are new and need testing: please send a support report if something looks wrong. Turned off, nothing changes.

0.7.311 — Fix: Decky's pre-release for Steam beta clients was never installed.

- Fixed: on a Steam or SteamOS beta, when Decky's menu did not load, EGPU Buddy reinstalled Decky's stable release instead of its pre-release (Decky merged its installers, and they now choose by file name). It now installs the pre-release (4.0.0-pre1, the one for the new Steam betas) and reloads Game Mode once no game is running, so Decky's menu comes back. (Only when Decky's menu did not load on a beta channel; nothing changes otherwise.)

0.7.310 — Fix: SteamOS asked for the driver again after every restart; restart with the eGPU connected.

- Fixed: on SteamOS installs made since 0.7.306 (NVIDIA driver 620), the driver was gone after every restart and EGPU Buddy asked to install it again; the eGPU also only came up after a dock power cycle. The boot self-repair looked for the driver in the old place and never put the 620 driver back; it does now, on the first boot after this update. The same mistake kept EGPU Buddy's Game Mode (gamescope) fix from being built on those installs. (SteamOS only; CachyOS / Arch and Bazzite unchanged.)
- Fixed: restarting with the eGPU connected could reset the machine during boot (CachyOS / Arch): the driver had already taken the card and the NVIDIA persistence daemon was using it when EGPU Buddy pulled it away for the memory-window resize. The card is now left alone while a program uses it; the window stays at the firmware size for that boot.
- Uninstall now removes the driver image of every driver version (620 and 615 were left on /home).

0.7.309 — The installers tell you when EGPU Buddy is already installed.

- New: the .run installer and the one-line command now check first whether EGPU Buddy is already on the machine (installed by any method: Game Mode plugin, .run or the one-line command; they all install the same files). Same version and complete: they say so and change nothing unless you ask for a repair. An older version: they offer the update. A newer version: they warn before going back. Files missing after a system update: they offer the repair. The one-line command says it before downloading anything. (Every install; the Game Mode plugin already did this, and updates, the boot self-repair and the plugin's install are unchanged.)
- The install instructions now say to pick one of the three methods: one is enough.

0.7.308 — Fix: garbled TV picture through a DisplayPort-to-HDMI adapter.

- Fixed: a TV or HDMI monitor connected through a DisplayPort-to-HDMI adapter (for example a CEC adapter) no longer shows a scrambled picture in Game Mode. Modes the adapter can only pass compressed (4K above 60 Hz) are no longer picked automatically; a resolution picked in Setup > Screen settings still applies. (NVIDIA eGPU installs; screens on DisplayPort or the eGPU's own HDMI port unchanged.)

0.7.307 — Fix: Game Mode not starting (0.7.306).

- Fixed: with 0.7.306, Game Mode did not start on CachyOS / Arch NVIDIA installs (black screen after a restart or a switch to the TV). Update and Game Mode starts again.

0.7.306 — NVIDIA 620.73.04 as a beta driver; one driver build at a time.

- New: **Beta driver** (Setup & updates > NVIDIA driver, NVIDIA installs): when NVIDIA releases a new driver and the Driver Lab carries all of EGPU Buddy's patches over to it, Setup offers "Try beta driver". Same safe switch as a driver change: Safe Detach, build, attach, health check, and your current driver comes back by itself if it fails. "Switch to driver 620" returns to the main driver. First beta: NVIDIA 620.73.04.
  NVIDIA 620.73.04 (18 Nov): NVIDIA lists only "minor bug fixes and improvements". Its open driver source shows fixes for colour / HDR tone-mapping settings being dropped on a display mode change, DisplayPort and suspend / resume fixes, and support for newer kernels. 620 (620.70.06) brought faster Wayland explicit sync, fixes for Assassin's Creed Shadows hangs, Final Fantasy VII Rebirth crashes, Vulkan flicker on multi-GPU Wayland and the frame-rate limit with frame generation.
- New: the Driver Lab checks daily for new NVIDIA drivers by default (NVIDIA installs); it only builds a test copy, nothing is installed without you.
- New: new NVIDIA installs start on driver 620. Existing installs keep their driver.
- New: HDMI-CEC advanced: "Don't let the TV put the device to sleep" (off by default).
- Fixed: a driver change no longer fails with "Mount point ... exists already" when another EGPU Buddy build is running (for example after a SteamOS update); it waits for it. After a failed switch, the eGPU is attached again by itself.
- Fixed: games no longer fail to start after a Safe Detach in Game Mode on SteamOS / Bazzite.

0.7.305 — NVIDIA: games no longer stuck on Steam's loading logo in Game Mode.

- Fixed: with the Steam menu fix on (NVIDIA eGPU, Game Mode), every game stayed on Steam's loading logo and never started. The menu fix's library now stays out of game launches; Steam's own menu keeps it. (NVIDIA installs with the Steam menu fix on; menu fix off, AMD / Intel installs unchanged.)
- Fixed: after you switch the Steam menu fix off, the plugin no longer offers to turn it back on at every Game Mode start. (NVIDIA installs only.)
- NV GPU Buddy: the same fix for games stuck on Steam's loading logo with the Steam menu fix on.

0.7.304 — Mod Maniac diagnostic help; XG Mobile: fan mode sent on every attach.

- Fixed: ROG Ally / XG Mobile: after an attach the dock now always gets its fan mode ("Auto", the dock's own curve, when none was chosen). With no saved XG Mobile settings (for example after a reinstall) it got nothing at all, a likely reason its fans ran loud from the attach on. (ROG Ally / XG Mobile only; every other machine unchanged)
- New: on the ROG Ally / XG Mobile, the support report lists a game launch that is running (or stuck) with each process's full command line and runtime settings. Report only.
- New: ROG Ally / XG Mobile: when a desktop Safe Detach cannot unload the NVIDIA driver, the report now shows what the kernel says still uses the eGPU (open clients, live framebuffers, leftover session processes). Report only.
- New: **Mod Maniac diagnostic help** (plugin > Setup & updates > Extras, off by default). For heavily modded setups: switches every other Decky plugin off for a clean test, using Decky's own "disable" (nothing is uninstalled), and lists what to try for the plugins, Proton builds, launch options and Steam start-up changes it finds. Turning it off brings back exactly the plugins it switched off; plugins you had off stay off. Decky restarts once each way. Uninstall restores them too. (Every install; changes nothing unless switched on.)
  It also names the games that start through a mod's launch command (Steam and non-Steam games) and what is still loaded right now in Steam or a running game: switching plugins off does not unload those, so it says to close the game and restart Game Mode before testing.
- New: **Silver Player rank** (Extras, off by default): just for fun, a nod to the tester whose 18 plugins and 25 tweaks started the page above. Counts every mod found and gives the setup a rank. Changes nothing.
- Fixed: support reports showed gamescope's version as "x.x.x.x" (mistaken for a network address), so which gamescope build a machine runs could not be seen. Report only, every machine.

0.7.303 — XG Mobile: no black desktop after a forced detach.

- Fixed: ROG Ally / XG Mobile: when a desktop Safe Detach could not unload the NVIDIA driver, the next attach no longer moves the desktop onto that driver (both screens stayed black). The desktop stays on the handheld and a notice asks for one restart. (ROG Ally / XG Mobile only; every other machine unchanged.)
- New: on the ROG Ally / XG Mobile, the support report shows Steam's and the games' own output from the last 15 minutes, and the previous boot's desktop log. Report only.

0.7.302 — XG Mobile: clearer Re-attach message.

- Fixed: ROG Ally / XG Mobile: Re-attach with the XG Mobile unplugged now says it is not connected and to plug it in (it attaches by itself), instead of "GPU did not enumerate". (ROG Ally / XG Mobile only; every other machine unchanged.)

0.7.301 — Support report: why a game does not start.

- New: on the ROG Ally / XG Mobile, the support report includes Steam's own game launch logs and the game's output, for games that stay on Steam's loading logo. Report only. (ROG Ally / XG Mobile only; every other machine unchanged.)

0.7.300 — NVIDIA driver 620 is the main driver.

- Changed: NVIDIA driver 620 is now the main driver, and 615 is the fallback. On 615 or 610 the plugin offers the switch once in Game Mode (eGPU on, no game running). If 620 does not come up, the driver you were on comes back by itself. (NVIDIA installs on SteamOS / CachyOS / Arch; Bazzite, NV GPU Buddy and AMD / Intel unchanged.)
- New: Driver Lab release watch checks NVIDIA daily instead of weekly. A newer driver it finds is shown as the beta in Setup & updates, with whether the eGPU patches carry over (not installable from there yet).

0.7.299 — SteamOS: kernel parameters activate again.

- Fixed: SteamOS: since 0.7.294 the boot-menu safety check could not read SteamOS's own menu format and rejected every rebuild, so the kernel parameters never became active ("setup incomplete", reboot asked again and again). The check now finds the kernel in any menu format. Install and uninstall. (SteamOS only; CachyOS, Bazzite and AMD / Intel unchanged.)

0.7.298 — SteamOS: no more endless "reboot to activate kernel parameters".

- Fixed: SteamOS: when the boot menu cannot be rebuilt with the kernel parameters, the plugin no longer asks for a reboot that cannot activate them. The reason is logged. (SteamOS only; CachyOS, Bazzite and AMD / Intel unchanged.)
- New: the support report shows the SteamOS boot menu: whether it carries the parameters, and what a rebuild would produce (tested aside, nothing changed).

0.7.297 — Support report: earlier boots.

- New: the support report lists the last boots and, for the three before this one, their errors and how they ended. A boot loop or a boot that never reached the screen shows up in the next working boot's report, even before the system integration is installed.

0.7.296 — Screen settings button on each screen.

- New: a small ⚙ in the corner of each "Show Game Mode on…" screen, and next to the screen Game Mode is on: resolution, refresh rate and preferred screen. Replaces the Settings rows on the Setup page. (NVIDIA eGPU installs; AMD / Intel and NV GPU Buddy unchanged.)

0.7.295 — Screen settings: resolution, refresh rate and preferred screen.

- New: Setup > Game screen: a Settings button for each screen to pick its resolution and refresh rate, and to make it the preferred screen. Used in Game Mode and on the desktop. Automatic (the default) keeps today's choice. (NVIDIA eGPU installs; AMD / Intel and NV GPU Buddy unchanged.)
- New: the support report has a Sound section: output format, PipeWire clock, dropouts per stream, sound warnings and temperatures.

0.7.294 — SteamOS: safer boot settings on install and uninstall.

- Fixed: SteamOS: installing or uninstalling now builds the new boot settings aside, uses them only when they boot a kernel that exists, and keeps the previous ones as a backup. Before, they were rewritten in place. (SteamOS only; CachyOS, Bazzite and AMD / Intel unchanged.)

0.7.293 — Big Art menu fix checks Steam's GPU drawing.

- Fixed: Steam turns off GPU drawing for its interface after the interface crashes, and then the Big Art menu fix cannot work. The plugin now shows it, and with the menu fix on it is turned back on at the next Game Mode start. (Only when the menu fix is on; off = unchanged; AMD / Intel unchanged.)
- NV GPU Buddy: the same check.

0.7.292 — Support report: why the Big Art menu fix may not draw.

- New: the support report shows whether Steam draws its interface on the GPU or in software, its interface start flags, and how far the Steam menu fix got (Steam asked / first window).
- NV GPU Buddy: the same report details.

0.7.291 — Send the support report to your phone; Switch to Desktop trail.

- New: "Send full report to phone" in Game Mode: a QR code downloads the full report to a phone on the same Wi-Fi (link works 10 minutes, this file only). For when the desktop cannot be reached.
- New: the support report shows each step of Switch to Desktop (this boot and the previous one), so a failed switch shows where it stopped.
- NV GPU Buddy: both.

0.7.290 — Steam menu fix: one copy with Steam's older client.

- Fixed: with Steam's older client the Big Art menu fix could load twice (0.7.288). (Only when the menu fix is on; off = unchanged.)
- NV GPU Buddy: the same fix.

0.7.289 — Support report: Steam menu fix details.

- New: the support report shows whether the Steam menu fix (Big Art mode) is on and loaded, what Steam received, and the fix's own log.

0.7.288 — Big Art menu fix works with Steam's new client on every NVIDIA setup.

- Fixed: the Steam menu fix (Big Art mode) loads again on every NVIDIA install (SteamOS, CachyOS, Bazzite), not only on ROG Ally / XG Mobile. (Only when the menu fix is on; off = unchanged; AMD / Intel unchanged.)
- NV GPU Buddy: the same menu fix repair.

0.7.287 — Big Art menu fix works with Steam's new client.

- Fixed: the Steam menu fix (Big Art mode) stopped loading after Steam's November client update, so the black bars in menus and notifications came back. (ROG Ally / XG Mobile only; every other machine unchanged.)

0.7.286 — SteamOS: Game Mode fixes follow SteamOS updates.

- Fixed: SteamOS: after a SteamOS update or a switch to Beta / Preview, EGPU Buddy now rebuilds its NVIDIA Game Mode fixes for the new gamescope by itself (it kept an older one). (SteamOS NVIDIA install only; CachyOS, Bazzite and AMD / Intel unchanged.)
- New: SteamOS: the plugin shows a banner while that runs, and a note at Automatic updates.

0.7.285 — Performance Lab works in real games and says why the CPU limits.

- Fixed: Performance Lab recordings stayed empty in real games; recording now starts 90 s after the game launches.
- New: Performance Lab: a CPU limit now says how much FPS it costs and why (the handheld's power limit, a CPU at full speed, or heat / power profile).
- Changed: from 0.7.289 on, downloads use only the EGPU-Buddy name.
- NV GPU Buddy: the Performance Lab changes.

0.7.284 — Driver Lab without AI, Performance Lab diagnosis, undervolt; builds named EGPU Buddy.

- New: Driver Lab carries EGPU Buddy's driver patches to a new NVIDIA release with no AI and no person (exact, merged, or placed by a pre-written rule; anything else is flagged). "Replay the last driver update" proves it; an optional weekly check runs it on every new release and never installs. (NVIDIA installs only.)
- New: Performance Lab says what limits a game: GPU, CPU, USB4 link, power limit, heat, video memory, stutter or a frame cap, with what to try. Kept in the support report.
- New: Advanced Tinkering > Undervolt (core offset + top clock; cleared at restart).
- Changed: the Big Art mode menu fix is now in NVIDIA settings.
- Fixed: the desktop app showed Advanced Tinkering on every page.
- Changed: downloads are named EGPU-Buddy-<version>; the old names stay available, so updates keep working.
- NV GPU Buddy: Performance Lab diagnosis, undervolt, the menu fix in NVIDIA settings and the desktop page fix.

0.7.283 — AMD / Intel eGPU: shutdown diagnostics.

- Changed: AMD / Intel eGPU: the support report now shows what a slow restart or shutdown waits on. (AMD / Intel install only; NVIDIA unchanged.)

0.7.282 — AMD / Intel eGPU: handheld screen stays off after a wake; Driver Lab trial.

- Fixed: AMD / Intel eGPU: the handheld screen lit up again a second after waking while Game Mode was on the TV. (AMD / Intel install only; NVIDIA unchanged.)
- New: Driver Lab: a driver trial of the driver in use with test patches, with automatic return to the normal build (CachyOS NVIDIA installs only).

0.7.281 — Advanced Tinkering: optional per-game experiments.

- New: NVIDIA settings > Advanced Tinkering: "Per game (optional)" gives one game its own experiments on top of the all-games ones. Off by default: everything applies to all games. (NVIDIA installs only; AMD / Intel unchanged.)
- NV GPU Buddy: the same.

0.7.280 — Advanced Tinkering: screens, Performance Lab, Driver Lab check.

- New: NVIDIA settings > Advanced Tinkering (with it switched on): a read-only report of each screen (HDR, VRR range, colour depth); Performance Lab records the next game for 60 s (average FPS, 1% low, frame time, GPU load, clock, power, temperature) to compare runs; Driver Lab checks whether EGPU Buddy's driver patches carry over to a newer NVIDIA release (strict check, optional build), never installs anything. (NVIDIA installs only; AMD / Intel unchanged.)
- NV GPU Buddy: Advanced Tinkering screens, Performance Lab and Driver Lab check.

0.7.279 — NVIDIA settings: Advanced Tinkering (lab).

- New: NVIDIA settings > Advanced Tinkering (lab), off by default: a report of what the card supports, and experiments you switch on yourself: DLSS newest model, DLSS newest files from NVIDIA, Smooth Motion (RTX 40 / 50), Reflex for Vulkan games. Games only; no driver, Proton or game file is changed; your normal NVIDIA settings always win. (NVIDIA installs only; AMD / Intel unchanged.)
- NV GPU Buddy: Advanced Tinkering too.

0.7.278 — AMD / Intel eGPU: restart no longer hangs after a stream or Safe Detach.

- Fixed: AMD / Intel eGPU: a restart could hang on the boot logo after a Steam Link stream or a Safe Detach. The eGPU's CEC adapter is now released before every shutdown, and a restart that still gets stuck finishes by itself within about a minute.

0.7.277 — fix for Game Mode hanging on the boot logo; install another version.

- Fixed: with "Keep the TV off during Steam Link and Moonlight streams" on, Game Mode could hang on the boot logo when the eGPU was connected or attached, and switching to the desktop took minutes.
- New: "Install another version" in the update section (Game Mode and desktop): go back to an earlier build. Releases from this one on are listed, up to the last 5.
- NV GPU Buddy: both.

0.7.276 — 0.7.275 wake change taken back; support report never comes back empty.

- Changed: AMD / Intel eGPU: the 0.7.275 change to the handheld screen after a wake is taken back (reported start-up problems).
- Fixed: "Save EGPU Buddy report" could say "saved" with no file. It now always saves one; if the full report fails, a basic one with the start-up logs.
- NV GPU Buddy: the support report fix.

0.7.275 — handheld screen stays off after a wake (AMD / Intel eGPU).

- Fixed: AMD / Intel eGPU: the handheld screen (LCD backlight) came back on after waking from sleep while Game Mode was on the TV. Its output is now switched off again, not only dimmed.

0.7.274 — keep the TV off during Steam Link and Moonlight streams.

- New: "Keep the TV off during Steam Link and Moonlight streams" under TV remote (CEC) > CEC advanced: a Home press sent from the phone no longer turns the TV on. Off by default.
- Changed: the TV wake options are folded under "CEC advanced".
- NV GPU Buddy: the same TV options.

0.7.273 — TV off at power-off; handheld screen stays off after a wake.

- New: "Turn the TV off at power-off" in the TV options (not on a restart). Off by default.
- Fixed: AMD / Intel eGPU: the handheld screen lit up again after waking from sleep while Game Mode was on the TV.
- NV GPU Buddy: "Turn the TV off at power-off".

0.7.272 — Safe Detach tells you when to unplug; TV wake toggle.

- New: Safe Detach shows "Safe to unplug the eGPU." as a Game Mode pop-up or a desktop notification (and a failure too), no need to open the app.
- New: "Don't turn the TV on when the device wakes" under TV remote (CEC): stops the TV coming on when a phone starts Remote Play or another stream. Off by default.
- NV GPU Buddy: the TV wake toggle.

0.7.271 — AMD / Intel eGPU: no more stuck restart after a Safe Detach.

- Fixed: AMD / Intel eGPU: a restart or power-off after a Safe Detach could hang at the logo. It now finishes by itself within about a minute (a power-off may briefly show the logo again, then switches off).
- Support report: shows whether a kernel crash log can be kept on this device.

0.7.270 — the 0.7.269 TV fix only on AMD / Intel eGPU installs.

- Changed: the CEC service restart from 0.7.269 now runs only on AMD / Intel eGPU installs; NVIDIA installs are as before.

0.7.269 — TV off at Safe Detach works every time.

**TV over CEC** (only when the TV extras are switched on)
- Fixed: AMD / Intel eGPU: "Turn the TV off at Safe Detach" only worked at the first detach after a restart (SteamOS CEC service).

0.7.268 — TV over CEC on every system; touchpad picture with XR glasses; Game Mode exits cleanly; cable pull fixes.

**TV over CEC** (only when the TV extras are switched on)
- New: CEC works without SteamOS's CEC service (CachyOS, Bazzite): TV on, off, our input, volume.
- New: Valve's CEC service is bundled where missing; with "TV remote (CEC)" on, the TV remote drives Game Mode.
- New: the app names your TV's own CEC setting (SIMPLINK, Anynet+, BRAVIA Sync...) and where to turn it on.
- New: a paired LG TV is used first for volume, mute and off; CEC after it.
- Fixed: switching the TV to our input over Valve's CEC service never worked.
- Fixed: the CEC options were missing from the desktop app.
- Fixed: CEC is kept idle and released before Safe Detach and at a cable pull (the AMD crash).
- Fixed: AMD: "Turn the TV off at Safe Detach" turned the TV off and it woke again.
- NV GPU Buddy: the TV over CEC changes above (CEC without SteamOS's service, your TV's setting named, LG first, CEC options in the desktop app).

**Touchpad options** (only when switched on)
- New: "Keep the screen on for touch" with XR glasses, in Game Mode and on the desktop, with or without an eGPU.
- Fixed: the touchpad picture was too dark to see, or stayed black after the screen had been lent out.
- Fixed: windows and the pointer no longer end up hidden under the touchpad picture.

**Game Mode and screens**
- Fixed: Game Mode crashed or hung on exit (CachyOS NVIDIA).
- Fixed: the sound now follows XR glasses being plugged in and out.
- Fixed: unplugging picked XR glasses on the desktop leaves the handheld screen as the desktop.
- Fixed: a picked screen is kept when NVIDIA renames its connector after a replug.

**Cable pull** (NVIDIA eGPU)
- Fixed: the desktop stayed black after a cable pull.
- Fixed: Game Mode stayed on the unplugged eGPU when the sound system held its HDMI audio.

**Install**
- Fixed: a false "patched driver not installed" warning.

0.7.267 — gamescope survives system updates; touchpad keeps its screen on; XR glasses desktop fixes.

**CachyOS, NVIDIA eGPU**
- New: a system update to gamescope no longer drops EGPU Buddy's changes. They are built into the new version automatically.
- Fixed: a CEC driver rebuild could be reported as failed when it had worked.

**Touchpad options** (only when switched on)
- New: double tap to drag uses the system's own tapping; slower taps count.
- Fixed: with "Keep the screen on for touch", the picture flashed and went dark at Game Mode start.
- Fixed: the touchscreen stayed a touchpad after Game Mode fell back to the handheld screen.
- Fixed: Game Mode start could crash the touchpad.

**XR glasses / screens**
- Fixed: the desktop on glasses crashed KWin on some setups.
- Fixed: waking with the desktop on a handheld screen lost screens and focus.
- Fixed: the desktop app window was taller than 1080p glasses.

0.7.266 — AMD: the desktop stays on the TV; TV off at Safe Detach fixed.

**AMD / Intel eGPU** (AMD / Intel install only; NVIDIA unchanged)
- Fixed: Game Mode on the TV, then Desktop: the desktop came up on the handheld and the TV stayed on, black. It now starts on the eGPU's screen.

**TV extras** (only when "Turn the TV off at Safe Detach" is on)
- Fixed: the TV was only told to switch off when "TV remote (CEC)" was on too.

**Touchpad options** (only when switched on)
- Fixed: after an update the touchpad kept running the old version until a restart.

0.7.265 — XR glasses on the desktop with the ROG Ally / XG Mobile; touchpad picture without an eGPU.

**ROG Ally / XG Mobile** (glasses on the Ally's USB-C picked as the screen; every other machine unchanged)
- Fixed: the desktop ran on the Ally's own GPU with the glasses. It now runs on the eGPU as in Game Mode, the glasses alone show it at their best mode. Log out and back in after picking the glasses.

**Handheld screen as touchpad** (only when "Keep the screen on for touch" is on)
- The picture now also works on the desktop without an eGPU (e.g. XR glasses on the handheld): the desktop lends the handheld screen, it never becomes part of the desktop. Never while SteamVR runs.

0.7.264 — Keep the screen on for touch: also on the desktop.

**Handheld screen as touchpad** (only when the option is on)
- "Keep the screen on for touch" now works on the desktop too (with an eGPU), and is in the desktop app. On the desktop the picture also lists the desktop gestures. The handheld screen never becomes part of the desktop.
- Fixed: the picture flashed on for 2 s when switching to the desktop.

**Legion Go 2** (shown only with a Legion Go 2 controller)
- The controller touchpad option is in the desktop app too.

0.7.263 — Touchpad: feels like the desktop in Game Mode; keep the screen on for touch; Legion Go 2 controller touchpad.

**Handheld screen as touchpad** (only when the option is on)
- Game Mode: the pointer now moves like on the desktop (same speed curve and scrolling), small movements register. Fixed: tap to click in Game Mode.
- New, off by default, Game Mode only: "Keep the screen on for touch", for touchscreens that stop working while their screen is off. The handheld screen shows a dark touchpad picture at the lowest brightness; nothing is redrawn after that. On LCD screens the backlight glows a little.

**Legion Go 2** (shown only with a Legion Go 2 controller; every other machine unchanged)
- New, off by default: "Legion Go 2 controller touchpad in Game Mode". The right controller touchpad moves the pointer in Game Mode, with tap to click. The desktop is unchanged.

Nothing about touches is recorded or logged.

0.7.262 — Keep awake stays on.

**Keep awake** (every setup)
- Without an eGPU it used to switch itself off, so the machine slept after the eGPU came back. Now it pauses and comes back on with the eGPU. Fixed.

0.7.261 — Handheld screen as touchpad: support report shows whether it works on your handheld.

**Handheld screen as touchpad** (only when the option is on; nothing else changed)
- The support report now shows whether the touchpad is on, which touchscreen it uses, whether the handheld screen is off, and yes/no "a touch reached the touchscreen". It keeps only that yes/no: never where, when or how often you touched.

0.7.260 — AMD: plugging back in right after Safe Detach works.

**AMD / Intel eGPU, Thunderbolt 3 docks** (AMD / Intel install only; NVIDIA unchanged)
- Plugging the eGPU back in within 2 minutes of a desktop Safe Detach attached nothing until it was unplugged again. Fixed.

0.7.259 — Desktop app uses the space on bigger screens.

**Desktop app** (every setup)
- Opens sized to the screen (up to 1600 x 1100) instead of a fixed small window.
- Extras and setup: the cards stack in columns without empty holes, three columns on a wide window.
- NVIDIA settings: two settings per row on a wide window. On a big screen every page fits without scrolling.

0.7.258 — Handheld screen as touchpad (new, opt-in).

**Handheld screen as touchpad** (Extras, off by default; plugin and desktop app; every setup)
- While the handheld screen is off because another screen is in use (XR glasses, a monitor or a TV, with or without an eGPU), the whole touchscreen works as a touchpad: pointer, tap to click (two fingers: right click), two-finger scroll, pinch.
- Drag with three fingers, or turn that off for double tap to drag (tap, touch again and hold; lifting keeps hold, the next tap lets go).
- Settings: pointer speed, invert scroll direction, three-finger drag on/off.
- Desktop only: four fingers up or down show the window previews, a long swipe left or right switches desktop, five fingers spread out show the desktop and pinched in bring the windows back.
- A held button can never stay stuck: it lets go if the fingers stop, and whenever the touchpad stops for any reason.
- Privacy: nothing about touches is recorded. Nothing goes to a log, a file or the network.

0.7.257 — XR glasses show their own picture.

**XR glasses** (plugin and desktop app)
- The screen picker shows each glasses model's own picture (XREAL, VITURE), in Game Mode and on the desktop; it showed the same generic glasses for every brand.

0.7.256 — XR glasses on the desktop work as in Game Mode.

**XR glasses** (SteamOS and CachyOS with an NVIDIA eGPU; other setups unchanged)
- Picking the glasses in the desktop app keeps the desktop on the eGPU and shows it on the glasses alone, as in Game Mode; the monitor no longer keeps a frozen picture. Picking a monitor or TV again goes back to the normal desktop.
- Glasses and other USB-C screens on the handheld get their highest resolution and refresh rate, in Game Mode and on the desktop.
- The desktop app recognises XR glasses and shows them with the same picture as the plugin.

0.7.255 — TV over CEC wakes the TV and picks the right input; NVIDIA CEC (opt-in); TV controls layout.

**TV extras** (Extras, all off by default; plugin and desktop app)
- When Game Mode or the desktop moves to a TV on HDMI-CEC, the TV is turned on (only if it is off) and switched to the eGPU's input. New "Switch TV to the eGPU" button.
- NVIDIA CEC (DisplayPort adapter): HDMI-CEC from an NVIDIA card through a CEC-capable DisplayPort-to-HDMI adapter, with EGPU Buddy's patched driver. New driver builds include it; turning it on offers to rebuild an older driver once.
- TV controls in the plugin: one full-width button per row (they overlapped).

**Fix**
- After an update from the plugin, the desktop app restarts on the new version; it kept the old one until a reboot. (SteamOS and CachyOS with an NVIDIA eGPU; other setups unchanged)

0.7.254 — TV controls and TV off at Safe Detach; AMD eGPU desktop Safe Detach fixed.

**TV extras** (Extras, all off by default; plugin and desktop app)
- TV controls: volume, mute, TV on and TV off for a paired LG TV, or over HDMI-CEC with "TV remote (CEC)" (SteamOS's CEC service; an AMD card's HDMI or CEC-capable adapter, or a USB-CEC adapter). Based on cec-mote by xXJSONDeruloXx.
- Turn the TV off at Safe Detach (CEC or a paired LG TV).
- The desktop app now has all TV settings on every setup.

**AMD / Intel eGPU** (AMD / Intel install only; NVIDIA unchanged)
- Safe Detach from the desktop app and the Safely Eject shortcut works; it asked for a password, or said "NVIDIA eGPU display card is unavailable".

0.7.253 — AMD eGPU: Game Mode starts again with a picked TV; desktop screen switch no longer leaves the monitor black.

**AMD / Intel eGPU** (AMD / Intel install only; NVIDIA unchanged)
- Game Mode starts when the screen picked in "Show Game Mode on" is the eGPU's only screen; it restarted endlessly (TV stuck on the boot logo).

**Desktop app** (SteamOS and CachyOS with an NVIDIA eGPU; other setups unchanged)
- Switching the desktop to another screen turns the new screen on first, then the others off; switching from the TV to the monitor could leave the monitor black until its cable was replugged.

0.7.252 — Big Art mode menu fix: no more error flood; AMD eGPU: Game Mode on the handheld screen.

**Steam menu fix (Big Art mode)** (NVIDIA, only when the fix is turned on; off = unchanged)
- No more stream of X errors in Steam's log while menus animate (about 50 per second). Found and patched by bbauti (issue #8).

**AMD / Intel eGPU** (AMD / Intel install only; NVIDIA unchanged)
- "Show Game Mode on the handheld screen" works: Game Mode stays on the handheld screen and games run on the eGPU; it restarted on the TV.

0.7.251 — AMD eGPU Safe Detach on Thunderbolt 3 docks: TV-remote (CEC) fix now finds the link.

**AMD / Intel eGPU** (Intel Titan Ridge dock, AMD / Intel install only; NVIDIA unchanged)
- Safe Detach now finds the eGPU's TV-remote (CEC) link where Linux lists it and switches it off before letting go of the card; 0.7.249 and 0.7.250 looked in the wrong place, so the crash remained.

0.7.250 — AMD eGPU Safe Detach on Thunderbolt 3 docks: TV-remote (CEC) fix now applies.

**AMD / Intel eGPU** (Intel Titan Ridge dock, AMD / Intel install only; NVIDIA unchanged)
- Safe Detach now finds the eGPU's TV-remote (CEC) link and switches it off before letting go of the card; 0.7.249 missed it, so the crash remained.

0.7.249 — AMD eGPU Safe Detach on Thunderbolt 3 docks: no more crash with a TV remote (CEC) in use.

**AMD / Intel eGPU** (Intel Titan Ridge dock, AMD / Intel install only; NVIDIA unchanged)
- Safe Detach switches off the eGPU's TV-remote (CEC) link before letting go of the card; with a CEC plugin or service running, the driver crashed and the machine rebooted or froze.

0.7.248 — AMD eGPU Safe Detach on Thunderbolt 3 docks: TV goes dark first, no reboot.

**AMD / Intel eGPU** (Intel Titan Ridge dock, AMD / Intel install only; NVIDIA unchanged)
- Safe Detach switches the eGPU's screens off before letting go of the card; the TV kept showing the picture.
- If the AMD driver still crashes while letting go, the machine no longer reboots: Safe Detach says to restart, and the support report keeps the full crash message.

0.7.247 — AMD eGPU: handheld screen fully off on the TV; Safe Detach on Thunderbolt 3 docks reworked.

**AMD / Intel eGPU** (AMD / Intel install only; NVIDIA unchanged)
- The handheld screen now switches fully off while Game Mode is on the external screen; it stayed lit.
- Safe Detach on Intel Titan Ridge (Thunderbolt 3) docks: nothing reads the card during the removal, the new session settles first, the drivers come off one step at a time, and the kernel's messages of the removal go into the support report.

**Fix**
- Updates no longer crash programs that have the NVIDIA settings loader open. (SteamOS and CachyOS with an NVIDIA eGPU; other setups unchanged)

0.7.246 — Desktop app recovers by itself after an update; XG Mobile screen picker.

**Desktop app**
- After an update the app restarts by itself and its backend comes back, wherever the app was opened; it said "backend not answering" until reopened. (SteamOS and CachyOS with an NVIDIA eGPU; other setups unchanged)
- New look: Repair install in Extras and setup.
- ROG Ally / XG Mobile, new look: "Show Game Mode on" picks the screen Game Mode starts on; the desktop keeps its screens. (ROG Ally / XG Mobile only; every other machine unchanged)

0.7.245 — Desktop app: Check for updates; NV GPU Buddy gets TV control in the new look.

**Desktop app** (new look only; the classic look is unchanged)
- Check for updates asks GitHub at once, also when the update window opens (it used to wait up to 20 minutes).
- NV GPU Buddy: TV control, best resolution, Steam menu fix and automatic updates in Extras and setup, as in its Game Mode plugin.
- NV GPU Buddy: no USB4 link or eGPU wording for a built-in card.

0.7.244 — Desktop app: new look; only the screen you pick shows a picture.

**Desktop app** (new look by default on SteamOS and CachyOS with an NVIDIA eGPU; Bazzite, ROG Ally / XG Mobile, AMD / Intel and NV GPU Buddy keep the classic look until it is picked)
- New look with three tabs: Overview, NVIDIA settings, Extras and setup. The classic look is one click away.
- Version and update button always at the top; the power limit is visible without scrolling.
- Extras and setup: best resolution, Steam menu fix, wake screens, automatic updates, USB4 link check, TV control and pairing (the same settings as the Game Mode plugin).
- The fan is shown only when the GPU reports its speed.
- Picking a screen on the same GPU no longer logs out; the app keeps working when the tray icon quits.

**Screens** (SteamOS and CachyOS with an NVIDIA eGPU; every other setup unchanged)
- The screen you pick is the only one showing a picture, also after logging in.
- A TV that is still powering up is no longer switched off and on, which left it black.
- A TV switched back on keeps its main-screen place and scale.

0.7.243 — Bazzite: Steam stays signed in when the eGPU drops at boot.

**Bazzite** (Bazzite only; SteamOS and CachyOS unchanged)
- When the eGPU dropped off during boot, the recovery started a second Steam and stopped the starting Game Mode; after 5 failed starts Bazzite reset Steam, which signed you out. Fixed.
- Secure Boot switched on after installing: the plugin now says so, instead of the eGPU silently not working.

0.7.242 — Bazzite: Steam no longer signed out after failed Game Mode starts.

**Bazzite** (Bazzite only; SteamOS and CachyOS unchanged)
- After 5 failed Game Mode starts in a row Bazzite resets Steam, which signs you out. Game Mode now falls back to Bazzite's own gamescope, then to the handheld screen, before that point.
- The NVIDIA picture fix is rebuilt when Bazzite moves to a new Fedora version (Bazzite 45).
- Failed Game Mode starts show in the support report.

0.7.241 — Bazzite 45: the NVIDIA driver builds again.

**Bazzite** (Bazzite only; SteamOS and CachyOS unchanged)
- Fresh installs and updates to Bazzite 45 failed to build the NVIDIA driver (no picture on the eGPU). Fixed; the driver is also prepared before the restart into a Bazzite update again.

**Support report**
- Shows what the OS-update check saw and did on Bazzite, SteamOS and CachyOS, and whether its notices were shown.

0.7.240 — SteamOS: Game Mode follows the screen you pick; new app icons.

**SteamOS** (SteamOS only; Bazzite and CachyOS unchanged)
- Picking a screen in Game Mode now moves Game Mode to it. SteamOS's own Game Mode start ignored the choice and stayed on the first screen it found.

**ROG Ally / XG Mobile** (every other machine unchanged)
- The support report also shows the CPU's power limits and speed.

**Desktop app**
- New EGPU Buddy icon, also in the window's title bar instead of the Qt logo.
- NV GPU Buddy: its own NV GPU Buddy icon.

0.7.239 — ROG Ally X with a USB4 eGPU box; settings save on every pick; desktop app icon.

**ROG Ally / XG Mobile only** (every other machine unchanged)
- A USB4 box that isn't an XG Mobile (such as the AORUS RTX 5060 Ti AI BOX) keeps its link at its own speed instead of being forced to the XG Mobile's slower one, which caused GPU errors and a crash at Desktop Safe Detach. The XG Mobile is unchanged.
- Desktop Safe Detach writes its log to disk line by line, so a crash no longer erases the last steps.

**NVIDIA settings and Adrenaline Settings**
- Every pick saves at once, in Game Mode and in the desktop app. A pick waiting for Apply was lost when the menu closed. Apply stays only for the one-time Game Mode restart.
- NV GPU Buddy: the same change.

**Desktop app**
- The taskbar shows EGPU Buddy's icon and name.

0.7.238 — Keep awake fixed.

**Keep awake**
- No longer leaves Game Mode stuck on a spinner after an hour idle: Steam's own sleep timers are set to Never while it is on, and put back when it is off.
- The Sleep button works with it on.
- Only with an eGPU plugged in; switches itself off a few minutes after the eGPU is gone.
- NV GPU Buddy: the same fix (the built-in NVIDIA card counts as plugged in).

0.7.237 — AMD eGPUs: Safe Detach on Thunderbolt 3 (Titan Ridge) docks.

**Safe Detach** (AMD / Intel install only; NVIDIA unchanged)
- On Intel Titan Ridge docks (such as Trebleet), the whole dock is taken off the bus instead of the graphics card alone; removing only the card restarted the machine. Every other dock is unchanged.

0.7.236 — AMD eGPUs: Adrenaline Settings (experimental).

**Adrenaline Settings** (AMD / Intel install only; NVIDIA unchanged)
- New page with the Windows Adrenalin settings Linux can do, for games on the AMD eGPU: Radeon Anti-Lag (and Anti-Lag 2), FSR 4 upgrade (FSR 4.1.2 and 4.1.2 Lite), Fluid Motion Frames (experimental, open-source afmf-linux), vertical refresh, anisotropic filtering, shader cache, OpenGL threading, power limit and card status.
- While a game runs, each setting shows whether that game has it.
- Everything is off until you change it. Frame limit, tearing, VRR, HDR and scaling stay in Steam's own Performance menu.

0.7.235 — Support report: kernel crash logs.

**Support report** (every machine)
- After a crash that restarted the machine, the report includes the kernel's crash log when the system kept one.

**Safe Detach** (AMD / Intel install only; NVIDIA unchanged)
- Each step of releasing the eGPU is logged, to find where an AMD detach restarts the machine.

0.7.234 — AMD / Intel eGPUs: Safe Detach no longer stops at "Releasing the eGPU".

**Safe Detach** (AMD / Intel install only; NVIDIA unchanged)
- The eGPU's HDMI/DP sound is let go before the eGPU is removed; the detach could wait for it forever.
- A detach already stuck there finishes by itself when this update installs.

0.7.233 — A bigger handheld picture that names your handheld.

**Game Mode plugin** (eGPU installs)
- The "Show Game Mode on the handheld screen" button shows a bigger outline of your handheld with its name under it (e.g. Lenovo Legion Go S), and smaller text on one line.

0.7.232 — AMD / Intel eGPUs: Safe Detach in Game Mode works again.

**Safe Detach** (AMD / Intel install only; NVIDIA unchanged)
- Game Mode on the handheld screen no longer grabs the eGPU again, which stopped the detach with "A program is still using the eGPU".
- If something still holds the eGPU, the message names it.

0.7.231 — NVIDIA settings show what the running game really got; NVIDIA settings on the front page.

**NV GPU Buddy:** both app variants get this release (NVIDIA settings work)

**NVIDIA settings** (every NVIDIA machine; AMD / Intel installs unchanged)
- While a game runs, each setting shows Active or Inactive for that game, with the reason when it is not active.
- The Game Mode plugin has an NVIDIA settings button on its front page.

0.7.230 — NV GPU Buddy: a new experimental mode for desktop PCs and laptops with an NVIDIA card; full NVIDIA settings dropdowns.

**NV GPU Buddy:** new experimental mode for machines with a built-in NVIDIA card (desktop PCs, laptops); never on a handheld
- NVIDIA settings, power and clocks, the Big Art menu fix, screens, Keep awake, report and updates, with no eGPU parts.
- Offered at install only on a desktop PC or laptop with NVIDIA (or a desktop getting one), with two confirmations.
- Not tested on desktop PCs or laptops yet: testers wanted (README).

**NVIDIA settings** (every NVIDIA machine)
- The dropdowns sit under their labels at full width, so every choice reads in full.

**eGPU installs:** unchanged.

0.7.229 — Screen picker shows your handheld, TV and ultrawide; new Keep awake switch.

**Screen picker** (every machine)
- The handheld screen shows your own handheld's outline (28 handhelds known; others keep the plain outline).
- Monitors and TVs are drawn by shape: TV, 21:9 ultrawide, 32:9 super ultrawide, or a normal monitor.

**Keep awake** (every machine, off by default: Setup > Sleep)
- On: the machine never sleeps by itself, and Steam's Sleep button does nothing until you switch it off.

0.7.228 — NVIDIA settings fixes for every NVIDIA eGPU.

**NVIDIA settings** (NVIDIA eGPU, every machine; AMD / Intel installs unchanged)
- "Prefer maximum performance" works again on drivers 615 and newer (they no longer report the base clock).
- The NVIDIA page shows what Apply did, and says when a running game keeps its settings until restarted.
- Variable refresh switches back after 15 s as promised (it could take over a minute).
- A wrong error message for an unknown live setting is fixed.

0.7.227 — NVIDIA settings page keeps your choice on the ROG Ally.

**NVIDIA settings** (ROG Ally / XG Mobile only; every other machine unchanged)
- A value picked in a dropdown was lost before Apply (the menu reloads there when a dropdown opens), so nothing seemed to change. The pick is now kept, Apply says what happened, and a running game is told it keeps its settings until restarted.

0.7.226 — Support report: NVIDIA settings from saved choice to running game (ROG Ally / XG Mobile).

**Support report** (ROG Ally / XG Mobile only; every other machine unchanged)
- A new section shows the saved NVIDIA settings, whether Steam carries the settings loader (and any other tool's Steam start-up file), Steam's live Game Mode values, and what a running game actually received. Make the report while the game you are testing runs.

0.7.225 — eGPU sound comes back on the screen; no Steam sign-out after quick Game Mode restarts.

**Sound** (NVIDIA eGPU)
- The eGPU's sound card could stay on the "Pro Audio" profile, which hides which screen is plugged in: sound then stayed off the monitor or TV. Game Mode now puts the card back on its normal profile (re-probing it once if needed), and attaching on the desktop no longer falls back to "Pro Audio".

**Steam sign-in** (SteamOS and CachyOS; Bazzite already had this)
- Three Game Mode restarts within a minute each (attach, Safe Detach, screen switch) could trigger the system's Steam "repair", which signed Steam out. EGPU Buddy's own restarts no longer count towards it.

0.7.224 — Big Art mode: menu fix for NVIDIA eGPUs (opt-in).

**Steam menu fix for Big Art mode** (NVIDIA eGPU only, off by default; AMD / Intel eGPUs and the handheld's own GPU unchanged)
- On an NVIDIA eGPU Steam's own interface compositor could not start, so in Big Art mode the main menu slid in over a black bar. The fix supplies what it is missing, on the NVIDIA GPU; no Steam file is changed.
- The plugin asks once per Game Mode start while Big Art mode is on (also after a new attach), and offers a Game Mode restart when the fix is on but Steam started without it (after an update). Setup > Steam menu switches it on or off.
- SteamOS, CachyOS and Bazzite; Steam and Steam-runtime updates are followed at every Game Mode start.

0.7.223 — NVIDIA settings now reach Steam next to Ally Companion; menu logging (ROG Ally / XG Mobile only).

**NVIDIA settings** (ROG Ally / XG Mobile only; every other machine unchanged)
- With the Ally Companion plugin installed, NVIDIA settings never applied: its Steam start-up file sets its own preload library and replaced ours, so every Apply asked for a Game Mode restart and nothing changed. EGPU Buddy now adds its loader next to Ally Companion's, so both load. After updating, restart Game Mode once (or reboot).

**Support report** (ROG Ally / XG Mobile only)
- The plugin logs its menu events (page shown, left, panel opened or closed, each setting change) so the next report shows why the menu jumps back.
- The kernel's warning headers and the GPU's named clock-limit reasons and power state are included.

0.7.222 — Plugin: settings no longer jump back to the top (ROG Ally / XG Mobile).

**Plugin** (ROG Ally / XG Mobile only; every other machine unchanged)
- Changing a setting (XG Mobile fan, lights, power target, clock offsets, power and clock limits, NVIDIA settings) jumped the menu back to the top, so you had to find your way back after every change. The control you pressed now stays selected, and the plugin stays on the page you were on.
- Pressing again while a change is still being applied is ignored instead of greying the menu out.

0.7.221 — Beta driver: NVIDIA 620.70.06.

**Driver** (NVIDIA install on SteamOS, CachyOS and Arch only; Bazzite, AMD / Intel and the main driver 615 unchanged)
- New beta driver 620.70.06 (released by NVIDIA this week), with all nine EGPU Buddy eGPU patches ported to it. It replaces 615 as the beta; 615 stays the main driver.
- Setup & updates > NVIDIA driver: on 615, "Try beta driver 620". Safe Detach, build (10-20 minutes), attach, health check; if the eGPU does not come up, or the machine resets or hangs, 615 comes back by itself.
- On 620: "Return to the main driver 615". On 615: "Return to the previous driver 610", as before.
- Checked here: every patch applies exactly to NVIDIA's 620 source, and all five modules compile and link for SteamOS (6.18 and 7.2 kernels) and CachyOS (7.3). Not yet run on hardware.
- Uninstall also removes the 620 build files.

0.7.220 — NVIDIA driver 615 is now the main driver.

**Driver** (NVIDIA install on SteamOS, CachyOS and Arch; Bazzite already builds 615; AMD / Intel unchanged)
- 615.78.08 replaces 610.57.04 as EGPU Buddy's main driver: most testers ran it without problems.
- Machines on 610 are asked once, in Game Mode with the eGPU on and no game running: "Switch now" or "Later" (asked again at the next Game Mode start). It never asks during a game.
- The switch is the same safe one as the old beta button: Safe Detach, build (10-20 minutes), attach, health check. If the eGPU does not come up, 610 comes back by itself, also after a reset or hang.
- Any outcome ends the asking. Setup & updates > NVIDIA driver keeps both buttons: switch to 615, return to 610.
- New installs get 610 first and are offered the switch the same way, so every machine keeps a working driver to return to.
- Uninstall removes the new markers.

0.7.219 — NVIDIA settings (experimental): the Windows control panel's global settings, for games on the NVIDIA eGPU.

**New: NVIDIA settings** (NVIDIA eGPU only: desktop app tab "NVIDIA settings", plugin Setup > NVIDIA settings; AMD / Intel unchanged)
- Experimental. Every setting starts on "no change", so nothing changes until you pick something.
- Low latency mode, power management mode, vertical sync, max frame rate, anisotropic filtering, image sharpening, shader cache size (Driver default / 1 / 5 / 10 GB / Unlimited) and threaded optimization.
- When they apply: power management at once; the others the next time a game starts (a running game keeps its settings until it is started again). The first time only, Steam (desktop) or Game Mode restarts once.
- Only games that render on the NVIDIA eGPU get them, including non-Steam games added to Steam; games on the handheld's own GPU never do. A game's own launch options and its own dxvk.conf always win; EGPU_NVT_OFF=1 as a launch option keeps one game out. "Turn off completely" removes it from games.
- Ultra low latency needs a recent Proton: the page offers to install the latest GE-Proton (checksum checked), then you pick it in Steam.
- Prefer maximum performance holds the GPU clock up only while a game runs; not with a GPU clock limit or on an ASUS XG Mobile.

**New: System settings (live)** (plugin, Game Mode)
- Frame limit, allow tearing, variable refresh rate and upscaling sharpness: Steam's own Game Mode settings, changed instantly, also during a game. Turning variable refresh rate on asks to keep it and switches back by itself after 15 s without an answer (also if the screen goes black).

**Fixed**
- Uninstall also removes the NVIDIA settings files and releases a clock hold.

0.7.218 — AMD / Intel install: no NVIDIA driver build at boot.

**Boot** (AMD / Intel install only; NVIDIA unchanged)
- The boot self-repair tried to rebuild the NVIDIA driver on AMD / Intel installs too (CachyOS and other Arch-based systems). It ran before the network was up, so it only failed ("Could not resolve host" for every package mirror in the report), but with the network up it would have installed NVIDIA build tools for nothing. It now runs on the NVIDIA install only.

0.7.217 — The desktop follows the screen you picked, and the desktop app can pick it too.

**Desktop** (NVIDIA eGPU on SteamOS and CachyOS; Bazzite, ROG Ally / XG Mobile and AMD / Intel unchanged)
- Switching from Game Mode to the desktop now keeps the screen picked in the plugin. With the handheld's screen picked (or a screen on its USB-C port), the desktop runs on the handheld's GPU alone and games still render on the eGPU; before, the desktop always went to the eGPU's monitor.
- Plugging the eGPU in on the desktop respects the pick too.

**Desktop app** (same scope)
- New Screen row: the handheld's screen, USB-C screens and the eGPU's monitors, the same choice as the plugin's. Moving between the handheld's GPU and the eGPU restarts the desktop on that GPU alone (it asks first); moving between two eGPU monitors just changes the main screen.

0.7.216 — RX 9070 / 9070 XT: the AMD power tuning is never applied.

**Power** (AMD / Intel install, RX 9070 / 9070 XT / 9070 GRE only; every other card and NVIDIA unchanged)
- The AMD power tuning (power level held, PCIe link held, 3D full-screen profile) was meant to stay off on these cards since 0.7.199, but the check it used was not reliable on them and it was still switched on at some attaches. It is now never applied to these cards, by their PCI id, and a card it was already applied to is handed back to its own power management.

0.7.215 — Support report: which AMD card model it is.

**Support report** (AMD / Intel install only; NVIDIA unchanged)
- Shows the card's board maker id and VBIOS version, and its lowest allowed power limit. Linux names the RX 9070 XT, 9070 and 9070 GRE alike; these tell them apart.

0.7.214 — RX 9070 / 9070 XT: no launch options needed.

**Game Mode** (AMD / Intel install, RX 9070 / 9070 XT only; every other card and NVIDIA unchanged)
- Games start exactly as with the launch option `VKD3D_CONFIG= DXVK_CONFIG= %command%`, so no game needs it any more. A value set by the user is kept.

0.7.213 — Support report: is the AMD eGPU using the power it may use?

**Support report** (AMD / Intel install only; NVIDIA unchanged)
- The flight recorder logs the card's power limit and its top core clock next to its power and clock readings.
- The report shows the card's power limit (default and highest allowed), its clock and PCIe levels, and a summary of the gaming samples: the most power and the highest clock the card reached while it was 90 %+ busy, against its limits.

0.7.212 — RX 9070 / 9070 XT: kernel parameters back.

**Boot settings** (AMD / Intel install with an RX 9070 / 9070 XT; every other card, machine and NVIDIA unchanged)
- 0.7.211 removed EGPU Buddy's kernel parameters on this card; the crashes stayed the same, so they are back. The next Game Mode start writes them again (backup kept); restart once afterwards.
- The crashes in games on an RX 9070 / 9070 XT over USB4 match an open AMD driver problem with this GPU generation over Thunderbolt / USB4, reported with other docks and computers too. The card's full 16 GB memory window (0.7.210) stays.

0.7.211 — RX 9070 / 9070 XT: the system's own kernel parameters.

**Boot settings** (AMD / Intel install with an RX 9070 / 9070 XT, CachyOS Limine; every other card, machine and NVIDIA unchanged)
- The kernel parameters EGPU Buddy adds were tuned for NVIDIA cards. On an RX 9070 / 9070 XT they are now taken out again, so the system uses its own parameters (as under all-ways-eGPU, where the same setup is stable). The first Game Mode start after the update removes them (backup kept; if the boot entries cannot be rebuilt cleanly, the old settings are put back). Restart once afterwards.

0.7.210 — RX 9070 / 9070 XT memory window fix now actually runs.

**Game Mode** (AMD / Intel install, RX 9070 / 9070 XT only; every other card and NVIDIA unchanged)
- The full memory window fix from 0.7.207 never ran: it counted each empty dock port's own hot-plug service as a device behind the port, so every port looked in use and the card stayed at 256 MB. It now looks only at real devices. The Game Mode log shows the card's window size after the start.

0.7.209 — Desktop: the one-screen monitor blink fix on every machine.

**Desktop** (every machine, owner's request; was ROG Ally / XG Mobile only in 0.7.208)
- With one external screen, the screen watcher no longer reads the monitor over its cable every 5 s; it reads it only when a screen is plugged in, swapped or removed. This stops the monitor going black for a moment every few seconds after KDE turns the screen off and on. Waking a newly plugged-in screen and switching it to the eGPU still works. Two or more screens: unchanged.

0.7.208 — Desktop: no monitor blink after a screen-off on the ROG Ally / XG Mobile.

**Desktop** (ROG Ally / XG Mobile only; every other machine unchanged)
- After KDE turned the screen off and on, a DisplayPort monitor on the XG Mobile went black for a moment every few seconds: the screen watcher read the monitor's EDID over its cable every 5 s. With one external screen it now reads the connection state the kernel already has and only talks to the monitor when a screen is plugged in or removed. Two or more screens: unchanged. (GitHub issue #6, thanks akamel001.)

0.7.207 — RX 9070 / 9070 XT behind a USB4 dock: the card's full memory window.

**Game Mode** (AMD / Intel install, RX 9070 / 9070 XT only; every other card and NVIDIA unchanged)
- The card was left with a 256 MB memory window instead of 16 GB: the dock's empty USB4 ports reserved all the free address space, so the driver's resize failed. At the Game Mode start, while nothing has the card open, the empty dock ports are freed, the driver reloads the card with its full window, and the ports come back. Done once per boot; never tried again on a machine where the reload failed.

0.7.206 — Support report: the part of the AMD crash dump that matters.

**Support report** (AMD / Intel install only)
- The AMD GPU's crash dump is shown by its header and the lines about the work that hung (which engine, its position, the process, faults), instead of its first 150 lines, which were only the card's hardware inventory.

0.7.205 — Support report: the AMD GPU's own crash dump, and any other eGPU tool still installed.

**Support report**
- AMD / Intel install only: when the AMD eGPU resets, the driver's own crash dump (which part of the GPU hung and what it was doing) is kept and shown in the report. It used to be lost at the next boot, so reports only showed "ring timeout".
- Every install: a section lists anything left of all-ways-eGPU or egpu-switcher, which change the same things as EGPU Buddy (read-only).

0.7.204 — AMD eGPUs: RX 9070 / 9070 XT games run with Proton's own settings.

**Fixed** (AMD / Intel install only, RX 9070 / 9070 XT only; every other card and NVIDIA unchanged)
- An RX 9070 XT froze a few seconds into RE Requiem every time (the card's copy engine hung, then the GPU reset and dropped off; Legion Go 1, CachyOS), with EGPU Buddy's power tuning already off, while the same card is stable with all-ways-eGPU. Game Mode on an RX 9070 / 9070 XT no longer adds the buffer-placement settings for Proton (DXVK_CONFIG / VKD3D_CONFIG) from 0.7.188, which change how game data is copied to the eGPU; the card runs games with Proton's defaults. The RX 6800 XT, where those settings were tested and helped, keeps them.

0.7.203 — AMD eGPUs: the disconnect guard only on the hardware it was made for; the support report shows the AMD graphics stack.

**Changed** (AMD / Intel install only; NVIDIA unchanged)
- The guard from 0.7.202 that keeps the session on the handheld when the eGPU keeps disconnecting now applies only to the hardware it was seen on: an RX 6700 / 6750 XT behind an Intel Titan Ridge Thunderbolt 3 enclosure. Every other AMD setup behaves exactly as before 0.7.202.

**Support report** (AMD / Intel install only)
- A new section lists the graphics stack Game Mode runs on (Mesa, the AMD Vulkan driver, gamescope), whether LACT is running and its settings (it changes the card's clocks and power), and how gamescope last crashed. On a Legion Go 1 + RX 6750 XT, gamescope crashed inside the AMD Vulkan driver at every Game Mode start on the eGPU, and the report could not show why.

0.7.202 — AMD eGPUs: a dock that keeps disconnecting no longer loops the desktop; the desktop app shows the installed version.

**Fixed** (AMD / Intel install only; NVIDIA unchanged)
- A Thunderbolt 3 enclosure that kept disconnecting (Legion Go 1 + RX 6750 XT, CachyOS) left an endless black, restarting screen: every reconnect moved the desktop onto the eGPU and every drop moved it back. After three drops in 10 minutes the session now stays on the handheld's own GPU with a message to check the dock's power and cable; Attach (or 10 quiet minutes) tries again.

**Desktop app** (every machine)
- The installed version is shown in the main window, and the Update button says "Up to date", "Update to <version>" or that an update finishes at the next reboot (GitHub issue #5, akamel001).
- When an update is staged because the NVIDIA driver could not be unloaded with the eGPU already off the bus, the message says so instead of "the eGPU is in use" (GitHub issue #4, akamel001).

0.7.201 — Updates from the desktop app no longer abort on untested hardware or report a staged update as failed (GitHub issue #4).

**Fixed** (every machine)
- The desktop app's Update (and the plugin's automatic update) stopped on hardware that is not on the tested list, even after you had accepted the notice: the acceptance was not passed on. It is now recorded once, whichever way you accepted it (the plugin, the installer), and every later update uses it.
- The desktop app reported every update that did not finish at once as failed, including a staged update that installs at the next boot as designed. The real result is shown now. Both found and reported in detail by **akamel001** (GitHub issue #4).

0.7.200 — Installers: every install method sets up each supported system and GPU type correctly.

**Installers** (every machine)
- The one-line install and the .run installer now install the patched NVIDIA driver on Bazzite too (they offered it on Arch-based systems only, so a Bazzite install from them had no driver). The Game Mode plugin was not affected.
- The GPU-type question (NVIDIA or AMD / Intel) suggests the eGPU that is plugged in, and asks again when the choice does not match it: an NVIDIA install with an AMD card runs the wrong path and can leave Game Mode on a black screen.
- On a Linux distribution other than SteamOS, CachyOS / Arch and Bazzite, the installer says so and asks before going ahead.
- The "not tested on this hardware" warning now knows every tested machine (Legion Go 1 and 2, ROG Xbox Ally X; RTX 5060 Ti, RTX 3080, RTX 5070 Ti Laptop, RX 6800 XT, RX 9070 XT; CachyOS, SteamOS, Bazzite); it said only the Legion Go 2 + RTX 5060 Ti on CachyOS was tested. AMD / Intel is labelled beta, no longer untested.

0.7.199 — AMD eGPUs: RX 9000 cards keep their own power management; every installer offers to remove all-ways-eGPU; the one-line install sets up everything.

**Fixed** (AMD / Intel install only; NVIDIA unchanged)
- An RX 9070 XT crashed under load after 5-30 minutes, with pink or green screens (Legion Go 1 + RX 9070 XT in a USB4 dock, CachyOS). EGPU Buddy switched AMD cards to manual power management to hold the PCIe link at full speed, which was only tested on an RX 6800 XT; the RX 9070 XT does not report the PCIe levels this relies on. A card like that now keeps its own power management. The RX 6800 XT is tuned as before.

**Installers** (every machine)
- The one-line install, the .run installer (graphical or terminal) and install.sh in a terminal now find all-ways-eGPU and egpu-switcher and offer to remove them with their own uninstaller, as the Game Mode plugin already did. The two tools change the same things as EGPU Buddy and crash together. Nothing is removed without a yes.
- The one-line install installs everything, including Decky Loader with its official installer when it is missing, so the Game Mode plugin is always set up (EGPU_NO_DECKY=1 skips Decky Loader).
- The .run installer asks NVIDIA or AMD / Intel itself on a first install; the question was hidden behind the progress window.

**Support report** (AMD / Intel install only)
- The AMD log leaves out the repeated "another instance running" lines, which had pushed out the lines showing whether the eGPU came up.

0.7.198 — Faster, reliable boot with the eGPU attached (GitHub issue #3); Game Mode no longer goes black on a stuck eGPU (ROG Ally / XG Mobile).

**Fixed** (every machine)
- Boot with the eGPU attached took about 45 s longer than needed and could end with the eGPU unused (ROG Xbox Ally X: 58.5 s to 14.5 s). Two boot steps brought up the same GPU at the same time, and one removed it from the bus in the middle of the other's work. The boot attach now waits for the early bring-up. Found, measured and reported in detail by **akamel001** (GitHub issue #3).
- When no GPU was found, EGPU Buddy's system helper fell back to a fixed PCI address. On a ROG Xbox Ally X that address is the SD card reader, which the helper correctly refuses to touch, so every call failed, including the bus rescan that brings an eGPU back. The same in the recovery tool. An address with no device is used instead now (GitHub issue #3).

**Fixed** (ROG Ally / XG Mobile only; every other machine unchanged)
- After the eGPU dropped and its GPU got stuck while starting, Game Mode on the handheld screen still loaded the NVIDIA graphics driver, waited on the stuck card and failed to start three times: black screen until a forced restart (ROG Xbox Ally X). Game Mode now uses only the handheld's own GPU while the eGPU does not answer.

0.7.197 — SteamOS 3.9.5: "Return to Gaming Mode" and "Switch to Desktop" with an NVIDIA eGPU on every SteamOS machine.

**Fixed** (SteamOS with the NVIDIA install; Bazzite, CachyOS and the AMD / Intel install unchanged)
- The two SteamOS 3.9.5 fixes made for the ROG Ally / XG Mobile now apply to every SteamOS machine with an NVIDIA eGPU (Legion Go 1 / 2 and others):
  - "Return to Gaming Mode" from the desktop with the eGPU attached no longer comes back to the desktop (from 0.7.196). SteamOS 3.9.5 only logs out; EGPU Buddy's "return to the desktop after a cable pull" setting is now released when you leave the desktop yourself.
  - "Switch to Desktop" with the NVIDIA eGPU attached starts the Wayland desktop even when SteamOS 3.9.5 asks for the X11 one (from 0.7.192), which restarted in a loop on the ROG Ally.

0.7.196 — ROG Ally / XG Mobile: "Return to Gaming Mode" from the desktop with the eGPU attached on SteamOS 3.9.5.

**Fixed** (ROG Ally / XG Mobile on SteamOS only; every other machine unchanged)
- "Return to Gaming Mode" with the eGPU attached came back to the desktop (ROG Xbox Ally X + XG Mobile, SteamOS 3.9.5). On the desktop with the eGPU, EGPU Buddy keeps the next login on the desktop so a cable pull returns there. SteamOS 3.9.5's "Return to Gaming Mode" writes no login setting at all, it only logs out, so that setting sent it straight back to the desktop. Plasma now runs a small EGPU Buddy logout step before the session ends: when you leave the desktop yourself with the eGPU still attached, the setting is released and SteamOS's own default (Game Mode) applies. A cable pull and EGPU Buddy's own restarts (attach, Safe Detach) still return to the desktop. Logging out of the desktop with the eGPU attached now goes to Game Mode, as on stock SteamOS.

0.7.195 — Bazzite: the NVIDIA Game Mode picture fix is rebuilt after a Bazzite update again.

**Fixed** (Bazzite only; SteamOS and CachyOS unchanged)
- After Bazzite 44.20261026 (gamescope 3.17.0) the picture corruption in Game Mode came back (Legion Go 2 + AORUS RTX 5060 Ti). EGPU Buddy builds its fix into the gamescope Bazzite ships, so a new Bazzite gamescope needs a rebuild. It started on its own, but an EGPU Buddy update replaced the build files halfway through, and the one try allowed per Bazzite version was used up. The rebuild now works from its own copy of the files and gets a second try. Installing this version starts it: about 10 minutes in the background, then Game Mode switches to it when no game runs. The fix applies cleanly to gamescope 3.17.0.

0.7.194 — ROG Ally / XG Mobile: Steam's scale works like the proven ultrawide builds; uninstall no longer leaves Game Mode in a restart loop.

**Fixed** (ROG Ally / XG Mobile only; every other machine unchanged)
- Uninstalling EGPU Buddy on a ROG Ally / XG Mobile could leave the system restarting Game Mode in a loop after the next boot (ROG Xbox Ally X). A Game Mode setting EGPU Buddy writes while it runs pointed at a program the uninstall removes, and the uninstall did not remove that setting; its desktop login setting was missed too. Both are removed now, and the uninstall check lists them.
- Steam's interface scale is no longer pushed into the running Steam on stock SteamOS. Each push made Steam lay out its whole interface again, many times at every Game Mode start. The Ally / XG Mobile now gets exactly what the proven SteamOS ultrawide setups get: Steam's settings file set to the tuned 49" scale. What Steam's page shows is still recorded once per Steam start for the support report, without changing anything.

0.7.193 — Support report: other mods and plugins that can change Game Mode; ROG Ally / XG Mobile scale diagnostics.

**Support report**
- A new section lists changes other tools and mods made to Game Mode, the desktop login or Steam: session overrides, replacement programs, gamescope scripts, environment settings, login settings, Steam developer settings, CSS Loader themes and user services. With the Decky plugin list from 0.7.192, a conflict with another mod can be checked against its code.
- ROG Ally / XG Mobile only (every other machine unchanged): the Steam scale helper records what Steam's Big Picture page itself reports (its size, its scale and the screen size), so a wrong-looking interface on an ultrawide can be told apart from a wrong scale. The report keeps 200 lines of the attach log instead of 40, so an earlier attach that chose the handheld screen is not cut off.

**Fixed** (ROG Ally / XG Mobile only; every other machine unchanged)
- The scale helper's 0.7.192 message "Game Mode is not at 5120x1440" was not written (its exit worked).

0.7.192 — ROG Ally / XG Mobile: Steam's scale on the Odyssey G9 and the desktop switch on SteamOS 3.9.5.

**Fixed** (ROG Ally / XG Mobile only; every other machine unchanged)
- Steam's interface became tiny and sluggish on the Odyssey G9 behind the XG Mobile (ROG Xbox Ally X, report on 0.7.191: scale 0.711). While Game Mode was still starting at 1024x768, before the monitor's resolution arrived, the scale helper set Steam's smallest scale on every external screen and pushed it into Steam live. On the ROG Ally / XG Mobile the scale is now only set when Game Mode really runs at 5120x1440; otherwise Steam's own scale is left alone.
- "Switch to Desktop" with the eGPU attached hung and restarted the desktop until a forced restart on SteamOS 3.9.5: SteamOS 3.9.5 asks for the X11 desktop, which EGPU Buddy's login setting had always replaced with the Wayland desktop until 0.7.189 released it. While the NVIDIA eGPU is attached, that one-off request now asks for the Wayland desktop again. Without the eGPU, SteamOS's choice is left as it is.

**Support report**
- Lists the installed Decky plugins (version, author, root, enabled or disabled, source repository and last logged error), so a conflict with another plugin can be checked against its code.

0.7.191 — AMD eGPUs: the support report records the handheld's CPU while playing.

**Support report** (AMD / Intel install only; nothing else changes)
- While the AMD eGPU is attached, the flight recorder also records the handheld's average CPU clock, CPU temperature, its own chip's power and whether it runs on the charger or the battery. A game that suddenly drops to 10-15 fps with the CPU at a few hundred MHz (Elden Ring on a Legion Go 1 + AG02) then shows whether the CPU was held back by heat, power or the power source.
- Game Mode's frame limit is read correctly (the file is binary; the report showed nothing and logged warnings).

0.7.190 — ROG Ally / XG Mobile: Return to Gaming Mode on SteamOS 3.9; the desktop at the monitor's full resolution.

**Fixed** (ROG Ally / XG Mobile only; every other machine unchanged)
- "Return to Gaming Mode" with the eGPU attached still came back to the desktop on SteamOS 3.9 (ROG Xbox Ally X + XG Mobile): SteamOS 3.9 switches sessions through its own manager and no longer uses the login file 0.7.189 watched for. EGPU Buddy now steps aside whenever SteamOS writes a login setting that asks for Game Mode, whatever it is called. A cable pull still returns to the desktop.
- The desktop on a Samsung Odyssey G9 behind the XG Mobile was drawn too large: over HDMI the monitor names 3840x1080 as its preferred mode, the desktop took it, and the monitor stretched it to its 5120x1440 panel. At the eGPU attach on the desktop, the monitor is now set to its largest mode (at most 144 Hz, as in Game Mode).

**Support report**
- Steam's interface scale is read correctly (Steam keeps the screen name as a value, which the report missed); a log of the login settings SteamOS writes (ROG Ally / XG Mobile on SteamOS only); the desktop's mode and scale on the eGPU monitor in the attach log.

0.7.189 — ROG Ally / XG Mobile: "Return to Gaming Mode" from the desktop with the eGPU attached.

**Fixed** (ROG Ally / XG Mobile on SteamOS only; every other machine unchanged)
- With the eGPU attached on the desktop, "Return to Gaming Mode" still came back to the desktop until a Safe Detach (ROG Xbox Ally X + XG Mobile; the 0.7.182 fix rested on a wrong assumption). SteamOS's "Switch to Desktop" writes a one-time desktop login, and "Return to Gaming Mode" removes it so the system default (Game Mode) applies; EGPU Buddy's own desktop login, which brings the desktop back after a cable pull, outranked that default. EGPU Buddy now notices when "Return to Gaming Mode" removes the one-time login and releases its own at that moment. A cable pull still returns to the desktop.

**Support report**
- Steam's interface scale for each external screen is shown again (the report could not read Steam's settings file when it contained non-UTF-8 text), and the scale helper logs whether its live step reached Steam.
- The report header gives the OS version and build (for example "SteamOS 3.9 (build 20261023.100)"); it said only "SteamOS".

0.7.188 — AMD eGPUs: games no longer starve on the USB4 cable.

**Fixed** (AMD / Intel install only; NVIDIA unchanged)
- Some games ran at a fraction of the eGPU's speed with the GPU mostly idle: CALX at 24-37 fps with the RX 6800 XT 20 % busy (Legion Go 1 + Aoostar AG02). The flight recorder showed why: the game's render thread was maxing a CPU core while the GPU waited. Windows games translated by Proton place the buffers they rewrite every frame directly in the eGPU's memory, and over USB4 every access the CPU makes to them crosses the cable. After a sleep the driver had moved those buffers to the handheld's RAM, and the same scene ran at 80+ fps with the GPU 70-98 % busy (seen twice in one report). Game Mode on an AMD eGPU now tells Proton's two translation layers (DXVK, vkd3d-proton) to keep those buffers in system RAM from the start, using their own settings for exactly this. A value you set yourself is kept.

**Support report**
- The game's busiest-thread reading now uses the real sampling time (it read up to 170 %).

0.7.187 — AMD eGPUs: faster picture after waking; the support report shows why a game is slow.

**Fixed** (AMD / Intel install only; NVIDIA unchanged)
- After waking, the picture on the eGPU monitor took much longer to come back than without EGPU Buddy (Legion Go 1 + RX 6800 XT, MSI monitor). EGPU Buddy asked the monitor to power on and select its input right after waking, and the monitor answered by re-syncing: more seconds of black. AMD's driver brings the display back by itself, so the AMD path no longer does that (it was a workaround for an NVIDIA problem; the NVIDIA path keeps it).

**Support report** (AMD eGPUs)
- While a game runs on the AMD eGPU, the flight recorder now also records the game's busiest thread (how much of one CPU core it uses) and Game Mode's frame limit. A game that runs slowly while the GPU is mostly idle is then visibly limited by one of them, or by the USB4 link.

0.7.186 — AMD eGPUs: sleep as the driver does it on its own.

**Fixed** (AMD / Intel install, AMD cards only; NVIDIA unchanged)
- Sleep during a game froze the machine (a forced restart was needed), and outside games the picture took much longer to come back than without EGPU Buddy (Legion Go 1 + RX 6800 XT). Right before sleep, the AMD eGPU is now put back on its own driver's power management (the full-speed tuning and its keeper switched off), so the card goes to sleep exactly as it would without EGPU Buddy. After waking, the tuning is applied again.

0.7.185 — AMD eGPUs keep their full-speed tuning in Game Mode; clearer support report.

**Fixed** (AMD / Intel install, AMD cards only; NVIDIA unchanged)
- The full-speed tuning for AMD eGPUs (PCIe link held at its top speed, full-screen 3D power profile, added in 0.7.172) did not last: it was applied at the attach, and Game Mode starting on the eGPU set the card back to automatic 20 seconds later, for the whole session (Legion Go 1 + RX 6800 XT report: the card 13-20 % busy with its clock held down, games swinging between 60 and 20 frames per second). EGPU Buddy now puts the tuning back whenever something resets it, for as long as the eGPU is attached.

**Changed** (support report only)
- The hardware line shows the eGPU dock as it is when the report is made, with its name (for example "usb4 (ASMedia 246x)"), instead of what was recorded at the last update ("dock none" with an Aoostar AG02 plugged in). An ASUS XG Mobile is only mentioned when one is or was connected: on a phone the line broke after "XG Mobile" and the "no" read like a detected XG Mobile.

0.7.184 — AMD / Intel eGPUs: the eGPU comes back after sleep.

**Fixed** (AMD / Intel install only; NVIDIA unchanged)
- After a sleep the AMD eGPU could stay gone until it was unplugged and plugged in again, and Game Mode stayed on the handheld screen (Legion Go 1 + RX 6800 XT). Sleep can take the whole USB4 dock off and bring it back without the connection to the graphics card inside it. After waking, EGPU Buddy now waits for the card, then runs the dock bring-up, and if the card is still missing reconnects the dock in software (the step the NVIDIA path uses), then moves Game Mode back to the eGPU monitor. The reconnect only happens when no AMD card is on the bus, so it can never cut off a working one.

0.7.183 — ROG Ally / XG Mobile: the Steam interface fits the ultrawide monitor.

**Fixed** (ROG Ally / XG Mobile only; every other machine unchanged)
- On a 49" ultrawide behind the XG Mobile, Steam's interface came up far too large with a black area (ROG Xbox Ally X + Odyssey G9). Steam treats such a monitor as a big TV and scales its interface up. EGPU Buddy corrects that in two ways: in Steam's settings file (Steam can overrule that) and live in the running Steam, which is what makes it stick. The live step needed a program (node) that stock SteamOS does not have, so on this machine it never ran. It now runs through Python, which SteamOS has.

0.7.182 — ROG Ally / XG Mobile: "Return to Gaming Mode" works with the eGPU attached.

**Fixed** (ROG Ally / XG Mobile on SteamOS only; every other machine unchanged)
- With the eGPU attached on the desktop, "Return to Gaming Mode" went black and came back to the desktop, every time, until a forced shutdown. EGPU Buddy keeps the desktop as the login after a cable pull, and that setting outranked the one-time "Switch to Gaming Mode" the user had just asked for. It now ranks between the two, as it already did on Bazzite: a cable pull still returns to the desktop, and the user's own switch wins. An update moves a setting left behind by an earlier version, so a machine stuck in that loop gets out of it with this update.

0.7.181 — Bazzite: the desktop really runs on the eGPU alone now.

**Fixed** (Bazzite only; SteamOS and CachyOS unchanged)
- 0.7.180 did not help the sluggish desktop: the report showed the desktop's compositor still on both GPUs, and the routing script still had not run at all on Bazzite (Plasma 6.7 never ran it). Bazzite's desktop compositor is a systemd service, so EGPU Buddy now hands it the routing through that service directly: the same script, run right before the compositor starts, and its decision given to the compositor. The support report now also shows which GPUs the compositor started with.

0.7.180 — Bazzite: the desktop runs on the eGPU alone (sluggish desktop).

**Fixed** (Bazzite only; SteamOS and CachyOS unchanged)
- The desktop on the eGPU monitor felt sluggish. The support report showed why: the desktop's compositor (KWin) had BOTH GPUs open and drew on the handheld's own GPU, so every frame was copied across the USB4 cable to the eGPU's monitor. On SteamOS a small script puts the desktop on the eGPU alone before the compositor starts. On Bazzite it never took effect: Plasma runs it before it marks the session as KDE (the script then stopped at once), and it looked for NVIDIA's Vulkan file under SteamOS's name, which Fedora names differently. Both are fixed, so on Bazzite the desktop now runs on the eGPU alone, as on SteamOS.
- After plugging in on the desktop, Vulkan programs in the new desktop session were pointed at that same missing file (no Vulkan driver at all). They now get NVIDIA's real file.

0.7.179 — Bazzite: Safe Detach in Game Mode.

**Fixed** (Bazzite only; SteamOS and CachyOS unchanged)
- Safe Detach in Game Mode still said "eGPU teardown failed" after moving Game Mode to the handheld screen. Before the handheld session starts, Safe Detach hides NVIDIA's libraries so nothing in it opens the eGPU, but it only knew SteamOS's file locations. On Bazzite the performance overlay found NVIDIA's monitoring library in Fedora's location and kept the eGPU open. Bazzite's locations are now hidden too.

0.7.178 — Release notes for every version since yours; XG Mobile ultrawide at its real resolution.

**Changed**
- "What's new" opens a window like SteamOS's update notes: every version since the one installed, newest first, one block per version. The D-pad or stick steps through them and the window scrolls with it. (Up to the last 100 releases.)

**Fixed** (ROG Ally / XG Mobile only, NVIDIA)
- Game Mode on a monitor behind the XG Mobile could start at 1024x768: a huge interface between thick black bars (ROG Xbox Ally X + Odyssey G9 49"). Right after boot the monitor is connected before its identity data (EDID) has arrived, and until then the system offers only fallback modes. Game Mode now waits for it (up to 20 seconds) before choosing the resolution. Every other machine is unchanged.

0.7.177 — The ultrawide scale fix is limited to ROG Ally / XG Mobile.

**Changed**
- The Steam interface scale change from 0.7.176 now applies only on a ROG Ally or a machine that has used an ASUS XG Mobile (where the ultrawide problem was reported). Every other machine behaves exactly as before 0.7.176.

0.7.176 — Bazzite: sleep, Safe Detach in Game Mode and on the desktop.

**Fixed** (Bazzite only; SteamOS and CachyOS unchanged)
- Sleep: the screen came straight back on. Bazzite's security policy (SELinux) did not let the system's sleep step write the file the NVIDIA driver saves the eGPU's video memory into, so the driver cancelled every sleep. EGPU Buddy now adds that one permission, the same one Fedora is adding upstream (Red Hat bug 2512142). It applies at once, no reboot.
- Safe Detach in Game Mode said "eGPU teardown failed, the GPU is still attached" although Game Mode had moved to the handheld screen. The performance overlay still held the eGPU (on Bazzite it is not a separate service, so stopping that service did nothing); it is now stopped for the removal.
- Safe Detach on the desktop left both screens black until a hard reset. Restarting the desktop's compositor ends the whole login on Bazzite, and the eGPU attach then put the new desktop straight back on the eGPU. Bazzite now uses the desktop detach made for that case on the ROG Ally: the desktop is restarted on the handheld screen once, with the eGPU removed in between, and no attach can interrupt it.

**Fixed** (ROG Ally / XG Mobile only, NVIDIA)
- Ultrawide monitor on an XG Mobile: the Steam interface scale helper forced the Legion Go 2's tuned scale onto it while it ran; there it now uses the smallest scale Steam itself computed for that monitor, as intended. Every other machine is unchanged.

**Support report**
- Shows the size Game Mode runs at (gamescope's command line) and Steam's interface scale for each external screen, for screens where the interface looks too large or has black bars.

0.7.175 — First install asks for the GPU type; the AMD / Intel code is walled off.

**Changed**
- The first Install always asks which GPU type you use: NVIDIA, or AMD / Intel (untested). A connected eGPU is mentioned but no longer decides by itself. Both installs are also listed in Setup & updates. A first install from a terminal asks the same question.
- Everything added for AMD / Intel eGPUs now runs only on the AMD / Intel install. An NVIDIA setup behaves exactly as before, whatever is plugged in: no AMD hot-plug handling, no Vulkan GPU pinning, no AMD steps after sleep, Attach and Safe Detach on the NVIDIA path.

0.7.174 — AMD / Intel eGPUs get the hot-plug features of the NVIDIA path.

**New** (AMD / Intel eGPUs; NVIDIA unchanged)
- Plugging in the dock: a dock the system left unauthorized is authorized, the USB4 ports are kept awake and the bus is rescanned until the card shows up, as on NVIDIA. The NVIDIA path's last resort (disconnecting the dock in software and connecting it again) is never used: it dropped a working AMD card.
- Booting with the eGPU connected: the card is protected against a cable pull and tuned before the login screen, so Game Mode starts on it directly.
- Sleep and wake: the power tuning is applied again, the handheld screen goes back off while Game Mode is on the eGPU monitor, and the monitor is asked to wake.
- Attach moves sound to the monitor and asks the monitor to turn on (DDC/CI / HDMI-CEC), as on NVIDIA.
- The Attach button works for an AMD eGPU that is already plugged in (also with a game open, after the warning), and after Safe Detach it brings the card back without replugging.

**Fixed**
- An attach put off because a game was running was afterwards skipped as already done.

0.7.173 — AMD eGPUs: Game Mode only sees the eGPU, no reboot.

**Fixed** (AMD / Intel eGPUs; NVIDIA unchanged)
- While Game Mode runs on an AMD eGPU, Vulkan now shows ONLY the eGPU to Game Mode, Steam and games, so nothing can render on the handheld's built-in GPU and copy frames across. This is the AMD version of what the NVIDIA path has always done (it shows Vulkan only the NVIDIA driver). Before, the built-in GPU was still visible and a game or Game Mode itself could choose it. It applies when Game Mode restarts, with no reboot; unplugging or detaching gives the built-in GPU back the same way.
- Detach on an AMD eGPU: the restarted Game Mode shows Vulkan only the built-in GPU, so it can no longer open the eGPU and stall the detach.
- A GPU choice from an earlier session is never carried into the next one.

0.7.172 — AMD eGPUs: full speed in games.

**Fixed** (AMD eGPUs; NVIDIA unchanged)
- Games could run poorly with the AMD eGPU under 30% busy. AMD cards lower their own PCIe link speed when they are not busy (down to its slowest level); behind USB4 that turns into a trap: the game is starved by the narrow link, the card stays idle, so the link stays low. While an AMD eGPU is attached, its PCIe link is now held at full speed and its power profile set for full-screen 3D (through AMD's own driver controls; both end when the eGPU is unplugged or detached). The NVIDIA path has always pinned the eGPU's link for the same reason.
- Games are also pointed explicitly at the eGPU's Vulkan device, so with two AMD GPUs a game never picks the handheld's own one.

0.7.171 — The support report shows which GPU every program really uses.

**New**
- A section "Programs using a GPU": for every program with the graphics driver open, which GPU it uses (the eGPU or the built-in one) and how much of that GPU's render time it used over two seconds, as the kernel measures it. Works for NVIDIA, AMD and Intel. Made while a game runs, it shows for certain whether the game and Game Mode render on the eGPU.

0.7.170 — AMD / Intel eGPUs: the support report records the card's performance.

**Changed** (AMD / Intel eGPUs)
- The support report's timeline now samples an AMD eGPU every 3 seconds like an NVIDIA one: how busy it is, its core and memory clock, power, temperature, power profile, link and the system load, and whether the running game really renders on the eGPU. It also notes AMD driver errors (GPU resets, timeouts). This shows where low frame rates come from.

0.7.169 — AMD / Intel eGPUs: cable pulls are recovered, and plugging in again works.

**Fixed** (AMD / Intel eGPUs; NVIDIA unchanged)
- After a cable pull, EGPU Buddy's recovery did not run: the kernel announces the removal while the card is still listed for a moment, so it concluded "still there" and stopped. Game Mode came back on the handheld only through SteamOS's own restart (over a minute), and the leftover "attached" mark made every later plug-in do nothing. The recovery now waits for the removal to finish, and a mark left by a session that is no longer on the card is cleared at the next plug-in.
- The support report and its timeline showed an AMD / Intel eGPU as "no eGPU attached" / "on the handheld's GPU" (they looked for NVIDIA cards only).

Confirmed on the first real AMD eGPU (Legion Go 1 + RX 6800 XT, SteamOS): plugging in moves Game Mode to the eGPU's monitor, the handheld screen turns off and the sound follows to the eGPU.

0.7.168 — AMD / Intel eGPUs: Game Mode starts on the eGPU instead of restarting in a loop.

**Fixed** (AMD / Intel eGPUs; NVIDIA unchanged)
- With an AMD eGPU attached, every Game Mode start ended after a few seconds and started again (black screen, unresponsive handheld): the Game Mode session stopped at its first step for AMD / Intel cards when no screen had been picked in the plugin. Found on the first real AMD eGPU (Legion Go 1 + RX 6800 XT). The attach itself already worked: the card came up on the bus with its monitor detected.

0.7.167 — No more "reboot" after every install.

**Changed**
- The installer asked for a reboot at the end of every install and update. It now asks only when one is really needed: kernel parameters written but not active yet (normally only the first install), or on Bazzite a patched driver that could not be added to the running system. Everything else works right away.

0.7.166 — AMD / Intel eGPUs: plugging in no longer drops the card and hangs the handheld.

**Fixed** (AMD / Intel eGPUs; NVIDIA unchanged)
- On plug-in the NVIDIA attach also ran for an AMD card (it starts for any Thunderbolt dock). It looks for an NVIDIA card only and, finding none, re-authorized the dock while the AMD attach was moving Game Mode onto the card: the card dropped off the bus, the screen stayed black and the handheld hung (first test on a Legion Go 1 with an RX 6800 XT). The NVIDIA attach, boot and mount steps now do nothing on an AMD / Intel install or when an AMD / Intel eGPU is on the bus, and never re-authorize the dock under one.

0.7.165 — Switching to the AMD / Intel install is made boot-safe on every system.

**Changed**
- A driver build still running is stopped cleanly through systemd, never by killing processes (on CachyOS a killed build could interrupt the package manager), and the NVIDIA package is not removed while the package manager is busy.
- Bazzite: the old NVIDIA driver files are only deleted once nothing has them merged into the system; until then they wait for the next boot, where the repair at startup removes them.
- Nothing in the boot path changes: the kernel parameters stay as they were (they are already active and needed by every eGPU), and Game Mode falls back to the system's own gamescope.

0.7.164 — The AMD / Intel install works from the plugin, and switching to it removes the NVIDIA driver.

**Fixed**
- The plugin's main Install button always set up an NVIDIA eGPU (it built the NVIDIA driver even for an AMD card). The first install now uses the eGPU that is plugged in, or asks which one you will connect (NVIDIA, or AMD / Intel).
- The AMD / Intel button in Setup & updates could do nothing (it skipped the untested-hardware notice, so the install was refused silently). Both buttons now go through the same confirmation as the main one.
- Updates and the automatic repair after an OS update could switch an AMD / Intel setup back to NVIDIA. The choice is now remembered: only the Setup buttons change it.

**Changed**
- Switching to the AMD / Intel install removes what an NVIDIA install put in place: the patched NVIDIA driver (SteamOS's driver extension, CachyOS's driver package, Bazzite's driver) and the NVIDIA-only gamescope fix; a driver build still running is stopped. The kernel parameters stay: they are the USB4 / PCIe settings every eGPU needs.

0.7.163 — AMD / Intel eGPUs (beta): the plugin sees them, and Safe Detach works for them.

**Fixed** (AMD / Intel eGPU path only; NVIDIA is unchanged)
- The plugin only recognised NVIDIA cards: with an AMD or Intel eGPU it said "No eGPU attached" and offered no Safe Detach. It now shows the AMD / Intel eGPU and its Safe Detach runs the AMD / Intel detach path.
- Game Mode on an AMD eGPU next to the handheld's own AMD graphics: gamescope is now told explicitly to use the eGPU (it picks its GPU by Vulkan device, and both use the same driver), without any of the NVIDIA-only workarounds.

0.7.162 — The install check also finds other NVIDIA drivers.

**New**
- Before installing, the plugin also looks for an NVIDIA driver that would be used instead of EGPU Buddy's patched one (which carries the eGPU hot-unplug fixes): a driver package whose kernel module is the one actually loaded (for example a closed or legacy NVIDIA package, or a distribution's prebuilt NVIDIA module package), and a driver installed with NVIDIA's own .run installer. It offers to remove those (the package with the package manager, the .run driver with NVIDIA's own uninstaller). A stock package EGPU Buddy already outranks or replaces is not reported. On Bazzite's NVIDIA image, whose driver is part of the system, it explains that the handheld image without NVIDIA is needed.

0.7.161 — Conflicting eGPU tools are found before installing.

**New**
- Installing or updating from the plugin now checks for other eGPU tools that change the same settings as EGPU Buddy (the primary GPU, the Game Mode session, the GPU used at boot): **all-ways-eGPU** and **egpu-switcher**. If one is found, the plugin says what was found and offers to uninstall it with its own uninstaller before installing EGPU Buddy; you can also keep it and continue, or cancel. Running both leads to black screens and a GPU that does not switch. A reboot is recommended after removing one. Nothing is changed unless you choose to uninstall.

0.7.160 — Bazzite: the cause of the black screens after Safe Detach and cable pulls, found in the tester's log.

**Fixed** (Bazzite only)
- After the machine had once started with the eGPU plugged in, a Game Mode setting file (written at boot, as on SteamOS) kept telling Game Mode to use the NVIDIA card and driver, even after the eGPU was detached or pulled. On SteamOS EGPU Buddy's session overrides that file; Bazzite reads it last, so it won. The result: Safe Detach failed (the handheld-screen session itself held the NVIDIA card), Game Mode could not start after a cable pull (black screen, then Bazzite's fallback to the desktop), and the desktop ran across both graphics chips (sluggish). The file is no longer written on Bazzite and an existing one is removed; Game Mode's screen and graphics drivers are decided at every start from what is actually connected.

0.7.159 — Bazzite: Game Mode Safe Detach, cable pull and the screen switch, made to work the way they do on SteamOS.

**Fixed** (Bazzite only)
- Switching the Game Mode screen in the plugin always went back to the monitor: Bazzite's Game Mode now follows the screen picked in the plugin, as SteamOS does. Picking the handheld screen keeps Game Mode on the handheld with the games still rendered on the eGPU, which is also what happens when no monitor is connected to the eGPU.
- After a Safe Detach or a cable pull in Game Mode the screen could stay black, and the next plug-in landed on the desktop with Steam signed out. Bazzite switches to the desktop and resets Steam's start files after five Game Mode sessions shorter than a minute; EGPU Buddy's own restarts (attach, detach, cable pull, screen switch) were counted as such failures. They no longer are. The Game Mode session on the handheld screen now also uses only the handheld's graphics drivers, as on SteamOS, so it never touches the NVIDIA driver while the eGPU is going away or gone, and a leftover NVIDIA graphics setting from the desktop is repaired at the start of Game Mode.
- Game Mode on the handheld screen with the eGPU attached could not start on Bazzite (it picked the 32-bit graphics driver).

Being looked at with the tester's logs: Safe Detach on the desktop (froze), a sluggish desktop after plugging in on the desktop, and sleep with the eGPU attached.

0.7.158 — The project is now called EGPU Buddy on GitHub.

**Changed**
- The GitHub repository was renamed to **EGPU-Buddy** (github.com/denver8989/EGPU-Buddy). Updates, the one-line installer and all links now use the new name; the old links keep working (GitHub redirects them). Nothing changes on installed systems.

0.7.157 — Clearer support reports.

**Changed**
- The support report now includes the newest failure snapshots in full (GPU lost after a cable pull, a GPU error, a failed detach), not only the 3 most recent ones, so what went wrong is in the report even after more activity.

**Fixed** (Bazzite only)
- The report said Game Mode was "not started by the session wrapper" on Bazzite although it was (Bazzite's session starts gamescope from the wrapper instead of becoming it).
- During an update from 0.7.154 the driver prebuild check could run once against the previous driver tool and show as a failed service; it now waits for the new one.

0.7.156 — Bazzite: the support report sees the NVIDIA picture fix.

**Fixed** (Bazzite only)
- The support report and its timeline said the NVIDIA picture fix was "NOT ACTIVE" / "not installed" on Bazzite although Game Mode ran it: they looked for it where SteamOS keeps it. They now look where Bazzite keeps it.

0.7.155 — Bazzite: the eGPU keeps working across Bazzite updates.

**New** (Bazzite only)
- As on SteamOS: when a Bazzite update with a new kernel is downloaded and waits for its restart, the patched NVIDIA driver is built for that kernel BEFORE the restart (about 10 minutes; a notice says when you can restart). The first boot of the update uses it right away; the eGPU works as before.
- If the restart came too early, or the driver could not be built at boot because the network was not up yet, it is tried again in the background every few minutes and switched on as soon as it is ready, with no reboot.
- Everything else already survives a Bazzite update: this project's files live outside the system image, the kernel parameters carry over, a new gamescope gets the NVIDIA picture fix rebuilt in the background (Bazzite's own gamescope is used meanwhile), and Bazzite's previous version stays in the boot menu.

0.7.154 — Bazzite: a problem with the patched driver is caught while the system runs, never at a boot.

**Changed** (Bazzite only)
- If adding the patched driver to the running system goes wrong, it is taken out again at once and switched OFF, and what the system reported goes into the support report, so it can always be sent. It is no longer left for the next boot, where the same problem would stop the system from starting.
- A driver rebuilt after a Bazzite update now replaces the old one right away when the eGPU is not in use (as on SteamOS), instead of waiting for a reboot.

0.7.153 — Bazzite: no reboot needed to switch the patched driver on.

**Changed** (Bazzite only)
- As on SteamOS, the patched NVIDIA driver is now added to the running system right after the install, with no reboot, as long as no NVIDIA driver is loaded at that moment. The system's message bus is checked right after; if it does not answer, the driver is taken out again at once and used from the next boot instead (where the boot safety net applies). The install tells you which of the two happened.

0.7.152 — Bazzite: the patched driver no longer stops the system from starting.

**Fixed** (Bazzite only)
- With the patched NVIDIA driver switched on, Bazzite restarted by itself about 10 seconds into every boot. The driver files kept the SELinux label of the container they were built in, so the system's message bus (D-Bus) could not read one of them and did not start; login, power and other services failed with it, and Bazzite's boot health check (greenboot) restarted the machine. The files now get their proper labels (an existing build is fixed in place, no rebuild), the label of every file is checked before the driver is switched on, and the D-Bus file (for NVIDIA's laptop power daemon, not used with an eGPU) is no longer included. A driver the safety net switched off because of this is switched back on by itself: active after one more reboot.

0.7.151 — Support reports cover the whole system, on any distribution.

**Changed**
- The support report now has a system and boot history section that assumes nothing about the cause: the OS and its build, the kernel command line, a read-only system, SELinux/AppArmor and Secure Boot state, system extensions, the last 8 boots and how each of the last 5 ended (power key, reboot, crash), warnings and errors from the previous boot, errors from this boot, failed services, security denials and crashed programs. Nothing is changed on the system; the report only reads.

0.7.150 — Bazzite: the support report shows how the last boot with the patched driver ended.

**Changed** (Bazzite only)
- When boots with the patched NVIDIA driver do not reach the login screen (the safety net then switches it off), the support report now includes that boot's journal, so the cause can be found.

0.7.149 — Bazzite: the patched driver is no longer switched off by mistake; Safe Detach works when the driver is not loaded.

**Fixed**
- Bazzite: 0.7.148's boot safety net counted one boot twice and switched a working driver off ("SWITCHED OFF after boots that hung"). Each boot now counts once. A driver it switched off is switched back on by itself, and is active after the next reboot.
- Safe Detach stopped with "still held by: exist." when the NVIDIA driver was not loaded at all. It now detaches.

0.7.148 — Bazzite: the install can no longer hold the boot at the logo.

**Fixed** (Bazzite only)
- After the install the screen could go dark, and later boots stayed on the logo, even without the eGPU. The driver build (10–20 minutes) could run in the boot path before the login screen, and the driver was switched on under the running session. Now the build and the kernel parameters run in the background at boot, and the driver only ever switches on or off at a reboot.
- Safety net: if two boots in a row with the patched driver never reach the login screen, it switches itself off and Bazzite boots as without it (reinstall from the plugin to try again).

0.7.147 — Bazzite: "A game is running" no longer shows all the time.

**Fixed** (Bazzite only)
- "A game is running" stayed on, which also kept Attach, Safe Detach and screen switching locked. OpenGamepadUI runs as "opengamepad-ui.x86_64" (not "opengamepadui", the name of its start script), so it was not recognised and its own helper process looked like a game. Only a game Steam launched counts now.

0.7.146 — Bazzite: the install from the Game Mode plugin actually runs.

**Fixed** (Bazzite only)
- Installing from the Game Mode plugin still stopped at once on Bazzite ("Failed to start transient service unit: Connection reset by peer"), so nothing of 0.7.145 was installed. Bazzite lets the plugin start the installer as a background job but not stream its output back; the installer now writes its output to a file that the plugin follows (progress and the setup log work as before), and runs directly if even that is refused.

0.7.145 — Bazzite support (handheld image): this project's patched NVIDIA driver, the Game Mode picture fix, and the desktop, login and detach paths adapted. SteamOS and CachyOS are unchanged.

**New** (Bazzite only)
- The patched NVIDIA driver on Bazzite's handheld image (which has no NVIDIA driver): the same patched kernel modules and the same NVIDIA userspace recipe as on the other systems, built on the device for its exact kernel and added to the read-only system as a system extension. Built again by itself after a Bazzite update with a new kernel. With Secure Boot on, the modules are signed with a key of this machine: at the next reboot a blue screen asks to enroll it (Enroll MOK, password egpubuddy). The first install takes 10–20 minutes (about 1 GB of downloads). If anything does not match (another kernel, Secure Boot without the key), the driver is simply not used — the system runs as before.
- Game Mode on the eGPU screen with the NVIDIA picture fix built INTO the gamescope Bazzite ships, whatever version that is: the fix (GBM scan-out) is applied to the source of exactly the installed version and built from it (this release carries it for 3.16.31-ogc2; the fix applies to every 3.16.31 release up to the newest, ogc6). When a Bazzite update brings another gamescope version, Game Mode uses Bazzite's own gamescope until the fix has been built into the new one in the background (about 10 minutes), then switches over when no game is running. The same safety net as on SteamOS applies: a build that cannot start or keeps crashing is set aside and Bazzite's own gamescope is used. If the fix ever cannot be applied to a new version, Game Mode stays on Bazzite's own gamescope and the support report says so. If Bazzite's gamescope ever carries the fix itself, it is used as is.
- The desktop app and its tray icon on Bazzite.

**Fixed** (Bazzite only)
- After a desktop attach, Bazzite could keep booting into the desktop and "Return to Gaming Mode" came back to the desktop. Bazzite's own session choice applies again; a switch you make always wins.
- Game Mode Safe Detach, cable-pull recovery in Game Mode, and the plugin's detach/switch/attach jobs work with Bazzite's session and services.

**Fixed** (everywhere)
- The source of the GBM-scanout gamescope moved; SteamOS's on-device rebuild fetches the same version from its new place (it would have failed).

0.7.144 — the Bazzite fixes from 0.7.143 now run on Bazzite only.

**Changed** (no change in behaviour anywhere)
- The two Bazzite fixes (the install launcher and the "A game is running" check) are now switched on only when the system reports itself as Bazzite. Every other system runs exactly the code it ran before 0.7.143.

0.7.143 — first Bazzite fixes: the install runs, and "A game is running" no longer shows all the time.

**Fixed** (Bazzite; SteamOS and CachyOS are unchanged)
- Installing from the Game Mode plugin did nothing on Bazzite ("Failed to start transient service unit"): Bazzite does not let Decky start the background job the installer normally runs in. The installer now runs directly where that is refused.
- "A game is running" showed all the time, even after a reboot. Bazzite's Game Mode also runs OpenGamepadUI, which looked like a running game. Where OpenGamepadUI runs, only a game Steam launched counts now.
- The support report shows the launched game and OpenGamepadUI separately.

**Not yet on Bazzite:** the NVIDIA driver step. Bazzite's handheld image has no NVIDIA driver, and the patched driver this project builds is not packaged for Bazzite yet, so the eGPU does not attach there yet.

0.7.142 — fixes a CachyOS (Limine) boot failure caused by 0.7.140/0.7.141.

**Fixed** (CachyOS with the Limine bootloader only; SteamOS and every other setup are unchanged)
- On a CachyOS install whose /etc/default/limine has no kernel line of its own, 0.7.140/0.7.141 replaced the whole kernel command line with only the eGPU parameters, so the system stopped at "Timed out waiting for device /dev/gpt-auto-root". The parameters are now added to the full command line the system booted with, and every regenerated Limine entry is checked for the root partition; if one is missing it, the original configuration is restored.
- A system already affected is repaired automatically on the next boot that gets through (see the recovery steps on Discord/GitHub).

0.7.141 — works for any user name and user ID.

**Fixed** (SteamOS is unchanged)
- On systems whose first user does not have user ID 1000, the eGPU steps failed quietly, as they did for user names other than "deck" before 0.7.140. The installer now sets them up for the actual user.

0.7.140 — CachyOS and other systems whose user is not called "deck": Game Mode switches onto the eGPU display, and the kernel parameters are written to Limine.

**Fixed** (systems whose login user is not "deck", and CachyOS with Limine; SteamOS is unchanged)
- "Restarting Game Mode onto the eGPU display" never finished on a system whose user has another name (CachyOS, for example). The switch, Safe Detach, the cable-pull recovery, audio and a few other helpers ran their steps as the SteamOS user "deck", which does not exist there, so Game Mode was never restarted. The installer now writes the real user name into them.
- "Setup is incomplete" on CachyOS with the Limine bootloader: CachyOS writes its kernel line as `KERNEL_CMDLINE[default]+="..."`, which the kernel parameter step did not recognise, so nothing was written while every boot reported "re-applied; reboot needed". The parameters are now added as a line of their own in /etc/default/limine, the Limine entries are regenerated, and the result is checked in limine.conf. Reboot once after updating.
- The kernel parameter step no longer reports success when it changed nothing. On CachyOS with systemd-boot, the parameters also go into /etc/sdboot-manage.conf (and /etc/kernel/cmdline), so a kernel update keeps them.
- The support report shows which bootloader is in use and whether the parameters are in its configuration.

0.7.139 — no "kwin_wayland closed unexpectedly" notification after a cable pull on the desktop.

**Fixed** (ROG Ally or ASUS XG Mobile hardware only; every other device is unchanged)
- Pulling the cable on the desktop worked, but KDE then showed a crash notification for the desktop's compositor (KWin), sometimes again after the next login. KWin runs on the eGPU and stops when it disappears; Plasma restarts it on the handheld at once, so nothing is wrong. The cable-pull recovery now tells KDE's crash reporter that those crashes are handled. Any other crash is still reported as before.

0.7.138 — release notes when updating, in Game Mode and on the desktop; the XG Mobile controls in the desktop app's fallback window; the full GPU name in the Game Mode plugin.

**New**
- Release notes when updating, straight from GitHub: in the Game Mode plugin, "What's new in <version>" next to the update (and "Release notes" under Setup & updates → Updates); in the desktop app, the Update window lists what the update brings before you start it, and what changed after it. Every version between the installed one and the update is shown.

**New** (ASUS XG Mobile only)
- The desktop app's fallback window (used where Qt 6 is not available; SteamOS always has the full window) has the XG Mobile controls too: power target, fan modes and the custom fan curve, lights (on/off, effect, color, speed, brightness) and clock offsets, with the same readings as the main window.

**Fixed**
- Game Mode plugin: "ASUS ROG XG Mobile · RTX 5070 Ti Laptop G…" was cut off in the details. The XG Mobile now has its own Dock row, and the GPU row shows the full name.
- Desktop app: the GPU name in the title wraps instead of being cut off in a narrow window. The fallback window also stops showing "SAFE_COMPLETE" once the eGPU is attached again, as the main window does since 0.7.133.

0.7.137 — after a cable pull on the desktop, "Return to Gaming Mode" works again.

**Fixed** (ROG Ally or ASUS XG Mobile hardware only; every other device is unchanged)
- After pulling the cable on the desktop with the eGPU attached there, every "Return to Gaming Mode" blacked out and came back to the desktop until a reboot. The desktop attach tells the login manager to come back to the desktop if the eGPU is lost (so a cable pull does not drop you into Game Mode); the cable-pull recovery now releases that once the desktop is back, as Safe Detach already did.
- A machine already stuck that way is fixed by installing this update (no reboot needed): the leftover setting is removed whenever no eGPU is attached. Every desktop login without the eGPU now checks for it too, whatever left it behind. A desktop chosen on purpose as the boot session is kept.

0.7.136 — plugging the eGPU back in after a cable pull or a forced Safe Detach: the recovery no longer fights the new attach.

**Fixed** (ROG Ally or ASUS XG Mobile hardware only, where it was seen; every other device is unchanged)
- Plugged back in within a minute of a cable pull (or of a Desktop Safe Detach that had to remove the eGPU like an unplug), the attach failed (GPU error Xid 56) and only a reboot helped. The cable-pull recovery was still running: it went on stopping programs that used the NVIDIA driver and unloading it while the new attach was loading it. Now the attach waits for the recovery to finish, and the recovery stops as soon as the eGPU is back.
- Desktop Safe Detach's forced removal no longer starts the cable-pull recovery as well (it marked the removal as its own for too short a time).
- The cable-pull recovery now releases the text console when nothing else holds the NVIDIA driver, as Desktop Safe Detach already did, so the driver can unload after a cable pull.
- When the driver still cannot unload, the recovery records what in the kernel holds it, and the support report includes it.

0.7.135 — ASUS XG Mobile: an intro animation, once.

**New** (ASUS XG Mobile only)
- The first time the XG Mobile controls appear, an animated XG Mobile logo plays once at the top of the XG Mobile section, then fades away for good: once in the desktop app and once in the Game Mode plugin. A tap or click skips it. In Game Mode it only counts as seen once it has played to the end or was tapped away, so closing the panel early shows it again next time.

0.7.134 — ASUS XG Mobile: everything G-Helper offers for it, in the desktop app and the Game Mode plugin: power target in watts, fan modes and a custom fan curve, lights, clock offsets.

**New** (ASUS XG Mobile only; every other eGPU is unchanged)
- **Power target (W).** NVIDIA does not let the driver set a laptop GPU's power limit, so the XG Mobile's GPU always ran up to its cap (115 W on the RTX 5070 Ti). Pick a lower target and EGPU Buddy holds the GPU there, checking its power draw every second and limiting its clock as needed. The power reading shows "draw / target W". Reset clocks removes the target. It replaces the "Max GPU clock" slider.
- **Fan mode:** Auto (the XG Mobile's own), Quiet, Balanced, Performance or Max, sent to the dock over USB the way G-Helper (the open-source Armoury Crate replacement) does it. Every mode reaches full speed by 87 °C. The dock does not report its fan speed, so the app shows the chosen mode.
- **Custom fan curve:** eight temperature/speed points, edited in the desktop app ("Custom…") and chosen in either. A curve whose speed falls as the temperature rises, or that ends below 60 %, is refused.
- **XG Mobile lights:** on or off, effect (static, breathe, color cycle, rainbow, strobe), color, speed and brightness.
- **GPU clock offsets** (core and memory), like Armoury Crate's "XGM Offset". NVIDIA's own limits apply; the result says when an offset was clamped. Reset clocks clears them.
- The XG Mobile is told when the handheld shuts down, as G-Helper does.
- All of these are re-applied when the XG Mobile is attached again.
- The support report's XG Mobile section shows these settings and the power target's log.

**Fixed**
- The clock limit slider jumped back to the maximum after Apply, so the limit looked unapplied.

0.7.133 — ASUS XG Mobile: the real power cap and the fan shown, a power and fan check in the support report.

**Fixed**
- ASUS XG Mobile only (every other eGPU is unchanged): Power reads the draw and the cap, for example "12 / 80 W" ("Power / cap"), instead of "12 / – W": the cap the XG Mobile's laptop GPU actually runs at, read from the GPU. The note under Power says it too, with the most the GPU allows.
- ASUS XG Mobile only: Fan reads "Auto · run by the XG Mobile": the dock runs its own fan and Linux cannot read it, which used to show as "– %".
- The desktop app kept showing "SAFE_COMPLETE: The eGPU is off the PCI bus" after the eGPU was attached again. Once the eGPU is back with its driver, it now says so.
- The desktop app names the XG Mobile like the Game Mode plugin does: "ASUS ROG XG Mobile · RTX 5070 Ti Laptop GPU" rather than just the GPU.

**New**
- The support report ("Save EGPU Buddy report") has an "ASUS XG Mobile: power and fan" section: the GPU's power readings and limits, NVIDIA's Dynamic Boost service (nvidia-powerd), the dock's USB ID and the ASUS platform settings. NVIDIA's laptop GPUs take their power limit from Dynamic Boost, not from the driver: this tells whether the XG Mobile's can be raised on Linux.

0.7.132 — laptop-class GPUs (ASUS XG Mobile): a clock limit as power control, clearer power and fan.

**Fixed**
- The desktop app on SteamOS showed a power-limit slider that cannot work on an XG Mobile's laptop GPU, "– W" as its limit and no fan. It now shows the power draw, says the fan is run by the XG Mobile (it cannot be read on Linux), and explains why there is no power limit.

**New**
- Laptop-class GPUs (ASUS XG Mobile): a "Max GPU clock" slider in the Decky plugin and the desktop app. NVIDIA does not let the driver set these GPUs' power limit; capping the clock lowers power and heat instead. Reset clocks removes the cap. GPUs that take a power limit keep the power slider exactly as before.

0.7.131 — ROG Ally / XG Mobile: Desktop Safe Detach finishes even when the kernel still holds the eGPU.

**Fixed** (ROG Ally, or any handheld with an ASUS XG Mobile; a Legion Go with another dock is unchanged)
- When everything that can be stopped has been and only the kernel still holds the NVIDIA driver, Desktop Safe Detach now removes the eGPU the way unplugging it would, which the hot-unplug driver is built to survive. The desktop comes back on the handheld screen; the next Attach resets the eGPU first. It never does this while the eGPU's sound is still in use.

0.7.130 — ROG Ally / XG Mobile: Desktop Safe Detach clears every safe-to-stop holder.

**Fixed** (ROG Ally, or any handheld with an ASUS XG Mobile; a Legion Go with another dock is unchanged)
- Desktop Safe Detach now stops anything still holding the eGPU, not only programs from the desktop session, except the parts of the system that must keep running (system services, the login manager, the message bus, device management). If it stops the Decky plugin loader, it starts it again.

0.7.129 — ROG Ally / XG Mobile: Desktop Safe Detach finds what holds the eGPU.

**Fixed** (ROG Ally, or any handheld with an ASUS XG Mobile; a Legion Go with another dock is unchanged)
- Desktop Safe Detach could not unload the NVIDIA driver because programs left from the desktop still held GPU memory shared with the handheld's own GPU, and the check could not see them. It now finds them, closes them, and waits for the driver to be free before removing the eGPU.

**New**
- Support reports show which GPUs the desktop really uses and the settings it received, the free disk space, and while gaming, what is holding the GPU's clocks down.

0.7.128 — no crash reports after a desktop Safe Detach.

**Fixed**
- Desktop Safe Detach closes KDE's background helpers (power management, password prompt, screen sharing and others) before moving the desktop to the handheld, and starts them again after. They used to crash and leave "failed" notifications behind.

0.7.127 — the desktop app restarts itself after an update.

**Fixed**
- After updating from the desktop app, EGPU Buddy now restarts itself and shows the result (it kept running the old version until the next login).

0.7.126 — update from the desktop app.

**New**
- Update EGPU Buddy from the desktop app: an Update button in the window and "Update EGPU Buddy…" in the tray icon's right-click menu. It updates the system integration and the Game Mode plugin with a progress window, then restarts the app and shows the result. The NVIDIA driver is not changed.

0.7.125 — Legion Go 2: Safe Detach no longer refuses over the microphone.

**Fixed**
- Legion Go 2: Safe Detach stopped with "Internal Pro Audio microphone is not selected" when the built-in sound card had switched to its HiFi mode. It now selects the Pro Audio microphone itself and carries on.

0.7.124 — ROG Ally / XG Mobile: fuller Safe Detach log.

**Changed** (ROG Ally, or any handheld with an ASUS XG Mobile; a Legion Go with another dock is unchanged)
- If Desktop Safe Detach still cannot unload the NVIDIA driver, the support report now shows what keeps it in use.

0.7.123 — ROG Ally / XG Mobile: Desktop Safe Detach releases the text console.

**Fixed** (ROG Ally, or any handheld with an ASUS XG Mobile; a Legion Go with another dock is unchanged)
- Desktop Safe Detach could not unload the NVIDIA driver because the text console still held the eGPU's screen; it now lets go of it for the removal.

0.7.122 — ROG Ally / XG Mobile: Desktop Safe Detach checks the screens.

**Fixed** (ROG Ally, or any handheld with an ASUS XG Mobile; a Legion Go with another dock is unchanged)
- Desktop Safe Detach only reports success when the handheld screen is the only one showing a picture; the support log records which screens were on before and after.

0.7.121 — ROG Ally / XG Mobile: Desktop Safe Detach fixes.

**Fixed** (ROG Ally, or any handheld with an ASUS XG Mobile; a Legion Go with another dock is unchanged)
- "Return to Gaming Mode" works again after a failed Desktop Safe Detach (it went back to the desktop until a restart).
- Desktop Safe Detach waits for the NVIDIA driver to be released instead of giving up straight away.

0.7.120 — housekeeping for the ROG Ally / XG Mobile fixes.

**Changed**
- The ROG Ally / XG Mobile fixes now live only in Ally / XG Mobile code; the Game Mode switch every other device uses is exactly as in 0.7.117.

0.7.119 — ROG Ally / XG Mobile: Desktop Safe Detach works.

**Fixed** (ROG Ally, or any handheld with an ASUS XG Mobile; a Legion Go with another dock is unchanged)
- Desktop Safe Detach removes the eGPU and brings you back to the same desktop (X11 or Wayland) on the handheld screen. It used to show the picture on both screens, then the TV only, and never release the eGPU. The screen goes dark for a few seconds while the desktop restarts.

0.7.118 — ROG Ally / XG Mobile: beta driver and Safe Detach fixes.

**Fixed** (ROG Ally, or any handheld with an ASUS XG Mobile; a Legion Go with another dock is unchanged)
- Beta driver: Linux's built-in nouveau driver no longer takes the eGPU, which stopped both the beta and the tested NVIDIA driver from loading.
- No more endless black screen: when the NVIDIA driver does not hold the eGPU, or the eGPU stops answering, Game Mode goes to the handheld screen instead of restarting every 2 seconds.
- An Attach that does not get the NVIDIA driver up stops before switching screens.
- Desktop Safe Detach failed there: the picture showed on both the TV and the handheld, then only on the TV with the handheld black, and the eGPU was never released. It now changes nothing and says to use Safe Detach from Gaming Mode.

0.7.117 — a flight recorder for support reports.

**New**
- EGPU Buddy keeps a running timeline while an eGPU is attached: every 3 seconds it notes whether you are in Game Mode or the desktop, which GPU the screen and the game are using, whether the NVIDIA picture fix is active, and the GPU's load, clocks, power, temperature, memory and link. Every change, and every GPU or link error, is written down immediately, so it survives a forced restart.
- Support reports include that timeline and the last three days of EGPU Buddy's log, so most problems can be traced from one report without another test.
- It only reads and records, never changes anything, and does almost nothing while no eGPU is attached. Frames per second are not recorded, so Steam's performance overlay keeps working.

0.7.116 — fuller support reports for Desktop Safe Detach.

**New**
- Support reports include Desktop Safe Detach's step-by-step output, which GPU each desktop login chose, and the desktop session's own log, so a failed Desktop Safe Detach can be traced exactly.

0.7.115 — the driver is there from boot, even after a forced restart or a SteamOS update.

**Fixed** (SteamOS)
- A forced restart while the eGPU driver was being prepared could leave a broken driver file behind, so the next boot had no driver and the plugin asked to install one. The file is now written so that an interruption can never replace the working driver, and a broken one is thrown away at boot.
- The driver for a SteamOS update's new kernel is prepared within about 2 minutes of the update being ready (was up to 10), so it is usually there from the first boot of the update.
- While the driver is being built after a SteamOS update, the plugin says so instead of asking to install drivers, and does not start a second build.

0.7.114 — XG Mobile shown by name, cleaner power readings, desktop diagnostics.

**Fixed**
- The plugin and the desktop app show the GPU as "ASUS ROG XG Mobile · RTX 5070 Ti Laptop GPU".
- XG Mobile and other laptop-class GPUs: the desktop app no longer offers a power-limit slider that does nothing, the power shows the draw alone, and the fan reads "set by the dock". Their power and fan are run by the dock, not the driver.
- Safe Detach on the X11 desktop (SteamOS's default desktop) now stops before changing anything and says to use Safe Detach from Game Mode, instead of failing partway. Desktop support for X11 comes next.

**New**
- Support reports record which desktop is running (X11 or Wayland) and its logs, so a report saved from Desktop Mode ("Save EGPU Buddy report" icon) shows why something failed there.

0.7.113 — the NVIDIA picture fix checks itself, Decky follows Steam's channel.

**Fixed**
- After every Game Mode start on the eGPU, EGPU Buddy checks that the NVIDIA picture fix is really the one running, not only installed. On a ROG Ally, or any handheld with an ASUS XG Mobile, it repairs what it finds and reloads Game Mode once no game is running. Elsewhere it only notes it in the support report. Where the fix is running, as on a Legion Go with the AORUS box, nothing changes.
- Decky Loader now follows the Steam client's beta as well as SteamOS's channel. When both are back on stable, a pre-release EGPU Buddy installed is swapped back for Decky's stable release, with the same backup and automatic rollback. A Decky version you chose yourself is left alone.

**New**
- When a SteamOS update brings a newer gamescope than the one the NVIDIA picture fix is built from, the plugin tells you once.
- Support reports show the Decky version and the Steam and SteamOS channels.

0.7.112 — one support report with everything, saved from Decky or the desktop.

**New**
- "Save support report to Desktop" is always in the plugin now (it was hidden behind a setting). It saves one file with everything EGPU Buddy logs.
- Desktop Mode: a "Save EGPU Buddy report" icon saves the same report, even when Decky does not load.
- The report says whether the NVIDIA Game Mode picture fix is really running, and if not, where it was skipped. It also shows how Game Mode was started, the session's own log, Steam sign-in events (account numbers removed), session switches and every other EGPU Buddy log.

**Fixed** (ROG Ally, or any handheld with an ASUS XG Mobile; a Legion Go with another dock is unchanged)
- Safe Detach no longer fails with "Game Mode did not come back on the handheld screen" when Game Mode is in fact back there. If it still cannot confirm it, it restarts the session without the eGPU instead of giving up.

0.7.111 — ROG Ally and XG Mobile stability, better support reports.

**Fixed** (ROG Ally, or any handheld with an ASUS XG Mobile; a Legion Go with another dock is unchanged)
- The eGPU no longer drops off the link: the NVIDIA driver is allowed to keep PCIe Gen3 (`NVreg_EnablePCIeGen3=1`), the link is locked without the stray compliance-test bit, and PCIe power saving is switched off. This was behind games freezing, the garbled picture and the GPU disappearing.
- A GPU crash no longer switches the NVIDIA Game Mode picture fix off for good. The update turns it back on where earlier crashes had switched it off.
- Switching to Desktop with the eGPU attached no longer crashes: the X11 desktop uses the handheld's own GPU.
- Beta driver: if Safe Detach fails, Game Mode stays on the handheld screen instead of going black; if the beta driver fails and the eGPU will not detach, the tested driver is put back at the next restart.
- The XG Mobile is detected on its own, so it gets these fixes on any handheld.

**New**
- Support reports include snapshots taken automatically when something fails (Safe Detach, the beta driver, a lost GPU) and after each attach, the previous boot's log, the whole last beta driver run, and which Game Mode picture path is running.

0.7.110 — ROG Ally and XG Mobile fixes.

**Fixed**
- ROG Ally X (and other handhelds that are not a Legion Go 2): the handheld screen works with games on the eGPU. The plugin was looking for the Legion Go 2's built-in GPU, so Game Mode fell back to a plain setup on the eGPU with a garbled picture.
- Safe Detach no longer fails with "Game Mode did not come back on the handheld screen" on these machines, so the beta driver can be tried again.
- The update clears what the failed first setup left behind and says so.
- Laptop-class GPUs (ASUS XG Mobile): the power limit slider no longer shows NaN; these GPUs take their power from the dock.
- The USB4 row names the dock maker (e.g. ASUSTeK GC34X), and support reports show the device model and dock.

**New**
- The original XG Mobile on its ASUS connector is switched on before Attach and off after Safe Detach (untested: no such dock here).

0.7.109 — ultrawide resolution fix.

**Fixed**
- Game Mode uses each screen's real resolution: a 5120x1440 ultrawide ran at 3840x1440, because monitors also list bigger modes they only downscale.
- The screen no longer flickers from the resolution being set again and again.

0.7.108 — tidier screens list and details.

**Fixed**
- Screen buttons show the picture above the name, so the text is no longer squeezed into a narrow column.
- Details: "Back to main" instead of a second Setup button; the session reads "Handheld + eGPU"; the USB4 row no longer wraps.
- New screenshots on GitHub.

0.7.107 — wake and glasses fixes.

**Fixed**
- Waking from sleep no longer restarts Game Mode when it is on the handheld screen or XR glasses.
- The glasses pop-up no longer comes back after waking from sleep.
- The XR glasses option no longer flickers on and off on the main page.
- XR glasses show their real top refresh rate (120 Hz) instead of 60 Hz.
- Updates no longer sit at 90% for over a minute.
- The handheld no longer re-runs eGPU setup every second while XR glasses are plugged in but not in use.

0.7.106 — two new add-ons.

**New** (Setup > Extras, off by default)
- USB4 link speed: a USB4 row on the Details tab, with a warning when the cable or port runs slow.
- Support report button: makes a report for GitHub issues, with a QR code that opens a new issue on your phone; the full report is saved in the Desktop folder. No serial numbers, Wi-Fi names, IP addresses or user names.

0.7.105 — cleaner glasses pictures.

**Fixed**
- Glasses pictures in the pop-up no longer sit on white boxes: the white background is cut out cleanly.

0.7.104 — XR glasses pictures.

**New**
- XR glasses show with a proper picture on the main page.
- The glasses pop-up shows the maker's own product picture for VITURE, XREAL, ROG XREAL, RayNeo / TCL and Rokid glasses.

0.7.103 — XR glasses pop-up fixes.

**Fixed**
- The "glasses connected" pop-up shows only when the glasses are plugged in, not again and again while Game Mode is on another screen.
- VITURE glasses are shown with VITURE's own product picture.

0.7.102 — handheld sound fix.

**Fixed**
- Switching Game Mode to the handheld puts sound on its speakers (it could stay on the XR glasses).

0.7.101 — one confirmation for updates.

**Fixed**
- Update asks once (Decky's own "Update" prompt) instead of twice.

0.7.100 — updates without reloading Steam.

**Fixed**
- Updating EGPU Buddy no longer reloads Steam's whole interface (it looked like a Game Mode restart): the plugin is swapped in place through Decky's own installer, like its plugin store does, and its system files follow by themselves.
- Game resolutions also follow a screen that changes size, e.g. XR glasses switched in or out of ultrawide (before, only a switch to another screen did).

0.7.99 — best resolution and refresh rate on every screen.

**New**
- Setup > Games, "Best resolution and refresh rate on every screen" (on, can be switched off): Game Mode uses each external screen's highest resolution and refresh rate, instead of Steam's 1920x1080 for big screens. XR glasses switched to ultrawide go to 3840x1200 by themselves and back to 1920x1200 at 120 Hz when switched back; games start at the screen's size.

0.7.98 — glasses pop-up.

**New**
- Plugging in XR glasses (with the eGPU attached) brings up a pop-up with a picture of the glasses and what passthrough does: "Show in the glasses" or "Stay here".

0.7.97 — XR glasses passthrough polish.

**New**
- Setup > Games: "Games use the screen's full resolution" (on, can be switched off). Steam starts games at 1920x1080 on external screens; on a bigger one (XR glasses in ultrawide 3840x1200, 1440p, 4K) the game's Steam resolution is set to the screen's own, and put back when you switch to another screen. Resolutions you set yourself are left alone.
- XR glasses get their own icon and an XR tag; ultrawide mode shows as "Ultrawide 32:9". Other USB-C screens show as an external display.

0.7.96 — XR glasses on the handheld's USB-C.

**New**
- With the eGPU attached, XR glasses (VITURE, XREAL/Nreal, RayNeo, Rokid, Lenovo Legion Glasses, TCL NxtWear, INMO) or any screen on the handheld's USB-C are offered under "Show Game Mode on…" and in Setup > Game screen. Games run on the eGPU, the glasses get their native mode (e.g. 1920x1200 on the VITURE Beast), sound moves to the glasses' speakers and the handheld screen goes dark.

0.7.95 — handheld sound.

**Fixed**
- Playing on the handheld screen with the eGPU: no sound when the handheld's sound chip had been left in "Pro Audio" mode. It is now put back on its speaker/headphone profile.

0.7.94 — no more stuck updates.

**Fixed**
- An update that was interrupted half way (for example while a game was running) finishes by itself the next time the plugin starts, after any running game is closed.
- "Update to …" is always offered when a newer version exists, even half way through an earlier update. Before, it was hidden there and the menu could only offer a restart that installed nothing.

0.7.93 — play on the handheld screen with the eGPU.

**New**
- Setup > Game screen: play on the handheld's own screen while games run on the eGPU, or on any eGPU monitor/TV. The main page has "Show Game Mode on the handheld screen" too. Sound moves with it.

**Fixed**
- With nothing plugged into the eGPU, Game Mode used to show only a text console on the handheld. It now plays on the handheld screen with the games on the eGPU. A monitor that is plugged in but asleep or off still gets Game Mode and is woken.

0.7.92 — updates without a Game Mode restart.

**Fixed**
- Updates no longer ask for a Game Mode restart unless files Game Mode loads at startup actually changed (most updates: nothing to do afterwards).
- An update that arrives while a game is running finishes by itself once the game is closed.
- The plugin's background helpers pick up their new version right away.

0.7.91 — game-running notice.

**Fixed**
- While a game runs, a notice at the top explains that switching screens, attaching or detaching needs the game closed first (those buttons are greyed out until then).

0.7.90 — clearer screen list, one-step uninstall.

**Fixed**
- A TV that is switched off is no longer offered under "Show Game Mode on…", unless TV control can turn it on (then it says so).
- Uninstall is always available: it asks for confirmation and safely detaches the eGPU first when needed, instead of being greyed out.

0.7.89 — handheld screen stays off.

**Fixed**
- With Game Mode on an eGPU monitor, the handheld's screen could light up showing a text console (after waking from sleep, once Steam restored the brightness). It is now switched fully off.

0.7.88 — TV stays off after sleep; Performance boost removed.

**Fixed**
- Waking the handheld from sleep turned a paired TV on (onto its TV tuner). A TV that is off now stays off.

**Removed**
- Performance boost (M3): tested against standard Game Mode it did not give a clean gain (more delay on screen). It is switched off on update.

0.7.87 — Performance boost marked experimental.

**Fixed**
- Performance boost no longer claims an FPS gain: tested against standard Game Mode it is not faster at normal frame rates. It is now marked experimental and stays off by default.

0.7.86 — Performance boost (M3): eGPU games on the handheld's screen.

**New**
- Setup > Performance boost (M3), experimental, off by default: with no monitor on the eGPU, games run on the eGPU and play on the handheld's own screen, each frame packed small with PyroWave. Switch it on before plugging in the eGPU; a monitor on the eGPU is still used when one is connected. CachyOS and SteamOS.
- Correction: an earlier version of these notes claimed about 20% more FPS. That was measured against a test build, not standard Game Mode. Against standard Game Mode it is not faster at normal frame rates (about 5% slower in Cyberpunk 2077 at native 1920x1200).

0.7.85 — reset counter.

**Fixed**
- The "device was reset by its hardware" count went up on every attach and wake instead of once per reset.

0.7.84 — waking from sleep with two screens.

**Fixed**
- Game Mode could stay paused after waking from sleep when a second screen (such as a TV) was connected but not in use; the TV then showed noise.

0.7.83 — updating with the eGPU in use; the beta driver stays after an update.

**New**
- SteamOS: updating with the eGPU in use now asks first, then detaches it, installs the update and attaches it again. No reboot.

**Fixed**
- SteamOS: updating EGPU Buddy no longer switches a kept beta driver (615) back to 610.

0.7.82 — TV control tricks (optional, off by default).

**New**
- Setup > Extras (testing) > TV control tricks: choosing the TV for Game Mode turns it on and switches it to the eGPU's HDMI input. LG webOS TVs, over the network; pair once with "Find and pair TV".
- With it on, a TV showing live TV or another input is left out of the desktop until it is switched back.

0.7.81 — after the first real kernel update: two small fixes.

**Fixed**
- The post-update driver check now covers every installed kernel, not only the newest one.
- CachyOS: NVIDIA's persistence daemon no longer shows as "failed" at boot (the eGPU driver loads later, on attach).

0.7.80 — update resilience: CachyOS terminal updates can't break the eGPU driver.

**Fixed**
- CachyOS: an update that would swap or re-version the NVIDIA driver packages is stopped, with nothing changed.
- CachyOS: after an update, a broken eGPU driver is repaired before you restart, and you're told the result.
- The eGPU now stays powered while in use, as intended (NVIDIA's own rule was overriding ours).

0.7.79 — update resilience: driver ready before the SteamOS restart.

**New**
- Self-heal builds the eGPU driver for a pending SteamOS update before you restart.

0.7.78 — SteamOS updates: the driver rebuild works again; smoother attach.

**Fixed**
- After a SteamOS update with a new kernel, the NVIDIA driver is rebuilt right away instead of after a 20-minute wait.
- A SteamOS update no longer tries to install the wrong NVIDIA driver.
- Desktop attach: an app that refuses to close no longer leaves the eGPU screens dark.
- Booting with the eGPU attached returns to the last session used; without it, Game Mode.

**New**
- `sudo egpu-screen replug` brings back a DisplayPort monitor stuck on "no signal" without unplugging the cable (desktop).

0.7.77 — shutdown with the eGPU attached fixed.

**Fixed**
- Shutting down with the eGPU attached now powers off properly, instead of hanging with the screens on or rebooting (issue #1).
- CachyOS: a restart from the desktop goes back to Game Mode again.
- Desktop tray: Safe Detach no longer stops half-way.
- Game Mode status shows the screen's name instead of its port.

0.7.76 — Decky always comes back; better handling of SteamOS updates.

**New**
- Decky is restarted automatically if it stops while Game Mode is running.
- SteamOS updates and Beta channel: the display fix, the driver and Decky now repair themselves after an update.

**Fixed**
- eGPU details: each display on its own line, no more cut-off names.

The SteamOS update handling is untested on SteamOS — please report any issues.

0.7.75 — multiple displays and Game Mode display switching.

**New**
- Multiple displays: switch Game Mode between connected screens from the plugin.
- A prompt offers to switch when a new screen is plugged in.
- Each screen shows its name, port, resolution and refresh rate.
- Game Mode uses each screen's native resolution at its highest refresh rate.
- Screens are woken and switched to the eGPU's input where they support it (DDC/CI or HDMI-CEC).

**Fixed**
- Game Mode on a TV next to an ultrawide no longer uses the ultrawide layout.
- Game Mode no longer restarts in a loop with a TV connected.
- Decky no longer stays stopped after Game Mode restarts.
- A failed login no longer switches the next login to the desktop.

HDMI-CEC is untested (NVIDIA cards don't expose it on Linux).

0.7.74 — try NVIDIA's newest driver (615.78.08) from Game Mode, and go back to the tested one with one button.

**Beta driver (advanced).** Decky → Setup & updates → "Try beta driver 615.78.08". The eGPU is safely detached, NVIDIA's own
615.78.08 files are downloaded from download.nvidia.com (about 530 MB, checked against pinned checksums), the same eGPU patches
— ported to 615 — are applied and built on the device, and the eGPU is attached with it and checked. If it does not come up,
the tested driver 610.57.04 is put back and attached again by itself. If the machine resets or hangs during the test, the
tested driver is put back at the next boot, before the eGPU is used. "Return to the tested driver" goes back at any time.
Nothing of the driver is in the plugin or the release: the download stays small. A progress screen opens by itself whenever
Game Mode restarts during the install, and once with the result. Log: `/var/log/egpu-driver-trial.log`.

Tested on a Legion Go 2 (CachyOS) with an RTX 5060 Ti in an Aorus AI Box: install from the button, a game, Safe Detach and
Attach, standby, a real cable yank, Return to 610 and install again. **Not tested on SteamOS yet.**

**Also:**
- The power-off teardown from 0.7.73 now runs at the right moment: after the session and its sound server have stopped
  (in 0.7.73 it ran before them and stopped at its own sound-card safety check). Still untested on SteamOS.
- eGPU details: one line per row, shorter names ("RTX 5060 Ti", "eGPU HDMI 1").
- Fixed: after a boot with the eGPU connected, re-plugging it later could fail with "its display driver did not start".
  The boot bring-up and the plug-in hook both pause the kernel's automatic driver binding while they resize the eGPU's
  memory window; when they overlapped, the pause was never lifted. It is now always lifted.
- Fixed: a boot with the eGPU connected could end in a minute of dark screens while Game Mode restarted over and over.
  The plug-in hook and the boot bring-up worked on the card at the same time; it dropped off the bus for a moment and the
  cable-pull recovery took that for an unplug and closed the running session. Now only the boot bring-up touches the card
  at boot, and the recovery checks that the card is really gone before it closes anything.

0.7.73 — the machine powers off with the eGPU connected.

Reported on a Legion Go 2 (Z2 Extreme) with an RTX 5060 Ti in an Aorus AI Box (issue #1): Shut Down never finished —
the handheld panel and the eGPU stayed lit and only holding the power button turned it off.

Nothing in this project took the eGPU down at power-off: the kernel was left to shut down the NVIDIA and HDMI-audio
functions behind a live USB4 tunnel, with the tunnel ports pinned awake and their fatal errors masked. A new unit,
`egpu-buddy-shutdown.service`, now runs the existing detach teardown on the way down — the same
`egpu-safe-detach --teardown-only` that Game Mode's safe detach uses once the compositor is off the eGPU, which is
exactly where shutdown is after the session and Decky have stopped. No new teardown code: audio unbound with its
open-card guard, `/dev/nvidia*` released, driver unloaded, GPU PCI-removed, tunnel ports handed back.

It only acts on a real power-off/reboot, never when the unit is stopped by hand, and systemd gives it at most 60 s.
Log: `/var/log/egpu-shutdown.log`. Escape hatch: `sudo touch /etc/nv-egpu-buddy/skip-shutdown-teardown`.

**Not tested on hardware yet** — built from the report, with no machine to hand. If shutdown still hangs, the log above
says which step did not finish. The cold-boot hang on the Legion logo in the same report is not addressed here.

0.7.67 — the RTX 3080 mounts. Same driver as the 5060 Ti, fully automatic, in a different enclosure.

Verified on a Legion Go (SteamOS 3.8) with an RTX 3080 in an **Aoostar AG03**: plug in, and Game Mode comes up on the
monitor at 5120x1440@144 with HDR, handheld panel dark, sound on the eGPU — on the same open 610.57.04 driver the
RTX 5060 Ti uses. No second driver stack. From the machine's own log:

    LINK-PIN (corrected): Speed 8GT/s, Width x4
    mounted 0000:65:00.0 + display stack ready (DRM card: card1)
    HEALTH GATE OK: NVML responds        ->  NVIDIA GeForce RTX 3080, 10240 MiB, Gen 3, x4

Getting there took finding five separate faults, every one of them in this project rather than in the card:

- **The link pin set the wrong bit.** It wrote `0x003N` to Link Control 2; bit 4 of that register is *Enter
  Compliance*, set by mistake (the intent was bit 5 alone, `0x002N`). A card whose speed change does not finish inside
  Recovery falls back through Polling, sees the bit and enters compliance test mode — link dead, width 63. "This card
  cannot take a link pin" was never true. The corrected pin (masked writes, compliance cleared) holds Gen3 x4.
- **A link bounce wipes the card's BARs and nobody told the kernel.** The hardware BAR0 register read `00000000` while
  the kernel still believed `0x60000000`; every MMIO read failed and the driver reported the GPU had "fallen off the
  bus". The attach now compares the two and re-enumerates the GPU when they differ.
- **The hook unbound a healthy GPU.** A marker left by an earlier unplug never expires, and nvidia-drm coming up fires
  the hook again through udev — which then "recovered" a working card 0.3 seconds after it initialised. A GPU with a
  DRM card is never treated as stale now. This one is not specific to any card.
- **The AMD USB4 tunnel ports were asleep** (`control=auto, suspended`) — a documented fault on exactly this pairing,
  AMD Phoenix `1022:14ef` + Intel JHL9480 (CachyOS/linux-cachyos#1057). They are pinned awake while an eGPU is in use
  and released afterwards, and the host ports are masked against fatal errors *before* the card arrives, not after.
- **Re-authorizing the enclosure was the first resort** when a cold card was slow to appear — a software cable pull, on
  a root port whose fatal bits cannot be masked. It now waits with gentle rescans first.

Also: the installer now flushes to disk before it says done. A machine that hard-reset 40 seconds after an install
came back with a zero-byte privileged helper — and an empty script succeeds at everything, silently.

**Scoped on purpose.** The lean bring-up and the corrected pin apply to Ampere consumer ids only (`0x22xx`-`0x25xx`).
The RTX 5060 Ti path is byte-for-byte what was tested — including the legacy pin value, which works there only because
that card's speed change completes before the bad bit is ever evaluated. It should be corrected too, after a test.

0.7.66 — a card that resets the machine no longer causes a boot loop.

A GPU that floods the data fabric during bring-up takes the machine down again the moment the next boot touches it. The
result is a boot loop whose only exit is unplugging the eGPU — which is what happened on an RTX 3080, three failed
boots deep, with SteamOS's own recovery menu counting them.

0.7.36 removed the persistent flood lockout, and that was right: it refused attaches silently, stalled boot for
two and a half minutes, and needed a command to clear. What it should have left behind is this:

**If the previous boot ended in a sync flood, the eGPU is left alone for ONE boot.** It says so on screen, clears
itself, and the next boot tries again with no intervention and nothing to run. Pressing Attach brings it up
immediately if you want it anyway.

That breaks the loop without any of the costs that got the old lockout removed.

0.7.65 — flood protection covers the whole path, and the RTX 30 series gets a lean bring-up.

**Surprise-removal protection was only masking the root port.** The hardware accepts just some of the
mask bits there (we write ffffffff, the port keeps 035dd010) and leaves errors in UESvrt fatal — and the Thunderbolt
switch ports between the root port and the GPU were never touched at all, so an error raised on the path still reached
the fabric as fatal. A machine took a data-fabric sync flood — an instant hard reset — while the root port was
"protected".

Every bridge from the GPU up to the root port is masked now, plus the GPU itself. On a real machine the two switch
ports come back with **UESvrt=00000000**: nothing raised there can escalate to fatal.

**RTX 30 series (GA10x) gets a lean bring-up**, in both the attach hook and the boot path: no FLR, no BAR resize, no
link pin. Each of those was measured killing an RTX 3080 attach — the link pin dropped the link outright, and the FLR
left the card answering config space while every MMIO read failed, which the driver reports as "fallen off the bus".

**Scoped by PCI id (0x22xx-0x25xx) on purpose.** Blackwell — including the RTX 5060 Ti this project was built and
tested with — Ada and Turing do not match and keep exactly the behaviour they were verified with. Same driver for every
card; no second driver stack.

0.7.64 — BAR1 size comes from the card, not from the one this was developed on.

The boot path asked for a 16 GiB BAR1 and accepted nothing else — correct for the 16 GB card it was written against,
and wrong for every other GPU. A 10 GB card does not advertise a 16 GiB bar at all, so every attempt would have failed
and it would have run at the stock 256 MiB with no explanation.

The card is now asked what it supports. `resource1_resize` is a bitmask of available sizes; the largest one it
advertises is what gets requested, and "full bar or stock" means full *for that card*. Checked against three shapes:
a 16 GB card picks 16384 MB, a card whose largest is 8 GB picks 8192 MB, and one offering only 64 MB picks that.

This is the same rule as everywhere else in this project: read the hardware, never assume the development machine's
values.

0.7.63 — a cable pull on the desktop no longer dumps you into Game Mode.

Unplugging the eGPU while using the **desktop** recovered into **Game Mode**. From the machine's own log:

    SURPRISE removal detected (GPU gone from bus)
    game-mode=1
    kwin= on            <- the desktop's compositor was already dead

The recovery decides which session to bring back. A live gamescope means Game Mode — but it also treated
`gamescope-session.target` being *active* as proof, and on SteamOS that target stays active, and relaunches itself,
while the desktop is on screen. The desktop's own compositor dies instantly with the card, so by the time the recovery
runs there is nothing left to contradict it.

The session marker should have caught it, and could not: each background relaunch of the Game Mode session had
overwritten it with "gamemode" while the desktop was running.

Both ends fixed:

- **Desktop evidence now outranks the target.** A running Plasma session, or a marker that says desktop, decides;
  the target is consulted only when neither session can be identified at all.
- **The Game Mode session no longer claims the marker while a desktop compositor is running**, so it stays truthful.

The recovery also logs what it saw — "session evidence: gamescope=0 desktop=1 marker=desktop" — so a wrong choice can
be read rather than guessed at.

0.7.62 — audio actually follows the eGPU, on the paths people use.

0.7.49 moved sound to the eGPU on attach. On a real machine it did not: the picture went to the monitor and the sound
stayed on the handheld's speakers. The attach hook ran twenty-nine times on that boot and called the audio step
**zero** times — it had been wired into the desktop relogin branch only, which a Game Mode attach never reaches.

Now it runs where attaches actually happen:

- **Game Mode attach**, right after the session switches to the eGPU
- **Booting with the eGPU attached**, where the session wrapper brings Game Mode up and the attach hook's session step
  never runs at all — this path had no audio handling whatsoever

Unchanged: it sets the default output and does not own it. Change it afterwards and it stays changed.

0.7.61 — an uninstall that cannot remove a file no longer reports success.

Confirmed on the device what 0.7.59 was written against. The uninstall log from a real run:

    restored /home/deck/.local/bin/egpu-display-failover.sh
    restored /home/deck/.local/bin/nv-egpu-gamescope-session
    restored /home/deck/.config/plasma-workspace/env/00-egpu-free-nvidia-modeset.sh
    uninstall finished rc=0

Nothing was missed and nothing failed: each of those was **restored from a backup of an older copy of itself**, because
every reinstall backs up what it replaces. 0.7.59 stopped that. This release adds the other half — the part that let it
pass unnoticed:

- a removal that fails now says so ("COULD NOT REMOVE <file>") instead of printing "removed"
- and the uninstall exits non-zero, telling you to run `--verify`, rather than finishing rc=0 with the machine still
  full of files

A "successful" uninstall that leaves thirteen scripts behind is worse than one that fails honestly, because only one of
them prompts anyone to look.

0.7.60 — correction: the main-page result from 0.7.59 was not actually in it.

0.7.59's notes said progress and the result now show on the main page. That edit failed and I published the notes
regardless — the second time today I have done that. The uninstall fixes in 0.7.59 are real and were verified; the
interface change was not in the build.

It is in this one: progress appears on the main page while install or uninstall runs, and finishes with "Uninstalled.
The machine is back to how it was." — where the button is, not two pages away.

0.7.59 — uninstall now removes this project's own files, and says so where you pressed the button.

Two faults found by actually uninstalling on a device.

**Thirteen of this project's scripts survived a successful uninstall**, along with thirty-five backup files. Every
install backs up the file it replaces, so after a few updates the newest backup of a file is simply an older copy of
*our own*, and the uninstaller dutifully restored it. "Uninstall finished rc=0" and `/usr/local/sbin` still full of
`egpu-*`. A backup is now only restored when it is genuinely something that predates this project; anything of ours is
removed, and our backups are removed with it. Checked both directions: a foreign file's original is still restored.

**The result appeared three pages away.** The main page said "uninstall started" and never changed — no completion, no
failure, nothing — while the finished message sat in the setup panel behind two navigation steps. Progress and result
now show on the main page, where the button is, ending with "Uninstalled. The machine is back to how it was."

`uninstall.sh --verify` now also fails on any surviving `egpu-*` or backup file, so this class of leftover cannot pass
as clean again.

0.7.58 — stop asking for a reboot that is not needed, and stop telling people to unplug for it.

After every install the panel said "Installed. Reboot with the eGPU unplugged." Both halves were wrong.

It asked for a reboot **after every install**, changed or not: the test looked for phrases in the install log, and
`install.sh` prints "writing the kernel parameters" on every single run. It never consulted
`egpu-kernel-cmdline --check`, which already answers the question properly. On the machine this was found on, that check
returns "kernel command line: ok" — nothing was missing, and no reboot was needed at all.

A reboot is now asked for in exactly one case: the **running** kernel is missing a parameter this software needs.
Everything else an install does takes effect immediately — the driver extension merges live, the units start, and the
session picks up its pieces at the next Game Mode start.

And the eGPU no longer has to be unplugged for it. That advice dates from when booting with the eGPU attached was
unreliable; it now boots straight into Game Mode on the monitor with a full BAR1, so the message says the eGPU can stay
plugged in.

0.7.57 — uninstall now really does put the machine back.

The intended result of uninstalling is the machine exactly as it was before this was ever installed — desktop and Game
Mode both — with nothing left but the Decky plugin itself. Checking the installer line by line against the uninstaller
found two things that would not have come back.

**The boot configuration.** Installing regenerates the GRUB config, and uninstalling regenerated it again on the way
out — and a regenerated config on SteamOS comes out without the steamenv header. Without it the bootloader strips the
verbosity parameters and puts none back, and there is no timeout: a wall of console text, stopping at a menu, on a
handheld with no keyboard. Uninstalling would have left exactly the two faults that cost the most time today. The
header and the timeout are now restored on the way out, and `--verify` fails if a config is left that would stop at a
menu.

**`/etc/pacman.conf`.** Installing adds the NVIDIA userspace packages to `IgnorePkg` to pin them to the patched
modules. Nothing removed them, so the package manager would keep holding packages back for software that is no longer
installed. Uninstall now removes only those entries, never the rest of the line, and drops the line if it was empty
before. Checked against every shape that line takes, including a commented-out one, which stays untouched.

`uninstall.sh --verify` reports both, so "clean" means clean rather than "the files are gone".

0.7.56 — correction to 0.7.55, and the setup panel now matches the main page.

0.7.55's notes said the "Safe Detach first" reason also appeared in the setup panel. It did not: that edit failed and I
published the notes anyway. The main-page button described there is real and works; the setup panel still let you press
Uninstall with the driver loaded and watch it fail.

Fixed here: the setup panel's Uninstall is disabled with the same reason, so both places behave identically.

0.7.55 — Uninstall is on the main page, and says why when it cannot run.

0.7.54 moved uninstall one press closer; that was still one press too many. Asking someone to press a button that
cycles through pages to find how to remove the software is not a design, it is a scavenger hunt.

**Uninstall is now on the main page**, next to everything else, whenever something is installed.

While the eGPU is mounted it is **greyed out with the reason** — "Safe Detach the eGPU first: the system files cannot
be removed while its driver is running" — rather than hidden or silently failing. Hiding a control makes it look
missing; disabling it without saying why makes it look broken. The same reason now appears in the setup panel, which
previously let you press Uninstall with the driver loaded and simply fail.

0.7.54 — uninstall is reachable with the eGPU unplugged.

There was no way to uninstall without the eGPU connected. The uninstall button lives in the setup panel, which was two
presses deep behind a button that cycles main -> details -> setup — and the details page in between rendered **nothing
at all** when there was no eGPU status to show. So with the eGPU unplugged, the trail went: main page with no uninstall,
then an apparently empty page, and most people stop there.

Unplugged is precisely the state you are told to uninstall in.

- The main page now has **"Setup, updates & uninstall"**, one press, always present, whatever the eGPU is doing.
- The details page no longer comes up blank without an eGPU: it says so, and points at where setup lives.

The uninstall button itself was never gated on the eGPU — only on something being installed — so nothing else had to
change. It simply could not be found.

0.7.53 — one clean restart to finish an update, not a sequence of them.

0.7.52 stopped demanding a detach, but left the update to land "on the next reboot" — which in practice meant a plugin
reload, then a reboot, then the install. That is not one restart; it is several, and it looks like something went
wrong.

Now a staged update finishes inside **a single Game Mode restart**. The session wrapper installs it before the new
session takes the display, so the work happens in the black gap of that one restart — the session goes down once and
comes back updated. The panel says "Update ready — one Game Mode restart finishes it" with a button that does exactly
that, and it is refused while a game is running, because interrupting a game is not a clean restart either.

If the restart never comes, the boot path still installs it, as before. Nothing is ever left half-applied and nothing
needs unplugging.

The duplicate code path this first grew has been removed: one restart action, used by both places that need it.

0.7.52 — updating never requires unplugging the eGPU again.

Until now, updating while the eGPU was in use was reported as a failure: "Not installed: the eGPU is in use. Safe
Detach, unplug it, then install again." Being told to unplug an eGPU in order to update the software that manages the
eGPU is absurd, and it was never even true — the new payload had already been unpacked, and the boot path installs it
whenever the versions differ.

So it is now what it always was: **staged**, and it finishes by itself. Two chances to land, neither needing anything
from you:

- **On a Game Mode reload** — the previous session is gone and the new one has not taken the display yet, which is a
  real window to unload the modules, unmerge the extension, write the files and put it back.
- **At the next boot**, as before, before the eGPU is brought up.

It refuses only while the eGPU is genuinely presenting a picture, and then simply waits for the next opportunity
instead of failing. The message says what is happening: "Update staged: it finishes by itself on the next reboot.
Nothing to unplug."

0.7.51 — one version, not two.

The interface showed "EGPU Buddy 0.7.45 (system files 0.7.46, update pending)" — two version numbers, and a state the
user is expected to reason about. There is only one version of this software. If the system files need updating, the
plugin updates them; that is what the Install button is for, and it already says so.

The footer now shows a single version. Where the system files really are behind the plugin, it says what to do —
"Press Install to finish updating" — instead of printing two numbers and leaving you to work out which matters.

0.7.50 — HDMI proven on the device: 4K at 120 Hz, and the cable can be swapped live.

Swapping the display cable on a running session, on the machine rather than in theory:

    staging Game Mode output 4096x2160@120 on HDMI-A-1     (DisplayPort pulled, HDMI into a TV)
    staging Game Mode output 5120x1440@144 on DP-9         (swapped back)

The handheld panel came back on by itself during the moment when the eGPU had no output at all, and went dark again
once the TV had the picture — the protection added in 0.7.29 doing its job on a real transition rather than a
contrived one. Audio stayed on the eGPU output across both swaps, which is what choosing the sink by port
availability rather than by port name buys: DisplayPort and HDMI behave identically.

No code changes; this release records what is now verified.

0.7.49 — sound follows the eGPU, and lets go when you tell it to.

Attaching the eGPU now moves audio to the monitor on the end of the cable, in Game Mode and on the desktop, and a Safe
Detach puts it back where it was rather than leaving a dead output as the default.

**It sets the default; it does not own it.** Nothing is written to any configuration file, no sink is removed or
suspended, and a change made afterwards — Steam's audio menu, KDE's sound settings, anywhere — simply wins and stays.
Checked on a real machine: after the eGPU took the default, switching back to the speakers held at 12 and 24 seconds
with both outputs still present and usable. Software that insists on owning your audio is worse than software that
leaves it alone.

The output is found by the PCI address of the eGPU's own audio function and by its port being **available** — not by
the port's name. NVIDIA calls DisplayPort audio `hdmi-output-N` as well, so matching the name would work on one cable
and fail on the other; this works on both, and picks nothing at all rather than a dead output when the eGPU has no
available one.

0.7.48 — the first build proven end to end on SteamOS, booting with the eGPU attached.

This is the release to use. Everything before it has at least one of the faults fixed in the last few versions, and
several of them are the kind that leave a handheld with no screen.

Read from a Legion Go (the first one) on SteamOS 3.8, from the machine's own logs:

    root port 0000:00:03.1: uncorrectable errors masked      (unplug protection, at boot)
    BAR1 resized while driverless -> 16384MiB                (the full bar, first attempt)
    eGPU output card1-DP-9 answered the probe
    [surprise recovery] skip                                 (triggered, and correctly stood down)

- boots with the eGPU attached, on either USB4 port, straight into Game Mode on the monitor at 5120x1440@144 with HDR
- full 16 GiB BAR1 at boot, not 256 MiB
- handheld panel dark while the picture is on the monitor
- quiet boot, no boot menu, 13 seconds from power to network
- the session stays up, where earlier builds tore it down about ninety seconds in
- a monitor left in standby is found and driven

What is still not verified, and is the next thing to test: a from-scratch install after a full uninstall.

0.7.47 — stop telling SteamOS users their driver is unpatched when it is not.

The installer ended with "patched driver not installed. Without it a cable yank can hang the compositor" on machines
where the patched driver **was** installed and working. The check looked for a pacman package — and on SteamOS the
patched driver is delivered as a system extension, not a package, so it found nothing and assumed the worst. A user who
had already tested surprise unplug successfully on that very machine was told it was unsafe.

It now asks the modules themselves, which is the same test the privileged helper uses before it will load the display
stack: the build carries strings only this project's patches add. Verified against a real installation — the check finds
them, and the installer now says so instead.

A warning that fires when nothing is wrong is worse than no warning. People stop believing the ones that matter.

0.7.46 — the real cause of the verbose boot AND the boot menu: one missing block.

Regenerating the GRUB configuration on SteamOS drops the **steamenv header block** that SteamOS's own bootloader depends
on. Comparing a regenerated configuration against the untouched one on the other slot showed exactly what was missing:

    ## start header steamenv sub block
    insmod steamenv
    steamenv_quiet="loglevel=3 splash quiet plymouth.ignore-serial-consoles fbcon=vc:4-6"
    steamenv_noisy="loglevel=5 sysrq_always_enabled splash=verbose fbcon=nodefer"
    steamenv_verbosity=""
    timeout=0
    timeout_style=menu
    steamenv_init

SteamOS's bootloader **strips the verbosity parameters out of the kernel line** and puts back either `$steamenv_quiet`
or `$steamenv_noisy`, chosen by `$steamenv_verbosity`. Without the header those variables do not exist: it strips them
and adds nothing, so every boot is a wall of console text — no matter where the parameters are written into the
configuration. That is why putting them before, after, and in both halves of the kernel line all failed.

**The same block sets `timeout=0`.** Its absence is also what left a handheld sitting at a boot menu, needing a keyboard.
One missing block, both faults, three failed attempts at the wrong explanation.

The header is now restored after any regeneration that comes out without it, checked before the change is kept.

0.7.45 — the tray icon no longer crashes in a loop in Game Mode.

A system tray needs a desktop session to live in. Started in Game Mode there is no display it can use: Qt cannot load a
platform plugin, aborts, and with `Restart=always` that is a crash every three seconds — each one writing a core dump —
for as long as Game Mode is running. A real device had fifteen restarts and climbing, with core dumps piling up in the
journal.

It now checks first and exits cleanly when there is nowhere to put an icon, and that exit is treated as the correct
outcome rather than a failure to retry. Restarts are also capped, so any other failure can no longer become a loop.

Nothing about the eGPU path changes.

0.7.44 — 16 GiB at boot, and the eGPU session no longer tears itself down a minute after boot.

Two faults, both introduced by the boot-time BAR1 work in 0.7.38.

**The boot re-enumeration read as a cable pull.** Removing the bridge to re-size the windows fires a PCI remove event
for the GPU, and the udev rule that handles surprise removal acted on it: about ninety seconds into boot it killed
gamescope and Steam, unloaded the driver, and put the session back on the built-in screen — with the eGPU still
plugged in. That is what "the screens went black and Game Mode came back on the handheld" was. The re-enumeration now
marks the removal as deliberate, and the recovery skips it, the same way it already skips a Safe Detach.

**256 MiB was never normal, and reporting it as such was wrong.** The resize was asked for once, three seconds after the
rescan, and refused — while the very same request succeeded on the very same machine and port a minute later, straight
to 16384 MiB. The kernel simply had not finished assigning the re-enumerated bridge windows yet. It now retries for
twenty seconds after re-enumeration, and briefly before it, instead of taking the first refusal as the answer.

A full BAR is what this is for. A machine that can reach 16 GiB should not be left at 256 MiB because the question was
asked too early.

0.7.43 — the quiet boot stays fixed this time, because it repairs itself.

The verbose boot has now been "fixed" three times and come back twice. The reason is not the fix — it is that **every
install regenerates the boot configuration and undid it**. Each time, the generated file was correct when checked and
wrong again after the next update.

SteamOS's `steamenv_boot` drops `loglevel=3 quiet splash plymouth.ignore-serial-consoles` from the part of the kernel
line that `grub-mkconfig` writes them into. They have to also appear in the part it leaves alone. That is now
**verified and repaired after every regeneration**, the same way the boot-menu timeout already is: if the generated
configuration would boot verbosely, the parameters are put back into the surviving part of the line before anything
else happens. No install can quietly undo it again.

Both self-repairs are checked against the real file format, not assumed.

0.7.42 — unplugging after a boot-with-eGPU could reset the machine. Update.

**This is the one that has been resetting machines.** Root ports without Downstream Port Containment answer a cable pull
with an uncorrectable error, and the platform answers that with a data-fabric sync flood — the machine powers off and
reboots on the spot. This project masks those errors to make an unplug survivable, but the masking only ever ran inside
the **attach hook**. A machine that BOOTED with the eGPU already attached never ran that hook, so it was never
protected: the eGPU worked, and then unplugging it reset the whole system.

That is exactly what a user hit — eGPU connected at boot, unplugged it, instant shutdown and reboot — and it explains
the earlier resets recorded on the same machine.

The masking is now a first-class action applied by **every** path that brings an eGPU up, including boot, as soon as the
card is known to be there. Still by capability, never by device id, and ports that have DPC are still left untouched.

**Updating no longer demands that you unplug.** The installer refused whenever the NVIDIA modules were loaded, calling
it "eGPU in use" — but a machine that booted with the eGPU attached has them loaded with nothing using them. The only
way forward was to unplug, which on an unprotected port reset the machine: the two bugs fed each other. It now checks
whether the eGPU is actually in use — driving a display, or opened by a process — and if it is not, unloads the idle
modules and carries on. If it really is in use, it refuses as before.

0.7.41 — a partial BAR1 resize could leave you with no eGPU at all. Update if you run 0.7.38–0.7.40.

**Regression, found on a real boot.** 0.7.38 resized BAR1 at boot and accepted whatever size the kernel allowed: on a
Legion Go 1, 16 GiB and 8 GiB were refused but **4 GiB was accepted — and the driver then would not create a DRM card
at all**. A boot that would have worked at the stock 256 MiB ended with the eGPU unusable and the session on the
built-in screen. The recovery path made it worse by falling back to 4 GiB again, and by reloading the driver without
clearing the residue the failed initialisation left behind.

Now it is **16 GiB or nothing**. The sizes in between buy little and cost exactly this. If 16 GiB is refused, the
Thunderbolt tunnel is re-enumerated so the kernel sizes the bridge windows the way it does for a hot-plug, and 16 GiB is
asked for once more. If that still fails, the BAR is left at its stock size and the eGPU is used as it always was. A BAR
that somehow ends up between the two is put back down deliberately. The recovery path now clears the failed
initialisation before reloading, which is what it should have done.

**Quiet boot, for real this time.** SteamOS's `steamenv_boot` strips `loglevel=3 quiet splash
plymouth.ignore-serial-consoles` from the line it boots — measured in both orders: after our parameters they were
dropped, before them they were dropped again, while everything in `GRUB_CMDLINE_LINUX` survived untouched. They are now
restored through that variable instead. The previous release's reordering was based on the wrong conclusion and did not
fix it.

0.7.40 — attach finishes by itself after a driver build, and the reset notice is readable again.

**Plugging the eGPU in while the driver was still building did nothing.** The attach hook refuses to bring an eGPU up
against a driver that is mid-build — correctly — but nothing happened afterwards either, so the only way forward was to
unplug and plug in again, or press Attach. The build now finishes the job: if an eGPU is connected when it completes,
it attaches.

**The reset notice showed a row of boxes instead of a date** ("This device was reset by its hardware 2 times (last:
□□□□□□□□)"). The file recording those resets had been NUL-padded — data written but never flushed, which is exactly what
a hardware reset leaves behind — and the raw bytes went straight to the interface. Control characters are now stripped
before the text is used, and a damaged file is repaired in place.

Tested on a Legion Go 1 with the eGPU moved to the **second USB4 port**: it enumerates behind the other root port and
reaches a full 16 GiB BAR1 there, the same as the first.

0.7.39 — the second USB4 port works on any machine, not just the one it was written on.

Clearing PCIe Downstream Port Containment is what lets a USB4 port build a PCIe tunnel after the link has been
contained — on the development handheld, the **second** USB4 port would not form a tunnel at all without it. That fix
was gated to a single device ID (`1022:150a`, Strix Halo), so on every other machine it silently did nothing. A Legion
Go 1 is AMD Phoenix: the gate matched nothing there, and the clear never ran on either of its two USB4 ports.

It is now found by what the port *is*: a host root port that is a USB4/Thunderbolt tunnel bridge, with a DPC capability
discovered by walking its capability list. No device IDs.

Restricted to **host** root ports on purpose. Matching any tunnel bridge also caught the eGPU enclosure's own
Thunderbolt switch, which is not ours to write to. Verified on a real machine: it now finds exactly the two USB4 root
ports and nothing else.

0.7.38 — booting with the eGPU attached now gets the full 16 GiB BAR1, not 256 MiB.

Hot-plugging an eGPU has always produced a 16 GiB BAR1. Booting with it attached produced 256 MiB, and the resize was
refused with `write error: No space left on device`. The difference is not the card and not the driver: it is *when* the
device appears. A device that arrives after boot is placed in bridge windows sized with the reserve from
`pci=hpmemprefsize`; a device that is already there at boot keeps the windows firmware assigned for the BARs it had —
and a 16 GiB window, which must also be 16 GiB-aligned, does not fit in them.

So boot now makes itself look like a hot-plug: when the resize is refused, the eGPU's Thunderbolt subtree is taken down
and enumerated again, the kernel sizes the bridge windows afresh, and the resize is retried. Nothing is displaying at
that point in boot, so there is no session to disturb. Removing only the GPU is not enough — its parent bridge keeps its
window — so the bridge below the root port is what goes and comes back.

**It will not do this to hardware that is not yours.** The re-enumeration is refused unless every PCI function behind
that bridge is either part of the tunnel or the eGPU itself. A dock, a drive or a display controller sharing the path
stops it, by design: taking a bridge down takes everything under it with it. Checked against a real machine's topology,
where the tree also contains bus directories and PCIe port services that are not devices at all.

If the resize still cannot be done, the eGPU is used anyway at the smaller BAR — that has not changed since 0.7.34, and
the log now says what actually happened at each step instead of failing silently.

0.7.37 — quiet boot restored, and the handheld panel goes dark when the session starts on the eGPU.

**Every boot had become a wall of console text.** This project appends its kernel parameters after the distribution's,
and SteamOS's `steamenv_boot` rewrites the tail of that line — with anything appended behind them, it dropped
`loglevel=3 quiet splash plymouth.ignore-serial-consoles` entirely. The stock configuration keeps those four last, so
ours now go **before** them instead of after. Verified by comparing against the untouched configuration on the other
SteamOS slot, which is where the correct layout came from.

**The handheld panel stayed lit when the machine booted straight onto the eGPU.** Turning it off only ever happened on
the hot-plug switch path, never when the session started on the eGPU in the first place — so a boot with the eGPU
attached left the panel glowing behind a picture on the monitor. The session now applies the same rule: if the picture
is on an eGPU output, the panel goes dark. It cannot strand you, because the panel is only ever darkened when an eGPU is
actually mounted.

Also: the boot-time BAR1 message no longer claims Game Mode will fall back to the built-in screen. It says what is
actually true — the eGPU is used anyway, at lower bandwidth over Thunderbolt.

0.7.36 — the flood lockout is gone.

When the platform reset itself while the eGPU was connected (an AMD "data fabric sync flood"), this software set a
persistent lockout and refused every later attach until the user ran `egpu-rearm`. The intent was to break a reboot
loop. In practice it cost far more than it prevented:

- plugging the eGPU in did nothing, with no obvious reason why
- boot stalled for two and a half minutes waiting for a GPU it had already decided not to bring up
- and the way out was a command, on a device that may have no keyboard

The loop it guarded against is escaped by unplugging the eGPU — one action, obvious to anyone holding the device. So
the lockout is removed: an attach is never refused because of a past reset, and boot never waits on one.

**The reset is still recorded.** `flood-history` is what tells the interface that this machine resets when the eGPU link
drops, which is why it keeps a standing "always Safe Detach before unplugging" note. That record costs nothing and is
worth keeping; the refusal was not. Leftover lockout state from an older version is cleared automatically.

0.7.35 — this software could leave a handheld sitting at a boot menu. Update.

**A SteamOS machine could be left needing a keyboard to boot.** Applying the kernel parameters regenerates the GRUB
configuration with `grub-mkconfig` — and on SteamOS the result comes out with **no timeout directive at all**, so GRUB
waits at a menu forever. SteamOS's own configuration is not produced by `grub-mkconfig`, so it never had this problem
until this project regenerated it. On a handheld with no keyboard that is indistinguishable from a dead device; it
happened to a user, who had to find a keyboard to get the machine to boot, twice.

Fixed in two ways, because this one must not come back:

- The drop-in this project writes now also pins `GRUB_TIMEOUT=0` and `GRUB_TIMEOUT_STYLE=hidden`, so any regeneration —
  by us, or by anything else — produces a configuration that boots straight through.
- After regenerating, the generated file is **checked**: if it has no timeout directive, one is written into it. A
  config that stops and waits is never left behind.

**Boot no longer stalls for two and a half minutes after a hardware reset.** When the flood lockout is set — the guard
that pauses eGPU attach after the platform resets itself — the boot-time mount still waited 90 seconds for a GPU that
the lockout had already refused to bring up, while holding the login manager back. A user saw "A start job is running
for Session-independent eGPU compute mount (2min 39s)" and read it, reasonably, as a failed boot. It now skips
immediately and says so, and the unit's timeout no longer exceeds what the helper can use.

The hotplug memory window stays at the value that has always been shipped. Raising it was an untested guess at a
performance setting, and nothing depends on the BAR size any more.

0.7.34 — a small BAR1 no longer costs you the eGPU.

Booting with the eGPU attached still landed on the built-in screen after 0.7.32, and the reason was a requirement that
should never have been one.

**Game Mode refused the eGPU unless BAR1 had been resized to 16 GiB.** That is a performance limit, not a health check.
BAR1 can only be resized while the GPU has no driver bound, and on some boots it cannot be resized at all — the kernel
answered `write error: No space left on device`, because a 16 GiB BAR must be 16 GiB-aligned and shares the hotplug
window with the GPU's other BARs. So a perfectly healthy eGPU with the monitor connected sat unused while the session
ran on the handheld screen. The development machine this project was built on runs with ReBAR off entirely and is fine.

The readiness gate now asks what actually proves the GPU is alive — NVML responding, which a wedged initialisation
cannot do — and treats BAR1 as advisory, logging "BAR1 is 256MiB, not resized (lower performance over Thunderbolt, but
the eGPU is used anyway)".

Two supporting fixes:

- **The boot-time resize was failing silently.** It ran immediately after the FLR, while the GPU still reads as a zombie,
  and the helper refused it — but the loop threw the error away, so the log said nothing. It now waits for the device to
  come back and **logs the refusal reason** if it still will not resize.
- **The hotplug memory window is requested as 32 GiB instead of 16 GiB**, which gives a 16 GiB BAR room to be placed at
  boot, and the older copy of these parameters is removed from the base bootloader config so a stale value cannot sit
  next to the new one. This only affects performance; nothing depends on it any more.

0.7.33 — a stale DRM card no longer black-screens Game Mode.

Found live on a Legion Go 1 that booted to a black screen with the eGPU attached. Game Mode was not merely failing to
use the eGPU — the session was **crash-looping**, restarting every four seconds, which is why nothing was ever drawn.

A GPU can expose more than one DRM card. A driver reload, or a remove-and-rescan cycle, leaves a stale card behind that
has **no connectors on it at all**. On the failing machine `card1` and `card2` both belonged to `0000:65:00.0`, and only
`card2` carried the monitor. Everything in this project picked the *first* card under the GPU, so gamescope was aimed at
the dead one, exited immediately, took the whole session down with it, and systemd started the cycle again.

The rule is now: **take the card that has connectors**, in all five places that resolve one (the Game Mode session, the
display profile helper, the desktop autostart, the attach hook and the mount helper). A card with no outputs is never
chosen while one with outputs exists.

The visible symptom of this bug was every session service failing with "Failed to load environment files" — the stock
session writes that file only once gamescope reports its displays, and gamescope never got that far.

0.7.32 — booting with the eGPU attached now actually routes Game Mode to it.

Found on a real Legion Go 1 with an RTX 5060 Ti: the machine booted with the eGPU plugged in and the monitor switched
on, the eGPU mounted correctly, its display was connected — and Game Mode still came up on the built-in screen. The
session wrapper waited 25 seconds and gave up.

The reason was **BAR1 = 256 MiB**. Game Mode's readiness gate requires the resized BAR, and BAR1 can only be resized
while the GPU has no driver bound. The boot path deliberately skipped the resize and loaded the driver immediately, so
by the time anything else ran, the window had closed — and no amount of waiting could change it. A hot-plugged eGPU was
fine, because there the GPU is driverless when the resize happens. Only the boot-with-eGPU case was broken, which is
exactly the case nobody had tested.

The boot path now resizes BAR1 while the GPU is still driverless, before loading the driver.

The old rule that produced this ("no ReBAR at boot") came from one platform where a large BAR stops the driver
initialising. That is now handled by **detection instead of denial**: if the driver does not create a DRM card with the
resized BAR, the BAR is backed down to its original size and the driver is loaded again, so such a machine ends up
exactly where it was before rather than with no eGPU at all.

0.7.31 — drive the signal, because on many monitors the signal is what ends standby.

Two corrections, both from a live failure: a machine booted with the eGPU attached and the monitor in standby, and
nothing ever came up on either screen.

**The eGPU was not pushing a signal out at all.** A monitor in standby does not answer detection, so its connector read
"disconnected", so no compositor would put a mode on it, so no signal was driven — and the monitor had nothing to wake
up for. Asking politely in a loop could never break that circle. Now, when the probe gets no answer, the connector is
**forced on**: the kernel reports it connected, the compositor drives a mode, and that signal is what brings the monitor
back. The monitor's own reply (its EDID appearing) is taken as proof it really woke; if nothing replies after 20 seconds
of driven signal the force is released and the session stays on the built-in screen.

**The built-in panel now follows whether the eGPU mounted, not whether a monitor was detected.** Detection is the wrong
thing to hang it on, for the reason above. If the eGPU mounted, the panel goes dark and the picture is on the eGPU. The
panel only comes back if the eGPU failed to mount. The one thing still refused is darkening the panel when no eGPU is
mounted at all, which is what leaves a machine with no screen and no way back in.

0.7.30 — a monitor in standby counts as connected, and gets driven.

Correction to 0.7.29. That release would only turn the built-in panel off if an eGPU display was already **lit**, which
is the wrong test: a monitor in standby, or with its panel switched off, is still connected — it answers on DisplayPort
AUX / DDC and it wakes the moment a signal is driven at it. Requiring it to be lit first would refuse the very handover
that wakes it, and would keep the session on the built-in screen for a display that was perfectly available.

The test is now **connected, after asking**: every eGPU connector is probed first ("detect" makes the driver query the
monitor), and any connected output on a card that is not the built-in GPU counts. So a sleeping or panel-off monitor is
found, the session moves to it, and the signal wakes it.

The protection is unchanged for the case that caused the trouble: with no eGPU display connected at all, the built-in
panel is not turned off, and the machine is never left with no screen.

Checked on a machine whose only external display hangs off the built-in GPU: still refused, because that display is not
the eGPU's and darkening the panel for it would be wrong.

0.7.29 — the built-in screen is never turned off unless an eGPU display is actually lit.

**Update before booting with the eGPU attached.** A user booted with the eGPU plugged in and the monitor in standby and
ended up with **both screens dark**, on a machine that was otherwise working.

What happened: with the monitor asleep, no eGPU connector reported "connected". After waiting 90 seconds the switch-over
went ahead anyway, on the theory that the monitor was merely asleep and would light up later. The compositor relogged
onto the eGPU, the built-in panel was handed over and darkened — and the monitor never woke. No screen, no way back in.

Three fixes, smallest first:

- **`egpu-panel off` now refuses** unless a display on a card other than the built-in GPU is actually lit. That is the
  rule in one place, so every caller gets it; the deliberate teardown paths that darken the panel while they still own
  the picture pass `EGPU_PANEL_FORCE=1`. Verified on a machine with no eGPU: "refusing to turn the built-in panel off:
  no eGPU display is lit to replace it".
- **The 90-second wait no longer stages a session with nothing to show it on.** If no eGPU output answers, the session
  stays on the built-in screen and says so. That is safe *and* self-correcting: switching the monitor on fires a DRM
  hotplug that moves the session across by itself.
- **If the monitor disappears mid-switch**, the handover now puts the built-in panel back and re-enables it, instead of
  turning it off and leaving nothing.

**Booting with the eGPU attached and the monitor asleep also works now.** The driver always came up at boot, but a
monitor in standby does not assert hot-plug, so its connector read "disconnected" and the session went to the built-in
screen. Boot now forces a connector probe (the driver asks the monitor over DisplayPort AUX / DDC): a sleeping but
powered monitor answers and the eGPU gets the session. A monitor that is genuinely switched off still answers nothing,
the machine boots on the built-in screen as it should, and switching the monitor on moves the session over.

0.7.28 — the "not an eGPU" rule is vendor-neutral, and uninstall really does remove everything.

**The safety rule no longer hard-codes NVIDIA.** 0.7.27 refused to act on anything that was not an NVIDIA GPU, which
would have blocked AMD and Intel eGPUs from ever working. That was a sledgehammer. The rule is now the same one
`egpu-detect` has always used, and it is about being an eGPU, not about being NVIDIA: **a display-class PCI device that
does not drive the built-in panel.** Vendor-specific checks stay where they belong — in the driver actions that really
are NVIDIA-only.

What it refuses, checked on a live machine: the built-in GPU ("is the built-in GPU, not an eGPU") and a non-GPU device
such as the NVMe controller ("is not a GPU (PCI class 0x010802)"). Neither refusal mentions a vendor. An empty address
is still fine — that is an eGPU that has not enumerated yet. The same vendor-neutral test now decides which displays
belong to the eGPU, so a USB-C monitor or XR glasses on the built-in GPU can never be claimed by the eGPU path.

**Uninstall was leaving things behind.** It removed the installed files but not what this project writes at runtime, so
a reinstall was never really a fresh install. Now also removed: `/etc/nv-egpu-buddy`, `/var/lib/nvegpu` (lockout and
learned-device state), the installed GBM gamescope in `~/.local/gamescope-gbm`, `~/.local/lib/nv-egpu-buddy`, the
gamescope output routing file in `~/.config/environment.d`, and the project's logs.

**New: `uninstall.sh --verify`** lists anything still on the system and exits non-zero if there is any, so a clean
uninstall can be proven before reinstalling from scratch. When the uninstall came from the Decky plugin it reports the
plugin and its installed copy as deliberately kept — the plugin cannot delete itself mid-run, and it is what you
reinstall from.

0.7.27 — one rule, enforced at the root: hardware that is not an eGPU is never touched.

Every privileged action now refuses outright if the device it was pointed at is present and is not an NVIDIA GPU. That
is checked once, at the root-owned boundary that every attach, detach, reset, power and bus operation goes through, so
it holds for all of them at once instead of relying on each caller getting it right. An address with nothing at it is
still fine — that is an eGPU that has not enumerated yet, and waiting or rescanning for it touches nobody else's device.

Verified against the built-in GPU: `remove-gpu`, `reset-gpu`, `dpc-off`, `load-nvidia` and `status` all refuse with
"is not an NVIDIA GPU (vendor 0x1002); refusing to touch it".

The recovery tool no longer resets a hard-coded bridge either. It finds the GPU by vendor and class, takes that card's
own parent bridge, and refuses the Secondary Bus Reset if anything that is not part of the eGPU sits behind it — a bus
reset hits every device under the bridge, so a dock or a drive there must never be caught by it.

0.7.26 — an external display is never mistaken for an eGPU, and a dock is never mistaken for an enclosure.

Follow-up to 0.7.25, from auditing every place that decides "there is an eGPU here" rather than waiting for the next
report. Two more classes of mistake were found, both able to affect people who own no eGPU at all.

**A display was attributed to an eGPU by address alone.** Every "is this monitor the eGPU's?" test compares the card
driving the connector against one PCI address. If that address was wrong — and until 0.7.25 it could fall back to the
development handheld's slot — an ordinary external display was handed to the eGPU path. Demonstrated on a machine with
no eGPU: forcing the wrong address made the Game Mode session claim the DisplayPort output of the built-in GPU. The
ownership test now also requires that the card really is an NVIDIA GPU, checked where ownership is decided and not only
where the address is resolved, so a wrong address can no longer produce a wrong answer. The same check was added to the
attach helper.

**A Thunderbolt dock was treated as an eGPU enclosure.** Any USB4/Thunderbolt device arriving fires the same event as
an eGPU box. With no GPU behind it, this software would clear the port's error containment, **de-authorize and
re-authorize the device** — which drops a dock and any display attached to it — and rescan the bus, on every plug. At
boot it would poke the bus and wait 30 seconds for a GPU that was never coming. Now:

- A device that has been through the full bring-up three times without ever producing a GPU is left completely alone
  from then on. Three, not one, because a real enclosure's PCIe tunnel is slow and racy and can genuinely miss a plug.
- Any successful attach clears that judgement, and **pressing Attach always tries anyway** regardless of it.
- The boot path does not poke the bus or wait at all on a machine where no eGPU has ever attached. A dock-only machine
  boots straight through.

Nothing here changes behaviour on a machine with a working eGPU.

0.7.25 — with no eGPU connected, this software now does nothing at all.

**Update if you use any other external display: a USB-C monitor, a dock, or XR display glasses.**

Several components fell back to the development handheld's PCI address (`0000:62:00.0`) when no NVIDIA GPU was
detected, instead of concluding that there is no eGPU. On another machine that slot can hold something else entirely,
and one component collapsed an empty address into a path that always exists — so an ordinary external display could be
treated as an attached eGPU. The visible result was the software rearranging a display layout it has no business
touching: the built-in panel forced back on as the primary screen while you were using glasses or a USB-C monitor, and
Game Mode waiting on an eGPU that was never there.

Fixed in the four components that run by themselves:

- **The display failover watcher** now stays completely idle unless an NVIDIA GPU is on the bus or it was the one that
  darkened the built-in panel. It was the component that pushed the panel back to primary, at 5-second intervals,
  against whatever you had set up.
- **The desktop display autostart** no-ops when there is no eGPU, rather than acting on a path that always exists.
- **Game Mode** checks the vendor of the device it finds before believing it is an eGPU, so an unrelated device in that
  slot no longer costs a 25-second wait at session start.
- **The display profile helper** takes the fallback address only when that slot really holds an NVIDIA GPU.

No hardware value is assumed anywhere in these paths any more: the eGPU is found by vendor and class, or it is absent.

Found by a user running external display glasses on a Legion Go 2 with no eGPU attached.

0.7.24 — critical: a detach could leave the machine unable to start any Vulkan game.

**Update immediately if you have ever used Safe Detach or unplugged the eGPU.**

While the eGPU is attached, the session is pinned to the NVIDIA Vulkan driver (`VK_DRIVER_FILES`). Detaching hides that
driver file, as it must, because the card is gone — but nothing cleared the pin. The Vulkan loader then reports
`vkCreateInstance: Found no drivers!` and **every Vulkan game fails to start**, on the built-in GPU, with the eGPU not
even connected. Games hang on Steam's launch screen or crash immediately, and nothing points at this software as the
cause. A second variant set the same variables to an empty string, which the loader also reads as "no drivers at all".

Fixed in all three paths that move you back to the built-in GPU: Safe Detach, the desktop Safe Detach tool, and the
surprise-unplug recovery. They now clear the pin so the loader finds the built-in GPU's driver again.

**Already affected machines repair themselves.** Every session start now checks whether the Vulkan pin names a file
that exists, and clears it if not. That runs in both Game Mode and the desktop, so a reboot or a session restart is
enough; no manual repair and no reinstall. A valid pin is left alone.

Found on the development machine after a detach, by a user who reported that every game had started failing.

0.7.23 — everything SteamOS: a real device found what a container could not.

Tested end to end on a Legion Go (SteamOS 3.8, kernel 6.16 valve) with an RTX 5060 Ti in an AORUS TB5 box on a
5120x1440@144 ultrawide: install, driver, attach, a game in Game Mode, Safe Detach, replug, surprise unplug, and the
same again on the desktop. Every fix below came from that session. **Nothing changes on CachyOS / Legion Go 2 unless
it is named as a fix there.**

**The eGPU could never attach on a clean machine.** The display half of the driver was only loaded when
`/etc/nv-egpu-buddy/surprise-removal-safe` said `yes` — a file created by hand on the development machine and shipped
by nothing. Everywhere else the attach loaded the compute driver, said "display stack ready", and Game Mode fell back
to the handheld screen after a 25 second wait. The proof is now read from the installed modules themselves (strings
only this project's patches add), so it is true wherever the patched driver really is installed.

**The desktop ran on both GPUs instead of the eGPU alone.** `~/.config/plasma-workspace/env/00-egpu-free-nvidia-modeset.sh`
— the hook that pins the compositor to the eGPU and keeps the built-in GPU out of the session — also existed only on the
development machine. That hook *is* the anti-crosstalk mechanism; without it the desktop came back extended across both
GPUs after an attach. It is now part of the install.

**Game Mode composited on the built-in GPU.** Where the distribution's gamescope carries file capabilities (SteamOS),
the Vulkan loader ignores the environment this project uses for NVIDIA routing. The session now names the eGPU on the
command line instead, where capabilities cannot strip it.

**The picture was corrupted on SteamOS** because the GBM-scanout gamescope is built on CachyOS and cannot run there, so
the session silently fell back to the distribution's. A SteamOS build is now shipped, and the installer picks whichever
shipped build actually runs on the machine, by trying them, not by distribution name. If none runs it builds one on the
device. Both builds link the system EDID library so HDR metadata is read the same way everywhere.

**The Steam UI was 1080p on a 5120x1440 display.** SteamOS's session script hardcodes an inner resolution; it is now
dropped when this project stages a native canvas, so the UI follows the monitor's real mode.

**Login manager, sessions and Safe Detach.** All session pinning wrote CachyOS's login-manager file, which SteamOS
ignores, so a desktop Safe Detach came back in Game Mode and could not finish. One helper now detects the login manager
and the real session file names on both. The pin is released once the session it was for has returned, so "Return to
Gaming Mode" is not overridden. The password-less sudo rules were being outranked by SteamOS's own `wheel` rule because
of the file name; they now sort last and apply, which is what the desktop app's Safe Detach needs.

**Decky vanished after a detach.** Its backend holds `/dev/nvidia*`, so the driver unload killed it and nothing brought
it back: Game Mode returned with no plugins at all. Both the planned detach and the unplug recovery restart it now.

**A cable pull reset the machine.** On a USB4 root port without Downstream Port Containment the surprise removal raised
a fatal error and the platform answered with a data-fabric sync flood, i.e. an instant reboot. The attach now masks the
uncorrectable errors that port accepts and makes them non-fatal, by capability, so ports that have containment (Legion
Go 2) are untouched. With that in place the same yank recovered in eight seconds with the session back on the handheld.
If a reset does happen, the automatic attach pauses, says so, and the plugin offers Repair; every such reset is
remembered and the plugin keeps a standing "always Safe Detach" note for that machine.

**The handheld panel stayed lit and black in eGPU mode.** Turning it off gave up whenever anything held its graphics
card, which is always true in eGPU mode. The backlight is now powered down and zeroed regardless, and restored on the
way back.

**Desktop app and launchers.** The app is a native Qt/QML window with a system-tray icon instead of a browser tab
(SteamOS has no WebKitGTK), the tray runs as a user service so it survives the compositor restarts this project
performs, and "EGPU Buddy" and "Safely Eject eGPU" are installed to the menu and the desktop. Re-attach reports what
happened instead of failing silently.

**Also:** the plugin's update backup no longer lives inside Decky's plugin folder, where Decky loaded it as a second
copy of the plugin and kept running the old version after every update; the driver extension ships this project's own
driver package files (modprobe options, hotplug rule) without dragging a compiler along; the unplug recovery waits for
a working display before restarting Steam, so no "cannot open display" dialog; card numbers, the dock and the audio
route are looked up instead of assumed, so a machine that enumerates its GPUs the other way round works.

0.7.22 — SteamOS: installing again over a working install no longer fails; updates are plugin first, system files second.

- **SteamOS, found on a real Legion Go with 0.7.21:** the first install went through and the driver extension merged,
  but any later install (update, repair) failed with `cannot remove '/usr/local/sbin/...': Read-only file system`. On
  SteamOS `/usr/local` belongs to the system partition, and a merged system extension turns all of `/usr` into a
  read-only overlay. The installer and the uninstaller now unmerge the extension first and merge it again on every
  way out; they refuse (changing nothing) while the NVIDIA driver is loaded: Safe Detach and unplug first.
  The test container had mounted `/usr/local` separately, which SteamOS does not do; it now matches the device,
  reproduces the 0.7.21 failure and passes with 0.7.22.
- **An update is two separate jobs, plugin first:** the plugin replaces itself (seconds) and Decky restarts; the new
  plugin then installs the system files it carries, with its own code and its own progress view, and reports the
  result in a notification. Old plugin code no longer drives a newer installer. If the second half cannot start
  (a game is running), the first page offers **Update system integration**.
  Updating *from* 0.7.21 or older still runs in the old order once, because that plugin's code is what runs it.
- The log of the previous install run is kept (`/tmp/egpu-buddy-setup.log.prev`): a retry no longer erases the first
  failure.
- Nothing in the attach, detach or recovery paths changed; CachyOS / Legion Go 2 behaviour is untouched.

0.7.21 — SteamOS: fix for the install failure found on a real device; an honest progress bar; a visible finish line.

- **SteamOS, found on a real Legion Go:** the driver compiled, then the install stopped at `overlay: case-insensitive
  capable filesystem ... not supported`. SteamOS formats `/home` as ext4 with case-folding and its kernel's overlayfs
  refuses directories there, which also rules out a directory-based system extension. The extension is now one
  squashfs image (about 520 MB instead of a 1.5 GB directory) and the module dependency step works on tmpfs. If you
  hit this: press **Repair**; the compiled driver is reused, it takes about a minute. Verified in the test container
  (now with a case-folding `/home`); the merged extension is still unconfirmed on a real device, see `TESTED.md`.
- A failed driver step no longer ends in "done": the installer says the driver was not built and the plugin shows it,
  with a **Repair** button, until the driver really is there. The state is read from the system, so it is the same
  after closing the menu, a Decky restart or a reboot.
- The message when you plug the eGPU in without a driver now says what to do (wait for a running build, or Repair).
- **Much shorter driver build on SteamOS:** the compile ran on one CPU core (makepkg's default); it now uses all of them.
- **Progress bar:** percentages follow measured time per stage, the compile advances with its real output, the line
  under the bar is a short plain label that fits, a running clock shows it is alive, and the expected duration is
  stated before you start and while it runs.
- **Finish line:** a notification appears when the install ends, also when the menu was closed or Decky restarted
  meanwhile.
- **Updates:** the update button only appears when a newer release was detected and the setup is complete; a first
  install is never mixed with an update. A plugin left behind by an interrupted update is brought level on its own,
  without reinstalling the system files.
- Nothing in the attach, detach or recovery paths changed; CachyOS / Legion Go 2 behaviour is untouched.

0.7.20 — one click really is one click: no separate "Apply kernel parameters".

- The install always wrote the kernel parameters as its last step, yet the plugin showed a second "Apply kernel
  parameters" button: after every install until the reboot (it only looked at the running kernel), and after an install
  that had died before its last step. Now the first page says **Reboot to activate** when the parameters are written
  but not active yet, and an incomplete setup is handled by the one Install / Repair button. The Apply button is gone.
- The installer now checks that the parameters are **persisted in the bootloader configuration**, not merely present in
  the running kernel. On the development machine the boot entries had been edited by hand while the file they are
  regenerated from still held an older set; a kernel update would have brought the old parameters back unnoticed.
  `egpu-kernel-cmdline --written` / `--pending` report these states.

0.7.19 — plugin: a calm first page; the disclaimer is a dialog, not a banner.

- The first page shows the eGPU state and the controls. When something needs you there is one short neutral line and
  one button; the explanation is in the dialog that opens. No coloured paragraphs; colour is kept for a failure and for
  the live attach/detach status.
- The untested-hardware notice is a dialog that must be accepted once, before the first install **or update**, also
  on a machine where an earlier partial install had let it slip past. It no longer sits on the first page; the Setup
  page keeps the note, together with the kernel-parameter details.
- One button per job: the separate "Update now" pair only appears when a newer release exists (it used to show next to
  "Update system integration" for the same version).
- On SteamOS the dialog states the real duration (15-20 minutes the first time).
- With automatic updates switched on, untested hardware still never installs in the background before the notice was
  accepted.
- Each release page now carries only its own notes (all existing pages were rewritten accordingly).

0.7.18 — updates are opt-in, and the update controls are where you can find them.

- **Automatic updates are off by default.** A new release is announced on the first page with an Update button; it
  installs by itself only if you switch Automatic updates on in Setup. (Anyone who had switched it on keeps that.)
- **Check for updates** is now a button at the bottom of the plugin's first page. Before, it was only on the Setup page,
  which is reached by pressing the top button twice, and was reported as missing.

0.7.17 — SteamOS: the patched driver without touching the 5 GB system partition; self-healing across OS updates.

- Measured on Valve's SteamOS 3.8.14 image: 870 MB free on the system partition, the tested driver needs 1.5-2.1 GB,
  `/var` is 256 MB, no compiler, and Arch's 610.57.04 userspace needs `egl-wayland2`, which SteamOS 3.8 lacks. The old
  approach could not work there. Patching SteamOS's own 575 driver was ruled out: the hot-unplug patches do not apply.
- New on SteamOS: the same tested 610.57.04 driver is built in a SteamOS build environment on `/home` against the
  exact running kernel and delivered as a systemd system extension on `/home`; kernel parameters as a GRUB drop-in;
  the integration's `/etc` files registered with the OS updater; the self-heal service re-activates the extension at
  boot and rebuilds the modules after an update that brings a new kernel. See README, "Surviving OS updates".
- **On SteamOS only**, the attach script refuses to bring the eGPU up while the driver or the kernel parameters are
  missing (the window after an OS update) and says so in the plugin. No other system gets this gate.
- Nothing SteamOS-specific is applied elsewhere: on CachyOS and Arch the distro's own NVIDIA packages are kept, the
  driver step pins nothing when the installed userspace already matches, and attach/detach behave as in 0.7.16.
- The userspace packages are installed as checksum-verified local files instead of by URL (an older keyring does not
  know newer packagers).
- Safe Detach hides the NVIDIA userspace with bind mounts where `/usr` is read-only.
- The plugin runs the installer in its own systemd unit: a Steam or Decky restart no longer kills a long install.
  Install and uninstall from the plugin need no password.
- The plugin re-checks for updates when it is opened and the last check is older than ten minutes (the hourly timer
  only counts awake time, so after a night of sleep it showed a stale "up to date").
- Uninstall also removes the driver extension, the build environment, the keep-list and the GRUB drop-in.
- The installer no longer treats a failed udev/systemd/user-session reload as fatal (install at boot, chroot).
- Verified in a container built from Valve's image (TESTED.md). **Not yet run on a real SteamOS device.**

0.7.16 — first real SteamOS install attempt (Legion Go, SteamOS): install failed; fixed. Untested-hardware notice.

- **"Install failed (rc 1)" on SteamOS.** Near its end the installer records the installed NVIDIA package versions for
  the self-heal. On a system where `nvidia-utils` is not installed the version query fails, and under the installer's
  strict error mode that one failed query ended the whole install, just before the kernel parameters were written
  (everything before it had been installed). Fixed; the installer was audited for the same pattern.
- **SteamOS ships pacman without a keyring**, so every package step failed ("keyring is not writable", "required key
  missing"). The installer now initialises and populates the keyring once when it is missing, and the driver step
  installs the kernel's matching `-headers` package by itself.
- **Untested-hardware notice (requested earlier, missing from the stable line until now).** The plugin, the `.run` and the
  terminal install compare the machine with the one tested configuration (Legion Go 2, RTX 5060 Ti, CachyOS); when
  anything differs they say what, state that the project has not been tested there and that you install and test at
  your own risk, and install nothing until you accept. The plugin keeps a one-line reminder on its first page.
- Honest status for SteamOS: still **experimental and unverified**. SteamOS's repositories carry NVIDIA 575.64.05, the
  patched driver here is 610.57.04; the installer pins the 610 userspace from the Arch archive and builds the patched
  modules for Valve's kernel, and none of that has been confirmed on a SteamOS machine yet.

0.7.15 — games black after a re-attach, and the cable-yank recovery, both fixed and verified on real replugs.

- **Every game black (or crashing at launch) after re-attaching the eGPU, until a reboot.** The Steam UI was fine, games
  rendered on the eGPU but never reached the screen. Cause, A/B-tested four times on one boot: resizing the GPU's memory
  window (256 MB -> 16 GB) right before the driver loads leaves the card in a state only a fresh enumeration clears. A
  cable pull resets the window to 256 MB, so every replug ran into it. The attach now skips the resize when the window
  already is 16 GB (software re-attach), and after a real resize removes and re-scans the GPU once and resets it again
  before the driver loads (about two seconds, no session involved). Verified: Safe Detach -> unplug -> replug -> play.
- **Cable yank in Game Mode.** The recovery could not tell it was in Game Mode once gamescope had died with the card,
  took the Desktop route (three relaunches over four minutes, measured), and left Desktop display variables
  (WAYLAND_DISPLAY, DISPLAY, KWIN_RENDER_NODES) in the user environment until the next reboot, which by itself made
  game windows invisible. Now: the session records its type, the recovery detects it first, applies no Desktop routing
  in Game Mode and clears any stray variables, never touches the relaunched session, and the session script stops
  waiting as soon as the eGPU leaves the bus. One relaunch, no Steam restart. The Game Mode attach clears the same
  variables as a second line of defence. Verified: yank -> handheld back -> replug -> play.

0.7.14 — two attach fixes found while testing on the eGPU.

- **Panel stayed on next to the eGPU display after an automatic hot-plug (Desktop).** The attach script's panel-off
  step ran as a background job; the script is a transient systemd service, and when its main process exited systemd
  killed the job. It had only ever completed when the script was run by hand. The script now waits for it.
- **The boot_vga step in the attach never ran.** Its functions were defined after the script's `exit`, so the call
  failed silently every time since August. The NVIDIA-only session works on the compositor device pinning alone, so
  the dead step was removed rather than switched on; README and credits corrected (all-ways-egpu's technique is now
  used only by the experimental non-NVIDIA path in the 0.8.0 betas).

0.7.13 — hot-plug after a Desktop safe-detach left both screens on (KWin on both GPUs).

- The Desktop safe-detach hides the NVIDIA userspace (Vulkan/EGL ICD files, NVML) so nothing re-opens the card. A
  later hot-plug never un-hid them: the login-time routing script saw them missing, left KWin at its default, and the
  desktop came back on both GPUs with the handheld screen still on. The attach now restores them before restaging the
  session. (Seen 2026-09-18; the Reattach button already did this, the automatic hot-plug path did not.)

0.7.12 — one version, every build kept, credits completed.

- The plugin now carries the release version; the first page shows a single "EGPU Buddy 0.7.12" (with "system files
  x.y.z, update pending" only while an update is in flight).
- Releases are no longer removed when a newer one is published; older builds stay on the Releases page.
- Credits: the USB4 link-stability lineage (damianbienias32's method, the open-gpu-kernel-modules #979 thread, nikomiiller,
  Alex Forencich's setpci recipe, DamianKA1993's blackwell-egpu-manager), all-ways-egpu's boot_vga technique stated
  precisely, and a "related projects, no code shared" list (egpu-switcher, eGPUBridge, eGPU-Blackwell-Stability).
- README roadmap: separating the NVIDIA-specific layer from the generic eGPU path.

0.7.11 — no audio after an interrupted detach. The Game Mode detach stops WirePlumber to release the eGPU's audio card
and restarts it at the end; the detach that Decky's restart killed (0.7.7 story) never reached that line, leaving only a
dummy sink. The detach now restarts WirePlumber on any exit, and the plugin restarts it whenever it finds it down outside
a detach.

0.7.10 — plugin: the progress bar is now a plain, full-width bar drawn by the plugin (the UI kit's bar rendered inline
next to its label and ran off the panel on every display). Used for installs, updates and repairs alike.

0.7.9 — plugin: with no eGPU the details page says just that (one line plus the session) instead of a wall of empty
metrics; the tab switcher is labelled by what it opens ("Show setup & updates"), never like an action; Reinstall in
Setup asks first and says what it does; the raw PipeWire placeholder no longer shows as the audio sink.

0.7.8 — plugin: "Safe to unplug the cable" now goes away by itself once the enclosure is actually unplugged (no
Thunderbolt/USB4 device enumerated and no GPU on the bus).

0.7.7 — Safe Detach and the updater no longer fight each other.

- **Cause of the dead Decky after a detach:** the plugin's automatic update ran 90 s after Game Mode started and
  scheduled its Decky restart exactly while Safe Detach was running as a child of the plugin. The stop hung on that
  child, systemd killed the whole group after 15 s (Decky, the plugin and the half-finished detach), and the failed
  restart left Decky down.
- Attach, Safe Detach and the Game Mode restart now run as transient system services outside Decky's process group;
  a Decky restart cannot interrupt them. Their output goes to /tmp/egpu-buddy-{attach,detach,switch}.log.
- The updater never acts while an attach/detach is pending or a game runs, and not in the first five minutes of a
  session; the Decky restart after a self-update is a try-restart.
- Attach and Safe Detach ask for confirmation and explain what will happen (screen goes dark, reopen the menu, it
  says when it is safe to unplug). The first page shows the operation state in colour and "Safe to unplug the cable."
- After "Restart Game Mode now" the post-install message no longer reappears.
- The surprise-removal recovery also skips when a Game Mode detach is in progress.

0.7.6 — plugin: the install/update progress row overflowed the Quick Access panel (long single-line stage text); it is
now the panel's item-style bar with a wrapping, length-capped description.

0.7.5 — plugin: Safe Detach from Game Mode did nothing. The detach script was launched with Decky's library path, so
bash died on a readline symbol before doing anything, silently. Same class as the 0.7.2 installer fix; the last plain
spawn in the backend is now cleaned too, and the detach's output goes to /tmp/egpu-buddy-detach.log.

0.7.4 — two boot/reboot mistakes fixed.

- **Booting with the eGPU attached landed on the Desktop.** The hot-plug script, when it brought the card up during
  boot, pinned the autologin session to the desktop before any session existed, overriding the Game Mode boot policy.
  It now only does that when re-logging an already running desktop session.
- **After an update the plugin offered a full system reboot.** Script updates need none: the plugin now offers
  "Restart Game Mode now" and only asks for a reboot when the driver or kernel parameters actually changed.
- The boot-enumerate unit no longer carries a free-text Documentation line that systemd rejected.

0.7.3 — plugin updater follows the newest of GitHub's latest release and the payload the plugin carries, so an
integration older than the plugin is brought up without a download; plugin self-replacement only when the release is
newer than the plugin's own payload.

0.7.2 — plugin: installs and updates launched from Decky failed with `bash: undefined symbol: rl_trim_arg_from_keyseq`
because Decky's Python exports its own LD_LIBRARY_PATH; the plugin now strips it for everything it spawns. Found by the
first real unattended update attempt.

0.7.1 — plugin: the update check works inside Decky's bundled Python (it has no certificate store; the distro's CA bundle
is now used), the first page shows plugin version, integration version and update state, and Attach/Safe Detach presses
are logged.

0.7.0 — automatic updates from the Decky plugin. Hourly check of this repository's releases; with *Automatic updates* on
(default) a new release installs the system integration (verified tarball, same installer) and replaces the plugin's own
files, reloads Decky and asks for a reboot; never while a game is running, never as a first install. *Update now* and
*Check for updates now* buttons; the toggle lives in Setup. The driver package is no longer rebuilt when the installed one
already matches the release.

0.6.3 — picture back after resume from suspend. A new system unit runs after every resume: when an eGPU display is
connected it forces the modeset (VT round-trip) that the NVIDIA DisplayPort link needs to re-train, then re-darkens the
handheld panel. Root cause 11. The privileged helper gained `panel-off`/`panel-on`.

0.6.2 — Game Mode on the eGPU no longer capped at 60 Hz. The session wrapper kept a 60 Hz ceiling from the corruption
era (it chose the output mode and handed Steam a 40–60 limit, so the refresh slider snapped back to 60 each session).
The cap is gone: the display's best mode is used (5120×1440@144 on the tested monitor) and Steam's slider spans 40 to
that. `NV_EGPU_GAMESCOPE_MAX_REFRESH` in the session drop-in caps it again if a display misbehaves.

0.6.1 — no more "update available, restart Steam" loop on the eGPU.

- The eGPU desktop Steam launcher now stays on the same client branch as Game Mode (`steamdeck_stable`, `-steamdeck`),
  so switching between the eGPU desktop and Game Mode no longer makes Steam reinstall the other branch, nag for a
  restart, and break Decky on that restart. Games launched from the desktop get `SteamDeck=0` so they keep their
  normal resolution lists. Root cause 10 in docs/ROOT-CAUSES.md.

0.6.0 — the eGPU display no longer stays dark after the monitor sleeps.

- **Wake guard** (`egpu-wake-guard`, user service): NVIDIA leaves the DRM connector off after a monitor sleep while the
  compositor thinks it is on (open-gpu-kernel-modules #1055/#1028); moving the mouse then shows nothing until a
  suspend/resume. The guard sees the input, notices the connector is still off four seconds later, and performs the VT
  round-trip that a suspend would, automatically. Root cause 9 in docs/ROOT-CAUSES.md.

0.5.0 — survives OS updates that wipe /usr (SteamOS-style).

- **Self-heal.** The install keeps the whole release, a pacman package cache (nvidia-utils, lib32, bolt, dkms, the
  patched driver package) and the patched modules for the running kernel under `~/.local/share/steamos-egpu-buddy`,
  and enables `egpu-buddy-selfheal.service` (unit in /etc, script in /home). At boot it re-applies the root-side
  integration when missing or outdated, restores cached packages, rebuilds or restores the kernel modules, and
  re-applies the kernel parameters. The plugin offers **Repair system integration** for the same on demand.
- SteamOS is therefore installable again (experimental, untested on a real update); the 0.4.2 refusal is gone.
- The uninstaller disables the self-heal unit and removes the kept copy.

0.4.2 — surviving updates, and the truth about SteamOS.

- **pacman hook** `egpu-buddy-post-upgrade`: after every transaction it checks the private GBM gamescope against the
  updated libraries and rebuilds it (or logs the fallback), and reports when the patched DKMS modules are missing
  for the newest kernel.
- **IgnorePkg** is appended to, never replaced (0.4.1 and earlier overwrote an existing line).
- **SteamOS itself is declared unsupported** and the installer/plugin refuse there unless overridden: its updates wipe
  `/usr`, it has no NVIDIA driver and no kernel headers. Targets are Arch-based handheld distros (CachyOS tested);
  Bazzite untested and without the patched driver. README has a "Surviving OS updates" section.

0.4.1 — SteamOS accounts without a password: the `.run` and the one-line installer detect it and have you set one
first (terminal prompt); the Decky plugin route never needed one, since Decky runs the plugin's backend as root and the
installer in root mode does not call sudo. README says which route needs what.

0.4.0 — one press, no choices.

- **The plugin's Install button and the `.run` install everything**: hot-plug core, session integration, GBM
  gamescope, boot policy, desktop app, the patched hot-unplug driver (Arch-based), the NVIDIA userspace pinned to the
  exact version the patched modules are built for (from the Arch Linux Archive, kept by IgnorePkg), and the kernel
  parameters written to the bootloader. No driver toggle, no questions. `--advanced` on the `.run` keeps the
  component checklist for people who want it.
- **First-ever connection on a fresh machine**: the hot-plug script now authorizes the Thunderbolt dock itself
  when boltd has not (Game Mode has no consent prompt), for security levels user/none/dponly, and enrols it with an
  auto policy; higher security levels are reported and need a one-time enrol from the desktop.
- **USB4/Thunderbolt stack**: the installer loads the `thunderbolt` driver at boot (modules-load.d), installs bolt where
  missing, and warns when no USB4/Thunderbolt controller is visible (firmware setting).
- The patched driver package now requires `nvidia-utils` of exactly its version, so a mismatched userspace cannot
  be left behind.

0.3.3 — safe first plug-in on a fresh machine.

- **Kernel command line is now handled.** New `egpu-kernel-cmdline --check/--apply` (rpm-ostree, Limine, GRUB,
  systemd-boot; backups kept). The installer reports what is missing and offers to write it; the plugin's first
  page shows an Apply button when the running kernel lacks the parameters. Earlier releases only documented them.
- **NVIDIA packages.** The installer offers to install `nvidia-open-dkms` + `nvidia-utils` with pacman when
  nvidia-smi is missing (the plugin route does it automatically).
- **Graphical installer fixed.** The `.run` GUI path ran `sudo` without a terminal, so on any machine that asks
  for a password it would have failed; it now asks with a dialog once and reuses it.
- README: a "Before you start" block: install and reboot with the eGPU disconnected, why, and what is assumed.

0.3.2 — simpler ways in.

- **Decky plugin: one press.** When the system integration is missing or outdated, the plugin's first page shows a
  single Install button; a progress bar reports the stages inline, then a Reboot button. No tab hunting, no double
  confirm. The Setup tab keeps the driver toggle and Uninstall.
- **One-line installer** (`get-egpu-buddy.sh`): fetches the latest release, verifies the SHA-256, offers to install
  Decky Loader from its official installer if missing, then runs the installer.
- README: the three install methods are outlined step by step.

0.3.1 — one build, two ways in.

- **Decky plugin can install everything.** New Setup tab: "Install system integration" runs `install.sh` as root
  from the payload bundled inside the plugin (no internet needed), with a progress bar driven by the installer's
  stages (core, session, prebuilt GBM gamescope, boot policy, desktop app, optional patched-driver build on
  Arch-based systems). Uninstall from the same tab. The installer gained a root mode for this
  (`EGPU_TARGET_USER`), creating user files as the login user. `EGPU-Buddy-Decky-0.3.0.zip` is the plugin for
  Decky's "Install from URL". The plugin is part of this repository (`decky-plugin/egpu-buddy`).
- **Driver install fixed.** The `--with-driver` step (and the plugin's driver toggle) now builds the
  `nvidia-open-egpu-dkms` package from the shipped PKGBUILD with makepkg and installs it with pacman. The 0.1.x–0.3.0
  script only copied modules that existed on the maintainer's machine and would have failed anywhere else.
- Plugin: GPU detection generalised to any NVIDIA VGA device (was pinned to one device ID); the Desktop hint no
  longer names another project.
- Desktop app icon: the eGPU box as a blue duotone illustration with the hot-plug bolt.
- All earlier releases (0.1.0–0.2.0) were removed; this is the only build.

Tested on the tested machine: the plugin's install route end-to-end as root against the live system (no drift
afterwards). SteamOS and Bazzite untested.

0.2.0 — standalone.

- **No references to any other project.** The Go Hub tray-app hooks that were guarded in 0.1.x are gone from the
  attach/detach scripts. In their place: `/etc/nv-egpu-buddy/hooks.d/{pre-unload,post-attach,post-detach}/`, where
  anyone can drop their own executables. Nothing is shipped there.
- **EGPU Buddy desktop app** (`desktop-app/`, component `desktopapp`, on by default): telemetry, power limit, reset
  clocks, Safe Detach, Re-attach for the docked Desktop. GTK 4/WebKitGTK window with browser fallback. Backend on
  127.0.0.1:8772 uses only the shipped helpers. New icon, `EGPU Buddy` menu entry, removed by the uninstaller.
- **sudoers fix.** 0.1.x only whitelisted the privileged helper, so the Desktop Safe Detach tool (`sudo -n
  egpu-safe-detach`) would have asked for a password or failed on a fresh install. The rule now covers
  egpu-safe-detach, egpu-reattach, egpu-gamemode-switch/-detach and egpu-rearm.
- Holder kill list before driver unload no longer names foreign apps; use a `pre-unload` hook for yours.

Tested on the tested machine: desktop app backend (status + guards) and the installer component; the GTK window
was not opened by the maintainer's automation (launch it yourself). Scripts otherwise unchanged from 0.1.2.
SteamOS and Bazzite untested.

0.1.2 — installer warns about missing runtime tools (setpci, modetest, jq, xxd, perl, qdbus6, kscreen-doctor, xprop, boltctl, nvidia-smi); README states what is and is not required (no Go Hub, no LACT, no desktop tray app). No script changes.

0.1.1 — two hot-plug regressions found the day after 0.1.0, both on the tested machine.

- **Desktop Safe Detach re-logged into Game Mode with a dark handheld panel.** The KWin restart ends the login and
  the boot policy chose Game Mode; that gamescope started with an inactive seat and never lit the panel. Fixed:
  the detach pins the re-login to the desktop, and the session wrapper bounces the VT if the panel is still off
  12 s after gamescope starts (`nv-egpu-buddy-privileged vt-bounce`). Root cause 7 in docs/ROOT-CAUSES.md.
- **Hot plug on the Desktop left a frozen image on the handheld panel.** KWin runs NVIDIA-only and cannot disable
  `eDP-1`; the hot-plug script now turns the unowned CRTC off itself. Root cause 8.
- The boot policy now writes both `/etc/plasmalogin.conf` and the `conf.d` override that `os-session-select`
  creates (the override was winning).
- The attach-time environment file is no longer shipped as a static install (it pinned fresh installs to a card
  that is not there); it is written on attach and removed on detach.
- README: new *How it works* section (AMD crosstalk workaround, bandwidth/ReBAR/link pinning, operating modes and
  the panel-off state).

Re-tested on the tested machine: hot plug on the Desktop (panel now off). Not yet re-run since the change:
Desktop Safe Detach and the re-login watchdog. Installer flow unchanged from 0.1.0. SteamOS and Bazzite untested.
