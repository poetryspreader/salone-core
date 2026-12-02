import mongoose from "mongoose";

// SCHEDULE RULES — общие правила ресторана для генератора. Одна запись (key: "main").
const scheduleRulesSchema = new mongoose.Schema({
    key: { type: String, default: "main", unique: true },
    maxInRow: { type: Number, min: 1, max: 7 },
    daysOffAfterSeries: { type: Number, min: 0, max: 7 },
    noMorningAfterClosing: { type: Boolean },
    openerRestPrevDay: { type: Boolean },
    morningEndsAt: { type: Number, min: 0, max: 24 },
    managerAfterWaiterOpener: { type: Number, min: 0, max: 23 },
    managerAfterSeniorOpener: { type: Number, min: 0, max: 23 },
    fridaySaturdayClosers: [{ type: mongoose.Schema.Types.ObjectId, ref: "Worker" }],
    fridaySaturdayCloserStart: { type: Number, min: 0, max: 23 }
});

export const ScheduleRules = mongoose.model("ScheduleRules", scheduleRulesSchema);
