import { ScheduleEntry } from "../../models/ScheduleEntry.js";
import { ScheduleDay } from "../../models/ScheduleDay.js";
import { Worker } from "../../models/Worker.js";
import { isDateKey, eachDay } from "../../utils/dateKey.js";
import { generateSchedule } from "../../services/scheduleGenerator.js";
import { loadNorms } from "./norms.js";
import { loadRules } from "./rules.js";

const MAX_DAYS = 31;
// чтобы правила "дни подряд" и "закрывался → не утро" работали на стыке периодов
const LOOK_AROUND_DAYS = 7;

function addDays(date, n) {
    const d = new Date(`${date}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
}

function checkRange(from, to) {
    if (!isDateKey(from) || !isDateKey(to) || from > to) return "from/to must be dates YYYY-MM-DD, from <= to";
    if (eachDay(from, to).length > MAX_DAYS) return `Range is too long (max ${MAX_DAYS} days)`;
    return null;
}

// POST /schedule/generate  body: { from, to }
// Заполняет пустые клетки зала. Ручные клетки, выходные и отметки не трогает.
export async function generate(req, res) {
    try {
        const { from, to } = req.body;
        const rangeError = checkRange(from, to);
        if (rangeError) return res.status(400).json({ message: rangeError });

        const [workers, entries, days, norms, rules] = await Promise.all([
            Worker.find().lean(),
            ScheduleEntry.find({
                date: { $gte: addDays(from, -LOOK_AROUND_DAYS), $lte: addDays(to, LOOK_AROUND_DAYS) }
            }).lean(),
            ScheduleDay.find({ date: { $gte: from, $lte: to } }).lean(),
            loadNorms(),
            loadRules()
        ]);

        const dayInfo = Object.fromEntries(days.map((d) => [d.date, d]));

        const result = generateSchedule({
            from,
            to,
            workers: workers.map((w) => ({ ...w, _id: String(w._id) })),
            entries: entries.map((e) => ({ ...e, worker: String(e.worker) })),
            dayInfo,
            norms,
            rules: { ...rules, fridaySaturdayClosers: (rules.fridaySaturdayClosers ?? []).map(String) }
        });

        // ordered: false — если админ успел поставить клетку руками, эта запись просто пропустится
        let createdCount = 0;
        if (result.created.length) {
            try {
                const inserted = await ScheduleEntry.insertMany(result.created, { ordered: false });
                createdCount = inserted.length;
            } catch (error) {
                if (error?.code !== 11000 && !error?.writeErrors) throw error;
                createdCount = error.insertedDocs?.length ?? result.created.length - (error.writeErrors?.length ?? 0);
            }
        }

        res.status(200).json({
            created: createdCount,
            report: result.report,
            notes: result.notes
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Failed to generate the schedule" });
    }
}

// POST /schedule/clear-generated  body: { from, to }
// Удаляет только клетки, поставленные генератором и не тронутые руками.
export async function clearGenerated(req, res) {
    try {
        const { from, to } = req.body;
        const rangeError = checkRange(from, to);
        if (rangeError) return res.status(400).json({ message: rangeError });

        const result = await ScheduleEntry.deleteMany({
            date: { $gte: from, $lte: to },
            generated: true
        });

        res.status(200).json({ removed: result.deletedCount });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Failed to clear generated cells" });
    }
}
