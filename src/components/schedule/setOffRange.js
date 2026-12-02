import mongoose from "mongoose";
import { ScheduleEntry } from "../../models/ScheduleEntry.js";
import { Worker } from "../../models/Worker.js";
import { isDateKey, eachDay } from "../../utils/dateKey.js";

const MAX_DAYS = 62;

// POST /schedule/off-range
// body: { worker, from, to } — выходные подряд (отпуск, больничный…).
// Существующие смены в этих днях заменяются на выходной.
export async function setOffRange(req, res) {
    try {
        const { worker, from, to } = req.body;

        if (!mongoose.isValidObjectId(worker) || !isDateKey(from) || !isDateKey(to) || from > to) {
            return res.status(400).json({ message: "worker, from, to (YYYY-MM-DD, from <= to) are required" });
        }

        const days = eachDay(from, to);

        if (days.length > MAX_DAYS) {
            return res.status(400).json({ message: `Range is too long (max ${MAX_DAYS} days)` });
        }

        if (!(await Worker.exists({ _id: worker }))) {
            return res.status(404).json({ message: "Worker not found" });
        }

        await ScheduleEntry.bulkWrite(days.map((date) => ({
            updateOne: {
                filter: { worker, date },
                update: {
                    $set: { worker, date, kind: "off", opensAlone: false, senior: false, generated: false },
                    $unset: { start: "", end: "", mark: "" }
                },
                upsert: true
            }
        })));

        const entries = await ScheduleEntry.find({ worker, date: { $gte: from, $lte: to } }).sort({ date: 1 });

        res.status(200).json(entries);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to set days off"
        });
    }
}
