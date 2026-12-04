import { ScheduleRules } from "../../models/ScheduleRules.js";
import { DEFAULT_RULES } from "../../constants/scheduleDefaults.js";

const FIELDS = Object.keys(DEFAULT_RULES);

// сохранённые значения поверх значений по умолчанию
export function withDefaults(doc) {
    const rules = { ...DEFAULT_RULES };
    if (!doc) return rules;

    for (const field of FIELDS) {
        const value = doc[field];
        if (value !== undefined && value !== null) rules[field] = value;
    }
    return rules;
}

// GET /schedule/rules
export async function getRules(req, res) {
    try {
        const doc = await ScheduleRules.findOne({ key: "main" });
        res.status(200).json(withDefaults(doc));

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Failed to get schedule rules" });
    }
}

// PUT /schedule/rules  body: любые поля из DEFAULT_RULES
export async function saveRules(req, res) {
    try {
        const updates = {};
        for (const field of FIELDS) {
            if (req.body[field] !== undefined) updates[field] = req.body[field];
        }

        const doc = await ScheduleRules.findOneAndUpdate(
            { key: "main" },
            {
                $set: { key: "main", ...updates },
                // убранные из настроек поля — чистим из базы при сохранении
                $unset: {
                    morningEndsAt: "",
                    adminFrom: "",
                    managerAfterWaiterOpener: "",
                    managerAfterSeniorOpener: ""
                }
            },
            { upsert: true, new: true, runValidators: true }
        );

        res.status(200).json(withDefaults(doc));

    } catch (error) {
        if (error?.name === "ValidationError" || error?.name === "CastError") {
            return res.status(400).json({ message: error.message });
        }
        console.error(error);
        res.status(500).json({ message: "Failed to save schedule rules" });
    }
}

export async function loadRules() {
    return withDefaults(await ScheduleRules.findOne({ key: "main" }));
}
