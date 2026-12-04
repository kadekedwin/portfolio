import "./style.css";
import contributions from "./contributions.json";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const cssVar = (name: string) => getComputedStyle(root).getPropertyValue(name).trim();

/* Local time in Bali */
function startClock() {
    const el = $("clock");
    const format = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Makassar" });
    const tick = () => {
        el.textContent = `${format.format(new Date())} WITA`;
    };
    tick();
    setInterval(tick, 15_000);
}

/* Ambient ASCII wave field behind the top of the page */
function startField() {
    const canvas = $<HTMLCanvasElement>("field");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const RAMP = " ·:-=+*#";
    const CW = 11;
    const CH = 16;
    let w = 0, h = 0, cols = 0, rows = 0, dpr = 1;
    const color = cssVar("--field") || "#888";
    const alpha = parseFloat(cssVar("--field-alpha")) || 0.4;
    const font = `400 12px ${cssVar("--mono")}`;
    const pointer = { x: -9999, y: -9999, energy: 0 };

    const resize = () => {
        const r = canvas.getBoundingClientRect();
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = r.width;
        h = r.height;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        cols = Math.ceil(w / CW) + 1;
        rows = Math.ceil(h / CH) + 1;
    };

    const draw = (t: number) => {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.font = font;
        ctx.textBaseline = "top";
        ctx.fillStyle = color;
        const buckets: number[][] = Array.from({ length: RAMP.length }, () => []);
        const s = t * 0.00035;
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                const px = x * CW;
                const py = y * CH;
                let v =
                    Math.sin(x * 0.075 + y * 0.03 + s * 2.1) +
                    Math.sin(x * 0.031 - y * 0.12 - s * 1.4) * 0.9 +
                    Math.sin((x + y * 1.7) * 0.045 + s * 0.8) * 0.7;
                v = (v + 2.6) / 5.2;
                const d = Math.hypot(px - pointer.x, py - pointer.y);
                if (pointer.energy > 0.01 && d < 260) {
                    v += pointer.energy * Math.cos(d * 0.06 - t * 0.008) * Math.exp(-d / 90) * 0.55;
                }
                v = v * v * 1.15;
                const i = Math.max(0, Math.min(RAMP.length - 1, Math.floor(v * RAMP.length)));
                if (i > 0) buckets[i].push(px, py);
            }
        }
        for (let b = 1; b < RAMP.length; b++) {
            ctx.globalAlpha = alpha * (0.35 + (0.65 * b) / (RAMP.length - 1));
            const list = buckets[b];
            for (let i = 0; i < list.length; i += 2) ctx.fillText(RAMP[b], list[i], list[i + 1]);
        }
        ctx.globalAlpha = 1;
    };

    resize();
    window.addEventListener("resize", () => {
        resize();
        if (reduceMotion) draw(4000);
    });

    if (reduceMotion) {
        draw(4000);
        return;
    }

    let last = 0;
    const loop = (t: number) => {
        if (t - last > 33) {
            pointer.energy *= 0.965;
            draw(t);
            last = t;
        }
        requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);

    window.addEventListener(
        "pointermove",
        (e) => {
            const r = canvas.getBoundingClientRect();
            pointer.x = e.clientX - r.left;
            pointer.y = e.clientY - r.top;
            pointer.energy = Math.min(1, pointer.energy + 0.08);
        },
        { passive: true },
    );
    window.addEventListener("pointerdown", () => (pointer.energy = 1.4), { passive: true });
}

/* GitHub contribution calendar, data from src/contributions.json (refreshed on build) */
function renderContributions() {
    const { start, counts, levels, total } = contributions;
    const DAY = 864e5;
    const t0 = Date.parse(`${start}T00:00:00Z`);
    const dayFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
    const longFmt = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
    const monthFmt = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });

    const cal = $("cal");
    const days = $("days");
    const months = $("months");
    const readout = $("readout");
    const totalText = total.toLocaleString("en-US");
    const idleText = window.matchMedia("(hover: none)").matches ? "tap a day" : "hover a day";
    readout.textContent = idleText;

    $("gh-total").textContent = totalText;
    cal.setAttribute(
        "aria-label",
        `GitHub contribution calendar, ${totalText} contributions between ${longFmt.format(t0)} and ${longFmt.format(t0 + (counts.length - 1) * DAY)}`,
    );

    const frag = document.createDocumentFragment();
    counts.forEach((_, i) => {
        const cell = document.createElement("i");
        cell.dataset.i = String(i);
        cell.dataset.l = levels[i];
        frag.appendChild(cell);
    });
    days.appendChild(frag);

    const weeks = Math.ceil(counts.length / 7);
    cal.style.setProperty("--weeks", String(weeks));
    let lastLabel = -9;
    for (let w = 0; w < weeks; w++) {
        const first = new Date(t0 + w * 7 * DAY);
        let label: Date | null = w === 0 && first.getUTCDate() <= 24 ? first : null;
        for (let k = 0; k < 7; k++) {
            const d = new Date(t0 + (w * 7 + k) * DAY);
            if (d.getUTCDate() === 1) label = d;
        }
        if (label && w - lastLabel >= 3 && w <= weeks - 2) {
            const span = document.createElement("span");
            span.textContent = monthFmt.format(label);
            span.style.gridColumn = `${w + 1} / span 3`;
            months.appendChild(span);
            lastLabel = w;
        }
    }

    days.addEventListener("pointerover", (e) => {
        const i = (e.target as HTMLElement).dataset?.i;
        if (i === undefined) return;
        const n = counts[+i];
        readout.innerHTML = `<b>${n === 0 ? "No" : n}</b> contribution${n === 1 ? "" : "s"} on ${dayFmt.format(t0 + +i * DAY)}`;
    });
    days.addEventListener("pointerleave", () => (readout.textContent = idleText));
}

/* Copy email */
function setupCopy() {
    const btn = $<HTMLButtonElement>("copy");
    const addr = $("email");
    const reset = () => setTimeout(() => (btn.textContent = "copy"), 1800);
    const selectFallback = () => {
        const range = document.createRange();
        range.selectNodeContents(addr);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
        btn.textContent = "selected";
        reset();
    };
    btn.addEventListener("click", () => {
        if (!navigator.clipboard?.writeText) return selectFallback();
        navigator.clipboard.writeText(addr.textContent?.trim() ?? "").then(() => {
            btn.textContent = "copied";
            reset();
        }, selectFallback);
    });
}

startClock();
startField();
renderContributions();
setupCopy();
