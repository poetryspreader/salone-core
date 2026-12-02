import { StaffingNorm } from "../../models/StaffingNorm.js";
import { DAY_TYPES, DEFAULT_NORMS } from "../../constants/scheduleDefaults.js";

// GET /schedule/norms → нормы всех типов дней.
// Для типов, которые ещё не сохраняли, отдаём значения по умолчанию (isDefault: true).
export async function getNorms(req, res) {
    try {
        const saved = await StaffingNorm.find();
        const byType = new Map(saved.map((n) => [n.dayType, n]));

        const norms = DAY_TYPES.map((dayType) => {
            const norm = byType.get(dayType);
            return norm
                ? { dayType, slots: norm.slots, evening: norm.evening, isDefault: false }
                : { dayType, ...DEFAULT_NORMS[dayType], isDefault: true };
        });

        res.status(200).json(norms);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Failed to get staffing norms" });
    }
}

// PUT /schedule/norms/:dayType  body: { slots, evening }
export async function saveNorm(req, res) {
    try {
        const { dayType } = req.params;
        const { slots, evening } = req.body;

        if (!DAY_TYPES.includes(dayType)) {
            return res.status(400).json({ message: "Unknown day type" });
        }
        if (!Array.isArray(slots)) {
            return res.status(400).json({ message: "slots must be a list" });
        }

        const norm = await StaffingNorm.findOneAndUpdate(
            { dayType },
            { $set: { dayType, slots, evening: evening ?? {} } },
            { upsert: true, new: true, runValidators: true }
        );

        res.status(200).json({ dayType, slots: norm.slots, evening: norm.evening, isDefault: false });

    } catch (error) {
        if (error?.name === "ValidationError" || error?.name === "CastError") {
            return res.status(400).json({ message: error.message });
        }
        console.error(error);
        res.status(500).json({ message: "Failed to save staffing norm" });
    }
}

// DELETE /schedule/norms/:dayType — вернуть значения по умолчанию
export async function resetNorm(req, res) {
    try {
        const { dayType } = req.params;

        if (!DAY_TYPES.includes(dayType)) {
            return res.status(400).json({ message: "Unknown day type" });
        }

        await StaffingNorm.deleteOne({ dayType });

        res.status(200).json({ dayType, ...DEFAULT_NORMS[dayType], isDefault: true });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Failed to reset staffing norm" });
    }
}

// нормы всех типов дней: сохранённые или по умолчанию → { weekday: {slots, evening}, … }
export async function loadNorms() {
    const saved = await StaffingNorm.find();
    const byType = new Map(saved.map((n) => [n.dayType, n.toObject()]));

    return Object.fromEntries(DAY_TYPES.map((dayType) => {
        const norm = byType.get(dayType);
        return [dayType, norm ? { slots: norm.slots, evening: norm.evening } : DEFAULT_NORMS[dayType]];
    }));
}
