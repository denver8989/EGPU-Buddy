// EGPU Buddy desktop app: native Qt6/QML window + system-tray icon around the local backend (egpu-buddy-server.py).
// Why QML: SteamOS ships KDE Plasma, so Qt6 + QtQuick Controls + Qt.labs.platform are always there, while WebKitGTK is not
// (the app used to fall back to a browser tab on SteamOS). Run by the launcher (which also selects the Fusion style and Qt's generic platform theme, see there)
// Test hook: `-- --shot /path.png` renders one frame after the first status, saves it and quits (used with the offscreen platform).
import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import QtQuick.Shapes
import Qt.labs.platform as Platform
import "qrcode.js" as QR

ApplicationWindow {
    id: win
    width: 1060; height: 660; minimumWidth: 640; minimumHeight: 520
    readonly property bool startHidden: Qt.application.arguments.indexOf("--tray") >= 0
    // Shown from onCompleted, after the domain is cleared: the window's Wayland app id is then the runner's name, which the
    // launcher sets to "egpu-buddy" (= egpu-buddy.desktop), so the taskbar shows the app's icon and name, not "qml".
    visible: false
    // opens sized to ITS screen: up to 1600 x 1100 on a big one, smaller on a small one (never past 90 % of it); fitted
    // again when it moves to another screen. It used the whole desktop area (every screen, switched-off ones too), so on
    // 1080p XR glasses beside a switched-off 1440p monitor it opened taller than the glasses. (--size WxH: test hook)
    readonly property var forcedSize: Qt.application.arguments.indexOf("--size") >= 0 ? Qt.application.arguments[Qt.application.arguments.indexOf("--size") + 1].split("x").map(Number) : null
    function fitScreen(force) {
        if (forcedSize || !(Screen.width > 0)) return
        var w = Math.min(1600, Math.round(Screen.width * 0.9)), h = Math.min(1100, Math.round(Screen.height * 0.88))
        if (force || width > w || height > h) { width = Math.max(minimumWidth, w); height = Math.max(minimumHeight, h) }
    }
    onScreenChanged: fitScreen(false)
    Component.onCompleted: {
        Qt.application.domain = ""
        if (forcedSize) { width = forcedSize[0]; height = forcedSize[1] }
        else fitScreen(true)
        exPlace()
        if (!startHidden) show()
    }
    property int showSeq: -1                   // the launcher asks a running instance to show itself through the backend
    // NV GPU Buddy mode (experimental, a BUILT-IN NVIDIA card): the same app under its own name, without the eGPU parts.
    // Every `nvb` binding is for that mode only; an eGPU install never reports the track and looks as before.
    readonly property bool nvb: s.track === "nv-gpu-buddy"
    readonly property string appName: nvb ? "NV GPU Buddy" : "EGPU Buddy"
    title: appName
    // own dark palette + the Fusion style (selected by the launcher): the same look on every desktop theme and distro
    // two looks: the new one (indigo, cyan accent) and the classic one (the app as it was); the backend keeps the pick (/api/status "look")
    readonly property bool nl: s.look === "new"
    palette { window: win.nl ? "#0c0a1d" : "#0b1016"; windowText: win.nl ? "#ece9ff" : "#dfe8f0"; base: win.nl ? "#151236" : "#101720"; alternateBase: win.nl ? "#1b173f" : "#162030"; text: win.nl ? "#ece9ff" : "#dfe8f0"
              button: win.nl ? "#1b173f" : "#1b2633"; buttonText: win.nl ? "#ece9ff" : "#dfe8f0"; highlight: win.nl ? "#2ee6f0" : "#1a9fff"; highlightedText: win.nl ? "#0c0a1d" : "#ffffff"
              mid: win.nl ? "#2f2960" : "#3a4a5c"; dark: win.nl ? "#070614" : "#070a0e"; light: win.nl ? "#2a2552" : "#2a3848"; placeholderText: win.nl ? "#a7a2cc" : "#7f8fa0"
              toolTipBase: win.nl ? "#1b173f" : "#162030"; toolTipText: win.nl ? "#ece9ff" : "#dfe8f0" }
    readonly property string subCol: nl ? "#a7a2cc" : "#8b929a"
    readonly property string vendorKey: s.vendor === "amd" || s.vendor === "intel" ? s.vendor : "nvidia"
    readonly property string brandCol: ({ nvidia: "#76b900", amd: "#ed1c24", intel: "#0071c5" })[vendorKey]
    readonly property string api: Qt.application.arguments.indexOf("--api") >= 0 ? Qt.application.arguments[Qt.application.arguments.indexOf("--api") + 1] : "http://127.0.0.1:8772"   // --api URL: test hook (a stand-in backend)
    property var s: ({})                       // last /api/status
    property var g: (s.gpu || {})
    readonly property bool on: !!(s.present && s.driver_loaded && g.name)
    property bool sliderTouched: false
    // laptop-class GPUs (ASUS XG Mobile) report the power limits and the fan as [N/A]: the dock firmware owns them. They get a
    // GPU clock limit as their power control instead (the same as the HTML window and the Decky plugin since 0.7.114)
    function isNum(v) { return v !== undefined && v !== null && v !== "" && !isNaN(parseFloat(v)) }
    readonly property bool plOk: isNum(g["power.min_limit"]) && isNum(g["power.max_limit"]) && isNum(g["power.limit"]) && +g["power.max_limit"] > +g["power.min_limit"]
    // ASUS XG Mobile: the cap the GPU really runs at (enforced.power.limit, queried only for it), shown where power.limit is [N/A]
    readonly property bool xg: String(s.dock || "").indexOf("XG Mobile") >= 0
    readonly property bool xgCap: xg && !isNum(g["power.limit"]) && isNum(g["enforced.power.limit"])
    // ASUS XG Mobile controls (egpu-xgm): fan mode and lights sent to the dock, a power target held by a clock limit
    readonly property var xgm: (s.xgm || {})
    readonly property var xgLive: (xgm.live || {})
    readonly property bool xgTarget: xg && isNum(xgLive.target)
    readonly property int xgTop: isNum(g["enforced.power.limit"]) ? Math.round(+g["enforced.power.limit"]) : 115
    readonly property var fanModes: ["auto", "quiet", "balanced", "performance", "max", "custom"]
    readonly property var effects: ["static", "breathe", "cycle", "rainbow", "strobe"]
    readonly property var swatches: ["ff0000", "ff6000", "ffd000", "00ff40", "00e0ff", "0040ff", "a000ff", "ffffff"]
    readonly property var balancedCurve: [30, 50, 60, 65, 70, 75, 80, 85, 15, 25, 35, 45, 55, 65, 80, 100]
    property bool offTouched: false
    // the XG Mobile intro animation: once in this app (the plugin has its own), marked shown when it has played or was clicked away
    property bool introShowing: false
    property bool introDone: false
    function lightFx(fx, rgb, speed) { act("xgm-light-effect", { value: (fx || xgm.effect || "static") + ":" + (rgb || xgm.color || "ff0000") + ":" + (speed || xgm.speed || "normal") }) }
    function cap1(x) { x = String(x || ""); return x.charAt(0).toUpperCase() + x.slice(1) }
    property bool ptTouched: false
    readonly property int clkMax: isNum(g["clocks.max.graphics"]) ? Math.round(+g["clocks.max.graphics"]) : 0
    property bool clkTouched: false
    // NVIDIA settings (experimental)
    // Extras page: the cards in 1, 2 or 3 columns by window width, each column stacked without holes
    readonly property int exCols: width < 760 ? 1 : width < 1500 ? 2 : 3
    function exPlace() {
        var cols = [exC0, exC1, exC2]
        var plan = { 1: [[cGame, cUpd, cExtras, cTouch, cTV, cLook]], 2: [[cGame, cExtras, cTV], [cUpd, cTouch, cLook]],
                     3: [[cGame, cExtras, cLook], [cUpd, cTouch], [cTV]] }[exCols]
        plan.forEach(function(col, i) { col.forEach(function(c) { c.parent = cols[i] }) })
    }
    onExColsChanged: exPlace()
    property int page: Qt.application.arguments.indexOf("--page") >= 0 ? +(Qt.application.arguments[Qt.application.arguments.indexOf("--page") + 1] || 0) : 0   // --page N: test hook
    readonly property int pg: (nl && page === 2) ? 2 : (page === 1 && nvShow ? 1 : 0)
    readonly property bool nvShow: !!(s.present && (s.vendor === "nvidia" || s.vendor === ""))
    property var nv: ({})
    property var nvEdit: ({})
    property bool nvDirty: false
    property bool nvSaved: false
    // while a game runs: per setting, what that game really received (read-only), refreshed while the tab is open
    property var gs: ({})
    // Game Mode settings the app shares with the plugin (the plugin's own settings file; NVIDIA reference path only, else {})
    property var ex: ({})
    function loadEx() { call("GET", "/api/extras", null, function(r) { if (r) ex = r }) }
    function setEx(key, v) { act("set-extra", { key: key, value: v }); loadEx() }
    Timer { interval: 3000; repeat: true; triggeredOnStart: true; running: win.pg === 2 && win.visible; onTriggered: win.loadEx() }
    Timer { interval: 15000; repeat: true; triggeredOnStart: true; running: (win.pg === 0 || win.pg === 1) && win.visible; onTriggered: win.loadEx() }   // TV controls on the Overview, Big Art menu fix on NVIDIA settings
    readonly property var tvr: win.ex.tvr || ({})
    property var lab: null        // NVIDIA settings > Advanced Tinkering, loaded when opened (read-only until a switch is used)
    function loadLab() { call("GET", "/api/nvlab", null, function(r) { win.lab = r || { report: [], labs: [] } }) }
    property var drv: null        // Driver Lab: versions + last check, loaded when opened
    property string labScope: ""  // "" = all games, else a Steam appid (per-game experiments)
    function labCmd(args, then) { call("POST", "/api/action", { action: "nvlab-cmd", args: args }, function(r) { if (then) then(r || {}) }) }
    function loadDrv() { labCmd(["driver", "versions"], function(v) { labCmd(["driver", "status"], function(st) { win.drv = Object.assign({}, v.data || {}, st.data || {}) }) }) }
    property var vers: null       // "Install another version": {installed, versions} once opened
    property bool cecAdv: false   // "CEC advanced" folded by default
    function gsLook(st) { return ({ active: ["#4caf50", "Active"], inactive: ["#f0b429", "Inactive"], overridden: ["#f0b429", "Inactive: the game's own setting"],
                                    default: ["#8b929a", "Default"], na: ["#8b929a", "Not used by this game"] })[st] || ["#8b929a", st] }
    Timer { interval: 3000; repeat: true; triggeredOnStart: true; running: win.page === 1 && win.nvShow && win.visible
            onTriggered: win.call("GET", "/api/nvidia-game", null, function(r) { win.gs = r || {} }) }
    // every pick saves at once (a pick waiting for Apply was lost when the window closed)
    function saveNv(e) { nvEdit = e; act("nvidia-set", { settings: e }); nvDirty = false; nvSaved = true; loadNv() }
    function loadNv() { call("GET", "/api/nvidia", null, function(r) { if (!r) return; nv = r; if (!nvDirty) nvEdit = Object.assign({}, r.settings || {}) }) }
    property string msg: "Ready."
    property bool msgErr: false
    property bool updSeen: false
    readonly property var upd: (s.update || {})
    readonly property bool updRunning: upd.state === "running"
    // what the Update button says (GitHub issue #5): the installed version, and whether anything newer exists
    function vt(v) { var m = String(v || "").match(/\d+/g) || []; return [+(m[0] || 0), +(m[1] || 0), +(m[2] || 0)] }
    function newer(a, b) { var x = vt(a), y = vt(b); for (var i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false }
    readonly property string updLabel: updRunning ? "Updating…"
        : s.staged ? "Update " + s.staged + " finishes at the next reboot"
        : (s.latest && s.installed && !newer(s.latest, s.installed)) ? "Up to date (" + s.installed + ")"
        : s.latest ? "Update to " + s.latest : "Update"

    function num(v, d) { var x = parseFloat(v); return isNaN(x) ? "–" : x.toFixed(d || 0) }
    function call(method, path, body, cb) {
        var x = new XMLHttpRequest(); x.open(method, api + path)
        x.onreadystatechange = function() { if (x.readyState !== XMLHttpRequest.DONE) return
            var r = null; try { r = JSON.parse(x.responseText) } catch (e) {}
            cb(r, x.status) }
        if (body) { x.setRequestHeader("content-type", "application/json"); x.send(JSON.stringify(body)) } else x.send()
    }
    function refresh() {
        call("GET", "/api/status", null, function(r) {
            if (!r) { msg = "The EGPU Buddy backend is not answering (it starts with the app; reopen EGPU Buddy)."; msgErr = true; return }
            s = r
            // per-screen resolution lists (NVIDIA reference path): re-set only when they change, a new model closes an open list
            var sm = (r.screens || []).filter(function(x) { return x.modes !== undefined }).map(function(x) { return { name: x.name, label: x.label, modes: x.modes, saved: x.mode_saved || "" } })
            if (JSON.stringify(sm) !== JSON.stringify(scrModes)) scrModes = sm
            if (showSeq >= 0 && (r.show_seq || 0) !== showSeq) { win.show(); win.raise(); win.requestActivate() }
            showSeq = r.show_seq || 0
            // the applied limit (the helper keeps it; NVIDIA cannot read it back), else no limit: the slider at the top
            if (on && xg && !ptTouched) { pt.to = xgTop; pt.value = +(xgm.power_target || 0) || xgTop }
            if (on && xg && xgm.intro_seen_desktop !== true && !introShowing && !introDone) introShowing = true
            if (on && xg && !offTouched) { coreOff.value = +((xgm.offset || [0, 0])[0]); memOff.value = +((xgm.offset || [0, 0])[1]) }
            if (on && clkMax > 0 && !clkTouched) { clkSl.to = clkMax; clkSl.value = +(g.clock_limit || 0) || clkMax }
            if (on && plOk && !sliderTouched) { pl.from = Math.ceil(+g["power.min_limit"]); pl.to = Math.floor(+g["power.max_limit"]); pl.value = Math.round(+g["power.limit"]) }   // the card's own range
            var d = r.detach, gm = r.gm, present = r.present && r.track !== "nv-gpu-buddy", l = r.last
            var staleDesktop = present && d && d.state === "SAFE_COMPLETE"
            var staleGame = present && gm && (gm.state === "SAFE_COMPLETE" || gm.state === "DETACHED")
            if (d && d.state && d.state !== "IDLE" && !staleDesktop) { msgErr = /FAIL|DO_NOT|INCOMPLETE/.test(d.state); msg = d.state + ": " + (d.message || "") }
            else if (gm && gm.state && gm.state !== "ATTACHED" && !staleGame) { msgErr = false; msg = gm.state + ": " + (gm.message || "") }
            else if (l && l.action) { msgErr = l.state === "failed"
                msg = l.state === "running" ? l.action + ": working…" : l.state === "ok" ? l.action + ": done." + (l.out ? "\n" + l.out : "") : l.action + " failed (rc " + l.rc + ")\n" + (l.out || "no output") }
            else if (staleDesktop || staleGame || (present && /^(SAFE_COMPLETE|DETACHED):/.test(msg))) { msgErr = false; msg = "The eGPU is attached again." }
            // an update just finished (this app was restarted by it): show its result once
            var u = r.update || {}
            if (!updSeen && u.state && u.state !== "running" && Date.now() / 1000 - (u.t || 0) < 120) { win.show(); win.raise(); updateDlg.open() }
            updSeen = true
            if (shot.length) shotTimer.start()
        })
    }
    // GitHub release notes (backend /api/notes): every release newer than the installed one, or the installed one's own
    property string notesText: "Loading the release notes from GitHub…"
    function loadNotes() {
        call("GET", "/api/notes", null, function(r) {
            if (!r) { notesText = "The release notes could not be loaded."; return }
            if (r.error || !(r.notes || []).length) { notesText = r.error || "No release notes found."; return }
            notesText = "### " + r.title + "\n\n" + r.notes.map(function(n) { return "#### " + n.version + " · " + n.date + "\n\n" + n.body }).join("\n\n---\n\n")
        })
    }
    function act(action, extra) {
        var b = { action: action }; for (var k in (extra || {})) b[k] = extra[k]
        call("POST", "/api/action", b, function(r) {
            if (!r) { msg = "Failed: no answer from the backend"; msgErr = true; return }
            msgErr = !r.ok; msg = r.ok ? (r.started ? "Started: " + r.started : (r.out || "Done.")) : "Failed: " + (r.error || r.out || "?")
            refresh() })
    }
    Timer { interval: 2000; running: true; repeat: true; triggeredOnStart: true; onTriggered: win.refresh() }

    // closing the window keeps the tray icon (and the backend) alive; Quit is in the tray menu
    onClosing: function(close) { if (tray.available && !win.shot.length) { close.accepted = false; win.hide() } }

    Platform.SystemTrayIcon {
        id: tray
        visible: !win.shot.length
        icon.source: Qt.resolvedUrl("egpu-buddy.png")
        tooltip: win.appName + " — " + (win.s.present ? (win.g.name || (win.nvb ? "NVIDIA GPU" : "eGPU on the bus")) : (win.nvb ? "no NVIDIA card" : "no eGPU"))
        onActivated: function(reason) { if (reason !== Platform.SystemTrayIcon.Context) { win.show(); win.raise(); win.requestActivate() } }
        menu: Platform.Menu {
            Platform.MenuItem { text: "Open " + win.appName; onTriggered: { win.show(); win.raise(); win.requestActivate() } }
            Platform.MenuSeparator {}
            Platform.MenuItem { text: "Safe Detach…"; visible: !win.nvb; enabled: !!win.s.present; onTriggered: { win.show(); win.raise(); confirmDetach.open() } }
            Platform.MenuItem { text: "Re-attach"; visible: !win.nvb; enabled: !(win.s.present && win.s.driver_loaded); onTriggered: win.act("attach") }
            Platform.MenuSeparator {}
            Platform.MenuItem { text: win.updRunning ? "Updating… (show progress)" : (win.updLabel === "Update" ? "Update " + win.appName + "…" : win.updLabel); onTriggered: { win.show(); win.raise(); win.requestActivate(); updateDlg.open() } }
            Platform.MenuSeparator {}
            Platform.MenuItem { text: "Quit"; onTriggered: Qt.quit() }
        }
    }

    Dialog { id: rebuildDlg; title: "Rebuild the NVIDIA driver with CEC?"; modal: true; anchors.centerIn: parent; width: Math.min(win.width - 80, 520)
        standardButtons: Dialog.Ok | Dialog.Cancel
        Label { width: parent.width; wrapMode: Text.WordWrap
                text: "Your patched NVIDIA driver was built before CEC support was added. EGPU Buddy can build it again now with CEC (10-20 minutes; the current driver keeps running). The new driver is used the next time the eGPU is plugged in, or after a restart." }
        onAccepted: { win.act("rebuild-driver"); win.loadEx() } }
    Dialog {
        id: confirmDetach
        title: "Safe Detach"; modal: true; anchors.centerIn: parent; width: Math.min(win.width - 80, 520)
        standardButtons: Dialog.Ok | Dialog.Cancel
        Label { width: parent.width; wrapMode: Text.WordWrap
            text: "The session moves back to the handheld screen and the eGPU is removed from the bus. Do not unplug until the result says it is safe. Continue?" }
        onAccepted: win.act("safe-detach")
    }

    Dialog {
        id: confirmScreen
        property var pick: ({})
        title: "Move the desktop"; modal: true; anchors.centerIn: parent; width: Math.min(win.width - 80, 520)
        standardButtons: Dialog.Ok | Dialog.Cancel
        Label { width: parent.width; wrapMode: Text.WordWrap
            text: "The desktop restarts on " + (confirmScreen.pick.label || "") + (confirmScreen.pick.kind === "handheld" ? ", running on the handheld's GPU with games on the eGPU" : ", running on the eGPU alone")
                  + ". Open apps are closed: save your work first. Continue?" }
        onAccepted: win.act("set-screen", { connector: confirmScreen.pick.name })
    }

    // Support report: the plugin's page (GitHub issue with the summary filled in, the full file to a phone), plus buttons for this computer
    component QrBox: Rectangle {
        property string text; property bool ready: text !== ""
        Layout.alignment: Qt.AlignHCenter; Layout.preferredWidth: 210; Layout.preferredHeight: 210; radius: 6; color: ready ? "#ffffff" : "transparent"; border.color: palette.mid; border.width: ready ? 0 : 1
        function svg(t) { var q = QR.qrcode(0, "L"); q.addData(t); q.make(); return "data:image/svg+xml;utf8," + encodeURIComponent(q.createSvgTag({ cellSize: 3, margin: 3, scalable: true })) }
        Image { anchors.fill: parent; visible: parent.ready; source: parent.ready ? parent.svg(parent.text) : ""; sourceSize.width: 630; sourceSize.height: 630 }
    }
    component Note: Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; color: win.subCol; font.pixelSize: 12 }
    Dialog {
        id: reportDlg
        property var rep: ({}); property var share: ({}); property string err: ""; property bool busy: false
        title: "Support report"; modal: true; padding: 16; anchors.centerIn: parent; width: Math.min(win.width - 60, 720)
        closePolicy: Popup.CloseOnEscape
        function post(a, x, cb) { busy = true; err = ""; win.call("POST", "/api/action", Object.assign({ action: a }, x), function(r) { busy = false; if (r && r.ok) cb(r); else err = (r && (r.error || r.out)) || "No answer from the backend." }) }
        onAboutToShow: if (!busy) { rep = {}; share = {}; post("report", {}, function(r) { reportDlg.rep = r }) }
        ColumnLayout { width: parent.width; spacing: 12
            RowLayout { visible: reportDlg.busy && !reportDlg.rep.code; spacing: 12
                BusyIndicator { running: parent.visible; Layout.preferredWidth: 32; Layout.preferredHeight: 32 }
                Label { text: "Collecting the report. This can take up to a minute." } }
            Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; visible: reportDlg.err !== ""; color: "#e05555"; text: reportDlg.err }
            RowLayout { Layout.fillWidth: true; visible: !!reportDlg.rep.code; spacing: 12
                ColumnLayout { Layout.fillWidth: true; spacing: 2
                    Label { text: "Saved to your desktop"; font.bold: true }
                    Label { Layout.fillWidth: true; elide: Text.ElideMiddle; color: win.subCol; text: reportDlg.rep.file || "" } }
                Button { text: "Show the file"; onClicked: win.act("report-show", { code: reportDlg.rep.code }) } }
            RowLayout { Layout.fillWidth: true; visible: !!reportDlg.rep.code; spacing: 16
                Card { Layout.preferredWidth: 1; Layout.fillHeight: true
                    Head { text: "Report it on GitHub" }
                    Note { text: "Opens a new issue with the summary filled in. Add the saved file to it."; Layout.preferredHeight: 34 }
                    QrBox { text: reportDlg.rep.url || "" }
                    Note { text: "Scan with your phone, or open it here:"; horizontalAlignment: Text.AlignHCenter }
                    Button { Layout.fillWidth: true; highlighted: true; text: "Open the GitHub issue"; onClicked: Qt.openUrlExternally(reportDlg.rep.url) } }
                Card { Layout.preferredWidth: 1; Layout.fillHeight: true
                    Head { Layout.fillWidth: true; elide: Text.ElideRight; text: "Send it to your phone" }
                    Note { text: "The full report, for example for Discord. Use the same Wi-Fi."; Layout.preferredHeight: 34 }
                    QrBox { text: reportDlg.share.url || ""
                        Label { anchors.centerIn: parent; visible: !parent.ready; text: "No link yet"; color: win.subCol } }
                    Note { horizontalAlignment: Text.AlignHCenter; text: reportDlg.share.url ? "Scan to download. The link works for " + reportDlg.share.minutes + " minutes." : "The link is made only when you ask for it." }
                    Button { Layout.fillWidth: true; enabled: !reportDlg.busy; text: reportDlg.share.url ? "Copy the link" : "Make a download link"
                             onClicked: { if (reportDlg.share.url) { clip.text = reportDlg.share.url; clip.selectAll(); clip.copy() } else reportDlg.post("report-share", { code: reportDlg.rep.code }, function(r) { reportDlg.share = r }) } } } }
            TextEdit { id: clip; visible: false }
            RowLayout { Layout.fillWidth: true
                Note { text: "No serial numbers, Wi-Fi names, IP addresses or user names are in the report." }
                Button { text: "Close"; onClicked: reportDlg.close() } }
        }
    }

    // XG Mobile custom fan curve: 8 points, checked by egpu-xgm (temperatures rising, duty not falling, the last >= 60 %)
    Dialog {
        id: curveDlg
        title: "XG Mobile custom fan curve"; modal: true; anchors.centerIn: parent; width: Math.min(win.width - 40, 760)
        standardButtons: Dialog.Apply | Dialog.Cancel
        property var c: []
        onAboutToShow: c = (win.xgm.curve && win.xgm.curve.length === 16 ? win.xgm.curve : win.balancedCurve).slice()
        onApplied: { win.act("xgm-fan-curve", { value: c.slice(0, 8).join(",") + ":" + c.slice(8).join(",") }); close() }
        ColumnLayout { width: parent.width; spacing: 8
            Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; opacity: 0.8
                text: "Eight points: at each GPU temperature, the fan speed. Temperatures must rise from point to point, the speed must not fall, and the last point must be at least 60 %. The XG Mobile follows the curve itself." }
            GridLayout { columns: 9; columnSpacing: 6; rowSpacing: 6
                Label { text: "°C" }
                Repeater { model: 8; SpinBox { from: 20; to: 100; editable: true; value: curveDlg.c[index] || 0; onValueModified: curveDlg.c[index] = value; Layout.preferredWidth: 76 } }
                Label { text: "Fan %" }
                Repeater { model: 8; SpinBox { from: 0; to: 100; stepSize: 5; editable: true; value: curveDlg.c[index + 8] || 0; onValueModified: curveDlg.c[index + 8] = value; Layout.preferredWidth: 76 } }
            }
        }
    }

    // Update: confirm, then live progress from the updater's status file, then the result (also after the app restarts)
    Dialog {
        id: updateDlg
        property real askedAt: 0                // seconds; 0 = not started from this dialog
        // confirm -> starting -> running (live progress) -> result; a result up to 2 minutes old is shown after the app restarts
        readonly property string phase: win.updRunning ? "running"
            : (win.upd.state && (win.upd.t || 0) >= (askedAt || Date.now() / 1000 - 120)) ? "result"
            : askedAt ? "starting" : "confirm"
        title: "Update " + win.appName; modal: true; anchors.centerIn: parent; width: Math.min(win.width - 80, 560)
        closePolicy: phase === "running" ? Popup.NoAutoClose : Popup.CloseOnEscape
        onOpened: { askedAt = 0; if (win.nl) win.call("POST", "/api/action", { action: "check-update" }, function() { win.loadNotes(); win.refresh() }); else win.loadNotes() }
        ColumnLayout { width: parent.width; spacing: 10
            Label { Layout.fillWidth: true; wrapMode: Text.WordWrap
                text: updateDlg.phase === "confirm" ? (win.s.staged ? "Installed: " + (win.s.installed || "unknown") + ". Version " + win.s.staged + " is already downloaded and finishes installing at the next reboot.\nRun the update again now anyway?"
                    : (win.s.latest && win.s.installed && !win.newer(win.s.latest, win.s.installed)) ? "Installed: " + win.s.installed + ". This is the latest release; nothing newer to install.\nReinstall it anyway (repairs the system integration and the Game Mode plugin)?"
                    : "Installed: " + (win.s.installed || "unknown") + (win.s.latest ? ". Latest: " + win.s.latest : "") + ".\nDownload the latest release and update the system integration and the Game Mode plugin? The NVIDIA driver is not changed. The eGPU can stay attached; this window shows the progress.")
                    : updateDlg.phase === "starting" ? "Starting…" : (win.upd.step || "")
                color: updateDlg.phase === "result" && win.upd.state === "failed" ? "#e05555" : palette.windowText }
            // release notes from GitHub: what the update brings (before it), the installed version's notes (after it)
            Frame { Layout.fillWidth: true; Layout.preferredHeight: 260; visible: updateDlg.phase === "confirm" || updateDlg.phase === "result"; padding: 8
                ScrollView { anchors.fill: parent; clip: true; contentWidth: availableWidth
                    Label { width: parent.width; wrapMode: Text.WordWrap; textFormat: Text.MarkdownText; text: win.notesText
                            onLinkActivated: function(link) { Qt.openUrlExternally(link) } } } }
            ProgressBar { Layout.fillWidth: true; visible: updateDlg.phase === "running" || updateDlg.phase === "starting"; from: 0; to: 100
                value: win.upd.pct || 0; indeterminate: updateDlg.phase === "starting" }
            Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; opacity: 0.6; font.pixelSize: 11; visible: updateDlg.phase === "running"
                text: win.appName + " restarts itself when the update is done." }
            RowLayout { Layout.alignment: Qt.AlignRight
                Button { text: (win.s.latest && win.s.installed && !win.newer(win.s.latest, win.s.installed)) || win.s.staged ? "Reinstall" : "Update"; visible: updateDlg.phase === "confirm"; onClicked: { updateDlg.askedAt = Date.now() / 1000 - 2; win.act("update") } }
                Button { text: updateDlg.phase === "running" || updateDlg.phase === "starting" ? "Hide" : "Close"; onClicked: updateDlg.close() } }
        }
    }

    // a card of the new look; in the classic look it is invisible (no box, no padding), so the classic layout is unchanged
    component Card: Rectangle {
        default property alias content: col.data
        property bool show: true; visible: show
        readonly property int pad: win.nl ? 16 : 0
        Layout.fillWidth: true
        radius: 14; color: win.nl ? palette.base : "transparent"; border.color: win.nl ? palette.light : "transparent"
        implicitHeight: col.implicitHeight + 2 * pad
        ColumnLayout { id: col; x: parent.pad; y: parent.pad; width: parent.width - 2 * parent.pad; spacing: win.nl ? 10 : 12 }
    }
    component Head: Label { font.pixelSize: 16; font.bold: true }
    // the plugin's "Resolution and refresh rate" (Setup > Game screen > Settings) for one screen; saved per screen, used the
    // next time Game Mode or the desktop starts on it. Empty list (other setups, NV GPU Buddy, AMD / Intel): not shown
    component ScreenModeRow: ColumnLayout {
        id: smr
        Layout.fillWidth: true; spacing: 4
        visible: win.scrModes.length > 0 && !win.nvb && !win.s.screens_game_only
        readonly property var cur: win.scrModes.filter(function(x) { return x.name === win.modeConn })[0]
                                   || win.scrModes.filter(function(x) { return x.name === win.s.screen_pick })[0] || win.scrModes[0] || ({})
        readonly property int curIdx: Math.max(0, win.scrModes.map(function(x) { return x.name }).indexOf(cur.name || ""))   // by name: a var list hands out copies
        readonly property var opts: [""].concat(cur.saved && (cur.modes || []).indexOf(cur.saved) < 0 ? [cur.saved] : []).concat(cur.modes || [])
        Flow { Layout.fillWidth: true; spacing: 8
            Label { text: "Resolution and refresh rate"; height: scrBox.height; verticalAlignment: Text.AlignVCenter }
            ComboBox { id: scrBox; width: 220; model: win.scrModes.map(function(x) { return x.label }); currentIndex: smr.curIdx
                       onModelChanged: Qt.callLater(function() { scrBox.currentIndex = Qt.binding(function() { return smr.curIdx }) })   // a new model resets the index to 0
                       onActivated: function(i) { win.modeConn = win.scrModes[i].name; currentIndex = Qt.binding(function() { return smr.curIdx }) } }
            ComboBox { id: modeBox; width: 220; model: smr.opts.map(function(m) { return m ? m.replace("@", " @ ") + " Hz" : "Automatic" })
                       currentIndex: Math.max(0, smr.opts.indexOf(smr.cur.saved || ""))
                       onModelChanged: Qt.callLater(function() { modeBox.currentIndex = Qt.binding(function() { return Math.max(0, smr.opts.indexOf(smr.cur.saved || "")) }) })
                       onActivated: function(i) {
                           if (smr.opts[i] !== (smr.cur.saved || "")) win.act("set-screen-mode", { connector: smr.cur.name, mode: smr.opts[i] })
                           currentIndex = Qt.binding(function() { return Math.max(0, smr.opts.indexOf(smr.cur.saved || "")) }) } } }
        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; font.pixelSize: 11; color: win.subCol
                text: "Used the next time Game Mode or the desktop starts on this screen. Automatic: the best mode the screen offers." }
    }
    // a live reading as a ring + number
    component Ring: Rectangle {
        property real frac: 0; property color col: palette.highlight; property string big; property string sub
        Layout.fillWidth: true; Layout.preferredWidth: 1; implicitHeight: 64; radius: 14; color: palette.base; border.color: palette.light
        onFracChanged: cv.requestPaint(); onColChanged: cv.requestPaint()
        RowLayout { anchors.fill: parent; anchors.margins: 10; spacing: 8
            Canvas { id: cv; Layout.preferredWidth: 44; Layout.preferredHeight: 44
                onPaint: { var c = getContext("2d"); c.reset(); c.lineWidth = 6; c.lineCap = "round"
                    c.strokeStyle = "" + palette.light; c.beginPath(); c.arc(22, 22, 18, 0, 2 * Math.PI); c.stroke()
                    if (frac > 0.01) { c.strokeStyle = "" + col; c.beginPath(); c.arc(22, 22, 18, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * Math.min(1, frac)); c.stroke() } } }
            ColumnLayout { Layout.fillWidth: true; spacing: 0
                Label { text: big; font.pixelSize: 18; font.bold: true; elide: Text.ElideRight; Layout.fillWidth: true }
                Label { text: sub; font.pixelSize: 11; color: win.subCol; elide: Text.ElideRight; Layout.fillWidth: true } } }
    }
    component TextTile: Rectangle {
        property string big; property string sub
        Layout.fillWidth: true; Layout.preferredWidth: 1; implicitHeight: 64; radius: 14; color: palette.base; border.color: palette.light
        ColumnLayout { anchors.fill: parent; anchors.margins: 10; spacing: 0
            Item { Layout.fillHeight: true }
            Label { text: big; font.pixelSize: 18; font.bold: true; elide: Text.ElideRight; Layout.fillWidth: true }
            Label { text: sub; font.pixelSize: 11; color: win.subCol; elide: Text.ElideRight; Layout.fillWidth: true }
            Item { Layout.fillHeight: true } }
    }
    // the brand mark of the card's maker: NVIDIA's mark in green, AMD red, Intel blue
    component BrandMark: Rectangle {
        property string vendor: "nvidia"; property int size: 44
        width: size; height: size; radius: 8; color: "#0c0a1d"; border.color: palette.mid
        Shape { visible: vendor === "nvidia"; x: parent.size * 0.15; y: parent.size * 0.15; width: 24; height: 24; scale: parent.size * 0.7 / 24; transformOrigin: Item.TopLeft
            ShapePath { fillColor: "#76b900"; strokeColor: "transparent"; fillRule: ShapePath.OddEvenFill
                PathSvg { path: "M8.948 8.798v-1.43a6.7 6.7 0 0 1 .424-.018c3.922-.124 6.493 3.374 6.493 3.374s-2.774 3.851-5.75 3.851c-.398 0-.787-.062-1.158-.185v-4.346c1.528.185 1.837.857 2.747 2.385l2.04-1.714s-1.492-1.952-4-1.952a6.016 6.016 0 0 0-.796.035m0-4.735v2.138l.424-.027c5.45-.185 9.01 4.47 9.01 4.47s-4.08 4.964-8.33 4.964c-.37 0-.733-.035-1.095-.097v1.325c.3.035.61.062.91.062 3.957 0 6.82-2.023 9.593-4.408.459.371 2.34 1.263 2.73 1.652-2.633 2.208-8.772 3.984-12.253 3.984-.335 0-.653-.018-.971-.053v1.864H24V4.063zm0 10.326v1.131c-3.657-.654-4.673-4.46-4.673-4.46s1.758-1.944 4.673-2.262v1.237H8.94c-1.528-.186-2.73 1.245-2.73 1.245s.68 2.412 2.739 3.11M2.456 10.9s2.164-3.197 6.5-3.533V6.201C4.153 6.59 0 10.653 0 10.653s2.35 6.802 8.948 7.42v-1.237c-4.84-.6-6.492-5.936-6.492-5.936z" } } }
        Label { visible: vendor !== "nvidia"; anchors.centerIn: parent; text: vendor === "amd" ? "AMD" : "Intel"; font.bold: true; font.pixelSize: parent.size * 0.3
                color: vendor === "amd" ? "#ed1c24" : "#3d9bff" }
    }
    // a screen's picture from what it reports (any brand): shape from its resolution, TV from its name or an HDMI screen of 40" or more
    function screenArt(sc, col) {
        var m = String(sc.mode || "").match(/(\d+)x(\d+)/), r = m ? +m[1] / +m[2] : 16 / 9, body
        if (r >= 3.2) body = '<path d="M4 7 Q60 2 116 7 V38 Q60 33 4 38 Z"/><path d="M60 36 V48 M48 50 H72"/>'
        else if (r >= 2.2) body = '<rect x="19" y="4" width="82" height="34" rx="2"/><path d="M60 38 V48 M48 50 H72"/>'
        else if (/\bTV\b/i.test(sc.label || "") || (sc.port === "HDMI" && (sc.inch || 0) >= 40)) body = '<rect x="14" y="3" width="92" height="42" rx="1.5"/><path d="M28 45 L22 53 H30 M92 45 L98 53 H90"/>'
        else body = '<rect x="27" y="3" width="66" height="38" rx="3"/><path d="M60 41 V50 M48 52 H72"/>'
        return "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 56" fill="none" stroke="' + col + '" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">' + body + '</svg>')
    }
    // XR glasses: the maker's own picture of that model, as in the plugin's pop-up (index.tsx XR_PHOTOS, loaded from the
    // maker's shop when shown, not shipped); the ones on a white background, an unknown brand or offline: the plugin's
    // glasses picture (XR_FRONT) served by the backend
    function xrPhoto(label) {
        var l = String(label || ""), shop = "https://cdn.shopify.com/s/files/1/"
        if (/rog|rokid|rayneo|tcl|nxtwear/i.test(l)) return win.api + "/xr-front.webp"
        if (/viture.*luma/i.test(l)) return shop + "0762/8760/7065/files/nav-glasses-luma-series.png?width=600"
        if (/viture.*pro/i.test(l)) return shop + "0762/8760/7065/files/nav-glasses-viture-pro-2.png?width=600"
        if (/viture/i.test(l)) return shop + "0762/8760/7065/files/nav-glasses-the-beast.png?width=600"
        if (/xreal|nreal/i.test(l)) return shop + "0832/4671/1067/files/R-6V-N-Gina-04.png?width=600"
        return win.api + "/xr-front.webp"
    }
    // Resolution and refresh rate per screen (the plugin's Screen settings): [{name, label, modes, saved}] from /api/status
    property var scrModes: []
    property string modeConn: ""   // the screen shown in the resolution row (none chosen: the picked screen)
    function portName(p) { return p === "DP" ? "DisplayPort" : p === "HDMI" ? "HDMI" : p === "eDP" ? "Built-in" : (p || "") }
    function pickScreen(sc) {
        if (s.screens_game_only) { act("set-screen", { connector: sc.name }); return }   // ROG Ally / XG Mobile: Game Mode's screen only
        var moves = !s.game_mode && s.present && s.driver_loaded && (sc.desk || sc.kind) !== s.desktop_on
        if (moves) { confirmScreen.pick = sc; confirmScreen.open() } else act("set-screen", { connector: sc.name })
    }
    component Badge: Rectangle {
        property string text; property bool lit
        radius: 10; height: 22; width: lbl.implicitWidth + 18
        color: lit ? palette.highlight : "transparent"; border.color: lit ? palette.highlight : palette.mid
        Label { id: lbl; anchors.centerIn: parent; text: parent.text; font.pixelSize: 11; font.capitalization: Font.AllUppercase
                color: parent.lit ? palette.highlightedText : palette.windowText }
    }
    component NvRow: Frame {
        property string key; property string title; property string desc; property var opts: []
        property string when: "Next game launch"   // when a change takes effect (shown on the row)
        Layout.fillWidth: true; padding: 10
        RowLayout { anchors.fill: parent; spacing: 12
            ColumnLayout { Layout.fillWidth: true; spacing: 2
                RowLayout { spacing: 8
                    Label { text: title; font.pixelSize: 14 }
                    Label { text: when; font.pixelSize: 10; opacity: 0.85; color: when === "Instant" ? "#5fd35f" : palette.highlight
                            padding: 2; leftPadding: 6; rightPadding: 6; background: Rectangle { radius: 8; color: "transparent"; border.color: parent.color } } }
                Label { Layout.fillWidth: true; text: desc; wrapMode: Text.WordWrap; opacity: 0.65; font.pixelSize: 11 }
                Label { readonly property var st: (win.gs.settings || {})[key]; visible: !!win.gs.running && !!st; Layout.fillWidth: true; wrapMode: Text.WordWrap
                        font.pixelSize: 11; textFormat: Text.StyledText
                        text: st ? "<font color='" + win.gsLook(st.state)[0] + "'><b>\u25CF " + win.gsLook(st.state)[1] + "</b></font>"
                                   + (st.state !== "active" && st.state !== "default" ? "  ·  " + st.why : "") : "" } }
            ComboBox { Layout.preferredWidth: 250; model: opts.map(function(o) { return o[1] })
                currentIndex: Math.max(0, opts.map(function(o) { return String(o[0]) }).indexOf(String(win.nvEdit[key] === undefined ? opts[0][0] : win.nvEdit[key])))
                onActivated: function(i) { var e = Object.assign({}, win.nvEdit); e[key] = opts[i][0]; win.saveNv(e) } } }
    }
    component Cell: Frame {
        property string value; property string unit; property string label
        Layout.fillWidth: true; Layout.preferredWidth: 1
        ColumnLayout { anchors.fill: parent; spacing: 2
            Label { Layout.alignment: Qt.AlignHCenter; text: value + (unit ? " " + unit : ""); font.pixelSize: 20; font.bold: true }
            Label { Layout.alignment: Qt.AlignHCenter; text: label; font.pixelSize: 11; opacity: 0.7; font.capitalization: Font.AllUppercase } }
    }

    // new look: the tabs along the top, the support report at the right
    Rectangle {
        id: hdr
        visible: win.nl; height: win.nl ? 56 : 0; anchors { top: parent.top; left: parent.left; right: parent.right }
        color: win.nl ? "#120f2a" : "transparent"
        Rectangle { anchors.bottom: parent.bottom; width: parent.width; height: 1; color: palette.light }
        RowLayout { anchors.fill: parent; anchors.leftMargin: 20; anchors.rightMargin: 20; spacing: 22
            RowLayout { spacing: 10
                Image { source: Qt.resolvedUrl("egpu-buddy.png"); Layout.preferredWidth: 32; Layout.preferredHeight: 32; sourceSize.width: 64; smooth: true }
                Label { text: win.appName; font.pixelSize: 17; font.bold: true }
                Label { text: win.s.installed || ""; font.pixelSize: 12; color: win.subCol } }
            Repeater { model: [{ t: "Overview", i: 0 }, { t: win.nvb ? "GPU settings" : "NVIDIA settings", i: 1 }, { t: "Extras and setup", i: 2 }]
                AbstractButton { id: tb
                    visible: modelData.i !== 1 || win.nvShow
                    Layout.fillHeight: true; checked: win.pg === modelData.i
                    onClicked: { win.page = modelData.i; if (modelData.i === 1) win.loadNv() }
                    contentItem: Label { text: modelData.t; font.bold: tb.checked; leftPadding: 16; rightPadding: 16; verticalAlignment: Text.AlignVCenter; color: tb.checked ? palette.windowText : "#c9c5ea" }
                    background: Rectangle { color: "transparent"
                        Rectangle { anchors.bottom: parent.bottom; width: parent.width; height: 3; visible: tb.checked; color: modelData.i === 1 ? win.brandCol : palette.highlight } } } }
            Item { Layout.fillWidth: true }
            Button { text: win.updLabel; onClicked: updateDlg.open() }
            Button { text: "Support report"; onClicked: reportDlg.open() }
        }
    }

    ScrollView {
        id: view
        anchors.top: win.nl ? hdr.bottom : parent.top; anchors.left: parent.left; anchors.right: parent.right; anchors.bottom: parent.bottom; contentWidth: availableWidth
        background: Rectangle { color: palette.window }
        ColumnLayout {
            id: pageCol
            width: win.width - 32; x: 16; y: win.nl ? 10 : 12; spacing: win.nl ? 10 : 12
            RowLayout { Layout.fillWidth: true; spacing: 10; visible: !win.nl
                Label { text: win.appName; font.pixelSize: 22; font.bold: true }
                Label { text: "experimental"; visible: win.nvb; opacity: 0.6; font.pixelSize: 11 }
                Label { text: (win.g.name && win.s.dock ? win.s.dock + " · " + win.g.name.replace(/^NVIDIA\s+(GeForce\s+)?/i, "") : win.g.name) || (win.s.present ? "NVIDIA GPU (driver not loaded)" : win.nvb ? "no NVIDIA card yet (the driver is ready)" : "not detected"); opacity: 0.75; Layout.fillWidth: true; Layout.preferredWidth: 120; wrapMode: Text.WordWrap; maximumLineCount: 2 }   // wraps: the dock + full GPU name was cut off in a narrow window
                Badge { text: win.s.present ? "On the bus" : "No eGPU"; lit: !!win.s.present; visible: !win.nvb }
                Badge { text: win.s.tunnel ? "Tunnel up" : "No tunnel"; lit: !!win.s.tunnel; visible: !win.nvb }
                Badge { text: win.s.driver_loaded ? "Driver loaded" : "Driver unloaded"; lit: !!win.s.driver_loaded }
                Badge { text: win.s.game_mode ? "Game Mode" : "Desktop"; lit: true }
                Button { text: "Support report"; flat: true; onClicked: reportDlg.open() }
                Button { text: "New look"; flat: true; onClicked: win.act("set-look", { value: "new" }) }
            }
            // NVIDIA settings (experimental) get their own tab, shown with an NVIDIA eGPU only
            TabBar { id: tabs; Layout.fillWidth: true; visible: win.nvShow && !win.nl; currentIndex: win.page; onCurrentIndexChanged: win.page = currentIndex
                TabButton { text: win.nvb ? "GPU" : "eGPU" }
                TabButton { text: "NVIDIA settings  ·  experimental"; onClicked: win.loadNv() } }
            ColumnLayout { Layout.fillWidth: true; spacing: 10; visible: win.page === 1 && win.nvShow
                RowLayout { Layout.fillWidth: true
                    ColumnLayout { Layout.fillWidth: true; spacing: 2
                        Label { text: "Global settings"; font.pixelSize: 17; font.bold: true }
                        Label { visible: !!win.gs.running; font.pixelSize: 12; textFormat: Text.StyledText; color: "#7fc4ff"
                                text: { var st = Object.keys(win.gs.settings || {}).map(function(k) { return win.gs.settings[k].state }), set = st.filter(function(x) { return x !== "default" }).length
                                        return "<b>Running: " + (win.gs.game || "") + "</b>  ·  " + (set ? st.filter(function(x) { return x === "active" }).length + " of " + set + " changed settings active in this game" : "every setting is on its default") } }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; opacity: 0.7
                            text: win.nvb ? "Used by every game Steam starts on the NVIDIA GPU. Nothing is changed while a setting is on its default."
                                : "Used by every game that renders on the NVIDIA eGPU. Games on the handheld's own GPU never get them, and nothing is changed while a setting is on its default." } }
                    Badge { text: "Experimental"; lit: true }
                    Button { text: "Restore"; onClicked: win.saveNv(Object.assign({}, win.nv.defaults || {})) }
                }
                // two settings per row on a wide window
                GridLayout { Layout.fillWidth: true; columns: win.width >= 1300 ? 2 : 1; columnSpacing: 10; rowSpacing: win.nl ? 10 : 12
                    NvRow { Layout.preferredWidth: 1; Layout.fillHeight: true; key: "low_latency"; title: "Low latency mode"; desc: "Frames queued ahead of the screen (DirectX 9-12 games). Ultra adds NVIDIA's latency pacing in DirectX 11 games."
                            opts: [["off", "Off (game decides)"], ["on", "On"], ["ultra", "Ultra"]] }
                    // Ultra needs a recent Proton (DXVK 2.6+): offer the latest GE-Proton when none is installed
                    Frame { Layout.fillWidth: true; padding: 10; visible: win.nvEdit.low_latency === "ultra"
                        RowLayout { anchors.fill: parent; spacing: 10
                            Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; font.pixelSize: 12
                                text: (win.nv.proton || {}).ready
                                      ? "Ultra: pick " + ((win.nv.proton.tools || []).filter(function(t) { return t.ok }).map(function(t) { return t.name }).join(" or ")) + " for the game (Properties > Compatibility), or for every game in Steam Settings > Compatibility."
                                      : "Ultra needs Proton 10, GE-Proton 10 or Proton Experimental (installed now: " + (((win.nv.proton || {}).tools || []).map(function(t) { return t.name }).join(", ") || "none found") + "). " + (((win.nv.proton || {}).install || {}).message || "") }
                            Button { text: (((win.nv.proton || {}).install || {}).state === "running") ? "Installing…" : "Install latest GE-Proton"
                                     visible: !(win.nv.proton || {}).ready; enabled: (((win.nv.proton || {}).install || {}).state !== "running")
                                     onClicked: { win.act("proton-install"); win.loadNv() } } } }
                    NvRow { Layout.preferredWidth: 1; Layout.fillHeight: true; key: "power"; when: "Instant"; title: "Power management mode"; desc: "Prefer maximum performance holds the GPU clock up while a game runs, and lets go when it closes. Not with a GPU clock limit or on an ASUS XG Mobile."
                            opts: [["adaptive", "Adaptive (driver)"], ["max", "Prefer maximum performance"]] }
                    NvRow { Layout.preferredWidth: 1; Layout.fillHeight: true; key: "vsync"; title: "Vertical sync"; desc: "Waits for the screen refresh to avoid tearing (DirectX 9-12 and OpenGL games). Game Mode tears only with Steam's Allow tearing."
                            opts: [["app", "Use the program setting"], ["off", "Off"], ["on", "On"]] }
                    NvRow { Layout.preferredWidth: 1; Layout.fillHeight: true; key: "fps_limit"; title: "Max frame rate"; desc: "Caps frames per second to save power and heat (DirectX 9-12 games). In Game Mode, Steam's own limit works too; the lower one wins."
                            opts: [[0, "Off"], [30, "30 FPS"], [40, "40 FPS"], [45, "45 FPS"], [60, "60 FPS"], [72, "72 FPS"], [90, "90 FPS"], [120, "120 FPS"], [144, "144 FPS"], [165, "165 FPS"]] }
                    NvRow { Layout.preferredWidth: 1; Layout.fillHeight: true; key: "aniso"; title: "Anisotropic filtering"; desc: "Sharper textures at steep angles (DirectX 9-11 and OpenGL games; DirectX 12 games use their own setting)."
                            opts: [[0, "Program-controlled"], [2, "2x"], [4, "4x"], [8, "8x"], [16, "16x"]] }
                    NvRow { Layout.preferredWidth: 1; Layout.fillHeight: true; key: "sharpen"; title: "Image sharpening"; desc: "The NVIDIA driver's own sharpening (Vulkan and OpenGL games)."
                            opts: [[0, "Off"], [20, "Low (20)"], [50, "Medium (50)"], [80, "High (80)"], [100, "Maximum (100)"]] }
                    NvRow { Layout.preferredWidth: 1; Layout.fillHeight: true; key: "shader_cache"; title: "Shader cache size"; desc: "Disk space the driver keeps for compiled shaders. Larger means less stutter in big games (the driver's default is 1 GB)."
                            opts: [["default", "Driver default"], ["1", "1 GB"], ["5", "5 GB"], ["10", "10 GB"], ["unlimited", "Unlimited"]] }
                    NvRow { Layout.preferredWidth: 1; Layout.fillHeight: true; key: "gl_threaded"; title: "Threaded optimization"; desc: "Spreads driver work over several CPU cores (OpenGL games only; Vulkan and Proton games already do)."
                            opts: [["auto", "Auto"], ["on", "On"], ["off", "Off"]] }
                }
                // when changes take effect: with the loader in Steam, at the next game launch; before that, one Steam restart
                Frame { Layout.fillWidth: true; padding: 10
                    RowLayout { anchors.fill: parent; spacing: 10
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap
                            text: win.nv.loader === "loaded" ? "Changes apply the next time a game starts: no Steam restart. A game that is running keeps its settings until it is started again."
                                : win.nv.loader === "restart" || win.nv.loader === "no-steam" ? "One-time step: restart Steam so it starts with EGPU Buddy's settings loader. After that, changes apply at the next game launch."
                                : "Games get changed settings when Steam starts again." }
                        Button { text: "Restart Steam"; visible: win.nv.loader !== "loaded"; enabled: !win.s.game_mode; onClicked: { win.act("nvidia-restart-steam"); win.nvSaved = false } }
                        Button { text: "Turn off"; visible: !!win.nv.enabled; onClicked: { win.act("nvidia-off"); win.loadNv() } } } }
                Label { text: "Games with their own dxvk.conf (" + ((win.nv.games || []).length) + ")"; font.bold: true; opacity: 0.7; font.capitalization: Font.AllUppercase; font.pixelSize: 11; visible: (win.nv.games || []).length > 0 }
                Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; opacity: 0.8; visible: (win.nv.games || []).length > 0
                    text: "Their own file keeps working: each game gets " + win.appName + "'s settings first and its own file after them, so its own options win. "
                          + (win.nv.games || []).map(function(g) { return "<b>" + g.game + "</b>" + (g.overridden.length ? " (keeps its own " + g.overridden.join(", ") + ")" : "") }).join(" · ")
                    textFormat: Text.StyledText }
                Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; opacity: 0.6; font.pixelSize: 11
                    text: "* Experimental. Done with what Linux offers rather than NVIDIA's control panel: DXVK and vkd3d-proton (Proton games), the NVIDIA driver's own options, and NVIDIA's clock control, handed to each game as it starts (Steam games and non-Steam games added to Steam). A game's own launch options and its own dxvk.conf always win; EGPU_NVT_OFF=1 as a launch option keeps one game out. Turn off removes it from games completely. In Game Mode the plugin also has Steam's own live settings (frame limit, tearing, VRR, sharpness). Not available yet: FXAA, texture filtering quality, page flipping." }
                Switch { Layout.fillWidth: true; text: "Big Art mode menu fix (Steam menu over a black bar on the NVIDIA eGPU; applies when Game Mode restarts)"; visible: !!((win.ex || {}).steam_fix || {}).available
                         checked: !!((win.ex || {}).steam_fix || {}).enabled; onToggled: { win.act("steam-fix", { value: checked }); win.loadEx() } }
                Button { flat: true; text: (win.lab ? "▾" : "▸") + " Advanced Tinkering (lab)"; onClicked: { if (win.lab) win.lab = null; else win.loadLab() } }
                ColumnLayout { Layout.fillWidth: true; spacing: 6; visible: !!win.lab
                    Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; opacity: 0.8; font.pixelSize: 12
                        text: "Experiments, off by default, separate from the settings above (those always win). Games only; no driver, Proton or game file is changed. Turning this off removes every experiment." }
                    Repeater { model: (win.lab || {}).report || []
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; font.pixelSize: 12; text: "• " + modelData } }
                    Switch { text: "Advanced Tinkering"; checked: !!(win.lab || {}).master
                             onToggled: win.call("POST", "/api/action", { action: "nvlab-set", key: "master", value: checked }, function() { win.loadLab() }) }
                    Switch { id: perGameSw; visible: !!(win.lab || {}).master; text: "Per game (optional)"; checked: false
                             onToggled: { if (!checked) { win.labScope = ""; scopeBox.currentIndex = 0 } } }
                    RowLayout { spacing: 8; visible: !!(win.lab || {}).master && perGameSw.checked
                        Label { text: "Apply to" }
                        ComboBox { id: scopeBox; Layout.preferredWidth: 320
                            model: ["All games"].concat(((win.lab || {}).games || []).map(function(g) { return g[1] + ((((win.lab || {}).per_game || {})[g[0]] || []).length ? "  •" : "") }))
                            onActivated: function(i) { win.labScope = i > 0 ? win.lab.games[i - 1][0] : "" } } }
                    Repeater { model: (win.lab || {}).master ? ((win.lab || {}).labs || []) : []
                        ColumnLayout { Layout.fillWidth: true; spacing: 2
                            readonly property bool isOn: win.labScope ? ((((win.lab || {}).per_game || {})[win.labScope] || []).indexOf(modelData.key) >= 0) : modelData.on
                            Switch { text: modelData.label + "  ·  needs testing"; checked: parent.isOn; enabled: !modelData.why_not || parent.isOn
                                     onToggled: { if (win.labScope) win.labCmd(["game", win.labScope, modelData.key, checked ? "on" : "off"], function() { win.loadLab() })
                                                  else win.call("POST", "/api/action", { action: "nvlab-set", key: modelData.key, value: checked }, function() { win.loadLab() }) } }
                            Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; opacity: 0.7; font.pixelSize: 11
                                text: (modelData.why_not ? "Not on this setup: " + modelData.why_not + ". " : "") + modelData.desc + " Applies at the next game launch." } } }
                    Label { text: "Screens (read only)"; font.bold: true; visible: !!(win.lab || {}).master }
                    Repeater { model: (win.lab || {}).master ? ((win.lab || {}).displays || []) : []
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; font.pixelSize: 12; text: modelData } }
                    Label { text: "Performance Lab"; font.bold: true; visible: !!(win.lab || {}).master }
                    Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; opacity: 0.8; font.pixelSize: 12; visible: !!(win.lab || {}).master
                        text: "Records the next game you start for 60 s with MangoHud's log (no overlay): average FPS, 1% low, frame time, GPU load, clock, power, temperature. Change one thing, record again, compare." }
                    RowLayout { spacing: 8; visible: !!(win.lab || {}).master
                        Button { text: (((win.lab || {}).perf || {}).armed) ? "Cancel the recording" : "Record the next game (60 s, from 90 s after it starts)"
                                 onClicked: win.labCmd(["perf", (((win.lab || {}).perf || {}).armed) ? "cancel" : "arm"], function() { win.loadLab() }) }
                        Button { text: "Delete the recordings"; visible: ((((win.lab || {}).perf || {}).runs) || []).length > 0; onClicked: win.labCmd(["perf", "clear"], function() { win.loadLab() }) } }
                    Repeater { model: (win.lab || {}).master ? ((((win.lab || {}).perf || {}).runs) || []) : []
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; font.pixelSize: 12; textFormat: Text.StyledText
                            text: "<b>" + modelData.game + "</b> · " + modelData.when + "<br>" + modelData.fps + " FPS avg · 1% low " + modelData.low1 + " · 99% frame time " + modelData.p99_ms + " ms"
                                  + (modelData.gpu_load !== null ? " · GPU " + modelData.gpu_load + "% " + modelData.clock + " MHz " + modelData.power + " W " + modelData.temp + " °C" : "")
                                  + (modelData.findings || []).map(function(f) { return "<br><font color='" + (f.level === "problem" ? "#ff8a65" : f.level === "limit" ? "#f0b429" : "#81c784") + "'>"
                                        + (f.level === "problem" ? "⚠ " : f.level === "limit" ? "◆ " : "✓ ") + f.text + "</font>" + (f.hint ? "<br><i>" + f.hint + "</i>" : "") }).join("") } }
                    Label { visible: !!(win.lab || {}).master && !win.xg; font.bold: true; text: "Undervolt (experimental)" }
                    Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; opacity: 0.8; font.pixelSize: 12; visible: !!(win.lab || {}).master && !win.xg
                        text: "A positive core offset with a lower top clock: the same clock at a lower voltage, so less power and heat for the same FPS. Start small (+60 MHz, top clock about 150 MHz under its maximum), record a game in Performance Lab before and after, and raise step by step; a crash or artefacts mean one step back. Not kept: a restart, Safe Detach or Reset clocks clears it." }
                    RowLayout { spacing: 8; visible: !!(win.lab || {}).master && !win.xg && win.clkMax > 0
                        Label { text: "Core offset" }
                        Slider { id: uvOff; Layout.fillWidth: true; from: 0; to: 300; stepSize: 15; value: 0 }
                        Label { text: "+" + Math.round(uvOff.value) + " MHz"; Layout.preferredWidth: 80 } }
                    RowLayout { spacing: 8; visible: !!(win.lab || {}).master && !win.xg && win.clkMax > 0
                        Label { text: "Top clock" }
                        Slider { id: uvClk; Layout.fillWidth: true; from: Math.max(600, win.clkMax - 900); to: Math.max(600, win.clkMax); stepSize: 15; value: Math.max(600, win.clkMax) }
                        Label { text: Math.round(uvClk.value) + " MHz"; Layout.preferredWidth: 80 } }
                    RowLayout { spacing: 8; visible: !!(win.lab || {}).master && !win.xg && win.clkMax > 0
                        Button { text: "Apply undervolt"; enabled: win.on; onClicked: win.act("undervolt", { core: Math.round(uvOff.value), mhz: Math.round(uvClk.value) }) }
                        Button { text: "Undo (reset clocks)"; enabled: win.on; onClicked: win.act("reset-clocks") } }
                    Button { flat: true; visible: !!(win.lab || {}).master; text: (win.drv ? "▾" : "▸") + " Driver Lab"; onClicked: { if (win.drv) win.drv = null; else win.loadDrv() } }
                    ColumnLayout { Layout.fillWidth: true; spacing: 6; visible: !!(win.lab || {}).master && !!win.drv
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; opacity: 0.8; font.pixelSize: 12
                            text: "Carries EGPU Buddy's driver patches (made for " + ((win.drv || {}).baseline || "?") + ") over to a newer NVIDIA release with no AI and no person: each patch applies exactly, or is merged, or is placed by a pre-written rule for what it means; anything else is flagged, never guessed. Then a check of the code that runs when the eGPU is removed" + ((win.drv || {}).can_build ? ", optionally a build against this kernel" : "") + ". Nothing is installed. A = ready to try, B = needs a review by hand, C = blocked." }
                        Button { text: (win.drv || {}).proof_state === "running" ? "Replaying the last driver update…" : "Replay the last driver update (proof)"; enabled: (win.drv || {}).proof_state !== "running"
                                 onClicked: win.labCmd(["driver", "proof"], function() { drvProofPoll.restart() }) }
                        Timer { id: drvProofPoll; interval: 15000; onTriggered: win.loadDrv() }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; font.pixelSize: 12; textFormat: Text.StyledText; visible: !!(win.drv || {}).proof
                            text: { var p = (win.drv || {}).proof; if (!p) return ""; if (p.error) return "Proof failed: " + p.error
                                    return "<b>" + p.from + " → " + p.to + ": " + p.automatic + " of " + p.total + " steps without a person</b>" + (p.same_code_as_hand_port ? "; the result is the same code as the hand-made port." : "; differs from the hand-made port in " + (p.differences || []).length + " files.")
                                           + "<br>" + (p.patches || []).map(function(x) { return (/^\d{3}/.test(x.patch) ? x.patch.slice(0, 3) : "after") + " " + x.method }).join(" · ") } }
                        Switch { text: "Check new NVIDIA releases by itself (daily, never installs)"; checked: !!(win.drv || {}).watch
                                 onToggled: win.labCmd(["driver", "watch", checked ? "on" : "off"], function() { win.loadDrv() }) }
                        Repeater { model: (((win.drv || {}).history) || []).slice(-5).reverse()
                            Label { font.pixelSize: 12; opacity: 0.8; text: new Date(modelData.t * 1000).toLocaleDateString() + " · " + modelData.version + ": class " + modelData.class + (modelData.by === "watch" ? " (by itself)" : " (checked)") } }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; font.pixelSize: 12; visible: !((win.drv || {}).versions || []).length
                            text: (win.drv || {}).error ? "Could not list NVIDIA releases: " + win.drv.error : "No NVIDIA release newer than " + ((win.drv || {}).baseline || "?") + " yet." }
                        RowLayout { spacing: 8; visible: ((win.drv || {}).versions || []).length > 0
                            ComboBox { id: drvBox; Layout.preferredWidth: 160; model: (win.drv || {}).versions || [] }
                            Button { text: "Check"; enabled: (win.drv || {}).state !== "running"; onClicked: win.labCmd(["driver", "check", drvBox.currentText], function() { win.loadDrv() }) }
                            Button { text: "Check and build"; visible: !!(win.drv || {}).can_build; enabled: (win.drv || {}).state !== "running"; onClicked: win.labCmd(["driver", "check", drvBox.currentText, "--build"], function() { win.loadDrv() }) } }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; font.pixelSize: 12; visible: (win.drv || {}).state === "running"; text: "Checking " + (win.drv || {}).version + ": " + ((win.drv || {}).step || "") + "…" }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; font.pixelSize: 12; visible: (win.drv || {}).state === "done" && !!(win.drv || {}).report; textFormat: Text.StyledText
                            text: (win.drv && win.drv.report) ? "<b>" + win.drv.version + ": class " + win.drv.report.class + "</b> · " + win.drv.report.summary
                                  + "<br>" + (win.drv.report.patches || []).map(function(x) { return (/^\d{3}/.test(x.patch) ? x.patch.slice(0, 3) : "after") + " " + (x.method || (x.ok ? "ok" : "blocked")) }).join(" · ")
                                  + (win.drv.report.audit || []).map(function(x) { return "<br>" + x.file + ": " + x.new.length + " new, " + x.gone.length + " gone" }).join("") : "" }
                        RowLayout { spacing: 8
                            Button { text: "Refresh"; visible: (win.drv || {}).state === "running"; onClicked: win.loadDrv() }
                            Button { text: "Clear the Driver Lab"; visible: (win.drv || {}).state === "done"; onClicked: win.labCmd(["driver", "discard"], function() { win.loadDrv() }) } } }
                    Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; opacity: 0.6; font.pixelSize: 11; visible: !!(win.lab || {}).master
                        text: "Planned, not in this version: " + (((win.lab || {}).planned) || []).join(" · ") + "." } } }
            ColumnLayout { Layout.fillWidth: true; spacing: 12; visible: win.pg === 2
                // cards stack in columns (no hole under a short card): 1 column on a small window, 2, or 3 on a wide one
                RowLayout { Layout.fillWidth: true; spacing: 14
                    ColumnLayout { id: exC0; Layout.fillWidth: true; Layout.preferredWidth: 1; Layout.alignment: Qt.AlignTop; spacing: 14 }
                    ColumnLayout { id: exC1; visible: win.exCols > 1; Layout.fillWidth: true; Layout.preferredWidth: 1; Layout.alignment: Qt.AlignTop; spacing: 14 }
                    ColumnLayout { id: exC2; visible: win.exCols > 2; Layout.fillWidth: true; Layout.preferredWidth: 1; Layout.alignment: Qt.AlignTop; spacing: 14 } }
                Item { id: exHold; visible: false; Layout.preferredHeight: 0
                    Card { id: cGame; show: !!win.ex.tv
                        Head { text: "Game Mode" }
                        Switch { Layout.fillWidth: true; text: "Best resolution and refresh rate on every screen"; checked: !!win.ex.game_res; onToggled: win.setEx("game_res_native", checked) }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; font.pixelSize: 11; color: win.subCol   // the plugin's description (index.tsx, Setup > Games)
                                text: "On by default. Steam runs big external screens (XR glasses in ultrawide, 1440p, 4K) at 1920x1080 and starts games there with black bars. With this on, Game Mode uses each screen's highest resolution and refresh rate, follows the glasses into and out of ultrawide, and games start at the screen's size. Games you set yourself are left alone; switching this off leaves Steam's settings as they are." }
                        Button { text: "Wake screens"; onClicked: win.act("wake-screens") } }
                    Card { id: cUpd
                        Head { text: "Updates" }
                        Switch { Layout.fillWidth: true; visible: !!win.ex.tv; text: "Automatic updates"; checked: !!win.ex.auto_update; onToggled: win.setEx("auto_update", checked) }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; color: win.subCol; text: "Installed " + (win.s.installed || "unknown") + (win.s.latest ? " · newest " + win.s.latest : "") }
                        RowLayout { spacing: 8
                            Button { text: win.updLabel; Layout.fillWidth: true; onClicked: updateDlg.open() }
                            Button { text: "Check for updates"; onClicked: win.act("check-update") }
                            Button { text: "Repair install"; onClicked: updateDlg.open() }   // the update window offers Reinstall: it repairs the system files and the plugin
                            Button { text: "What's new"; onClicked: updateDlg.open() } }
                        Button { flat: true; Layout.alignment: Qt.AlignLeft; text: (win.vers ? "▾" : "▸") + " Install another version"
                                 onClicked: { if (win.vers) win.vers = null; else win.call("GET", "/api/versions", null, function(r) { win.vers = r || { versions: [] } }) } }
                        RowLayout { spacing: 8; visible: !!win.vers && (win.vers.versions || []).length > 0
                            ComboBox { id: verBox; Layout.fillWidth: true; model: ((win.vers || {}).versions || []).slice() }
                            Button { text: "Install " + (((win.vers || {}).versions || [])[verBox.currentIndex] || "")
                                     onClicked: { var v = win.vers.versions[verBox.currentIndex]; updateDlg.open(); updateDlg.askedAt = Date.now() / 1000 - 2; win.act("install-version", { version: v }) } } }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; color: win.subCol; font.pixelSize: 12; visible: !!win.vers
                                text: (win.vers && !(win.vers.versions || []).length) ? "No other versions yet: from this version on, each new release is added here (up to 5)." : "Another build (the last 5 releases from 0.7.277 on): system files and plugin. The NVIDIA driver is not changed." } }
                    Card { id: cExtras; show: !!win.ex.tv
                        RowLayout { spacing: 8
                            Head { text: "Extras" }
                            Badge { text: "testing · off by default"; lit: false } }
                        Switch { Layout.fillWidth: true; visible: !win.nvb; text: "USB4 link speed check"; checked: !!win.ex.usb4_on; onToggled: win.setEx("usb4", checked) }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; visible: !win.nvb && !!win.ex.usb4_on; color: (win.ex.usb4 || {}).slow ? "#f0b429" : win.subCol
                                text: (win.ex.usb4 || {}).name ? (win.ex.usb4.name + ": " + win.ex.usb4.total + " Gb/s (" + win.ex.usb4.lanes + " x " + win.ex.usb4.per_lane + ")" + (win.ex.usb4.slow ? " · slower than USB4 should be: try another cable or port" : "")) : "No USB4 link found." }
                    }
                    // Handheld screen as touchpad (opt-in, off by default): every setup, as in the Game Mode plugin
                    Card { id: cTouch; show: !!win.ex.touchpad
                        RowLayout { spacing: 8
                            Head { text: "Touchpad" }
                            Badge { text: "testing · off by default"; lit: false } }
                        Switch { Layout.fillWidth: true; text: "Handheld screen as touchpad"; checked: !!(win.ex.touchpad || {}).enabled; onToggled: { win.act("touchpad", { value: checked }); win.loadEx() } }
                        RowLayout { Layout.fillWidth: true; visible: !!(win.ex.touchpad || {}).enabled
                            Label { text: "Speed"; color: win.subCol }
                            Slider { id: tpSpeed; Layout.fillWidth: true; from: 0.5; to: 4; stepSize: 0.25; value: (win.ex.touchpad || {}).speed || 2
                                     onPressedChanged: if (!pressed) win.act("touchpad-option", { key: "speed", value: value.toFixed(2) }) }
                            Label { text: tpSpeed.value.toFixed(2) + "×"; color: win.subCol } }
                        Switch { Layout.fillWidth: true; visible: !!(win.ex.touchpad || {}).enabled; text: "Invert scroll direction"; checked: !!(win.ex.touchpad || {}).invert
                                 onToggled: { win.act("touchpad-option", { key: "invert", value: checked ? "on" : "off" }); win.loadEx() } }
                        Switch { Layout.fillWidth: true; visible: !!(win.ex.touchpad || {}).enabled; text: "Three-finger drag (off: double tap to drag)"; checked: (win.ex.touchpad || {}).three !== false
                                 onToggled: { win.act("touchpad-option", { key: "drag", value: checked ? "three" : "tap" }); win.loadEx() } }
                        Switch { Layout.fillWidth: true; visible: !!(win.ex.touchpad || {}).enabled; text: "Keep the screen on for touch"; checked: !!(win.ex.touchpad || {}).keep_screen
                                 onToggled: { win.act("touchpad-option", { key: "keepscreen", value: checked ? "on" : "off" }); win.loadEx() } }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; visible: !!(win.ex.touchpad || {}).enabled; color: win.subCol; font.pixelSize: 12
                                text: "For touchscreens that stop working while their screen is off. With an eGPU, instead of switching it off, the handheld screen shows a dark touchpad picture at the lowest brightness, in Game Mode and on the desktop. Without an eGPU it stays off. On LCD screens the backlight still glows a little in the dark; OLED screens stay black." }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; color: win.subCol; font.pixelSize: 12
                                text: "While the handheld screen is off because another screen is in use (XR glasses, a monitor or a TV, with or without an eGPU), the whole touchscreen works as a touchpad: pointer, tap to click (two fingers: right click), two-finger scroll, three-finger drag or double tap to drag. Game Mode and the desktop. Desktop only: four fingers up or down show the window previews, a long swipe left or right switches desktop, five fingers spread out show the desktop and pinched in bring the windows back." } }
                    // Legion Go 2 controller touchpad in Game Mode (opt-in): only while a Legion Go 2 controller is connected
                    Card { id: cLegion; show: !!(win.ex.legion_pad || {}).available
                        RowLayout { spacing: 8
                            Head { text: "Legion Go 2 controller" }
                            Badge { text: "testing · off by default"; lit: false } }
                        Switch { Layout.fillWidth: true; text: "Controller touchpad in Game Mode"; checked: !!(win.ex.legion_pad || {}).enabled
                                 onToggled: { win.act("legion-pad", { value: checked }); win.loadEx() } }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; color: win.subCol; font.pixelSize: 12
                                text: "In Game Mode the controller's right touchpad moves the pointer as it does on the desktop, with tap to click. Steam receives the touchpad but moves no pointer with it in Game Mode; this moves the pointer itself. The desktop is unchanged." } }
                    // TV extras (opt-in, off by default): every setup, as in the Game Mode plugin
                    Card { id: cTV; show: !!win.ex.tv_any
                        RowLayout { spacing: 8
                            Head { text: "TV" }
                            Badge { text: "testing · off by default"; lit: false } }
                        Switch { Layout.fillWidth: true; text: "TV control: turn on and switch input"; checked: !!(win.ex.tv_any || {}).enabled; onToggled: { win.act("tv-control", { value: checked }); win.loadEx() } }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; color: win.subCol; visible: ((win.ex.tv_any || {}).paired || []).length > 0; text: "Paired: " + ((win.ex.tv_any || {}).paired || []).join(", ") }
                        Button { text: "Pair TV"; enabled: !!(win.ex.tv_any || {}).enabled; Layout.alignment: Qt.AlignLeft; onClicked: win.act("pair-tv") }
                        Switch { Layout.fillWidth: true; visible: !!(win.ex.tv_any || {}).enabled || !!win.tvr.cec_remote; text: "Turn the TV off at Safe Detach"; checked: !!win.tvr.off_at_detach; onToggled: { win.act("tv-option", { key: "off_at_detach", value: checked }); win.loadEx() } }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; color: win.subCol; visible: !!(win.ex.tv_any || {}).enabled || !!win.tvr.cec_remote; font.pixelSize: 12
                                text: "Standby just before the eGPU lets go of the TV: through CEC with TV remote on, or over the network for a paired LG TV. Not on a cable pull." }
                        Switch { Layout.fillWidth: true; visible: !!(win.ex.tv_any || {}).enabled || !!win.tvr.cec_remote || !!win.tvr.off_at_poweroff; text: "Turn the TV off at power-off"; checked: !!win.tvr.off_at_poweroff; onToggled: { win.act("tv-option", { key: "off_at_poweroff", value: checked }); win.loadEx() } }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; color: win.subCol; visible: !!(win.ex.tv_any || {}).enabled || !!win.tvr.cec_remote || !!win.tvr.off_at_poweroff; font.pixelSize: 12
                                text: "Standby when the device powers off (not on a restart): through CEC, or over the network for a paired LG TV." }
                        Switch { Layout.fillWidth: true; visible: !!win.tvr.cec_here || !!win.tvr.cec_remote; text: "TV remote (CEC)"; checked: !!win.tvr.cec_remote; onToggled: { win.act("tv-option", { key: "cec_remote", value: checked }); win.loadEx() } }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; color: win.subCol; visible: !!win.tvr.cec_here || !!win.tvr.cec_remote; font.pixelSize: 12
                                text: "Volume, mute and TV on / off over CEC (SteamOS's CEC service, or the adapter directly): an AMD card's HDMI or CEC-capable adapter, or a USB-CEC adapter in the TV's cable (any eGPU, NVIDIA too). Based on cec-mote by xXJSONDeruloXx." }
                        Button { text: (win.cecAdv ? "▾" : "▸") + " CEC advanced"; flat: true; Layout.alignment: Qt.AlignLeft; visible: !!win.tvr.cec_remote || !!win.tvr.no_wake_tv || !!win.tvr.no_tv_sleep || !!win.tvr.stream_no_wake; onClicked: win.cecAdv = !win.cecAdv }
                        Switch { Layout.fillWidth: true; visible: win.cecAdv && (!!win.tvr.cec_remote || !!win.tvr.no_wake_tv || !!win.tvr.no_tv_sleep || !!win.tvr.stream_no_wake); text: "Don't turn the TV on when the device wakes"; checked: !!win.tvr.no_wake_tv; onToggled: { win.act("tv-option", { key: "no_wake_tv", value: checked }); win.loadEx() } }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; color: win.subCol; visible: win.cecAdv && (!!win.tvr.cec_remote || !!win.tvr.no_wake_tv || !!win.tvr.no_tv_sleep || !!win.tvr.stream_no_wake); font.pixelSize: 12
                                text: "Off by default. Valve's CEC service turns the TV on every time the device wakes from sleep, also when a phone starting Remote Play or another stream wakes it. This stops that; choosing the TV for Game Mode and the TV remote still turn it on." }
                        Switch { Layout.fillWidth: true; visible: win.cecAdv && (!!win.tvr.cec_remote || !!win.tvr.no_wake_tv || !!win.tvr.no_tv_sleep || !!win.tvr.stream_no_wake); text: "Don't let the TV put the device to sleep"; checked: !!win.tvr.no_tv_sleep; onToggled: { win.act("tv-option", { key: "no_tv_sleep", value: checked }); win.loadEx() } }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; color: win.subCol; visible: win.cecAdv && (!!win.tvr.cec_remote || !!win.tvr.no_wake_tv || !!win.tvr.no_tv_sleep || !!win.tvr.stream_no_wake); font.pixelSize: 12
                                text: "Off by default. With Steam's CEC settings, the TV or monitor going to standby puts the device to sleep, also on the desktop while sleep is blocked there. This stops that; the device still sleeps on its own settings." }
                        Switch { Layout.fillWidth: true; visible: win.cecAdv && (!!win.tvr.cec_remote || !!win.tvr.no_wake_tv || !!win.tvr.no_tv_sleep || !!win.tvr.stream_no_wake); text: "Keep the TV off during Steam Link and Moonlight streams"; checked: !!win.tvr.stream_no_wake; onToggled: { win.act("tv-option", { key: "stream_no_wake", value: checked }); win.loadEx() } }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; color: win.subCol; visible: win.cecAdv && (!!win.tvr.cec_remote || !!win.tvr.no_wake_tv || !!win.tvr.no_tv_sleep || !!win.tvr.stream_no_wake); font.pixelSize: 12
                                text: "Off by default. A Home press sent from Steam Link or Moonlight wakes the TV like a press on the device. While a stream runs, Valve's CEC service is paused, so nothing turns the TV on; it comes back when the stream ends." }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; color: win.accent || win.subCol; visible: !!win.tvr.cec_here && !!win.tvr.cec_hint; font.pixelSize: 12
                                text: "Your TV: " + (win.tvr.cec_hint || "") + ". Without it the TV answers but ignores TV on, input and volume over CEC." }
                        Switch { Layout.fillWidth: true; visible: !!(win.tvr.nv_cec || {}).nvidia && !win.nvb; text: "NVIDIA CEC (DisplayPort adapter)"; checked: !!(win.tvr.nv_cec || {}).on
                                 onToggled: { win.act("tv-option", { key: "nvidia_dp_cec", value: checked }); if (checked && !(win.tvr.nv_cec || {}).supported && (win.tvr.nv_cec || {}).rebuild !== "running") rebuildDlg.open(); win.loadEx() } }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; color: win.subCol; visible: !!(win.tvr.nv_cec || {}).nvidia && !win.nvb; font.pixelSize: 12
                                text: "HDMI-CEC from the NVIDIA card through a CEC-capable DisplayPort-to-HDMI adapter (EGPU Buddy's patched driver). Takes effect the next time the eGPU is plugged in." + ((win.tvr.nv_cec || {}).loaded ? " Active now." : "")
                                      + ({ running: " Driver rebuild running…", done: " Driver rebuilt with CEC.", failed: " The driver rebuild failed: see /var/log/egpu-driver-rebuild.log." }[(win.tvr.nv_cec || {}).rebuild] || "") } }
                    Card { id: cLook
                        Head { text: "Look and support" }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; color: win.subCol; text: "Classic is the app as it was before: the same controls on the old layout." }
                        RowLayout { spacing: 8
                            Button { text: "New look"; highlighted: true; enabled: false }
                            Button { text: "Classic look"; onClicked: { win.act("set-look", { value: "classic" }); win.page = 0 } }
                            Button { text: "Support report"; onClicked: reportDlg.open() } } }
                }
                Card {
                        Head { text: "Only in the Game Mode plugin for now" }
                        Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; color: win.subCol
                                text: win.nvb ? "Keep awake (it uses Steam's own sleep settings, which only Game Mode has) and uninstall."
                                    : "Keep awake (it uses Steam's own sleep settings, which only Game Mode has), the NVIDIA beta driver and revert, and uninstall (both detach the eGPU from Game Mode first)." } }
            }
            ColumnLayout { Layout.fillWidth: true; spacing: 12; visible: win.pg === 0
            // ---- new look: Overview ----
            Card { visible: win.nl
                RowLayout { Layout.fillWidth: true; spacing: 12
                    ColumnLayout { spacing: 0; Layout.preferredWidth: 150; visible: win.s.handheld !== undefined && win.s.handheld !== ""
                        Image { Layout.alignment: Qt.AlignHCenter; Layout.preferredWidth: 130; Layout.preferredHeight: 56; fillMode: Image.PreserveAspectFit; sourceSize.height: 56 * Screen.devicePixelRatio; smooth: true; source: win.s.handheld ? win.api + "/handheld.svg" : "" }
                        Label { Layout.alignment: Qt.AlignHCenter; text: (win.s.handheld || "").replace(/^(Lenovo|ASUS|MSI|AYANEO) /, ""); font.bold: true }
                        Label { Layout.alignment: Qt.AlignHCenter; text: win.s.panel_enabled == null ? "" : win.s.panel_enabled ? "handheld screen on" : "handheld screen off"; font.pixelSize: 11; color: win.subCol } }
                    ColumnLayout { Layout.fillWidth: true; Layout.preferredWidth: 1; spacing: 4; visible: !win.nvb   // a built-in card has no USB4 link
                        Rectangle { Layout.fillWidth: true; height: 3; radius: 2; color: win.s.present && win.s.tunnel ? palette.highlight : palette.mid }
                        Label { Layout.alignment: Qt.AlignHCenter; text: win.s.present ? (win.s.tunnel ? "USB4 · connected" : "on the bus · no tunnel") : "no eGPU"; font.pixelSize: 11; color: win.subCol } }
                    RowLayout { spacing: 10
                        BrandMark { vendor: win.vendorKey }
                        ColumnLayout { spacing: 0
                            Label { text: (win.g.name || "").replace(/^NVIDIA\s+(GeForce\s+)?/i, "") || (win.s.present ? "GPU (driver not loaded)" : win.nvb ? "no NVIDIA card yet" : "not detected"); font.bold: true }
                            Label { text: (win.nvb ? "built-in · " : "") + (win.s.dock ? win.s.dock + " · " : "") + (win.g.driver_version ? "driver " + win.g.driver_version : (win.s.driver_loaded ? "driver loaded" : "driver unloaded")); font.pixelSize: 11; color: win.subCol } } }
                    ColumnLayout { Layout.fillWidth: true; Layout.preferredWidth: 1; spacing: 4; visible: !win.nvb
                        Rectangle { Layout.fillWidth: true; height: 3; radius: 2; color: win.s.present && (win.s.displays || []).length ? palette.highlight : palette.mid }
                        Label { Layout.alignment: Qt.AlignHCenter; text: (win.s.displays || []).length + ((win.s.displays || []).length === 1 ? " screen" : " screens"); font.pixelSize: 11; color: win.subCol } }
                    RowLayout { spacing: 12; visible: !win.nvb
                        Repeater { model: (win.s.screens || []).filter(function(x) { return x.kind === "egpu" })
                            ColumnLayout { spacing: 0
                                Image { Layout.alignment: Qt.AlignHCenter; Layout.preferredWidth: 72; Layout.preferredHeight: 34; fillMode: Image.PreserveAspectFit; sourceSize.height: 34 * Screen.devicePixelRatio; smooth: true; source: win.screenArt(modelData, "#ece9ff") }
                                Label { Layout.alignment: Qt.AlignHCenter; text: modelData.label; font.bold: true; font.pixelSize: 12 }
                                Label { Layout.alignment: Qt.AlignHCenter; text: win.s.screen_pick === modelData.name ? "main screen" : "on"; font.pixelSize: 11; color: win.subCol } } } }
                }
            }
            GridLayout { Layout.fillWidth: true; visible: win.nl; columns: win.width < 1000 ? 3 : 6; columnSpacing: 10; rowSpacing: 10
                Ring { frac: (+win.g["temperature.gpu"] || 0) / 100; big: win.num(win.g["temperature.gpu"]) + " °C"; sub: "temperature" }
                Ring { col: "#d36bff"; frac: win.isNum(win.g["power.limit"]) ? (+win.g["power.draw"] || 0) / (+win.g["power.limit"] || 1) : win.xgTarget ? (+win.g["power.draw"] || 0) / (+win.xgLive.target || 1) : 0
                       big: win.num(win.g["power.draw"]) + " W"; sub: win.isNum(win.g["power.limit"]) ? "of " + win.num(win.g["power.limit"]) + " W" : win.xgTarget ? "of " + win.num(win.xgLive.target) + " W" : "power" }
                Ring { frac: (+win.g["utilization.gpu"] || 0) / 100; big: win.num(win.g["utilization.gpu"]) + "%"; sub: "GPU busy" }
                Ring { col: "#d36bff"; frac: (+win.g["memory.used"] || 0) / (+win.g["memory.total"] || 1); big: win.g["memory.used"] ? win.num(win.g["memory.used"] / 1024, 1) + " GB" : "–"; sub: win.g["memory.total"] ? "of " + win.num(win.g["memory.total"] / 1024) + " GB VRAM" : "VRAM" }
                TextTile { big: win.num(win.g["clocks.gr"]) + " MHz"; sub: "GPU · memory " + win.num(win.g["clocks.mem"]) + " MHz" }
                TextTile { big: win.g["pcie.link.gen.current"] ? "Gen" + win.g["pcie.link.gen.current"] + " x" + win.g["pcie.link.width.current"] : "–"
                           sub: "PCIe link" + (win.isNum(win.g["fan.speed"]) ? " · fan " + win.num(win.g["fan.speed"]) + "%" : "") }
            }
            // ---- classic look ----
            GridLayout { Layout.fillWidth: true; visible: !win.nl; columns: 4; columnSpacing: 8; rowSpacing: 8
                Cell { value: win.num(win.g["temperature.gpu"]); unit: "°C"; label: "GPU temp" }
                Cell { value: win.num(win.g["power.draw"]); label: win.xgTarget ? "Power / target" : win.xgCap ? "Power / cap" : "Power"
                       unit: win.xgTarget ? "/ " + win.num(win.xgLive.target) + " W"
                           : win.isNum(win.g["power.limit"]) ? "/ " + win.num(win.g["power.limit"]) + " W" : win.xgCap ? "/ " + win.num(win.g["enforced.power.limit"]) + " W" : "W" }
                Cell { value: win.num(win.g["utilization.gpu"]); unit: "%"; label: "GPU util" }
                Cell { value: win.g["memory.used"] ? win.num(win.g["memory.used"] / 1024, 1) + " G" : "–"; label: "VRAM" }
                Cell { value: win.num(win.g["clocks.gr"]); unit: "MHz"; label: "GPU clock" }
                Cell { value: win.num(win.g["clocks.mem"]); unit: "MHz"; label: "Memory clock" }
                // the XG Mobile runs its own fan (automatic, or Armoury Crate's mode on Windows): no Linux interface reads it
                Cell { value: win.isNum(win.g["fan.speed"]) || !win.on || !win.xg ? win.num(win.g["fan.speed"]) : win.cap1(win.xgm.fan || "auto"); unit: win.isNum(win.g["fan.speed"]) || !win.on || !win.xg ? "%" : ""
                       label: win.isNum(win.g["fan.speed"]) || !win.on || !win.xg ? "Fan" : "XG Mobile fan mode" }
                Cell { value: win.g["pcie.link.gen.current"] ? "Gen" + win.g["pcie.link.gen.current"] + " x" + win.g["pcie.link.width.current"] : "–"; label: "PCIe link" }
            }
            Flow { Layout.fillWidth: true; spacing: 14; visible: !win.nl
                Label { text: win.appName + "  <b>" + (win.s.installed || "—") + "</b>"; textFormat: Text.StyledText }
                Label { text: "Driver  <b>" + (win.g.driver_version || "—") + "</b>"; textFormat: Text.StyledText }
                Label { text: "Bus  <b>" + (win.s.bdf || "—") + "</b>"; textFormat: Text.StyledText }
                Label { text: "VRAM  <b>" + (win.g["memory.total"] ? win.num(win.g["memory.total"] / 1024) + " GB" : "—") + "</b>"; textFormat: Text.StyledText }
                Label { text: "Displays  <b>" + ((win.s.displays || []).map(function(d) { return d.name + (d.enabled ? "" : " (off)") }).join(", ") || "none") + "</b>"; textFormat: Text.StyledText }
                Label { visible: !win.nvb; text: "Handheld panel  <b>" + (win.s.panel_enabled == null ? "—" : win.s.panel_enabled ? "on" : "off") + "</b>"; textFormat: Text.StyledText }
            }
            // NVIDIA install: the screen for the desktop and Game Mode, as in the plugin ("Show Game Mode on ..."). Moving between
            // the handheld's GPU and the eGPU restarts the desktop on that GPU alone (no crosstalk, no copies between GPUs)
            Label { text: "Screen"; font.bold: true; opacity: 0.7; font.capitalization: Font.AllUppercase; font.pixelSize: 11; visible: !win.nl && !win.nvb && !win.s.screens_game_only && (win.s.screens || []).length > 0 }
            Flow { Layout.fillWidth: true; spacing: 8; visible: !win.nl && !win.nvb && !win.s.screens_game_only && (win.s.screens || []).length > 0
                Repeater { model: win.s.screens || []
                    Button { text: modelData.label + (win.s.screen_pick === modelData.name ? "  ✓" : ""); highlighted: win.s.screen_pick === modelData.name
                             onClicked: { var moves = !win.s.game_mode && win.s.present && win.s.driver_loaded && (modelData.desk || modelData.kind) !== win.s.desktop_on
                                          if (moves) { confirmScreen.pick = modelData; confirmScreen.open() } else win.act("set-screen", { connector: modelData.name }) } } }
            }
            Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; opacity: 0.6; font.pixelSize: 11; visible: !win.nl && !win.nvb && !win.s.screens_game_only && (win.s.screens || []).length > 0
                text: "The desktop and Game Mode both start on the screen picked here (or in the plugin). On the handheld's screen the games still render on the eGPU." }
            ScreenModeRow { visible: !win.nl && win.scrModes.length > 0 && !win.nvb && !win.s.screens_game_only }
            Card { visible: (win.tvr.routes || []).length > 0   // TV controls (opt-in TV extras): a paired LG TV or the eGPU's CEC
                RowLayout { Layout.fillWidth: true; spacing: 8
                    Head { text: "TV controls"; Layout.fillWidth: true }
                    Label { text: (win.tvr.routes || []).indexOf("cec") >= 0 ? "through CEC" : "paired LG TV"; color: win.subCol; font.pixelSize: 12 }
                    Button { text: "Volume −"; onClicked: win.act("tv-key", { key: "down" }) }
                    Button { text: "Mute"; onClicked: win.act("tv-key", { key: "mute" }) }
                    Button { text: "Volume +"; onClicked: win.act("tv-key", { key: "up" }) }
                    Button { text: "TV on"; onClicked: win.act("tv-key", { key: "on" }) }
                    Button { text: "TV off"; onClicked: win.act("tv-key", { key: "off" }) }
                    Button { text: "Switch TV to the eGPU"; onClicked: win.act("tv-key", { key: "input" }) } } }
            Card {
            Label { text: "Power"; font.bold: true; opacity: 0.7; font.capitalization: Font.AllUppercase; font.pixelSize: 11; visible: !win.nl }
            // ASUS XG Mobile: power target (W), fan mode and lights
            Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; opacity: 0.8; visible: win.on && win.xg && !win.plOk
                text: "NVIDIA does not let the driver set this GPU's power limit (its cap is " + win.xgTop + " W). A power target below it makes EGPU Buddy hold the GPU there by limiting its clock"
                      + (win.xgTarget && +win.xgLive.cap ? " (clock now held at " + win.xgLive.cap + " MHz)" : "") + ". The fan mode is set in the XG Mobile itself." }
            RowLayout { Layout.fillWidth: true; spacing: 10; visible: win.on && win.xg && !win.plOk
                Label { text: "Power target" }
                Slider { id: pt; Layout.fillWidth: true; from: 40; to: 115; stepSize: 5; value: 115; onMoved: win.ptTouched = true }
                Label { text: Math.round(pt.value) >= win.xgTop ? "No target" : Math.round(pt.value) + " W"; Layout.preferredWidth: 80; horizontalAlignment: Text.AlignRight }
                Button { text: "Apply"; onClicked: { win.act("xgm-power", { value: Math.round(pt.value) >= win.xgTop ? "off" : Math.round(pt.value) }); win.ptTouched = false } }
            }
            Label { text: "XG Mobile"; font.bold: true; opacity: 0.7; font.capitalization: Font.AllUppercase; font.pixelSize: 11; visible: win.on && win.xg }
            Item { id: intro; Layout.fillWidth: true; visible: win.introShowing && win.on && win.xg
                Layout.preferredHeight: visible ? introImg.height : 0
                AnimatedImage { id: introImg; anchors.horizontalCenter: parent.horizontalCenter
                    width: Math.min(480, parent.width); height: width * 316 / 560; fillMode: Image.PreserveAspectFit
                    source: win.introShowing ? "file:///usr/local/share/egpu-buddy/xgm-intro.gif" : ""; playing: win.introShowing
                    onStatusChanged: if (status === AnimatedImage.Error) { win.introShowing = false; win.introDone = true }
                    onCurrentFrameChanged: if (frameCount > 1 && currentFrame === frameCount - 1) introFade.start()
                    MouseArea { anchors.fill: parent; cursorShape: Qt.PointingHandCursor; onClicked: introFade.start() } }
                NumberAnimation { id: introFade; target: introImg; property: "opacity"; to: 0; duration: 600
                    onFinished: { win.introShowing = false; win.introDone = true; win.call("POST", "/api/action", { action: "xgm-intro-seen" }, function() {}) } }
            }
            RowLayout { Layout.fillWidth: true; spacing: 8; visible: win.on && win.xg
                Label { text: "Fan"; Layout.preferredWidth: 90 }
                Repeater { model: win.fanModes
                    Button { text: modelData === "custom" ? "Custom…" : win.cap1(modelData); highlighted: (win.xgm.fan || "auto") === modelData
                             Layout.fillWidth: true; onClicked: modelData === "custom" ? curveDlg.open() : win.act("xgm-fan", { value: modelData }) } }
            }
            RowLayout { Layout.fillWidth: true; spacing: 8; visible: win.on && win.xg
                Label { text: "Lights"; Layout.preferredWidth: 90 }
                Switch { checked: win.xgm.light !== false; onToggled: win.act("xgm-light", { value: checked ? "on" : "off" }) }
                ComboBox { model: win.effects.map(win.cap1); currentIndex: Math.max(0, win.effects.indexOf(win.xgm.effect || "static")); enabled: win.xgm.light !== false
                           onActivated: function(i) { win.lightFx(win.effects[i]) } }
                Repeater { model: win.swatches
                    Rectangle { width: 24; height: 24; radius: 12; color: "#" + modelData; opacity: win.xgm.light !== false ? 1 : 0.35
                                border.width: (win.xgm.color || "ff0000") === modelData ? 3 : 1; border.color: (win.xgm.color || "ff0000") === modelData ? palette.highlight : palette.mid
                                MouseArea { anchors.fill: parent; enabled: win.xgm.light !== false; onClicked: win.lightFx("", modelData) } } }
                ComboBox { model: ["Slow", "Normal", "Fast"]; currentIndex: Math.max(0, ["slow", "normal", "fast"].indexOf(win.xgm.speed || "normal")); enabled: win.xgm.light !== false
                           onActivated: function(i) { win.lightFx("", "", ["slow", "normal", "fast"][i]) } }
                Item { Layout.fillWidth: true }
                Label { text: "Brightness" }
                Slider { from: 0; to: 3; stepSize: 1; snapMode: Slider.SnapAlways; value: win.xgm.brightness === undefined ? 3 : win.xgm.brightness; Layout.preferredWidth: 110
                         onMoved: win.act("xgm-brightness", { value: Math.round(value) }) }
            }
            RowLayout { Layout.fillWidth: true; spacing: 8; visible: win.on && win.xg
                Label { text: "Clock offsets"; Layout.preferredWidth: 90 }
                Label { text: "Core" }
                Slider { id: coreOff; Layout.fillWidth: true; from: -300; to: 300; stepSize: 15; value: 0; onMoved: win.offTouched = true }
                Label { text: (coreOff.value > 0 ? "+" : "") + Math.round(coreOff.value) + " MHz"; Layout.preferredWidth: 70 }
                Label { text: "Memory" }
                Slider { id: memOff; Layout.fillWidth: true; from: -1000; to: 1500; stepSize: 50; value: 0; onMoved: win.offTouched = true }
                Label { text: (memOff.value > 0 ? "+" : "") + Math.round(memOff.value) + " MHz"; Layout.preferredWidth: 70 }
                Button { text: "Apply"; onClicked: { win.act("xgm-offset", { value: Math.round(coreOff.value) + ":" + Math.round(memOff.value) }); win.offTouched = false } }
            }
            Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; opacity: 0.8; visible: win.on && !win.xg && !win.plOk
                text: "This GPU does not take a power limit from the driver (a laptop-class GPU, as in an ASUS XG Mobile): the dock sets its power"
                      + (win.xgCap ? " (cap now " + win.num(win.g["enforced.power.limit"]) + " W" + (win.isNum(win.g["power.max_limit"]) ? ", at most " + win.num(win.g["power.max_limit"]) + " W" : "") + ")" : "")
                      + ". Limit its clock instead to lower power and heat." }
            RowLayout { Layout.fillWidth: true; spacing: 10; visible: win.on && !win.xg && !win.plOk && win.clkMax > 0
                Label { text: "Max GPU clock" }
                Slider { id: clkSl; Layout.fillWidth: true; from: 600; to: 3000; stepSize: 15; value: 3000; onMoved: win.clkTouched = true }
                Label { text: Math.round(clkSl.value) + " MHz" + (+(win.g.clock_limit || 0) && !win.clkTouched ? " (on)" : ""); Layout.preferredWidth: 110; horizontalAlignment: Text.AlignRight }
                Button { text: "Apply"; onClicked: { win.act("clock-limit", { mhz: Math.round(clkSl.value) }); win.clkTouched = false } }
            }
            RowLayout { Layout.fillWidth: true; spacing: 10; visible: !win.on || win.plOk
                Label { text: "Power limit" }
                Slider { id: pl; Layout.fillWidth: true; from: 0; to: 1; stepSize: 5; enabled: win.on && win.plOk;   /* range: the card's own, set when it is read */ onMoved: win.sliderTouched = true }
                Label { text: win.on ? Math.round(pl.value) + " W" : "– W"; Layout.preferredWidth: 60; horizontalAlignment: Text.AlignRight }
                Button { text: "Apply"; enabled: win.on && win.plOk; opacity: enabled ? 1 : 0.4; onClicked: { win.act("power-limit", { watts: Math.round(pl.value) }); win.sliderTouched = false } }
                Button { text: "Reset clocks"; visible: win.nl; enabled: win.on; onClicked: { win.clkTouched = false; win.ptTouched = false; win.offTouched = false; win.act("reset-clocks") } }
            }
            Button { text: "Reset clocks"; visible: win.nl && win.on && (win.xg || !win.plOk); Layout.alignment: Qt.AlignLeft; onClicked: { win.clkTouched = false; win.ptTouched = false; win.offTouched = false; win.act("reset-clocks") } }
            }
            RowLayout { Layout.fillWidth: true; visible: win.nl && !win.nvb; spacing: 14
                Card { visible: (win.s.screens || []).length > 0; Layout.alignment: Qt.AlignTop; Layout.preferredWidth: 17
                    Head { text: win.s.screens_game_only ? "Show Game Mode on" : "Show the desktop on" }
                    Flow { Layout.fillWidth: true; spacing: 10
                        Repeater { model: win.s.screens || []
                            AbstractButton { id: sb
                                readonly property bool sel: win.s.screen_pick === modelData.name
                                readonly property bool moves: !win.s.screens_game_only && !win.s.game_mode && !!win.s.present && !!win.s.driver_loaded && (modelData.desk || modelData.kind) !== win.s.desktop_on
                                width: 150; height: 118
                                onClicked: win.pickScreen(modelData)
                                background: Rectangle { radius: 12; color: sb.sel ? palette.alternateBase : palette.window; border.width: sb.sel ? 2 : 1; border.color: sb.sel ? palette.highlight : palette.mid }
                                contentItem: ColumnLayout { spacing: 2
                                    Item { Layout.fillHeight: true }
                                    Image { Layout.alignment: Qt.AlignHCenter; Layout.preferredWidth: modelData.xr ? 124 : 100; Layout.preferredHeight: modelData.xr ? 52 : 44; fillMode: Image.PreserveAspectFit; sourceSize.height: (modelData.xr ? 52 : 44) * Screen.devicePixelRatio; smooth: true
                                            source: modelData.xr ? win.xrPhoto(modelData.label) : modelData.name.indexOf("eDP") === 0 && win.s.handheld ? win.api + "/handheld.svg" : win.screenArt(modelData, sb.sel ? "#2ee6f0" : "#ece9ff")
                                            onStatusChanged: if (status === Image.Error && modelData.xr) source = win.api + "/xr-front.webp" }
                                    Label { Layout.alignment: Qt.AlignHCenter; text: modelData.xr ? "XR glasses (USB-C)" : win.portName(modelData.port); font.pixelSize: 11; color: win.subCol }
                                    Label { Layout.alignment: Qt.AlignHCenter; Layout.maximumWidth: 138; elide: Text.ElideRight; text: modelData.label; font.bold: true }
                                    Label { Layout.alignment: Qt.AlignHCenter; text: sb.sel ? "picked" : sb.moves ? "restarts the desktop" : (modelData.mode || ""); font.pixelSize: 11; color: sb.sel ? palette.highlight : win.subCol }
                                    Item { Layout.fillHeight: true } } } } }
                    Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; font.pixelSize: 11; color: win.subCol
                            text: win.s.screens_game_only ? "Game Mode starts on the picked screen. The desktop keeps its screens as they are."
                                : "Only the picked screen shows an image. Game Mode starts on it too. On the handheld's screen the games still render on the eGPU." }
                    ScreenModeRow {} }
                Card { Layout.alignment: Qt.AlignTop; Layout.preferredWidth: 10
                    Head { text: "Unplugging" }
                    Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; color: win.subCol; text: "Safe Detach moves everything to the handheld and switches the card off. Unplug when it says so." }
                    Button { id: sdBtn; text: "Safe Detach"; Layout.fillWidth: true; Layout.preferredHeight: 50; enabled: !!win.s.present; onClicked: confirmDetach.open()
                             background: Rectangle { radius: 12; color: sdBtn.enabled ? (sdBtn.down ? "#1fb8c1" : palette.highlight) : palette.mid }
                             contentItem: Label { text: sdBtn.text; font.pixelSize: 16; font.bold: true; color: sdBtn.enabled ? palette.highlightedText : win.subCol; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter } }
                    Button { text: "Re-attach"; Layout.fillWidth: true; enabled: !(win.s.present && win.s.driver_loaded); onClicked: win.act("attach") } }
            }
            Label { text: win.nvb ? "Clocks and updates" : "Lifecycle"; font.bold: true; opacity: 0.7; font.capitalization: Font.AllUppercase; font.pixelSize: 11; visible: !win.nl }
            RowLayout { Layout.fillWidth: true; spacing: 10; visible: !win.nl
                Button { text: "Safe Detach"; visible: !win.nvb; Layout.fillWidth: true; enabled: !!win.s.present; opacity: enabled ? 1 : 0.4; onClicked: confirmDetach.open() }
                Button { text: "Re-attach"; visible: !win.nvb; Layout.fillWidth: true; enabled: !(win.s.present && win.s.driver_loaded); opacity: enabled ? 1 : 0.4; onClicked: win.act("attach") }
                Button { text: "Reset clocks"; Layout.fillWidth: true; enabled: win.on; opacity: enabled ? 1 : 0.4; onClicked: { win.clkTouched = false; win.ptTouched = false; win.offTouched = false; win.act("reset-clocks") } }
                Button { text: win.updLabel; Layout.fillWidth: true; onClicked: updateDlg.open() }
            }
            }
            Frame { Layout.fillWidth: true
                Label { width: parent.width; wrapMode: Text.WordWrap; text: win.msg; color: win.msgErr ? "#e05555" : palette.windowText } }
            Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; opacity: 0.6; font.pixelSize: 11
                text: win.nvb ? "Closing this window keeps NV GPU Buddy in the system tray." : "Safe Detach moves the desktop back to the handheld and removes the card; only then unplug. Closing this window keeps EGPU Buddy in the system tray." }
        }
    }

    // ---- self-test: one frame to a PNG, then quit ----
    readonly property bool shotFull: Qt.application.arguments.indexOf("--full") >= 0   // --full: the whole page, not only what fits the window
    readonly property string shot: Qt.application.arguments.indexOf("--shot") >= 0 ? (Qt.application.arguments[Qt.application.arguments.indexOf("--shot") + 1] || "") : ""
    // the header is outside the scroll area: saved as <shot>.hdr.png, the rest as <shot>
    Timer { id: shotTimer; interval: 600
        function body() { (win.shotFull ? pageCol : view).grabToImage(function(r) { console.log("shot saved: " + r.saveToFile(win.shot)); Qt.quit() }) }
        onTriggered: { if (win.nl) hdr.grabToImage(function(h) { h.saveToFile(win.shot + ".hdr.png"); body() }); else body() } }
}
