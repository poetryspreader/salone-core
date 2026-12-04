// Разбор строк графика в формате "как в таблице":
// "-" пусто, "x" выходной, "T" ёлочка, "6" / "13" / "8/18" — время,
// суффикс y — жёлтая (старший), c — голубая (открывается один).

const TOKEN = /^(-|x|T|(\d+)(?:\/(\d+))?([yc]?))$/;

// короткая запись → 24ч: 1–7 → +12, 8 и больше — как есть; у барменов и пар — уже 24ч
function toHour24(value, is24h) {
    if (is24h) return value;
    return value >= 1 && value <= 7 ? value + 12 : value;
}

function addDays(date, n) {
    const d = new Date(`${date}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
}

// rows: [[surname, name, is24h, "токены через пробел"], …]
// → [{ surname, name, date, cell: { kind, start?, end?, opensAlone, senior, mark? } }]
export function parseScheduleRows(from, to, rows) {
    const length = Math.round((new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`)) / 86400000) + 1;
    const cells = [];

    for (const [surname, name, is24h, line] of rows) {
        const tokens = line.trim().split(/\s+/);
        if (tokens.length !== length) {
            throw new Error(`${surname}: ${tokens.length} cells, expected ${length}`);
        }

        tokens.forEach((token, index) => {
            const match = token.match(TOKEN);
            if (!match) throw new Error(`${surname}: bad cell "${token}"`);
            if (token === "-") return;

            const date = addDays(from, index);
            let cell;

            if (token === "x") {
                cell = { kind: "off" };
            } else if (token === "T") {
                cell = { kind: "special", mark: "T" };
            } else {
                const [, , start, end, flag] = match;
                const isPair = end !== undefined;
                cell = {
                    kind: "shift",
                    start: toHour24(Number(start), is24h || isPair),
                    ...(isPair ? { end: Number(end) } : {}),
                    opensAlone: flag === "c",
                    senior: flag === "y"
                };
            }

            cells.push({ surname, name, date, cell });
        });
    }

    return cells;
}
