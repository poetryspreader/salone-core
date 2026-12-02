import { ScheduleEntry } from "../../models/ScheduleEntry.js";
import { ScheduleDay } from "../../models/ScheduleDay.js";
import { ScheduleMark } from "../../models/ScheduleMark.js";
import { isDateKey } from "../../utils/dateKey.js";

// GET /schedule?from=2026-12-01&to=2026-12-15
// → { entries, days, marks } за период (даты включительно)
export async function getSchedule(req, res) {
    try {
        const { from, to } = req.query;

        if (!isDateKey(from) || !isDateKey(to) || from > to) {
            return res.status(400).json({
                message: "Query params from/to must be dates YYYY-MM-DD, from <= to"
            });
        }

        const range = { date: { $gte: from, $lte: to } };

        const [entries, days, marks] = await Promise.all([
            ScheduleEntry.find(range).sort({ date: 1 }),
            ScheduleDay.find(range).sort({ date: 1 }),
            ScheduleMark.find().sort({ code: 1 })
        ]);

        res.status(200).json({ entries, days, marks });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to get schedule"
        });
    }
}
