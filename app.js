(() => {
    "use strict";

    /* ============================================================
     * 1. UTILITIES & SAFE DOM BUILDER (Zero innerHTML sinks)
     * ========================================================== */
    const STORAGE_KEY = "daily_portfolio_demo_v2";
    const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    const $ = (id) => document.getElementById(id);

    const SAFE_URL_PROTOCOLS = new Set(["https:", "http:", "blob:"]);
    const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

    function isSafeUrl(raw) {
        if (typeof raw !== "string") return false;
        const trimmed = raw.trim();
        if (!trimmed) return false;
        // Reject protocol-relative and dangerous schemes
        if (trimmed.startsWith("//")) return false;
        try {
            const parsed = new URL(trimmed, window.location.origin);
            return SAFE_URL_PROTOCOLS.has(parsed.protocol);
        } catch {
            return false;
        }
    }

    function safeJsonParse(raw) {
        if (typeof raw !== "string" || raw.length > 2_000_000) return null;
        return JSON.parse(raw, (key, value) => {
            if (DANGEROUS_KEYS.has(key)) return undefined;
            return value;
        });
    }

    function clampStr(val, maxLen) {
        if (typeof val !== "string") return "";
        return val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, maxLen);
    }

    function isValidDateStr(s) {
        if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
        const [y, m, d] = s.split("-").map(Number);
        const dt = new Date(y, m - 1, d);
        return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
    }

    function isValidHHMM(s) {
        if (typeof s !== "string" || !/^\d{2}:\d{2}$/.test(s)) return false;
        const [h, m] = s.split(":").map(Number);
        return h >= 0 && h <= 23 && m >= 0 && m <= 59;
    }

    function el(tag, attrs = null, ...children) {
        const node = document.createElement(tag);
        if (attrs) {
            for (const [k, v] of Object.entries(attrs)) {
                if (v === null || v === undefined || v === false) continue;
                const lower = k.toLowerCase();
                if (k === "className") node.className = String(v);
                else if (k === "style" && typeof v === "object")
                    Object.assign(node.style, v);
                else if (k.startsWith("on") && typeof v === "function")
                    node.addEventListener(k.slice(2).toLowerCase(), v);
                else if (lower.startsWith("on"))
                    continue; // Block string event-handler attributes
                else if (lower === "href" || lower === "src") {
                    if (isSafeUrl(String(v))) node.setAttribute(k, String(v));
                } else if (v === true) node.setAttribute(k, "");
                else node.setAttribute(k, String(v));
            }
        }
        for (const c of children.flat()) {
            if (c === null || c === undefined || c === false) continue;
            node.appendChild(
                c instanceof Node ? c : document.createTextNode(String(c)),
            );
        }
        return node;
    }

    function getLocalDateStr(d = new Date()) {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }

    function offsetDateStr(days) {
        const d = new Date();
        d.setDate(d.getDate() + days);
        return getLocalDateStr(d);
    }

    function fmtShortDate(s) {
        if (!s) return "";
        const [y, m, d] = s.split("-").map(Number);
        return new Date(y, m - 1, d).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
        });
    }

    function fmtTime12(hhmm) {
        const [hRaw, mRaw] = String(hhmm || "08:00").split(":").map(Number);
        const mer = hRaw >= 12 ? "PM" : "AM";
        const h = hRaw % 12 === 0 ? 12 : hRaw % 12;
        return `${h}:${String(mRaw || 0).padStart(2, "0")} ${mer}`;
    }

    function getLocalHHMM(d = new Date()) {
        return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    }

    function uid(prefix = "id") {
        return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    }

    /* ============================================================
     * 2. DETERMINISTIC REALISTIC DEMO DATA GENERATOR
     *    Always anchored to today's local date so screen recordings
     *    look rich and current on any date.
     * ========================================================== */
    function buildDemoData() {
        const today = getLocalDateStr();
        const monthStart = `${today.slice(0, 8)}01`;

        const medications = [
            {
                id: "med-vitd",
                name: "Vitamin D3",
                dosage: "2000 IU",
                notes: "Take with breakfast",
                isPrn: false,
                archived: false,
                ongoing: true,
                scheduleType: "daily",
                weekdays: [],
                doseTimes: ["08:00"],
                startDate: offsetDateStr(-60),
                endDate: null,
                isRepeating: false,
            },
            {
                id: "med-bcomp",
                name: "Vitamin B-Complex",
                dosage: "1 capsule",
                notes: "Morning energy support",
                isPrn: false,
                archived: false,
                ongoing: true,
                scheduleType: "daily",
                weekdays: [],
                doseTimes: ["08:30"],
                startDate: offsetDateStr(-55),
                endDate: null,
                isRepeating: false,
            },
            {
                id: "med-omega",
                name: "Omega-3 Fish Oil",
                dosage: "1000 mg",
                notes: "Take with lunch",
                isPrn: false,
                archived: false,
                ongoing: false,
                scheduleType: "daily",
                weekdays: [],
                doseTimes: ["12:30"],
                startDate: offsetDateStr(-45),
                endDate: offsetDateStr(6),
                isRepeating: true,
            },
            {
                id: "med-mag",
                name: "Magnesium Glycinate",
                dosage: "200 mg",
                notes: "30 mins before bed",
                isPrn: false,
                archived: false,
                ongoing: true,
                scheduleType: "daily",
                weekdays: [],
                doseTimes: ["21:30"],
                startDate: offsetDateStr(-50),
                endDate: null,
                isRepeating: false,
            },
            {
                id: "med-ibu",
                name: "Ibuprofen",
                dosage: "200 mg",
                notes: "As needed for tension headaches",
                isPrn: true,
                archived: false,
            },
            {
                id: "med-mel",
                name: "Melatonin",
                dosage: "3 mg",
                notes: "As needed after late travel/work",
                isPrn: true,
                archived: false,
            },
        ];

        const doseStatus = {};
        const takenTimes = {};
        for (let offset = -40; offset <= 0; offset++) {
            const ds = offsetDateStr(offset);
            if (offset < 0) {
                doseStatus[`med-vitd-${ds}-0`] = offset !== -17;
                if (offset % 5 === 0) takenTimes[`med-vitd-${ds}-0`] = "08:35";
                if (offset % 7 === 0) takenTimes[`med-vitd-${ds}-0`] = "07:40";
                doseStatus[`med-bcomp-${ds}-0`] = offset !== -11;
                doseStatus[`med-omega-${ds}-0`] = offset !== -4 && offset !== -19;
                doseStatus[`med-mag-${ds}-0`] = offset !== -9 && offset !== -23;
                if (offset === -2 || offset === -12) takenTimes[`med-mag-${ds}-0`] = "22:15";
            } else {
                // Today: morning & lunch taken, evening pending for live demo click
                doseStatus[`med-vitd-${ds}-0`] = true;
                doseStatus[`med-bcomp-${ds}-0`] = true;
                doseStatus[`med-omega-${ds}-0`] = true;
                doseStatus[`med-mag-${ds}-0`] = false;
            }
        }

        const prnLogs = [
            {
                id: "prn-1",
                medId: "med-ibu",
                medName: "Ibuprofen",
                dosage: "200 mg",
                dateStr: offsetDateStr(-3),
                timeStr: "15:20",
                note: "Long screen session",
            },
            {
                id: "prn-2",
                medId: "med-mel",
                medName: "Melatonin",
                dosage: "3 mg",
                dateStr: offsetDateStr(-8),
                timeStr: "23:10",
                note: "Reset sleep schedule",
            },
        ];

        const todos = [
            {
                id: "t-1",
                text: "Finalize portfolio architecture walkthrough video",
                priority: "high",
                dueTime: "14:00",
                tag: "Career",
                repeat: "none",
                done: false,
            },
            {
                id: "t-2",
                text: "Review accessibility contrast & keyboard focus traps",
                priority: "high",
                dueTime: "16:30",
                tag: "Engineering",
                repeat: "none",
                done: true,
            },
            {
                id: "t-3",
                text: "30-minute evening walk & mobility stretch",
                priority: "med",
                dueTime: "18:00",
                tag: "Health",
                repeat: "daily",
                done: false,
            },
            {
                id: "t-4",
                text: "Prep groceries & meal plan for the week",
                priority: "low",
                dueTime: "19:30",
                tag: "Personal",
                repeat: "weekly",
                done: false,
            },
            {
                id: "t-5",
                text: "Refactor Canvas chart tick scaling for HiDPI displays",
                priority: "med",
                dueTime: "15:00",
                tag: "Engineering",
                repeat: "none",
                done: true,
            },
            {
                id: "t-6",
                text: "Reply to recruiter follow-up email",
                priority: "high",
                dueTime: "11:30",
                tag: "Career",
                repeat: "none",
                done: false,
            },
        ];

        const archivedTodos = [
            { id: "a-1", text: "Refactor state store to pub/sub with local persistence", priority: "high", tag: "Engineering", completedAt: offsetDateStr(0) },
            { id: "a-2", text: "Write unit tests for 2048 merge & undo engine", priority: "high", tag: "Engineering", completedAt: offsetDateStr(-1) },
            { id: "a-3", text: "Tune 2D circle physics substeps in Suika", priority: "med", tag: "Engineering", completedAt: offsetDateStr(-1) },
            { id: "a-4", text: "Schedule annual wellness checkup", priority: "med", tag: "Health", completedAt: offsetDateStr(-2) },
            { id: "a-5", text: "Audit CSP & eliminate unsafe innerHTML sinks", priority: "high", tag: "Security", completedAt: offsetDateStr(-3) },
            { id: "a-6", text: "Update resume project metrics & GitHub README", priority: "high", tag: "Career", completedAt: offsetDateStr(-4) },
            { id: "a-7", text: "Organize desktop & archive old screenshots", priority: "low", tag: "Personal", completedAt: offsetDateStr(-5) },
            { id: "a-8", text: "Build keyboard-driven Ctrl+K command palette", priority: "med", tag: "Engineering", completedAt: offsetDateStr(-6) },
        ];

        // 21 realistic nights of sleep logs (pairs of Sleep + Wake)
        const sleepLogs = [];
        const sampleHours = [
            7.4, 8.1, 6.9, 7.8, 8.3, 7.2, 7.9,
            7.6, 8.2, 6.8, 7.9, 8.4, 7.1, 8.0,
            7.5, 6.9, 8.3, 7.8, 8.1, 7.7, 8.2,
        ];
        sampleHours.forEach((hrs, idx) => {
            const dayOffset = -(sampleHours.length - idx);
            const sleepDate = new Date();
            sleepDate.setDate(sleepDate.getDate() + dayOffset - 1);
            sleepDate.setHours(23, (idx * 11) % 48, 0, 0);
            const wakeDate = new Date(sleepDate.getTime() + Math.round(hrs * 3600000));
            sleepLogs.push({
                id: `sl-s-${idx}`,
                action: "Sleep",
                timestamp: sleepDate.toISOString(),
            });
            sleepLogs.push({
                id: `sl-w-${idx}`,
                action: "Wake",
                timestamp: wakeDate.toISOString(),
            });
        });
        sleepLogs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        const streakDays = {};
        const restOffsets = new Set([-13, -14, -27, -34]);
        for (let i = -45; i <= 0; i++) {
            if (restOffsets.has(i)) continue;
            streakDays[offsetDateStr(i)] = true;
        }

        const quotes = [
            {
                id: "q-1",
                text: "Simplicity is prerequisite for reliability.",
                author: "Edsger W. Dijkstra",
                tag: "Engineering",
                fav: true,
            },
            {
                id: "q-2",
                text: "Make it work, make it right, make it fast.",
                author: "Kent Beck",
                tag: "Craft",
                fav: true,
            },
            {
                id: "q-3",
                text: "Details are not the details. They make the design.",
                author: "Charles Eames",
                tag: "Design",
                fav: false,
            },
            {
                id: "q-4",
                text: "We are what we repeatedly do. Excellence, then, is not an act, but a habit.",
                author: "Will Durant",
                tag: "Habits",
                fav: true,
            },
            {
                id: "q-5",
                text: "Programs must be written for people to read, and only incidentally for machines to execute.",
                author: "Harold Abelson",
                tag: "Engineering",
                fav: false,
            },
            {
                id: "q-6",
                text: "Good design is as little design as possible.",
                author: "Dieter Rams",
                tag: "Design",
                fav: true,
            },
            {
                id: "q-7",
                text: "You do not rise to the level of your goals. You fall to the level of your systems.",
                author: "James Clear",
                tag: "Habits",
                fav: false,
            },
            {
                id: "q-8",
                text: "First, solve the problem. Then, write the code.",
                author: "John Johnson",
                tag: "Craft",
                fav: false,
            },
        ];

        const activeVisit = {
            title: "Annual Wellness Checkup",
            doctor: "Dr. Morgan Patel",
            date: offsetDateStr(6),
            notes: [
                { id: "vn-1", cat: "Questions", text: "Ask whether Vitamin D3 2000 IU is sufficient through winter." },
                { id: "vn-2", cat: "Symptoms", text: "Occasional mild afternoon eye strain during heavy screen weeks." },
                { id: "vn-3", cat: "Updates", text: "Sleep consistency improved to ~7.8h average over the last three weeks." },
                { id: "vn-4", cat: "Action Items", text: "Request routine metabolic & lipid panel results copy." },
            ],
        };

        const archivedVisits = [
            {
                id: "av-1",
                title: "Follow-Up Consultation",
                doctor: "Dr. Morgan Patel",
                date: offsetDateStr(-65),
                notes: [
                    { id: "avn-1", cat: "Updates", text: "Started Magnesium Glycinate before bed; noticeable sleep quality boost." },
                    { id: "avn-2", cat: "Action Items", text: "Continue tracking sleep/wake schedule and re-evaluate in 2 months." },
                ],
            },
            {
                id: "av-2",
                title: "Optometry & Vision Exam",
                doctor: "Dr. Hannah Lin",
                date: offsetDateStr(-120),
                notes: [
                    { id: "avn-3", cat: "Updates", text: "Prescription stable; recommended 20-20-20 screen breaks." },
                    { id: "avn-4", cat: "Action Items", text: "Next routine eye exam in 12 months." },
                ],
            },
        ];

        return {
            version: 1,
            medications,
            doseStatus,
            takenTimes,
            prnLogs,
            todos,
            archivedTodos,
            sleepLogs,
            sleepGoal: 8,
            streakDays,
            quotes,
            quoteFont: "Inter",
            activeVisit,
            archivedVisits,
            arcade: {
                suikaHigh: 1420,
                high2048: 4680,
                bestTile2048: 512,
            },
            monthAnchor: monthStart,
        };
    }

    /* ============================================================
     * 3. REACTIVE LOCAL STORE (Pub/Sub + Persistence)
     * ========================================================== */
    /* ============================================================
     * 3. REACTIVE LOCAL STORE (Schema Sanitization + Persistence)
     *    Treats localStorage as untrusted input: validates types,
     *    enums, dates, lengths, and strips prototype-pollution keys.
     * ========================================================== */
    function sanitizeWorkspaceData(raw) {
        if (!raw || typeof raw !== "object" || raw.version !== 1 || !Array.isArray(raw.medications)) {
            return null;
        }
        const seed = buildDemoData();
        const VALID_PRI = new Set(["high", "med", "low"]);
        const VALID_CAT = new Set(["Questions", "Symptoms", "Updates", "Action Items"]);
        const VALID_FONT = new Set(["Inter", "Merriweather", "Georgia"]);
        const VALID_ACT = new Set(["Sleep", "Wake"]);

        const medications = raw.medications
            .slice(0, 200)
            .map((m) => {
                if (!m || typeof m !== "object") return null;
                const id = clampStr(String(m.id || ""), 80);
                const name = clampStr(m.name, 120);
                const dosage = clampStr(m.dosage, 80);
                if (!id || !name) return null;
                const isPrn = Boolean(m.isPrn);
                return {
                    id,
                    name,
                    dosage,
                    notes: clampStr(m.notes || "", 300),
                    isPrn,
                    archived: Boolean(m.archived),
                    ongoing: Boolean(m.ongoing),
                    scheduleType: "daily",
                    weekdays: [],
                    doseTimes: isPrn
                        ? []
                        : (Array.isArray(m.doseTimes) ? m.doseTimes.filter(isValidHHMM).slice(0, 4) : ["08:00"]),
                    startDate: isValidDateStr(m.startDate) ? m.startDate : getLocalDateStr(),
                    endDate: isValidDateStr(m.endDate) ? m.endDate : null,
                    isRepeating: Boolean(m.isRepeating),
                };
            })
            .filter(Boolean);

        const doseStatus = Object.create(null);
        if (raw.doseStatus && typeof raw.doseStatus === "object") {
            for (const [k, v] of Object.entries(raw.doseStatus).slice(0, 5000)) {
                if (!DANGEROUS_KEYS.has(k) && k.length <= 120) doseStatus[k] = Boolean(v);
            }
        }

        const takenTimes = Object.create(null);
        if (raw.takenTimes && typeof raw.takenTimes === "object") {
            for (const [k, v] of Object.entries(raw.takenTimes).slice(0, 5000)) {
                if (!DANGEROUS_KEYS.has(k) && k.length <= 120 && isValidHHMM(v)) takenTimes[k] = v;
            }
        }

        const prnLogs = (Array.isArray(raw.prnLogs) ? raw.prnLogs : [])
            .slice(0, 1000)
            .map((l) => {
                if (!l || typeof l !== "object") return null;
                const id = clampStr(String(l.id || ""), 80);
                const medName = clampStr(l.medName, 120);
                if (!id || !medName || !isValidDateStr(l.dateStr) || !isValidHHMM(l.timeStr)) return null;
                return {
                    id,
                    medId: clampStr(String(l.medId || ""), 80),
                    medName,
                    dosage: clampStr(l.dosage || "", 80),
                    dateStr: l.dateStr,
                    timeStr: l.timeStr,
                    note: clampStr(l.note || "", 200),
                };
            })
            .filter(Boolean);

        const todos = (Array.isArray(raw.todos) ? raw.todos : [])
            .slice(0, 500)
            .map((t) => {
                if (!t || typeof t !== "object") return null;
                const id = clampStr(String(t.id || ""), 80);
                const text = clampStr(t.text, 160);
                if (!id || !text) return null;
                return {
                    id,
                    text,
                    priority: VALID_PRI.has(t.priority) ? t.priority : "med",
                    dueTime: isValidHHMM(t.dueTime) ? t.dueTime : "",
                    tag: clampStr(t.tag || "General", 30) || "General",
                    repeat: "none",
                    done: Boolean(t.done),
                };
            })
            .filter(Boolean);

        const archivedTodos = (Array.isArray(raw.archivedTodos) ? raw.archivedTodos : [])
            .slice(0, 500)
            .map((a) => {
                if (!a || typeof a !== "object") return null;
                const id = clampStr(String(a.id || ""), 80);
                const text = clampStr(a.text, 160);
                if (!id || !text) return null;
                return {
                    id,
                    text,
                    priority: VALID_PRI.has(a.priority) ? a.priority : "med",
                    tag: clampStr(a.tag || "General", 30) || "General",
                    completedAt: isValidDateStr(a.completedAt) ? a.completedAt : getLocalDateStr(),
                };
            })
            .filter(Boolean);

        const sleepLogs = (Array.isArray(raw.sleepLogs) ? raw.sleepLogs : [])
            .slice(0, 2000)
            .map((s) => {
                if (!s || typeof s !== "object" || !VALID_ACT.has(s.action)) return null;
                const ts = new Date(s.timestamp);
                if (Number.isNaN(ts.getTime())) return null;
                return {
                    id: clampStr(String(s.id || uid("sl")), 80),
                    action: s.action,
                    timestamp: ts.toISOString(),
                };
            })
            .filter(Boolean);

        const streakDays = Object.create(null);
        if (raw.streakDays && typeof raw.streakDays === "object") {
            for (const [k, v] of Object.entries(raw.streakDays).slice(0, 1500)) {
                if (isValidDateStr(k) && v === true) streakDays[k] = true;
            }
        }

        const quotes = (Array.isArray(raw.quotes) ? raw.quotes : [])
            .slice(0, 500)
            .map((q) => {
                if (!q || typeof q !== "object") return null;
                const text = clampStr(q.text, 400);
                if (!text) return null;
                return {
                    id: clampStr(String(q.id || uid("q")), 80),
                    text,
                    author: clampStr(q.author || "Unknown", 80) || "Unknown",
                    tag: clampStr(q.tag || "General", 30) || "General",
                    fav: Boolean(q.fav),
                };
            })
            .filter(Boolean);

        const sanitizeVisit = (v, fallback) => {
            if (!v || typeof v !== "object") return fallback;
            return {
                id: clampStr(String(v.id || uid("av")), 80),
                title: clampStr(v.title || "Provider Visit", 120),
                doctor: clampStr(v.doctor || "Primary Care", 80),
                date: isValidDateStr(v.date) ? v.date : getLocalDateStr(),
                notes: (Array.isArray(v.notes) ? v.notes : [])
                    .slice(0, 100)
                    .map((n) => {
                        if (!n || typeof n !== "object") return null;
                        const text = clampStr(n.text, 400);
                        if (!text) return null;
                        return {
                            id: clampStr(String(n.id || uid("vn")), 80),
                            cat: VALID_CAT.has(n.cat) ? n.cat : "Questions",
                            text,
                        };
                    })
                    .filter(Boolean),
            };
        };

        const sleepGoalNum = Number(raw.sleepGoal);
        const rawArc = raw.arcade && typeof raw.arcade === "object" ? raw.arcade : {};

        return {
            version: 1,
            medications,
            doseStatus,
            takenTimes,
            prnLogs,
            todos,
            archivedTodos,
            sleepLogs,
            sleepGoal: Number.isFinite(sleepGoalNum) && sleepGoalNum >= 4 && sleepGoalNum <= 14 ? sleepGoalNum : 8,
            streakDays,
            quotes,
            quoteFont: VALID_FONT.has(raw.quoteFont) ? raw.quoteFont : "Inter",
            activeVisit: sanitizeVisit(raw.activeVisit, seed.activeVisit),
            archivedVisits: (Array.isArray(raw.archivedVisits) ? raw.archivedVisits : [])
                .slice(0, 100)
                .map((v) => sanitizeVisit(v, null))
                .filter(Boolean),
            arcade: {
                suikaHigh: Math.max(0, Math.min(1_000_000, Math.floor(Number(rawArc.suikaHigh) || 0))),
                high2048: Math.max(0, Math.min(10_000_000, Math.floor(Number(rawArc.high2048) || 0))),
                bestTile2048: Math.max(2, Math.min(131072, Math.floor(Number(rawArc.bestTile2048) || 2))),
            },
        };
    }

    function loadStore() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = safeJsonParse(raw);
                const clean = sanitizeWorkspaceData(parsed);
                if (clean) return clean;
            }
        } catch {
            // fallback to fresh demo seed if localStorage is corrupted or blocked
        }
        const seed = buildDemoData();
        saveStore(seed);
        return seed;
    }

    function saveStore(data) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch {
            // ignore storage quota errors
        }
    }

    let data = loadStore();
    const ui = {
        view: "overview",
        tasksTab: "active",
        medsMonth: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        sleepTab: "log",
        sleepRange: 14,
        sleepMonth: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        streakMonth: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        quotesFilter: "all",
        quotesQuery: "",
        medNotesTab: "active",
        arcadeGame: "suika",
        soundOn: true,
        focusMode: false,
        undoFn: null,
        toastTimer: null,
        cleanupView: null,
    };

    function commit() {
        saveStore(data);
        renderSidebar();
    }

    /* ============================================================
     * 4. WEB AUDIO SYNTH (Subtle UI & Arcade SFX)
     * ========================================================== */
    let audioCtx = null;
    function playTone(freq, dur = 0.09, type = "sine", vol = 0.08) {
        if (!ui.soundOn) return;
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            if (!audioCtx) audioCtx = new Ctx();
            if (audioCtx.state === "suspended") audioCtx.resume();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
            gain.gain.setValueAtTime(vol, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + dur);
        } catch {
            // ignore audio context errors
        }
    }

    /* ============================================================
     * 5. TOAST & MODAL HELPERS
     * ========================================================== */
    function showToast(msg, undoCallback = null) {
        clearTimeout(ui.toastTimer);
        $("toastMsg").textContent = msg;
        ui.undoFn = undoCallback;
        $("toastUndoBtn").hidden = !undoCallback;
        $("toast").classList.add("show");
        ui.toastTimer = setTimeout(() => {
            $("toast").classList.remove("show");
            ui.undoFn = null;
        }, undoCallback ? 4200 : 2800);
    }

    $("toastUndoBtn").addEventListener("click", () => {
        if (ui.undoFn) {
            const fn = ui.undoFn;
            ui.undoFn = null;
            $("toast").classList.remove("show");
            fn();
        }
    });

    function openAppModal(title, contentNode) {
        $("appModalTitle").textContent = title;
        $("appModalBody").replaceChildren(contentNode);
        $("appModal").classList.add("active");
    }

    function closeAppModal() {
        $("appModal").classList.remove("active");
    }

    $("closeAppModalBtn").addEventListener("click", closeAppModal);
    $("appModal").addEventListener("click", (e) => {
        if (e.target === $("appModal")) closeAppModal();
    });

    /* ============================================================
     * 6. SIDEBAR & NAVIGATION
     * ========================================================== */
    const NAV_ITEMS = [
        { id: "overview", label: "Overview", icon: "M3 12l9-9 9 9M5 10v10h14V10" },
        { id: "tasks", label: "Tasks & Archive", icon: "M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" },
        { id: "meds", label: "Medications", icon: "M10.5 20.5l10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7ZM8.5 8.5l7 7" },
        { id: "journal", label: "Medical Notes", icon: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5" },
        { id: "sleep", label: "Sleep Suite", icon: "M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" },
        { id: "streak", label: "Streak Calendar", icon: "M13 2L3 14h9l-1 8 10-12h-9l1-8z" },
        { id: "quotes", label: "Quotes Keeper", icon: "M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1zM15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z" },
        { id: "arcade", label: "Mini Arcade", icon: "M2 6h20v12H2zM6 12h4M8 10v4" },
    ];

    function makeNavIcon(pathD) {
        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("fill", "none");
        svg.setAttribute("stroke", "currentColor");
        svg.setAttribute("stroke-width", "2");
        svg.setAttribute("stroke-linecap", "round");
        svg.setAttribute("stroke-linejoin", "round");
        const p = document.createElementNS(ns, "path");
        p.setAttribute("d", pathD);
        svg.appendChild(p);
        return svg;
    }

    function getTodayMedStats() {
        const today = getLocalDateStr();
        const sched = data.medications.filter((m) => !m.isPrn && !m.archived);
        let total = 0, taken = 0;
        for (const m of sched) {
            (m.doseTimes || []).forEach((_, idx) => {
                total++;
                if (data.doseStatus[`${m.id}-${today}-${idx}`]) taken++;
            });
        }
        return { taken, total };
    }

    function calcCurrentStreak() {
        let count = 0;
        for (let i = 0; i >= -365; i--) {
            if (data.streakDays[offsetDateStr(i)]) count++;
            else if (i < 0) break;
        }
        return count;
    }

    function renderSidebar() {
        const pendingTasks = data.todos.filter((t) => !t.done).length;
        const medStats = getTodayMedStats();
        const streak = calcCurrentStreak();

        const buttons = NAV_ITEMS.map((item) => {
            let badge = null;
            if (item.id === "tasks" && pendingTasks > 0) badge = String(pendingTasks);
            if (item.id === "meds" && medStats.total > 0)
                badge = `${medStats.taken}/${medStats.total}`;
            if (item.id === "streak" && streak > 0) badge = `${streak}d`;

            return el(
                "button",
                {
                    type: "button",
                    className: "nav-btn",
                    "aria-current": ui.view === item.id ? "page" : null,
                    onClick: () => navigate(item.id),
                },
                el("span", { className: "nav-btn-left" }, makeNavIcon(item.icon), item.label),
                badge ? el("span", { className: "nav-badge" }, badge) : null,
            );
        });
        $("sidebarNav").replaceChildren(...buttons);
    }

    function navigate(viewId) {
        if (typeof ui.cleanupView === "function") {
            ui.cleanupView();
            ui.cleanupView = null;
        }
        ui.view = viewId;
        renderSidebar();
        renderView();
    }

    /* ============================================================
     * 7. VIEW: OVERVIEW DASHBOARD
     * ========================================================== */
    function renderOverview(root) {
        const medStats = getTodayMedStats();
        const pendingTasks = data.todos.filter((t) => !t.done);
        const doneTasks = data.todos.filter((t) => t.done).length;
        const streak = calcCurrentStreak();
        const durations = getSleepSessions().slice(0, 7);
        const avgSleep = durations.length
            ? (durations.reduce((s, x) => s + x.hours, 0) / durations.length).toFixed(1)
            : "—";

        const clockEl = el("div", { className: "clock-time" }, "");
        const dateEl = el("div", { className: "clock-date" }, "");
        const updateClock = () => {
            const now = new Date();
            clockEl.textContent = now.toLocaleTimeString("en-US", {
                hour: "numeric",
                minute: "2-digit",
                second: "2-digit",
            });
            dateEl.textContent = now.toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
            });
        };
        updateClock();
        const clockInterval = setInterval(updateClock, 1000);
        ui.cleanupView = () => clearInterval(clockInterval);

        const hero = el(
            "div",
            { className: "hero-banner" },
            el(
                "div",
                { className: "clock-card" },
                el("div", null, clockEl, dateEl),
                el(
                    "div",
                    { className: "quick-actions-row" },
                    el("button", { className: "btn btn-primary btn-sm", onClick: () => navigate("meds") }, "Check Today's Meds"),
                    el("button", { className: "btn btn-pink btn-sm", onClick: () => { logSleepAction("Wake"); navigate("sleep"); } }, "Log Wake"),
                    el("button", { className: "btn btn-outline btn-sm", onClick: () => navigate("tasks") }, "Open Tasks"),
                    el("button", { className: "btn btn-outline btn-sm", onClick: () => navigate("arcade") }, "Play Arcade"),
                ),
            ),
            el(
                "div",
                { className: "panel", style: { marginBottom: 0, display: "flex", flexDirection: "column", justifyContent: "space-between" } },
                el("div", null,
                    el("span", { className: "badge badge-blue" }, "Architecture Highlight"),
                    el("h3", { style: { margin: "10px 0 6px" } }, "Single-File Local Workspace"),
                    el("p", { style: { margin: 0, fontSize: "13px", color: "var(--muted)" } },
                        "Zero frameworks, zero build step, safe DOM construction, custom 60fps 2D physics (Suika), persistent-ID 2048 animations, HiDPI Canvas charts, and Ctrl+K command palette—all synced cleanly to localStorage."
                    ),
                ),
                el("div", { style: { display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "12px" } },
                    el("span", { className: "badge badge-pink" }, "Vanilla ES6+"),
                    el("span", { className: "badge badge-blue" }, "Canvas 2D Physics"),
                    el("span", { className: "badge badge-green" }, "WCAG AA"),
                ),
            ),
        );

        const kpis = el(
            "div",
            { className: "kpi-grid" },
            el("div", { className: "kpi-card" },
                el("div", { className: "kpi-label" }, "Today's Doses"),
                el("div", { className: "kpi-val" }, `${medStats.taken}/${medStats.total}`),
                el("div", { className: "kpi-sub" }, medStats.taken === medStats.total ? "All caught up" : `${medStats.total - medStats.taken} remaining`),
            ),
            el("div", { className: "kpi-card pink" },
                el("div", { className: "kpi-label" }, "Tasks Completed"),
                el("div", { className: "kpi-val" }, `${doneTasks}/${data.todos.length}`),
                el("div", { className: "kpi-sub" }, `${pendingTasks.length} active right now`),
            ),
            el("div", { className: "kpi-card green" },
                el("div", { className: "kpi-label" }, "Current Streak"),
                el("div", { className: "kpi-val" }, `${streak} days`),
                el("div", { className: "kpi-sub" }, "Productive calendar"),
            ),
            el("div", { className: "kpi-card" },
                el("div", { className: "kpi-label" }, "7-Day Avg Sleep"),
                el("div", { className: "kpi-val" }, `${avgSleep}h`),
                el("div", { className: "kpi-sub" }, `Goal: ${data.sleepGoal}h / night`),
            ),
        );

        const upNextTasks = el(
            "div",
            { className: "panel" },
            el("div", { className: "panel-title-row" },
                el("h3", null, "Up Next — Tasks"),
                el("button", { className: "btn btn-outline btn-sm", onClick: () => navigate("tasks") }, "View All"),
            ),
            pendingTasks.length
                ? el("div", { className: "task-list" }, pendingTasks.slice(0, 4).map((t) =>
                    el("div", { className: "task-row" },
                        el("div", { className: "task-left" },
                            el("button", {
                                type: "button",
                                className: "check-box",
                                "aria-label": `Complete ${t.text}`,
                                onClick: () => {
                                    t.done = true;
                                    commit();
                                    playTone(587, 0.08);
                                    showToast("Task completed", () => { t.done = false; commit(); renderView(); });
                                    renderView();
                                },
                            }),
                            el("div", null,
                                el("div", { className: "task-text" }, t.text),
                                el("div", { className: "task-meta" },
                                    el("span", { className: `badge ${t.priority === "high" ? "badge-danger" : t.priority === "med" ? "badge-warn" : "badge-blue"}` }, t.priority.toUpperCase()),
                                    t.dueTime ? el("span", { className: "badge badge-pink" }, fmtTime12(t.dueTime)) : null,
                                ),
                            ),
                        ),
                    ),
                ))
                : el("div", { style: { color: "var(--muted)", fontSize: "13px" } }, "All tasks completed for today!"),
        );

        const quoteOfDay = data.quotes.find((q) => q.fav) || data.quotes[0];
        const quickQuote = el(
            "div",
            { className: "panel" },
            el("div", { className: "panel-title-row" },
                el("h3", null, "Pinned Quote"),
                el("button", { className: "btn btn-outline btn-sm", onClick: () => navigate("quotes") }, "All Quotes"),
            ),
            quoteOfDay
                ? el("div", null,
                    el("p", { style: { fontSize: "16px", fontFamily: "'Merriweather', Georgia, serif", margin: "4px 0 10px", lineHeight: 1.6 } }, `"${quoteOfDay.text}"`),
                    el("div", { className: "quote-author" }, `— ${quoteOfDay.author}`),
                )
                : el("p", { style: { color: "var(--muted)" } }, "No quotes saved yet."),
        );

        root.replaceChildren(hero, kpis, el("div", { className: "overview-grid" }, upNextTasks, quickQuote));
    }

    /* ============================================================
     * 8. VIEW: TASKS & ARCHIVE
     * ========================================================== */
    function renderTasks(root) {
        const done = data.todos.filter((t) => t.done).length;
        const pct = data.todos.length ? Math.round((done / data.todos.length) * 100) : 0;

        const header = el(
            "header",
            { className: "page-header" },
            el("div", null,
                el("h1", null, "Tasks & Archive"),
                el("p", { className: "page-subtitle" }, "Priorities, due times, focus mode, and 7-day completion analytics"),
            ),
            el("div", { className: "header-actions" },
                el("div", { className: "segmented" },
                    el("button", {
                        className: `seg-btn${ui.tasksTab === "active" ? " active" : ""}`,
                        onClick: () => { ui.tasksTab = "active"; renderView(); },
                    }, `Active (${data.todos.length})`),
                    el("button", {
                        className: `seg-btn${ui.tasksTab === "archive" ? " active pink" : ""}`,
                        onClick: () => { ui.tasksTab = "archive"; renderView(); },
                    }, `Archive (${data.archivedTodos.length})`),
                ),
                el("button", {
                    className: `btn ${ui.focusMode ? "btn-pink" : "btn-outline"} btn-sm`,
                    onClick: () => { ui.focusMode = !ui.focusMode; renderView(); },
                }, ui.focusMode ? "Exit Focus" : "Focus Mode"),
            ),
        );

        if (ui.tasksTab === "archive") {
            // Build 7-day bar chart via SVG
            const days = [];
            for (let i = -6; i <= 0; i++) {
                const ds = offsetDateStr(i);
                const count = data.archivedTodos.filter((a) => a.completedAt === ds).length;
                days.push({ label: fmtShortDate(ds), count });
            }
            const maxC = Math.max(1, ...days.map((d) => d.count));

            const chartPanel = el(
                "div",
                { className: "panel" },
                el("div", { className: "panel-title-row" }, el("h3", null, "7-Day Completed Activity")),
                el("div", { style: { display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "10px", alignItems: "end", height: "130px", paddingTop: "12px" } },
                    days.map((d) =>
                        el("div", { style: { display: "flex", flexDirection: "column", alignItems: "center", gap: "6px", height: "100%", justifyContent: "flex-end" } },
                            el("span", { style: { fontSize: "11px", fontWeight: 700, color: "var(--blue-ink)" } }, d.count > 0 ? String(d.count) : ""),
                            el("div", {
                                style: {
                                    width: "100%",
                                    maxWidth: "46px",
                                    height: `${Math.max(8, (d.count / maxC) * 82)}px`,
                                    borderRadius: "8px 8px 4px 4px",
                                    background: d.count > 0 ? "var(--blue)" : "var(--surface-soft)",
                                    border: "1px solid var(--blue-border)",
                                },
                            }),
                            el("span", { style: { fontSize: "11px", color: "var(--muted)" } }, d.label),
                        ),
                    ),
                ),
            );

            const archList = el(
                "div",
                { className: "panel" },
                el("div", { className: "panel-title-row" }, el("h3", null, "Archived Tasks")),
                data.archivedTodos.length
                    ? el("div", { className: "task-list" }, data.archivedTodos.map((a) =>
                        el("div", { className: "task-row" },
                            el("div", null,
                                el("div", { className: "task-text" }, a.text),
                                el("div", { className: "task-meta" },
                                    el("span", { className: "badge badge-blue" }, a.tag || "General"),
                                    el("span", { className: "badge badge-green" }, `Completed ${fmtShortDate(a.completedAt)}`),
                                ),
                            ),
                            el("div", { style: { display: "flex", gap: "6px" } },
                                el("button", {
                                    className: "btn btn-outline btn-sm",
                                    onClick: () => {
                                        data.archivedTodos = data.archivedTodos.filter((x) => x.id !== a.id);
                                        data.todos.unshift({ id: a.id, text: a.text, priority: a.priority || "med", tag: a.tag || "General", dueTime: "", repeat: "none", done: false });
                                        commit();
                                        showToast("Restored to active tasks");
                                        renderView();
                                    },
                                }, "Restore"),
                                el("button", {
                                    className: "btn btn-danger-soft btn-sm",
                                    onClick: () => {
                                        data.archivedTodos = data.archivedTodos.filter((x) => x.id !== a.id);
                                        commit();
                                        renderView();
                                    },
                                }, "Delete"),
                            ),
                        ),
                    ))
                    : el("div", { style: { color: "var(--muted)", fontSize: "13px" } }, "No archived tasks yet."),
            );

            root.replaceChildren(header, chartPanel, archList);
            return;
        }

        // Active tasks view
        const txtInp = el("input", { type: "text", placeholder: "Add a new task...", maxlength: "160" });
        const priSel = el("select", null,
            el("option", { value: "high" }, "High Priority"),
            el("option", { value: "med", selected: true }, "Medium"),
            el("option", { value: "low" }, "Low"),
        );
        const timeInp = el("input", { type: "time" });
        const tagInp = el("input", { type: "text", placeholder: "Tag", value: "General", maxlength: "24" });

        const addTask = (ev) => {
            ev.preventDefault();
            const text = txtInp.value.trim();
            if (!text) return;
            data.todos.unshift({
                id: uid("t"),
                text,
                priority: priSel.value,
                dueTime: timeInp.value,
                tag: tagInp.value.trim() || "General",
                repeat: "none",
                done: false,
            });
            commit();
            playTone(523, 0.07);
            showToast("Task added");
            renderView();
        };

        const composerPanel = el(
            "div",
            { className: "panel" },
            el("div", { className: "panel-title-row" },
                el("h3", null, `Progress — ${done} of ${data.todos.length} done (${pct}%)`),
                done > 0
                    ? el("button", {
                        className: "btn btn-pink btn-sm",
                        onClick: () => {
                            const completed = data.todos.filter((t) => t.done);
                            completed.forEach((c) => data.archivedTodos.unshift({ id: c.id, text: c.text, priority: c.priority, tag: c.tag, completedAt: getLocalDateStr() }));
                            data.todos = data.todos.filter((t) => !t.done);
                            commit();
                            showToast(`Archived ${completed.length} completed task(s)`);
                            renderView();
                        },
                    }, "Archive Completed")
                    : null,
            ),
            el("div", { className: "progress-track", style: { marginBottom: "16px" } },
                el("div", { className: `progress-fill${pct === 100 && data.todos.length ? " complete" : ""}`, style: { width: `${pct}%` } }),
            ),
            el("form", { className: "task-form-row", onSubmit: addTask },
                el("div", null, el("label", { className: "field-label" }, "Task"), txtInp),
                el("div", null, el("label", { className: "field-label" }, "Priority"), priSel),
                el("div", null, el("label", { className: "field-label" }, "Due Time"), timeInp),
                el("div", null, el("label", { className: "field-label" }, "Tag"), tagInp),
                el("button", { type: "submit", className: "btn btn-primary" }, "+ Add"),
            ),
        );

        const visibleTodos = ui.focusMode
            ? data.todos.filter((t) => !t.done).slice(0, 1)
            : data.todos;

        const listPanel = el(
            "div",
            { className: "panel" },
            el("div", { className: "panel-title-row" },
                el("h3", null, ui.focusMode ? "Focus Mode — Top Priority Task" : "Task List"),
            ),
            visibleTodos.length
                ? el("div", { className: "task-list" }, visibleTodos.map((t) =>
                    el("div", { className: `task-row${t.done ? " done" : ""}` },
                        el("div", { className: "task-left" },
                            el("button", {
                                type: "button",
                                className: `check-box${t.done ? " checked" : ""}`,
                                onClick: () => {
                                    const prev = t.done;
                                    t.done = !t.done;
                                    commit();
                                    if (t.done) playTone(659, 0.08);
                                    showToast(t.done ? "Task completed" : "Marked active", () => { t.done = prev; commit(); renderView(); });
                                    renderView();
                                },
                            }, t.done ? "✓" : ""),
                            el("div", null,
                                el("div", { className: "task-text" }, t.text),
                                el("div", { className: "task-meta" },
                                    el("span", { className: `badge ${t.priority === "high" ? "badge-danger" : t.priority === "med" ? "badge-warn" : "badge-blue"}` }, t.priority.toUpperCase()),
                                    el("span", { className: "badge badge-blue" }, t.tag || "General"),
                                    t.dueTime ? el("span", { className: "badge badge-pink" }, fmtTime12(t.dueTime)) : null,
                                ),
                            ),
                        ),
                        el("button", {
                            className: "btn btn-danger-soft btn-sm",
                            onClick: () => {
                                const copy = { ...t };
                                data.todos = data.todos.filter((x) => x.id !== t.id);
                                commit();
                                showToast("Task deleted", () => { data.todos.unshift(copy); commit(); renderView(); });
                                renderView();
                            },
                        }, "Delete"),
                    ),
                ))
                : el("div", { style: { color: "var(--muted)", fontSize: "13px", textAlign: "center", padding: "18px" } }, "No active tasks remaining."),
        );

        root.replaceChildren(header, composerPanel, listPanel);
    }

    /* ============================================================
     * 9. VIEW: MEDICATION TRACKER
     * ========================================================== */
    function medTimingStatus(key, schedHHMM) {
        const actual = data.takenTimes[key];
        if (!actual || actual === schedHHMM) return "on-time";
        return actual < schedHHMM ? "early" : "late";
    }

    function openMedTimeModal(med, key, schedHHMM) {
        const timeInp = el("input", { type: "time", value: data.takenTimes[key] || schedHHMM });
        const body = el("div", null,
            el("p", { style: { margin: "0 0 12px", fontWeight: 700, color: "var(--blue-ink)" } }, `${med.name} (${med.dosage}) — Scheduled ${fmtTime12(schedHHMM)}`),
            el("label", { className: "field-label" }, "Actual Time Taken"),
            el("div", { style: { display: "flex", gap: "8px", marginBottom: "16px" } },
                timeInp,
                el("button", { type: "button", className: "btn btn-outline btn-sm", onClick: () => { timeInp.value = getLocalHHMM(); } }, "Now"),
            ),
            el("div", { style: { display: "flex", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" } },
                el("button", {
                    type: "button",
                    className: "btn btn-danger-soft btn-sm",
                    onClick: () => {
                        const prevT = data.takenTimes[key];
                        data.doseStatus[key] = false;
                        delete data.takenTimes[key];
                        commit();
                        closeAppModal();
                        showToast("Marked not taken", () => {
                            data.doseStatus[key] = true;
                            if (prevT) data.takenTimes[key] = prevT;
                            commit();
                            renderView();
                        });
                        renderView();
                    },
                }, "Mark Not Taken"),
                el("div", { style: { display: "flex", gap: "8px" } },
                    el("button", {
                        type: "button",
                        className: "btn btn-outline btn-sm",
                        onClick: () => {
                            delete data.takenTimes[key];
                            data.doseStatus[key] = true;
                            commit();
                            closeAppModal();
                            showToast("Reset to scheduled time");
                            renderView();
                        },
                    }, "Reset"),
                    el("button", {
                        type: "button",
                        className: "btn btn-primary btn-sm",
                        onClick: () => {
                            if (timeInp.value) data.takenTimes[key] = timeInp.value;
                            data.doseStatus[key] = true;
                            commit();
                            closeAppModal();
                            showToast("Taken time updated");
                            renderView();
                        },
                    }, "Save Time"),
                ),
            ),
        );
        openAppModal("Manage Taken Dose", body);
    }

    function openAddMedModal() {
        const nameInp = el("input", { type: "text", placeholder: "e.g., Vitamin C" });
        const doseInp = el("input", { type: "text", placeholder: "e.g., 500 mg" });
        const timeInp = el("input", { type: "time", value: "09:00" });
        const noteInp = el("input", { type: "text", placeholder: "Optional instructions" });
        const prnChk = el("input", { type: "checkbox" });

        const form = el("form", {
            onSubmit: (ev) => {
                ev.preventDefault();
                const name = nameInp.value.trim();
                const dosage = doseInp.value.trim();
                if (!name || !dosage) return;
                data.medications.push({
                    id: uid("med"),
                    name,
                    dosage,
                    notes: noteInp.value.trim(),
                    isPrn: prnChk.checked,
                    archived: false,
                    ongoing: true,
                    scheduleType: "daily",
                    weekdays: [],
                    doseTimes: prnChk.checked ? [] : [timeInp.value || "09:00"],
                    startDate: getLocalDateStr(),
                    endDate: null,
                    isRepeating: false,
                });
                commit();
                closeAppModal();
                showToast(`Added ${name}`);
                renderView();
            },
        },
            el("div", { style: { display: "grid", gap: "12px" } },
                el("div", null, el("label", { className: "field-label" }, "Medication Name"), nameInp),
                el("div", null, el("label", { className: "field-label" }, "Dosage"), doseInp),
                el("label", { style: { display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", fontWeight: 600 } }, prnChk, "As Needed (PRN)"),
                el("div", null, el("label", { className: "field-label" }, "Scheduled Time"), timeInp),
                el("div", null, el("label", { className: "field-label" }, "Notes"), noteInp),
                el("div", { style: { display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "6px" } },
                    el("button", { type: "submit", className: "btn btn-primary" }, "Add Medication"),
                ),
            ),
        );
        openAppModal("Add Medication", form);
    }

    function toggleMedDose(med, key, schedHHMM, ev) {
        if (ev) ev.stopPropagation();
        if (data.doseStatus[key]) {
            if (ev && ev.shiftKey) {
                data.doseStatus[key] = false;
                delete data.takenTimes[key];
                commit();
                showToast("Marked not taken");
                renderView();
                return;
            }
            openMedTimeModal(med, key, schedHHMM);
            return;
        }
        data.doseStatus[key] = true;
        delete data.takenTimes[key];
        commit();
        playTone(660, 0.08);
        showToast(`${med.name} marked taken`, () => {
            data.doseStatus[key] = false;
            commit();
            renderView();
        });
        renderView();
    }

    function renderMeds(root) {
        const today = getLocalDateStr();
        const medStats = getTodayMedStats();
        const pct = medStats.total ? Math.round((medStats.taken / medStats.total) * 100) : 0;

        const header = el(
            "header",
            { className: "page-header" },
            el("div", null,
                el("h1", null, "Medication Tracker"),
                el("p", { className: "page-subtitle" }, "Today's doses, monthly adherence calendar, timing adjustments & PRN logging"),
            ),
            el("div", { className: "header-actions" },
                el("button", { className: "btn btn-primary btn-sm", onClick: openAddMedModal }, "+ Add Medication"),
            ),
        );

        // Today Panel
        const activeSched = data.medications.filter((m) => !m.isPrn && !m.archived);
        const todayCards = [];
        activeSched.forEach((m) => {
            (m.doseTimes || []).forEach((t, idx) => {
                const key = `${m.id}-${today}-${idx}`;
                const taken = Boolean(data.doseStatus[key]);
                const timing = taken ? medTimingStatus(key, t) : "pending";
                const cls = !taken ? "pending" : timing === "early" ? "taken-early" : timing === "late" ? "taken-late" : "taken";
                const shownTime = taken && data.takenTimes[key] ? fmtTime12(data.takenTimes[key]) : fmtTime12(t);
                todayCards.push(
                    el("button", {
                        type: "button",
                        className: `dose-card ${cls}`,
                        title: taken ? "Click to edit time or uncheck · Shift+click to quick uncheck" : "Click to mark taken",
                        onClick: (ev) => toggleMedDose(m, key, t, ev),
                    },
                        el("div", null,
                            el("div", { style: { fontWeight: 700, fontSize: "14px" } }, m.name),
                            el("div", { style: { fontSize: "12px", opacity: 0.85 } }, `${m.dosage} · ${shownTime}${taken && timing !== "on-time" ? ` (${timing})` : ""}`),
                            m.notes ? el("div", { style: { fontSize: "11px", color: "var(--muted)", marginTop: "2px" } }, m.notes) : null,
                        ),
                        el("span", { style: { fontWeight: 800, fontSize: "15px" } }, taken ? "✓" : "○"),
                    ),
                );
            });
        });

        data.prnLogs.filter((l) => l.dateStr === today).forEach((l) => {
            todayCards.push(
                el("div", { className: "dose-card prn" },
                    el("div", null,
                        el("div", { style: { fontWeight: 700, fontSize: "14px" } }, `${l.medName} (PRN)`),
                        el("div", { style: { fontSize: "12px" } }, `${l.dosage} · Logged ${fmtTime12(l.timeStr)}`),
                    ),
                    el("span", { style: { fontWeight: 800 } }, "✓"),
                ),
            );
        });

        const prnMeds = data.medications.filter((m) => m.isPrn && !m.archived);
        const todayPanel = el(
            "div",
            { className: "panel" },
            el("div", { className: "panel-title-row" },
                el("h2", null, `Today — ${fmtShortDate(today)}`),
                el("span", { className: `badge ${medStats.taken === medStats.total ? "badge-green" : "badge-pink"}` }, `${medStats.taken} / ${medStats.total} taken (${pct}%)`),
            ),
            el("div", { className: "progress-track", style: { marginBottom: "14px" } },
                el("div", { className: `progress-fill${pct === 100 ? " complete" : ""}`, style: { width: `${pct}%` } }),
            ),
            el("div", { className: "dose-grid" }, todayCards),
            prnMeds.length
                ? el("div", { style: { display: "flex", gap: "8px", alignItems: "center", marginTop: "12px", paddingTop: "12px", borderTop: "1px solid var(--border)", flexWrap: "wrap" } },
                    el("span", { style: { fontSize: "11px", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" } }, "Quick Log PRN:"),
                    prnMeds.map((pm) =>
                        el("button", {
                            className: "btn btn-pink btn-sm",
                            onClick: () => {
                                data.prnLogs.push({ id: uid("prn"), medId: pm.id, medName: pm.name, dosage: pm.dosage, dateStr: today, timeStr: getLocalHHMM(), note: "" });
                                commit();
                                playTone(620, 0.08);
                                showToast(`Logged ${pm.name} (PRN)`);
                                renderView();
                            },
                        }, `+ ${pm.name}`),
                    ),
                )
                : null,
        );

        // Monthly Calendar
        const yr = ui.medsMonth.getFullYear();
        const mo = ui.medsMonth.getMonth();
        const firstDay = new Date(yr, mo, 1).getDay();
        const daysInMonth = new Date(yr, mo + 1, 0).getDate();
        const cells = DAY_NAMES.map((d) => el("div", { className: "cal-head" }, d));
        for (let i = 0; i < firstDay; i++) cells.push(el("div", { className: "cal-cell empty" }));

        let mTotal = 0, mTaken = 0;
        for (let d = 1; d <= daysInMonth; d++) {
            const ds = `${yr}-${String(mo + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            const chips = [];
            activeSched.forEach((m) => {
                if (ds < m.startDate || (m.endDate && ds > m.endDate)) return;
                (m.doseTimes || []).forEach((t, idx) => {
                    const key = `${m.id}-${ds}-${idx}`;
                    const taken = Boolean(data.doseStatus[key]);
                    if (ds <= today) {
                        mTotal++;
                        if (taken) mTaken++;
                    }
                    const timing = taken ? medTimingStatus(key, t) : "pending";
                    const cls = !taken ? "pending" : timing === "early" ? "taken-early" : timing === "late" ? "taken-late" : "taken";
                    chips.push(
                        el("button", {
                            type: "button",
                            className: `cal-chip ${cls}`,
                            onClick: (ev) => toggleMedDose(m, key, t, ev),
                        },
                            el("span", { style: { overflow: "hidden", textOverflow: "ellipsis" } }, m.name),
                            el("span", null, taken && data.takenTimes[key] ? fmtTime12(data.takenTimes[key]).replace(" ", "") : fmtTime12(t).replace(" ", "")),
                        ),
                    );
                });
            });
            data.prnLogs.filter((l) => l.dateStr === ds).forEach((l) => {
                chips.push(el("div", { className: "cal-chip prn" }, l.medName, fmtTime12(l.timeStr).replace(" ", "")));
            });

            cells.push(
                el("div", { className: `cal-cell${ds === today ? " today" : ""}` },
                    el("div", { className: "cal-num" }, String(d), ds === today ? el("span", { className: "badge badge-blue" }, "Today") : null),
                    chips,
                ),
            );
        }

        const calPanel = el(
            "div",
            { className: "panel" },
            el("div", { className: "panel-title-row" },
                el("button", { className: "btn btn-outline btn-sm", onClick: () => { ui.medsMonth = new Date(yr, mo - 1, 1); renderView(); } }, "← Previous"),
                el("div", { style: { display: "flex", alignItems: "center", gap: "10px" } },
                    el("h3", null, ui.medsMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })),
                    mTotal > 0 ? el("span", { className: "badge badge-green" }, `${Math.round((mTaken / mTotal) * 100)}% adherence`) : null,
                ),
                el("button", { className: "btn btn-outline btn-sm", onClick: () => { ui.medsMonth = new Date(yr, mo + 1, 1); renderView(); } }, "Next →"),
            ),
            el("div", { className: "cal-grid" }, cells),
        );

        root.replaceChildren(header, todayPanel, calPanel);
    }

    /* ============================================================
     * 10. VIEW: MEDICAL JOURNAL & ARCHIVE
     * ========================================================== */
    function renderJournal(root) {
        const header = el(
            "header",
            { className: "page-header pink-top" },
            el("div", null,
                el("h1", null, "Medical Journal"),
                el("p", { className: "page-subtitle" }, "Structured doctor visit notes with printable clinical sheet & visit archive"),
            ),
            el("div", { className: "header-actions" },
                el("div", { className: "segmented" },
                    el("button", { className: `seg-btn${ui.medNotesTab === "active" ? " active" : ""}`, onClick: () => { ui.medNotesTab = "active"; renderView(); } }, "Active Visit"),
                    el("button", { className: `seg-btn${ui.medNotesTab === "archive" ? " active pink" : ""}`, onClick: () => { ui.medNotesTab = "archive"; renderView(); } }, `History (${data.archivedVisits.length})`),
                ),
                el("button", { className: "btn btn-outline btn-sm", onClick: () => window.print() }, "Print Sheet"),
            ),
        );

        if (ui.medNotesTab === "archive") {
            const list = el("div", { style: { display: "grid", gap: "14px" } },
                data.archivedVisits.map((v) =>
                    el("div", { className: "panel", style: { marginBottom: 0 } },
                        el("div", { className: "panel-title-row" },
                            el("div", null,
                                el("h3", null, v.title),
                                el("div", { style: { fontSize: "12.5px", color: "var(--muted)" } }, `${v.doctor} · ${fmtShortDate(v.date)}`),
                            ),
                            el("span", { className: "badge badge-blue" }, `${v.notes.length} notes`),
                        ),
                        v.notes.map((n) =>
                            el("div", { className: "paper-note-row" },
                                el("div", null, el("span", { className: "badge badge-pink", style: { marginRight: "8px" } }, n.cat), n.text),
                            ),
                        ),
                    ),
                ),
            );
            root.replaceChildren(header, list);
            return;
        }

        const v = data.activeVisit;
        const catSel = el("select", null,
            el("option", { value: "Questions" }, "Questions"),
            el("option", { value: "Symptoms" }, "Symptoms"),
            el("option", { value: "Updates" }, "Updates"),
            el("option", { value: "Action Items" }, "Action Items"),
        );
        const noteInp = el("textarea", { placeholder: "Write a clinical note, symptom observation, or question for your provider..." });

        const composer = el(
            "div",
            { className: "panel" },
            el("div", { className: "panel-title-row" }, el("h3", null, "Add Visit Note")),
            el("form", {
                onSubmit: (ev) => {
                    ev.preventDefault();
                    const txt = noteInp.value.trim();
                    if (!txt) return;
                    v.notes.push({ id: uid("vn"), cat: catSel.value, text: txt });
                    commit();
                    showToast("Note added to visit sheet");
                    renderView();
                },
            },
                el("div", { style: { display: "grid", gap: "12px" } },
                    el("div", null, el("label", { className: "field-label" }, "Category"), catSel),
                    el("div", null, el("label", { className: "field-label" }, "Note"), noteInp),
                    el("div", { style: { display: "flex", justifyContent: "space-between", gap: "8px" } },
                        el("button", {
                            type: "button",
                            className: "btn btn-pink btn-sm",
                            onClick: () => {
                                if (!v.notes.length) return;
                                data.archivedVisits.unshift({ id: uid("av"), title: v.title, doctor: v.doctor, date: v.date, notes: [...v.notes] });
                                v.notes = [];
                                v.date = offsetDateStr(30);
                                commit();
                                showToast("Visit archived to History");
                                renderView();
                            },
                        }, "Finish & Archive Visit"),
                        el("button", { type: "submit", className: "btn btn-primary" }, "+ Add Note"),
                    ),
                ),
            ),
        );

        const cats = ["Questions", "Symptoms", "Updates", "Action Items"];
        const sheetSections = [];
        cats.forEach((cat) => {
            const items = v.notes.filter((n) => n.cat === cat);
            if (!items.length) return;
            sheetSections.push(el("div", { className: "paper-section-title" }, cat));
            items.forEach((n) => {
                sheetSections.push(
                    el("div", { className: "paper-note-row" },
                        el("span", null, n.text),
                        el("button", {
                            type: "button",
                            className: "btn btn-outline btn-sm",
                            style: { fontFamily: "'Inter', sans-serif" },
                            onClick: () => {
                                v.notes = v.notes.filter((x) => x.id !== n.id);
                                commit();
                                renderView();
                            },
                        }, "×"),
                    ),
                );
            });
        });

        const sheet = el(
            "div",
            { className: "paper-sheet" },
            el("h3", null, v.title),
            el("div", { style: { fontSize: "12.5px", color: "var(--muted)", fontFamily: "'Inter', sans-serif", marginBottom: "14px" } }, `${v.doctor} · Scheduled ${fmtShortDate(v.date)}`),
            sheetSections.length ? sheetSections : el("p", { style: { color: "var(--muted)", fontFamily: "'Inter', sans-serif", fontSize: "13px" } }, "No notes added to this visit yet."),
        );

        root.replaceChildren(header, el("div", { className: "med-journal-layout" }, composer, sheet));
    }

    /* ============================================================
     * 11. VIEW: SLEEP SUITE (LOG + NATIVE CANVAS CHART + CALENDAR)
     * ========================================================== */
    function getSleepSessions() {
        const sorted = [...data.sleepLogs].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
        const sessions = [];
        for (let i = 0; i < sorted.length - 1; i++) {
            if (sorted[i].action === "Sleep" && sorted[i + 1].action === "Wake") {
                const s = new Date(sorted[i].timestamp);
                const w = new Date(sorted[i + 1].timestamp);
                const hrs = (w - s) / 3600000;
                if (hrs > 0.5 && hrs < 20) {
                    sessions.push({ dateStr: getLocalDateStr(w), hours: hrs, sleep: s, wake: w });
                }
            }
        }
        return sessions.reverse();
    }

    function logSleepAction(action) {
        data.sleepLogs.unshift({
            id: uid("sl"),
            action,
            timestamp: new Date().toISOString(),
        });
        commit();
        playTone(action === "Wake" ? 660 : 440, 0.09);
        showToast(`Logged ${action} at ${fmtTime12(getLocalHHMM())}`);
    }

    function drawSleepChart(canvas, sessions) {
        const rect = canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        const W = Math.max(320, rect.width || 680);
        const H = Math.max(220, rect.height || 260);
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        const ctx = canvas.getContext("2d");
        ctx.scale(dpr, dpr);

        const pad = { top: 22, right: 20, bottom: 34, left: 42 };
        const plotW = W - pad.left - pad.right;
        const plotH = H - pad.top - pad.bottom;
        const maxH = 11;

        // Grid lines
        ctx.strokeStyle = "#e5e7eb";
        ctx.lineWidth = 1;
        ctx.font = "11px Inter, sans-serif";
        ctx.fillStyle = "#6b7280";
        for (let h = 0; h <= 10; h += 2) {
            const y = pad.top + plotH - (h / maxH) * plotH;
            ctx.beginPath();
            ctx.moveTo(pad.left, y);
            ctx.lineTo(W - pad.right, y);
            ctx.stroke();
            ctx.fillText(`${h}h`, 10, y + 4);
        }

        // Sleep goal dashed pink line
        const goalY = pad.top + plotH - (data.sleepGoal / maxH) * plotH;
        ctx.save();
        ctx.strokeStyle = "#f5a9b8";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(pad.left, goalY);
        ctx.lineTo(W - pad.right, goalY);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = "#8a2c47";
        ctx.fillText(`Goal ${data.sleepGoal}h`, W - pad.right - 58, goalY - 6);

        if (!sessions.length) return;
        const pts = [...sessions].reverse().map((s, idx, arr) => ({
            x: pad.left + (arr.length === 1 ? plotW / 2 : (idx / (arr.length - 1)) * plotW),
            y: pad.top + plotH - (Math.min(maxH, s.hours) / maxH) * plotH,
            s,
        }));

        // Area fill
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pad.top + plotH);
        pts.forEach((p) => ctx.lineTo(p.x, p.y));
        ctx.lineTo(pts[pts.length - 1].x, pad.top + plotH);
        ctx.closePath();
        ctx.fillStyle = "rgba(125, 216, 251, 0.25)";
        ctx.fill();

        // Smooth line
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.strokeStyle = "#5bcefa";
        ctx.lineWidth = 3;
        ctx.lineJoin = "round";
        ctx.stroke();

        // Points + X labels
        pts.forEach((p, idx) => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
            ctx.fillStyle = p.s.hours >= data.sleepGoal ? "#10b981" : "#f5a9b8";
            ctx.fill();
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 2;
            ctx.stroke();

            if (pts.length <= 10 || idx % 2 === 0 || idx === pts.length - 1) {
                ctx.fillStyle = "#6b7280";
                ctx.textAlign = "center";
                ctx.fillText(fmtShortDate(p.s.dateStr), p.x, H - 10);
            }
        });
    }

    function renderSleep(root) {
        const sessions = getSleepSessions();
        const avg = sessions.length ? (sessions.reduce((s, x) => s + x.hours, 0) / sessions.length).toFixed(1) : "0.0";
        const best = sessions.length ? Math.max(...sessions.map((x) => x.hours)).toFixed(1) : "0.0";
        const goalMet = sessions.filter((x) => x.hours >= data.sleepGoal).length;

        const header = el(
            "header",
            { className: "page-header" },
            el("div", null,
                el("h1", null, "Sleep Suite"),
                el("p", { className: "page-subtitle" }, "Quick Sleep/Wake logging, HiDPI duration analytics, and monthly sleep calendar"),
            ),
            el("div", { className: "header-actions" },
                el("div", { className: "segmented" },
                    el("button", { className: `seg-btn${ui.sleepTab === "log" ? " active" : ""}`, onClick: () => { ui.sleepTab = "log"; renderView(); } }, "Log"),
                    el("button", { className: `seg-btn${ui.sleepTab === "stats" ? " active" : ""}`, onClick: () => { ui.sleepTab = "stats"; renderView(); } }, "Statistics"),
                    el("button", { className: `seg-btn${ui.sleepTab === "calendar" ? " active pink" : ""}`, onClick: () => { ui.sleepTab = "calendar"; renderView(); } }, "Calendar"),
                ),
            ),
        );

        const kpis = el(
            "div",
            { className: "kpi-grid" },
            el("div", { className: "kpi-card" }, el("div", { className: "kpi-label" }, "Avg Duration"), el("div", { className: "kpi-val" }, `${avg}h`), el("div", { className: "kpi-sub" }, `Across ${sessions.length} nights`)),
            el("div", { className: "kpi-card pink" }, el("div", { className: "kpi-label" }, "Best Night"), el("div", { className: "kpi-val" }, `${best}h`), el("div", { className: "kpi-sub" }, "Longest continuous rest")),
            el("div", { className: "kpi-card green" }, el("div", { className: "kpi-label" }, "Goal Hit Rate"), el("div", { className: "kpi-val" }, `${sessions.length ? Math.round((goalMet / sessions.length) * 100) : 0}%`), el("div", { className: "kpi-sub" }, `${goalMet}/${sessions.length} ≥ ${data.sleepGoal}h`)),
            el("div", { className: "kpi-card" }, el("div", { className: "kpi-label" }, "Total Entries"), el("div", { className: "kpi-val" }, String(data.sleepLogs.length)), el("div", { className: "kpi-sub" }, "Sleep & wake stamps")),
        );

        if (ui.sleepTab === "stats") {
            const canvas = el("canvas");
            const chartPanel = el(
                "div",
                { className: "panel" },
                el("div", { className: "panel-title-row" },
                    el("h3", null, "Sleep Duration Trend (Custom HiDPI Canvas)"),
                    el("span", { className: "badge badge-blue" }, `Goal: ${data.sleepGoal}h`),
                ),
                el("div", { className: "chart-wrap" }, canvas),
            );
            root.replaceChildren(header, kpis, chartPanel);
            requestAnimationFrame(() => drawSleepChart(canvas, sessions.slice(0, ui.sleepRange)));
            return;
        }

        if (ui.sleepTab === "calendar") {
            const yr = ui.sleepMonth.getFullYear(), mo = ui.sleepMonth.getMonth();
            const first = new Date(yr, mo, 1).getDay();
            const dim = new Date(yr, mo + 1, 0).getDate();
            const today = getLocalDateStr();
            const cells = DAY_NAMES.map((d) => el("div", { className: "cal-head" }, d));
            for (let i = 0; i < first; i++) cells.push(el("div", { className: "cal-cell empty" }));
            for (let d = 1; d <= dim; d++) {
                const ds = `${yr}-${String(mo + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                const dayLogs = data.sleepLogs.filter((l) => getLocalDateStr(new Date(l.timestamp)) === ds);
                cells.push(
                    el("div", { className: `cal-cell${ds === today ? " today" : ""}` },
                        el("div", { className: "cal-num" }, String(d)),
                        dayLogs.map((l) =>
                            el("div", { className: `cal-chip ${l.action === "Sleep" ? "taken-early" : "pending"}` },
                                l.action,
                                fmtTime12(getLocalHHMM(new Date(l.timestamp))).replace(" ", ""),
                            ),
                        ),
                    ),
                );
            }
            const calPanel = el("div", { className: "panel" },
                el("div", { className: "panel-title-row" },
                    el("button", { className: "btn btn-outline btn-sm", onClick: () => { ui.sleepMonth = new Date(yr, mo - 1, 1); renderView(); } }, "← Prev"),
                    el("h3", null, ui.sleepMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })),
                    el("button", { className: "btn btn-outline btn-sm", onClick: () => { ui.sleepMonth = new Date(yr, mo + 1, 1); renderView(); } }, "Next →"),
                ),
                el("div", { className: "cal-grid" }, cells),
            );
            root.replaceChildren(header, kpis, calPanel);
            return;
        }

        // Log Tab
        const quickPanel = el(
            "div",
            { className: "panel" },
            el("div", { className: "panel-title-row" },
                el("h3", null, "Quick Log"),
                el("div", { style: { display: "flex", gap: "10px" } },
                    el("button", { className: "btn btn-primary", onClick: () => { logSleepAction("Sleep"); renderView(); } }, "Log Sleep Now"),
                    el("button", { className: "btn btn-pink", onClick: () => { logSleepAction("Wake"); renderView(); } }, "Log Wake Now"),
                ),
            ),
            el("table", { className: "sleep-table" },
                el("thead", null, el("tr", null, el("th", null, "Event"), el("th", null, "Date"), el("th", null, "Time"), el("th", null, "Action"))),
                el("tbody", null, data.sleepLogs.slice(0, 14).map((l) => {
                    const dt = new Date(l.timestamp);
                    return el("tr", null,
                        el("td", null, el("span", { className: `badge ${l.action === "Sleep" ? "badge-blue" : "badge-pink"}` }, l.action)),
                        el("td", null, dt.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })),
                        el("td", null, dt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })),
                        el("td", null, el("button", {
                            className: "btn btn-danger-soft btn-sm",
                            onClick: () => {
                                data.sleepLogs = data.sleepLogs.filter((x) => x.id !== l.id);
                                commit();
                                renderView();
                            },
                        }, "Delete")),
                    );
                })),
            ),
        );
        root.replaceChildren(header, kpis, quickPanel);
    }

    /* ============================================================
     * 12. VIEW: STREAK CALENDAR
     * ========================================================== */
    function renderStreak(root) {
        const cur = calcCurrentStreak();
        const total = Object.values(data.streakDays).filter(Boolean).length;
        const yr = ui.streakMonth.getFullYear(), mo = ui.streakMonth.getMonth();
        const first = new Date(yr, mo, 1).getDay();
        const dim = new Date(yr, mo + 1, 0).getDate();
        const today = getLocalDateStr();

        const header = el(
            "header",
            { className: "page-header" },
            el("div", null,
                el("h1", null, "Streak Calendar"),
                el("p", { className: "page-subtitle" }, "Click any day up through today to toggle your daily productivity streak"),
            ),
        );

        const kpis = el("div", { className: "kpi-grid", style: { gridTemplateColumns: "repeat(3, 1fr)" } },
            el("div", { className: "kpi-card" }, el("div", { className: "kpi-label" }, "Current Streak"), el("div", { className: "kpi-val" }, `${cur} days`), el("div", { className: "kpi-sub" }, "Keep it rolling")),
            el("div", { className: "kpi-card pink" }, el("div", { className: "kpi-label" }, "Total Productive Days"), el("div", { className: "kpi-val" }, String(total)), el("div", { className: "kpi-sub" }, "Recorded in demo")),
            el("div", { className: "kpi-card green" }, el("div", { className: "kpi-label" }, "Today Status"), el("div", { className: "kpi-val" }, data.streakDays[today] ? "Done" : "Open"), el("div", { className: "kpi-sub" }, fmtShortDate(today))),
        );

        const gridItems = DAY_NAMES.map((d) => el("div", { style: { textAlign: "center", fontSize: "11px", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" } }, d));
        for (let i = 0; i < first; i++) gridItems.push(el("div"));
        for (let d = 1; d <= dim; d++) {
            const ds = `${yr}-${String(mo + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            const isFuture = ds > today;
            const active = Boolean(data.streakDays[ds]);
            gridItems.push(
                el("button", {
                    type: "button",
                    className: `streak-day${active ? " productive" : ""}${ds === today ? " today" : ""}`,
                    disabled: isFuture,
                    onClick: () => {
                        data.streakDays[ds] = !active;
                        if (!data.streakDays[ds]) delete data.streakDays[ds];
                        commit();
                        playTone(active ? 380 : 720, 0.08);
                        renderView();
                    },
                }, String(d), active ? el("span", { style: { fontSize: "12px" } }, "✓") : null),
            );
        }

        const calPanel = el("div", { className: "panel" },
            el("div", { className: "panel-title-row" },
                el("button", { className: "btn btn-outline btn-sm", onClick: () => { ui.streakMonth = new Date(yr, mo - 1, 1); renderView(); } }, "← Prev"),
                el("h3", null, ui.streakMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })),
                el("button", { className: "btn btn-outline btn-sm", onClick: () => { ui.streakMonth = new Date(yr, mo + 1, 1); renderView(); } }, "Next →"),
            ),
            el("div", { className: "streak-grid" }, gridItems),
        );
        root.replaceChildren(header, kpis, calPanel);
    }

    /* ============================================================
     * 13. VIEW: QUOTES KEEPER
     * ========================================================== */
    function renderQuotes(root) {
        const header = el(
            "header",
            { className: "page-header pink-top" },
            el("div", null,
                el("h1", null, "Quotes Keeper"),
                el("p", { className: "page-subtitle" }, "Collect, favorite, filter, and copy memorable quotes"),
            ),
            el("div", { className: "header-actions" },
                el("select", {
                    style: { width: "150px" },
                    onChange: (ev) => { data.quoteFont = ev.target.value; commit(); renderView(); },
                },
                    ["Inter", "Merriweather", "Georgia"].map((f) => el("option", { value: f, selected: data.quoteFont === f }, `Font: ${f}`)),
                ),
            ),
        );

        const qTxt = el("input", { type: "text", placeholder: "Add a quote..." });
        const qAuth = el("input", { type: "text", placeholder: "Author" });
        const qTag = el("input", { type: "text", placeholder: "Tag", value: "Inspiration" });

        const composer = el("div", { className: "panel" },
            el("form", {
                style: { display: "grid", gridTemplateColumns: "2fr 1fr 1fr auto", gap: "10px", alignItems: "end" },
                onSubmit: (ev) => {
                    ev.preventDefault();
                    if (!qTxt.value.trim()) return;
                    data.quotes.unshift({ id: uid("q"), text: qTxt.value.trim(), author: qAuth.value.trim() || "Unknown", tag: qTag.value.trim() || "General", fav: false });
                    commit();
                    showToast("Quote saved");
                    renderView();
                },
            },
                el("div", null, el("label", { className: "field-label" }, "Quote"), qTxt),
                el("div", null, el("label", { className: "field-label" }, "Author"), qAuth),
                el("div", null, el("label", { className: "field-label" }, "Tag"), qTag),
                el("button", { type: "submit", className: "btn btn-primary" }, "+ Save"),
            ),
        );

        const filtered = data.quotes.filter((q) => {
            if (ui.quotesFilter === "fav" && !q.fav) return false;
            if (ui.quotesQuery) {
                const s = ui.quotesQuery.toLowerCase();
                return q.text.toLowerCase().includes(s) || q.author.toLowerCase().includes(s) || q.tag.toLowerCase().includes(s);
            }
            return true;
        });

        const toolbar = el("div", { className: "panel-title-row", style: { marginBottom: "14px" } },
            el("div", { className: "segmented" },
                el("button", { className: `seg-btn${ui.quotesFilter === "all" ? " active" : ""}`, onClick: () => { ui.quotesFilter = "all"; renderView(); } }, `All (${data.quotes.length})`),
                el("button", { className: `seg-btn${ui.quotesFilter === "fav" ? " active pink" : ""}`, onClick: () => { ui.quotesFilter = "fav"; renderView(); } }, `Favorites (${data.quotes.filter((x) => x.fav).length})`),
            ),
            el("input", {
                type: "search",
                placeholder: "Search quotes...",
                value: ui.quotesQuery,
                style: { width: "240px" },
                onInput: (ev) => { ui.quotesQuery = ev.target.value; renderView(); },
            }),
        );

        const grid = el("div", { className: "quotes-grid" },
            filtered.map((q) =>
                el("div", { className: "quote-card" },
                    el("div", null,
                        el("div", { className: "quote-body", style: { fontFamily: data.quoteFont } }, `"${q.text}"`),
                        el("div", { className: "quote-author", style: { marginTop: "8px" } }, `— ${q.author}`),
                    ),
                    el("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" } },
                        el("span", { className: "badge badge-blue" }, q.tag),
                        el("div", { style: { display: "flex", gap: "6px" } },
                            el("button", {
                                className: `btn ${q.fav ? "btn-pink" : "btn-outline"} btn-sm`,
                                onClick: () => { q.fav = !q.fav; commit(); renderView(); },
                            }, q.fav ? "★ Fav" : "☆ Fav"),
                            el("button", {
                                className: "btn btn-outline btn-sm",
                                onClick: () => { navigator.clipboard?.writeText(`"${q.text}" — ${q.author}`); showToast("Copied to clipboard"); },
                            }, "Copy"),
                        ),
                    ),
                ),
            ),
        );

        root.replaceChildren(header, composer, toolbar, grid);
    }

    /* ============================================================
     * 14. VIEW: MINI ARCADE (PASTEL SUIKA PHYSICS + PASTEL 2048)
     * ========================================================== */
    function renderArcade(root) {
        const header = el(
            "header",
            { className: "page-header" },
            el("div", null,
                el("h1", null, "Mini Arcade"),
                el("p", { className: "page-subtitle" }, "Custom 60fps 2D Circle Physics (Suika) & Smooth Persistent-ID Tile Engine (2048)"),
            ),
            el("div", { className: "header-actions" },
                el("div", { className: "segmented" },
                    el("button", { className: `seg-btn${ui.arcadeGame === "suika" ? " active pink" : ""}`, onClick: () => { ui.arcadeGame = "suika"; renderView(); } }, "Pastel Suika"),
                    el("button", { className: `seg-btn${ui.arcadeGame === "2048" ? " active" : ""}`, onClick: () => { ui.arcadeGame = "2048"; renderView(); } }, "Pastel 2048"),
                ),
                el("button", {
                    className: "btn btn-outline btn-sm",
                    onClick: () => { ui.soundOn = !ui.soundOn; renderView(); },
                }, ui.soundOn ? "Sound: On" : "Sound: Off"),
            ),
        );

        if (ui.arcadeGame === "suika") {
            mountSuika(root, header);
        } else {
            mount2048(root, header);
        }
    }

    function mountSuika(root, header) {
        const W = 400, H = 520, DANGER_Y = 86;
        const FRUITS = [
            { name: "Cherry", r: 15, pts: 1, fill: "#ff9eb5", stroke: "#b84362" },
            { name: "Strawberry", r: 21, pts: 3, fill: "#ffb3c6", stroke: "#c44d6c" },
            { name: "Grape", r: 27, pts: 6, fill: "#cdb4ff", stroke: "#6d4cb0" },
            { name: "Tangerine", r: 34, pts: 10, fill: "#ffd6a5", stroke: "#c47d2b" },
            { name: "Persimmon", r: 41, pts: 15, fill: "#ffbe98", stroke: "#bd6032" },
            { name: "Apple", r: 49, pts: 21, fill: "#f8bcc9", stroke: "#9c3b55" },
            { name: "Pear", r: 56, pts: 28, fill: "#d8f3dc", stroke: "#3b8756" },
            { name: "Peach", r: 64, pts: 36, fill: "#ffc8dd", stroke: "#b34d76" },
            { name: "Pineapple", r: 73, pts: 45, fill: "#fde68a", stroke: "#b08219" },
            { name: "Melon", r: 83, pts: 55, fill: "#a7f3d0", stroke: "#0f766e" },
            { name: "Watermelon", r: 94, pts: 66, fill: "#7dd8fb", stroke: "#0f5475" },
        ];

        const canvas = el("canvas", { className: "suika-canvas", width: W, height: H });
        const scoreVal = el("div", { className: "kpi-val" }, "0");
        const highVal = el("div", { className: "kpi-val" }, String(data.arcade.suikaHigh));
        const nextLabel = el("div", { style: { fontWeight: 700, fontSize: "14px" } }, "");
        const overlayTitle = el("h2", { style: { margin: 0 } }, "Game Over");
        const overlaySub = el("p", { style: { margin: 0, color: "var(--muted)" } }, "");
        const overlay = el("div", { className: "game-overlay" }, overlayTitle, overlaySub);

        let bodies = [], particles = [], score = 0, dropX = W / 2;
        let curTier = 0, nextTier = 1, canDrop = true, gameOver = false, dangerSec = 0;
        let rafId = null, lastTs = 0;

        const pickTier = () => Math.floor(Math.random() * 5);
        const resetGame = () => {
            bodies = [];
            particles = [];
            score = 0;
            dropX = W / 2;
            curTier = pickTier();
            nextTier = pickTier();
            canDrop = true;
            gameOver = false;
            dangerSec = 0;
            scoreVal.textContent = "0";
            nextLabel.textContent = FRUITS[nextTier].name;
            overlay.classList.remove("active");
        };

        overlay.appendChild(el("button", { className: "btn btn-pink", onClick: resetGame }, "Play Again"));

        const dropFruit = () => {
            if (!canDrop || gameOver) return;
            const f = FRUITS[curTier];
            const clampedX = Math.max(f.r + 4, Math.min(W - f.r - 4, dropX));
            bodies.push({ x: clampedX, y: 42, vx: (Math.random() - 0.5) * 8, vy: 20, r: f.r, tier: curTier, age: 0, angle: 0, av: 0, scale: 1 });
            playTone(260 + curTier * 40, 0.06, "triangle", 0.06);
            curTier = nextTier;
            nextTier = pickTier();
            nextLabel.textContent = FRUITS[nextTier].name;
            canDrop = false;
            setTimeout(() => { canDrop = true; }, 340);
        };

        canvas.addEventListener("pointermove", (ev) => {
            const rect = canvas.getBoundingClientRect();
            dropX = ((ev.clientX - rect.left) / rect.width) * W;
        });
        canvas.addEventListener("pointerdown", (ev) => {
            const rect = canvas.getBoundingClientRect();
            dropX = ((ev.clientX - rect.left) / rect.width) * W;
            dropFruit();
        });

        const onKey = (ev) => {
            if ($("cmdModal").classList.contains("active")) return;
            if (ev.key === "ArrowLeft" || ev.key === "a") dropX = Math.max(20, dropX - 24);
            else if (ev.key === "ArrowRight" || ev.key === "d") dropX = Math.min(W - 20, dropX + 24);
            else if (ev.key === " " || ev.key === "ArrowDown") { ev.preventDefault(); dropFruit(); }
            else if (ev.key.toLowerCase() === "r") resetGame();
        };
        window.addEventListener("keydown", onKey);

        const ctx = canvas.getContext("2d");
        const drawFruit = (x, y, r, tier, angle, scale = 1) => {
            const f = FRUITS[tier];
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(angle);
            ctx.scale(scale, scale);
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fillStyle = f.fill;
            ctx.fill();
            ctx.lineWidth = 2.2;
            ctx.strokeStyle = f.stroke;
            ctx.stroke();

            // Soft specular highlight
            ctx.beginPath();
            ctx.arc(-r * 0.3, -r * 0.3, r * 0.22, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(255,255,255,0.45)";
            ctx.fill();

            // Minimalist cute eyes + smile
            const eo = r * 0.26;
            ctx.fillStyle = "#2d2d2d";
            ctx.beginPath();
            ctx.arc(-eo, -r * 0.05, Math.max(1.8, r * 0.08), 0, Math.PI * 2);
            ctx.arc(eo, -r * 0.05, Math.max(1.8, r * 0.08), 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(0, r * 0.06, r * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
            ctx.strokeStyle = "#2d2d2d";
            ctx.lineWidth = Math.max(1.4, r * 0.055);
            ctx.lineCap = "round";
            ctx.stroke();
            ctx.restore();
        };

        const step = (ts) => {
            const dt = Math.min(0.032, (ts - (lastTs || ts)) / 1000);
            lastTs = ts;

            if (!gameOver) {
                const sub = 7;
                const sdt = dt / sub;
                for (let s = 0; s < sub; s++) {
                    for (const b of bodies) {
                        b.vy += 980 * sdt;
                        b.x += b.vx * sdt;
                        b.y += b.vy * sdt;
                        b.angle += b.av * sdt;
                        b.vx *= 0.998;
                        b.av *= 0.985;
                        if (b.x - b.r < 0) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.2; }
                        if (b.x + b.r > W) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * 0.2; }
                        if (b.y + b.r > H) { b.y = H - b.r; b.vy = -Math.abs(b.vy) * 0.16; b.vx *= 0.94; b.av = b.vx / b.r; }
                    }

                    const mergedIdx = new Set();
                    const spawned = [];
                    for (let i = 0; i < bodies.length; i++) {
                        if (mergedIdx.has(i)) continue;
                        for (let j = i + 1; j < bodies.length; j++) {
                            if (mergedIdx.has(j)) continue;
                            const a = bodies[i], b = bodies[j];
                            const dx = b.x - a.x, dy = b.y - a.y;
                            const distSq = dx * dx + dy * dy;
                            const minD = a.r + b.r;
                            if (distSq < minD * minD) {
                                if (a.tier === b.tier) {
                                    mergedIdx.add(i);
                                    mergedIdx.add(j);
                                    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
                                    const pts = a.tier === FRUITS.length - 1 ? 150 : FRUITS[a.tier + 1].pts;
                                    score += pts;
                                    scoreVal.textContent = String(score);
                                    if (score > data.arcade.suikaHigh) {
                                        data.arcade.suikaHigh = score;
                                        highVal.textContent = String(score);
                                        commit();
                                    }
                                    playTone(340 + a.tier * 55, 0.12, "sine", 0.09);
                                    for (let p = 0; p < 10; p++) {
                                        const ang = (Math.PI * 2 * p) / 10;
                                        particles.push({ x: mx, y: my, vx: Math.cos(ang) * 90, vy: Math.sin(ang) * 90, life: 0.4, color: FRUITS[a.tier].fill });
                                    }
                                    if (a.tier < FRUITS.length - 1) {
                                        const nf = FRUITS[a.tier + 1];
                                        spawned.push({ x: mx, y: my, vx: (a.vx + b.vx) * 0.3, vy: -45, r: nf.r, tier: a.tier + 1, age: 0.2, angle: 0, av: 0, scale: 1.25 });
                                    }
                                    break;
                                }
                                const dist = Math.sqrt(distSq) || 0.001;
                                const nx = dx / dist, ny = dy / dist;
                                const overlap = minD - dist;
                                const mA = a.r * a.r, mB = b.r * b.r, invSum = 1 / (mA + mB);
                                a.x -= nx * overlap * (mB * invSum);
                                a.y -= ny * overlap * (mB * invSum);
                                b.x += nx * overlap * (mA * invSum);
                                b.y += ny * overlap * (mA * invSum);
                                const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
                                const vn = rvx * nx + rvy * ny;
                                if (vn < 0) {
                                    const imp = -1.16 * vn * invSum;
                                    a.vx -= imp * mB * nx; a.vy -= imp * mB * ny;
                                    b.vx += imp * mA * nx; b.vy += imp * mA * ny;
                                }
                            }
                        }
                    }
                    if (mergedIdx.size) {
                        bodies = bodies.filter((_, idx) => !mergedIdx.has(idx)).concat(spawned);
                    }
                }

                let overDanger = false;
                for (const b of bodies) {
                    b.age += dt;
                    if (b.scale > 1) b.scale = Math.max(1, b.scale - dt * 1.6);
                    if (b.age > 1.0 && b.y - b.r < DANGER_Y) overDanger = true;
                }
                dangerSec = overDanger ? dangerSec + dt : Math.max(0, dangerSec - dt * 2);
                if (dangerSec >= 2.5) {
                    gameOver = true;
                    overlaySub.textContent = `Final Score: ${score}`;
                    overlay.classList.add("active");
                }
            }

            // Draw frame
            ctx.clearRect(0, 0, W, H);
            ctx.save();
            ctx.strokeStyle = dangerSec > 0 ? "#dc2626" : "#f5a9b8";
            ctx.lineWidth = dangerSec > 0 ? 2.5 : 1.5;
            ctx.setLineDash([6, 5]);
            ctx.beginPath();
            ctx.moveTo(0, DANGER_Y);
            ctx.lineTo(W, DANGER_Y);
            ctx.stroke();
            ctx.restore();

            if (canDrop && !gameOver) {
                const f = FRUITS[curTier];
                const cx = Math.max(f.r + 4, Math.min(W - f.r - 4, dropX));
                ctx.save();
                ctx.strokeStyle = "rgba(91, 206, 250, 0.45)";
                ctx.setLineDash([4, 4]);
                ctx.beginPath();
                ctx.moveTo(cx, 42);
                ctx.lineTo(cx, H);
                ctx.stroke();
                ctx.restore();
                drawFruit(cx, 42, f.r, curTier, 0, 1);
            }

            for (const b of bodies) drawFruit(b.x, b.y, b.r, b.tier, b.angle, b.scale);

            particles = particles.filter((p) => p.life > 0);
            for (const p of particles) {
                p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
                ctx.globalAlpha = Math.max(0, p.life * 2.5);
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
            rafId = requestAnimationFrame(step);
        };

        resetGame();
        rafId = requestAnimationFrame(step);
        ui.cleanupView = () => {
            cancelAnimationFrame(rafId);
            window.removeEventListener("keydown", onKey);
        };

        const sidebar = el("div", { style: { display: "flex", flexDirection: "column", gap: "12px" } },
            el("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" } },
                el("div", { className: "kpi-card" }, el("div", { className: "kpi-label" }, "Score"), scoreVal),
                el("div", { className: "kpi-card pink" }, el("div", { className: "kpi-label" }, "Best"), highVal),
            ),
            el("div", { className: "panel", style: { marginBottom: 0, padding: "14px 16px" } },
                el("div", { className: "kpi-label" }, "Next Fruit"),
                nextLabel,
            ),
            el("div", { className: "panel", style: { marginBottom: 0, padding: "14px 16px" } },
                el("div", { className: "kpi-label", style: { marginBottom: "8px" } }, "Evolution Chain"),
                el("div", { className: "evo-list" }, FRUITS.map((f) =>
                    el("div", { className: "evo-item" }, el("span", { className: "evo-dot", style: { background: f.fill } }), f.name),
                )),
            ),
            el("button", { className: "btn btn-primary", onClick: resetGame }, "New Game (R)"),
        );

        root.replaceChildren(
            header,
            el("div", { className: "arcade-layout" },
                el("div", { className: "game-stage-card" }, canvas, overlay),
                sidebar,
            ),
        );
    }

    function mount2048(root, header) {
        const CELL = 86.5, GAP = 10;
        let grid = Array.from({ length: 4 }, () => Array(4).fill(null));
        let nextId = 1, score = 0, history = [], won = false, endless = false;
        const tileNodes = new Map();

        const bgCells = Array.from({ length: 16 }, () => el("div", { className: "cell-bg-2048" }));
        const tileLayer = el("div", { className: "tile-layer-2048" });
        const scoreVal = el("div", { className: "kpi-val" }, "0");
        const highVal = el("div", { className: "kpi-val" }, String(data.arcade.high2048));
        const bestTileVal = el("div", { className: "kpi-val" }, String(data.arcade.bestTile2048));
        const undoBtn = el("button", { className: "btn btn-outline", disabled: true }, "Undo (Z)");
        const overlayTitle = el("h2", { style: { margin: 0 } }, "");
        const overlayActions = el("div", { style: { display: "flex", gap: "8px" } });
        const overlay = el("div", { className: "game-overlay" }, overlayTitle, overlayActions);

        const spawnTile = () => {
            const empty = [];
            for (let r = 0; r < 4; r++)
                for (let c = 0; c < 4; c++) if (!grid[r][c]) empty.push([r, c]);
            if (!empty.length) return;
            const [r, c] = empty[Math.floor(Math.random() * empty.length)];
            grid[r][c] = { id: nextId++, val: Math.random() < 0.9 ? 2 : 4, isNew: true, merged: false };
        };

        const renderTiles = () => {
            const live = new Set();
            for (let r = 0; r < 4; r++) {
                for (let c = 0; c < 4; c++) {
                    const t = grid[r][c];
                    if (!t) continue;
                    live.add(t.id);
                    let node = tileNodes.get(t.id);
                    const cls = t.val > 2048 ? "t-high" : `t-${t.val}`;
                    if (!node) {
                        const inner = el("div", { className: `tile-inner ${cls}${t.isNew ? " new" : ""}` }, String(t.val));
                        node = el("div", { className: "tile-slot" }, inner);
                        tileLayer.appendChild(node);
                        tileNodes.set(t.id, node);
                    } else {
                        const inner = node.firstChild;
                        inner.className = `tile-inner ${cls}${t.merged ? " merged" : ""}`;
                        inner.textContent = String(t.val);
                    }
                    node.style.transform = `translate3d(${c * (CELL + GAP)}px, ${r * (CELL + GAP)}px, 0)`;
                    t.isNew = false;
                    t.merged = false;
                }
            }
            for (const [id, node] of tileNodes.entries()) {
                if (!live.has(id)) {
                    node.remove();
                    tileNodes.delete(id);
                }
            }
            scoreVal.textContent = String(score);
            undoBtn.disabled = history.length === 0;
        };

        const canMove = () => {
            for (let r = 0; r < 4; r++) {
                for (let c = 0; c < 4; c++) {
                    if (!grid[r][c]) return true;
                    if (r < 3 && grid[r + 1][c] && grid[r + 1][c].val === grid[r][c].val) return true;
                    if (c < 3 && grid[r][c + 1] && grid[r][c + 1].val === grid[r][c].val) return true;
                }
            }
            return false;
        };

        const move = (dir) => {
            const snap = {
                score,
                grid: grid.map((row) => row.map((t) => (t ? { id: t.id, val: t.val } : null))),
            };
            let moved = false, gained = 0;

            const slideLine = (cells) => {
                const items = cells.filter(Boolean);
                const out = [];
                for (let i = 0; i < items.length; i++) {
                    if (i + 1 < items.length && items[i].val === items[i + 1].val) {
                        const nv = items[i].val * 2;
                        gained += nv;
                        out.push({ id: items[i].id, val: nv, isNew: false, merged: true });
                        if (nv > data.arcade.bestTile2048) {
                            data.arcade.bestTile2048 = nv;
                            bestTileVal.textContent = String(nv);
                        }
                        if (nv === 2048 && !won && !endless) won = true;
                        i++;
                    } else {
                        out.push({ id: items[i].id, val: items[i].val, isNew: false, merged: false });
                    }
                }
                while (out.length < 4) out.push(null);
                return out;
            };

            for (let i = 0; i < 4; i++) {
                let line = [];
                if (dir === "left") line = grid[i];
                if (dir === "right") line = [...grid[i]].reverse();
                if (dir === "up") line = [grid[0][i], grid[1][i], grid[2][i], grid[3][i]];
                if (dir === "down") line = [grid[3][i], grid[2][i], grid[1][i], grid[0][i]];
                const res = slideLine(line);
                const finalLine = dir === "right" || dir === "down" ? [...res].reverse() : res;
                for (let j = 0; j < 4; j++) {
                    const r = dir === "left" || dir === "right" ? i : j;
                    const c = dir === "left" || dir === "right" ? j : i;
                    const oldT = grid[r][c], newT = finalLine[j];
                    if ((oldT?.id !== newT?.id) || (oldT?.val !== newT?.val)) moved = true;
                    grid[r][c] = newT;
                }
            }

            if (!moved) return;
            history.push(snap);
            if (history.length > 20) history.shift();
            score += gained;
            if (score > data.arcade.high2048) {
                data.arcade.high2048 = score;
                highVal.textContent = String(score);
            }
            if (gained > 0) playTone(380 + Math.min(400, gained * 2), 0.08);
            commit();
            spawnTile();
            renderTiles();

            if (won && !endless) {
                overlayTitle.textContent = "You reached 2048!";
                overlayActions.replaceChildren(
                    el("button", { className: "btn btn-primary", onClick: () => { endless = true; overlay.classList.remove("active"); } }, "Keep Playing"),
                    el("button", { className: "btn btn-outline", onClick: reset2048 }, "New Game"),
                );
                overlay.classList.add("active");
            } else if (!canMove()) {
                overlayTitle.textContent = `Game Over — ${score}`;
                overlayActions.replaceChildren(
                    el("button", { className: "btn btn-pink", onClick: reset2048 }, "Try Again"),
                );
                overlay.classList.add("active");
            }
        };

        const undo = () => {
            const prev = history.pop();
            if (!prev) return;
            score = prev.score;
            grid = prev.grid.map((row) => row.map((t) => (t ? { ...t, isNew: false, merged: false } : null)));
            overlay.classList.remove("active");
            renderTiles();
        };

        const reset2048 = () => {
            grid = Array.from({ length: 4 }, () => Array(4).fill(null));
            score = 0;
            history = [];
            won = false;
            endless = false;
            overlay.classList.remove("active");
            spawnTile();
            spawnTile();
            renderTiles();
        };

        undoBtn.addEventListener("click", undo);

        const onKey = (ev) => {
            if ($("cmdModal").classList.contains("active")) return;
            if (ev.key === "ArrowLeft" || ev.key === "a") { ev.preventDefault(); move("left"); }
            else if (ev.key === "ArrowRight" || ev.key === "d") { ev.preventDefault(); move("right"); }
            else if (ev.key === "ArrowUp" || ev.key === "w") { ev.preventDefault(); move("up"); }
            else if (ev.key === "ArrowDown" || ev.key === "s") { ev.preventDefault(); move("down"); }
            else if (ev.key.toLowerCase() === "z") undo();
        };
        window.addEventListener("keydown", onKey);
        ui.cleanupView = () => window.removeEventListener("keydown", onKey);

        const board = el("div", { className: "board-2048" },
            el("div", { className: "grid-bg-2048" }, bgCells),
            tileLayer,
        );
        let sx = 0, sy = 0;
        board.addEventListener("pointerdown", (e) => { sx = e.clientX; sy = e.clientY; });
        board.addEventListener("pointerup", (e) => {
            const dx = e.clientX - sx, dy = e.clientY - sy;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
            if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "right" : "left");
            else move(dy > 0 ? "down" : "up");
        });

        reset2048();

        const sidebar = el("div", { style: { display: "flex", flexDirection: "column", gap: "12px" } },
            el("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" } },
                el("div", { className: "kpi-card" }, el("div", { className: "kpi-label" }, "Score"), scoreVal),
                el("div", { className: "kpi-card pink" }, el("div", { className: "kpi-label" }, "Best"), highVal),
            ),
            el("div", { className: "kpi-card green" }, el("div", { className: "kpi-label" }, "Highest Tile"), bestTileVal),
            undoBtn,
            el("button", { className: "btn btn-primary", onClick: reset2048 }, "New Game"),
        );

        root.replaceChildren(
            header,
            el("div", { className: "arcade-layout" },
                el("div", { className: "game-stage-card" }, board, overlay),
                sidebar,
            ),
        );
    }

    /* ============================================================
     * 15. VIEW ROUTER & COMMAND PALETTE (Ctrl+K)
     * ========================================================== */
    function renderView() {
        const root = $("workspace");
        if (ui.view === "overview") renderOverview(root);
        else if (ui.view === "tasks") renderTasks(root);
        else if (ui.view === "meds") renderMeds(root);
        else if (ui.view === "journal") renderJournal(root);
        else if (ui.view === "sleep") renderSleep(root);
        else if (ui.view === "streak") renderStreak(root);
        else if (ui.view === "quotes") renderQuotes(root);
        else if (ui.view === "arcade") renderArcade(root);
    }

    const COMMANDS = [
        { label: "Go to Overview Dashboard", hint: "View", run: () => navigate("overview") },
        { label: "Go to Tasks & Archive", hint: "View", run: () => navigate("tasks") },
        { label: "Go to Medication Tracker", hint: "View", run: () => navigate("meds") },
        { label: "Go to Medical Journal", hint: "View", run: () => navigate("journal") },
        { label: "Go to Sleep Suite", hint: "View", run: () => navigate("sleep") },
        { label: "Go to Sleep Statistics Chart", hint: "Action", run: () => { ui.sleepTab = "stats"; navigate("sleep"); } },
        { label: "Go to Streak Calendar", hint: "View", run: () => navigate("streak") },
        { label: "Go to Quotes Keeper", hint: "View", run: () => navigate("quotes") },
        { label: "Play Pastel Suika", hint: "Arcade", run: () => { ui.arcadeGame = "suika"; navigate("arcade"); } },
        { label: "Play Pastel 2048", hint: "Arcade", run: () => { ui.arcadeGame = "2048"; navigate("arcade"); } },
        { label: "Quick Action: Log Sleep Now", hint: "Sleep", run: () => { logSleepAction("Sleep"); navigate("sleep"); } },
        { label: "Quick Action: Log Wake Now", hint: "Sleep", run: () => { logSleepAction("Wake"); navigate("sleep"); } },
        { label: "Export Full Workspace JSON", hint: "Data", run: () => exportWorkspace() },
        { label: "Reset Demo Data", hint: "Data", run: () => resetDemo() },
        { label: "Log Out (Return to Demo Login)", hint: "Auth", run: () => setAuthState("") },
    ];

    function openCmd() {
        $("cmdModal").classList.add("active");
        $("cmdInput").value = "";
        renderCmdList("");
        requestAnimationFrame(() => $("cmdInput").focus());
    }

    function closeCmd() {
        $("cmdModal").classList.remove("active");
    }

    function renderCmdList(query) {
        const q = query.trim().toLowerCase();
        const matches = COMMANDS.filter((c) => !q || c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q));
        $("cmdList").replaceChildren(
            ...matches.map((c, idx) =>
                el("button", {
                    type: "button",
                    className: `cmd-item${idx === 0 ? " selected" : ""}`,
                    onClick: () => { closeCmd(); c.run(); },
                }, c.label, el("span", { className: "kbd" }, c.hint)),
            ),
        );
    }

    function exportWorkspace() {
        const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
        const a = el("a", { href: url, download: `daily-workspace-backup-${getLocalDateStr()}.json` });
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast("Workspace backup exported");
    }

    function resetDemo() {
        data = buildDemoData();
        commit();
        showToast("Demo data reset to fresh state");
        renderView();
    }

    $("openCmdBtn").addEventListener("click", openCmd);
    $("cmdModal").addEventListener("click", (e) => { if (e.target === $("cmdModal")) closeCmd(); });
    $("cmdInput").addEventListener("input", (e) => renderCmdList(e.target.value));
    $("cmdInput").addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            const first = $("cmdList").querySelector(".cmd-item");
            if (first) first.click();
        }
    });
    $("exportWorkspaceBtn").addEventListener("click", exportWorkspace);
    $("resetDemoBtn").addEventListener("click", resetDemo);

    /* ============================================================
     * 16. DEMO AUTH GUARD (Closure-Scoped State + Rate Limiting)
     *     Trust boundary note: Static frontend auth demonstrates UI
     *     gating, brute-force throttling, and DOM unmounting. In
     *     production, identity & data isolation are enforced server-
     *     side via Firebase Auth ID tokens + Firestore Security Rules.
     * ========================================================== */
    const DEMO_ACCOUNTS = Object.freeze({
        owner: Object.freeze({ email: "demo@daily.app", pass: "pastel-owner-2026" }),
        denied: Object.freeze({ email: "guest@example.com", pass: "wrong-account-403" }),
    });
    const MAX_FAILED_ATTEMPTS = 5;
    const LOCKOUT_MS = 15000;

    let authState = "signed_out"; // private closure state (not forgeable via sessionStorage)
    let failedAttempts = 0;
    let lockoutUntil = 0;

    function timingSafeEqual(a, b) {
        const strA = String(a);
        const strB = String(b);
        const maxLen = Math.max(strA.length, strB.length);
        let diff = strA.length ^ strB.length;
        for (let i = 0; i < maxLen; i++) {
            diff |= (strA.charCodeAt(i) || 0) ^ (strB.charCodeAt(i) || 0);
        }
        return diff === 0;
    }

    function setAuthError(msg) {
        const box = $("demoAuthError");
        box.textContent = msg || "";
        box.classList.toggle("visible", Boolean(msg));
    }

    function renderDeniedAudit(email) {
        const box = $("deniedAuditBox");
        box.replaceChildren(
            el("div", null, "EVENT:     UNAUTHORIZED_ACCESS_BLOCKED"),
            el("div", null, `IDENTITY:  ${clampStr(email, 120) || DEMO_ACCOUNTS.denied.email}`),
            el("div", null, "UID_CHECK: MISMATCH (expected single-owner allowlist)"),
            el("div", null, `TIMESTAMP: ${new Date().toISOString()}`),
            el("div", null, "DOM_STATE: Workspace unmounted (0 private nodes in DOM)"),
        );
    }

    function unmountWorkspaceDom() {
        if (typeof ui.cleanupView === "function") {
            ui.cleanupView();
            ui.cleanupView = null;
        }
        $("workspace").replaceChildren();
        $("sidebarNav").replaceChildren();
    }

    function setAuthState(nextState, attemptedEmail = "") {
        authState = nextState === "owner" || nextState === "denied" ? nextState : "signed_out";
        closeCmd();
        closeAppModal();
        setAuthError("");

        if (authState === "owner") {
            failedAttempts = 0;
            lockoutUntil = 0;
            $("demoPassword").value = "";
            $("authGate").hidden = true;
            $("deniedScreen").hidden = true;
            $("appShell").hidden = false;
            renderSidebar();
            renderView();
        } else if (authState === "denied") {
            $("demoPassword").value = "";
            unmountWorkspaceDom();
            $("authGate").hidden = true;
            $("appShell").hidden = true;
            renderDeniedAudit(attemptedEmail);
            $("deniedScreen").hidden = false;
        } else {
            unmountWorkspaceDom();
            $("appShell").hidden = true;
            $("deniedScreen").hidden = true;
            $("authGate").hidden = false;
            $("demoEmail").focus();
        }
    }

    $("demoLoginForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const now = Date.now();
        if (now < lockoutUntil) {
            const secs = Math.ceil((lockoutUntil - now) / 1000);
            setAuthError(`Too many failed attempts. Please wait ${secs}s before retrying.`);
            return;
        }

        const email = clampStr($("demoEmail").value, 120).toLowerCase();
        const pass = String($("demoPassword").value).slice(0, 128);

        const isOwner =
            timingSafeEqual(email, DEMO_ACCOUNTS.owner.email) &&
            timingSafeEqual(pass, DEMO_ACCOUNTS.owner.pass);
        const isDenied =
            timingSafeEqual(email, DEMO_ACCOUNTS.denied.email) &&
            timingSafeEqual(pass, DEMO_ACCOUNTS.denied.pass);

        if (isOwner) {
            setAuthState("owner", email);
            showToast("Signed in as Authorized Demo Owner");
        } else if (isDenied) {
            setAuthState("denied", email);
        } else {
            failedAttempts++;
            if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
                lockoutUntil = Date.now() + LOCKOUT_MS;
                failedAttempts = 0;
                setAuthError("Too many failed attempts. Login locked for 15 seconds.");
            } else {
                const rem = MAX_FAILED_ATTEMPTS - failedAttempts;
                setAuthError(`Invalid credentials (${rem} attempt${rem === 1 ? "" : "s"} remaining). Use one of the demo accounts on the right.`);
            }
        }
    });

    $("fillOwnerBtn").addEventListener("click", () => {
        $("demoEmail").value = DEMO_ACCOUNTS.owner.email;
        $("demoPassword").value = DEMO_ACCOUNTS.owner.pass;
        setAuthError("");
    });
    $("loginOwnerBtn").addEventListener("click", () => {
        $("demoEmail").value = DEMO_ACCOUNTS.owner.email;
        $("demoPassword").value = DEMO_ACCOUNTS.owner.pass;
        setAuthState("owner", DEMO_ACCOUNTS.owner.email);
        showToast("Signed in as Authorized Demo Owner");
    });
    $("fillDeniedBtn").addEventListener("click", () => {
        $("demoEmail").value = DEMO_ACCOUNTS.denied.email;
        $("demoPassword").value = DEMO_ACCOUNTS.denied.pass;
        setAuthError("");
    });
    $("loginDeniedBtn").addEventListener("click", () => {
        $("demoEmail").value = DEMO_ACCOUNTS.denied.email;
        $("demoPassword").value = DEMO_ACCOUNTS.denied.pass;
        setAuthState("denied", DEMO_ACCOUNTS.denied.email);
    });
    $("deniedReturnBtn").addEventListener("click", () => setAuthState("signed_out"));
    $("deniedSwitchOwnerBtn").addEventListener("click", () => {
        setAuthState("owner", DEMO_ACCOUNTS.owner.email);
        showToast("Signed in as Authorized Demo Owner");
    });
    $("logoutDemoBtn").addEventListener("click", () => {
        setAuthState("signed_out");
        showToast("Signed out of demo session");
    });

    window.addEventListener("keydown", (e) => {
        if (authState !== "owner") return;
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
            e.preventDefault();
            $("cmdModal").classList.contains("active") ? closeCmd() : openCmd();
        } else if (e.key === "Escape") {
            closeCmd();
            closeAppModal();
        }
    });

    // Always start unauthenticated with workspace DOM unmounted
    setAuthState("signed_out");
})();
