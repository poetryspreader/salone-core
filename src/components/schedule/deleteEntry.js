import mongoose from "mongoose";
import { ScheduleEntry } from "../../models/ScheduleEntry.js";
import { isDateKey } from "../../utils/dateKey.js";

// DELETE /schedule/entry?worker=<id>&date=2026-12-05 — очистить ячейку
export async function deleteEntry(req, res) {
    try {
        const { worker, date } = req.query;

        if (!mongoose.isValidObjectId(worker) || !isDateKey(date)) {
            return res.status(400).json({ message: "worker and date (YYYY-MM-DD) are required" });
        }

        await ScheduleEntry.deleteOne({ worker, date });

        // пустая ячейка — это нормальное состояние, поэтому 200 даже если записи не было
        res.status(200).json({ worker, date });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to clear schedule entry"
        });
    }
}
