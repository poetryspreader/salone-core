import { ScheduleDay } from "../../models/ScheduleDay.js";
import { isDateKey } from "../../utils/dateKey.js";

// PUT /schedule/day
// body: { date, gmAdmin?, closed?, label?, holiday?, businessBreakfast? }
// Если отметок не осталось — запись дня удаляется.
export async function saveDay(req, res) {
    try {
        const { date, gmAdmin, closed, label, holiday, businessBreakfast } = req.body;

        if (!isDateKey(date)) {
            return res.status(400).json({ message: "date (YYYY-MM-DD) is required" });
        }

        const day = {
            date,
            gmAdmin: Boolean(gmAdmin),
            closed: Boolean(closed),
            label: typeof label === "string" ? label.trim() : "",
            holiday: Boolean(holiday),
            businessBreakfast: Boolean(businessBreakfast)
        };

        if (!day.gmAdmin && !day.closed && !day.label && !day.holiday && !day.businessBreakfast) {
            await ScheduleDay.deleteOne({ date });
            return res.status(200).json({ date, removed: true });
        }

        const saved = await ScheduleDay.findOneAndUpdate(
            { date },
            { $set: day },
            { upsert: true, new: true, runValidators: true }
        );

        res.status(200).json(saved);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to save schedule day"
        });
    }
}
