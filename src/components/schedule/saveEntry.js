import mongoose from "mongoose";
import { ScheduleEntry } from "../../models/ScheduleEntry.js";
import { ScheduleMark } from "../../models/ScheduleMark.js";
import { Worker } from "../../models/Worker.js";
import { isDateKey } from "../../utils/dateKey.js";

const isHour = (v) => Number.isInteger(v) && v >= 0 && v <= 24;

// PUT /schedule/entry
// body: { worker, date, kind, start?, end?, opensAlone?, senior?, mark? }
// Ячейка (worker + date) создаётся, если её нет, иначе перезаписывается целиком.
export async function saveEntry(req, res) {
    try {
        const { worker, date, kind, start, end, opensAlone, senior, mark } = req.body;

        if (!mongoose.isValidObjectId(worker) || !isDateKey(date)) {
            return res.status(400).json({ message: "worker and date (YYYY-MM-DD) are required" });
        }

        const entry = {
            worker,
            date,
            kind,
            opensAlone: false,
            senior: false,
            generated: false // ручная правка — клетка больше не "сгенерированная"
        };
        const unset = {};

        if (kind === "shift") {
            if (!isHour(start)) {
                return res.status(400).json({ message: "Shift needs start hour 0–23" });
            }
            if (end !== undefined && end !== null && !isHour(end)) {
                return res.status(400).json({ message: "end must be an hour 0–24" });
            }

            entry.start = start;
            entry.opensAlone = Boolean(opensAlone);
            entry.senior = Boolean(senior);

            if (end === undefined || end === null) unset.end = "";
            else entry.end = end;
            unset.mark = "";

        } else if (kind === "special") {
            if (!mongoose.isValidObjectId(mark) || !(await ScheduleMark.exists({ _id: mark }))) {
                return res.status(400).json({ message: "Special entry needs an existing mark" });
            }

            entry.mark = mark;
            // у отметки может быть время, например 12SH
            if (isHour(start)) entry.start = start;
            else unset.start = "";
            unset.end = "";

        } else if (kind === "off") {
            unset.start = "";
            unset.end = "";
            unset.mark = "";

        } else {
            return res.status(400).json({ message: "kind must be shift, off or special" });
        }

        if (!(await Worker.exists({ _id: worker }))) {
            return res.status(404).json({ message: "Worker not found" });
        }

        const update = { $set: entry };
        if (Object.keys(unset).length) update.$unset = unset;

        const saved = await ScheduleEntry.findOneAndUpdate(
            { worker, date },
            update,
            { upsert: true, new: true, runValidators: true }
        );

        res.status(200).json(saved);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to save schedule entry"
        });
    }
}
