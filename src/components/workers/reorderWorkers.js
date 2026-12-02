import mongoose from "mongoose";
import { Worker } from "../../models/Worker.js";

// PUT /workers/order  body: { ids: [id, id, …] }
// Порядок сотрудников внутри блока графика: первый в списке — сверху.
export async function reorderWorkers(req, res) {
    try {
        const { ids } = req.body;

        if (!Array.isArray(ids) || ids.length === 0 || ids.length > 200 || !ids.every((id) => mongoose.isValidObjectId(id))) {
            return res.status(400).json({ message: "ids must be a list of worker ids" });
        }

        await Worker.bulkWrite(ids.map((id, index) => ({
            updateOne: {
                filter: { _id: id },
                update: { $set: { scheduleOrder: (index + 1) * 10 } }
            }
        })));

        res.status(200).json({ ids });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Failed to reorder workers" });
    }
}
