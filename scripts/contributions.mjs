// Refreshes src/contributions.json from the public GitHub contribution calendar.
// Runs before every build (npm "prebuild"). If GitHub can't be reached, the existing file is kept.
import { writeFile } from "node:fs/promises";

const USER = "kadekedwin";
const OUT = new URL("../src/contributions.json", import.meta.url);

try {
    const res = await fetch(`https://github.com/users/${USER}/contributions`, {
        headers: { "User-Agent": "portfolio-build" },
        signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();

    const tips = new Map(
        [...html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]+)</g)].map((m) => [m[1], m[2]]),
    );
    const days = [...html.matchAll(/data-date="([\d-]+)"[^>]*?id="([^"]+)"[^>]*?data-level="(\d)"/g)]
        .map((m) => ({
            date: m[1],
            level: m[3],
            count: Number(/^(\d+) contribution/.exec(tips.get(m[2]) ?? "")?.[1] ?? 0),
        }))
        .sort((a, b) => a.date.localeCompare(b.date));

    if (days.length < 300) throw new Error(`only ${days.length} days parsed`);

    const counts = days.map((d) => d.count);
    const data = {
        start: days[0].date,
        counts,
        levels: days.map((d) => d.level).join(""),
        total: counts.reduce((a, b) => a + b, 0),
        updated: new Date().toISOString().slice(0, 10),
    };
    await writeFile(OUT, JSON.stringify(data));
    console.log(`contributions: ${data.total} over ${days.length} days`);
} catch (err) {
    console.warn(`contributions: kept the existing snapshot (${err.message})`);
}
