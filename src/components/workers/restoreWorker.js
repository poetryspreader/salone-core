import { Worker } from "../../models/Worker.js";

// Вернуть сотрудника из архива
export async function restoreWorker(req, res) {
    try {
        const { id } = req.params;

        const worker = await Worker.findByIdAndUpdate(
            id,
            { $set: { active: true } },
            { new: true }
        );

        if (!worker) {
            return res.status(404).json({
                message: "Worker not found"
            });
        }

        res.status(200).json(worker);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to restore worker"
        });
    }
}
