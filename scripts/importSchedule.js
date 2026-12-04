// Импорт графика из файла данных в базу.
//
//   node scripts/importSchedule.js scripts/data/schedule-2026-12-01_15.js --dry-run   ← только показать
//   node scripts/importSchedule.js scripts/data/schedule-2026-12-01_15.js             ← записать
//
// Сотрудников ищет по фамилии (без учёта регистра; если в базе имя и фамилия перепутаны — тоже найдёт).
// Клетки из файла перезаписывают клетки в базе на те же даты; пустые клетки в файле ничего не удаляют.
// Импортированные клетки — ручные (generator их не трогает).

import path from "node:path";
import { pathToFileURL } from "node:url";
import mongoose from "mongoose";
import dotenv from "dotenv";
import { Worker } from "../src/models/Worker.js";
import { ScheduleEntry } from "../src/models/ScheduleEntry.js";
import { ScheduleMark } from "../src/models/ScheduleMark.js";
import { ScheduleDay } from "../src/models/ScheduleDay.js";
import { parseScheduleRows } from "./lib/parseScheduleRows.js";

dotenv.config();

// отметки, которые встречаются в файлах данных
const MARKS = {
    T: { code: "🌲", title: "Christmas tree", color: "#c6efce" }
};

const norm = (s) => (s ?? "").trim().toLowerCase();

async function main() {
    const file = process.argv[2];
    const dryRun = process.argv.includes("--dry-run");
    if (!file) {
        console.log("Usage: node scripts/importSchedule.js <data file> [--dry-run]");
        process.exit(1);
    }

    const { period, rows, days = {} } = await import(pathToFileURL(path.resolve(file)).href);
    const cells = parseScheduleRows(period.from, period.to, rows);
    console.log(`File: ${period.from} … ${period.to}, ${rows.length} rows, ${cells.length} cells${dryRun ? "  (DRY RUN — nothing is written)" : ""}`);

    await mongoose.connect(process.env.MONGO_URL);
    const workers = await Worker.find();

    // фамилия из файла → сотрудник в базе
    const found = new Map();
    const missing = [];
    const ambiguous = [];
    for (const [surname, name] of rows) {
        const matches = workers.filter((w) =>
            (norm(w.surname) === norm(surname) && norm(w.name) === norm(name)) ||
            (norm(w.surname) === norm(name) && norm(w.name) === norm(surname))
        );
        const bySurname = matches.length ? matches : workers.filter((w) => norm(w.surname) === norm(surname) || norm(w.name) === norm(surname));

        if (bySurname.length === 1) found.set(surname, bySurname[0]);
        else if (bySurname.length === 0) missing.push(`${surname} ${name}`);
        else ambiguous.push(`${surname} ${name} (${bySurname.length} in the database)`);
    }

    // отметки
    const markIds = {};
    for (const [token, mark] of Object.entries(MARKS)) {
        if (!cells.some((c) => c.cell.mark === token)) continue;
        let doc = await ScheduleMark.findOne({ code: mark.code });
        if (!doc && !dryRun) doc = await ScheduleMark.create(mark);
        markIds[token] = doc?._id ?? `(new mark ${mark.code})`;
        console.log(`Mark ${mark.code}: ${doc ? "exists" : "will be created"}`);
    }

    const ops = [];
    for (const { surname, date, cell } of cells) {
        const worker = found.get(surname);
        if (!worker) continue;

        const set = {
            worker: worker._id,
            date,
            kind: cell.kind,
            opensAlone: !!cell.opensAlone,
            senior: !!cell.senior,
            generated: false
        };
        const unset = {};
        if (cell.start !== undefined) set.start = cell.start; else unset.start = "";
        if (cell.end !== undefined) set.end = cell.end; else unset.end = "";
        if (cell.mark) set.mark = markIds[cell.mark]; else unset.mark = "";

        ops.push({
            updateOne: {
                filter: { worker: worker._id, date },
                update: { $set: set, $unset: unset },
                upsert: true
            }
        });
    }

    console.log(`\nMatched ${found.size} of ${rows.length} rows → ${ops.length} cells to write.`);
    for (const [surname, w] of found) {
        if (norm(w.surname) !== norm(surname)) console.log(`  note: "${surname}" matched ${w.surname} ${w.name}`);
        if (w.active === false) console.log(`  note: ${w.surname} ${w.name} is archived — cells will still be written`);
    }
    if (missing.length) console.log(`\nNot in the database (skipped): ${missing.join(", ")}`);
    if (ambiguous.length) console.log(`\nSeveral people with this surname (skipped): ${ambiguous.join(", ")}`);

    const dayEntries = Object.entries(days);
    if (dryRun) {
        console.log(`\nDay marks: ${dayEntries.map(([d, v]) => `${d} ${JSON.stringify(v)}`).join(", ") || "none"}`);
        console.log("\nDry run finished. Run without --dry-run to write.");
    } else {
        if (ops.length) {
            const result = await ScheduleEntry.bulkWrite(ops, { ordered: false });
            console.log(`\nWritten: ${result.upsertedCount} new, ${result.modifiedCount} updated, ${result.matchedCount - result.modifiedCount} unchanged.`);
        }
        for (const [date, info] of dayEntries) {
            await ScheduleDay.updateOne({ date }, { $set: { date, ...info } }, { upsert: true });
        }
        if (dayEntries.length) console.log(`Day marks written: ${dayEntries.map(([d]) => d).join(", ")}`);
    }

    await mongoose.disconnect();
}

main().catch(async (error) => {
    console.error(error);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
});
