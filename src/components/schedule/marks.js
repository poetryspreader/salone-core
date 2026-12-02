import mongoose from "mongoose";
import { ScheduleMark } from "../../models/ScheduleMark.js";
import { ScheduleEntry } from "../../models/ScheduleEntry.js";

// POST /schedule/marks  body: { code, title?, color? }
export async function createMark(req, res) {
    try {
        const { code, title, color } = req.body;

        if (typeof code !== "string" || !code.trim()) {
            return res.status(400).json({ message: "code is required" });
        }

        const mark = await ScheduleMark.create({ code: code.trim(), title, color });

        res.status(201).json(mark);

    } catch (error) {
        if (error?.code === 11000) {
            return res.status(409).json({ message: "Mark with this code already exists" });
        }
        if (error?.name === "ValidationError") {
            return res.status(400).json({ message: error.message });
        }

        console.error(error);
        res.status(500).json({ message: "Failed to create mark" });
    }
}

// DELETE /schedule/marks/:id — нельзя удалить отметку, которая стоит в графике
export async function deleteMark(req, res) {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ message: "Invalid mark id" });
        }

        if (await ScheduleEntry.exists({ mark: id })) {
            return res.status(409).json({ message: "Mark is used in the schedule" });
        }

        const mark = await ScheduleMark.findByIdAndDelete(id);

        if (!mark) {
            return res.status(404).json({ message: "Mark not found" });
        }

        res.status(200).json(mark);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Failed to delete mark" });
    }
}

// PATCH /schedule/marks/:id  body: { code?, title?, color? }
// Ячейки хранят ссылку на отметку, поэтому изменение сразу видно во всём графике.
export async function updateMark(req, res) {
    try {
        const { id } = req.params;
        const { code, title, color } = req.body;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ message: "Invalid mark id" });
        }

        const updates = {};
        if (code !== undefined) {
            if (typeof code !== "string" || !code.trim()) {
                return res.status(400).json({ message: "code can't be empty" });
            }
            updates.code = code.trim();
        }
        if (title !== undefined) updates.title = title;
        if (color !== undefined) updates.color = color;

        const mark = await ScheduleMark.findByIdAndUpdate(
            id,
            { $set: updates },
            { new: true, runValidators: true }
        );

        if (!mark) {
            return res.status(404).json({ message: "Mark not found" });
        }

        res.status(200).json(mark);

    } catch (error) {
        if (error?.code === 11000) {
            return res.status(409).json({ message: "Mark with this code already exists" });
        }
        if (error?.name === "ValidationError") {
            return res.status(400).json({ message: error.message });
        }

        console.error(error);
        res.status(500).json({ message: "Failed to update mark" });
    }
}
