import { Worker } from "../../models/Worker.js";

// "Удаление" = перенос в архив (active: false).
// Запись остаётся в базе, чтобы не ломались ссылки из графика и истории.
export async function deleteWorker(req, res) {
    try {
        const { id } = req.params;

        const worker = await Worker.findByIdAndUpdate(
            id,
            { $set: { active: false } },
            { new: true }
        );

        if (!worker) {
            return res.status(404).json({
                message: "Worker not found"
            });
        }

        res.status(200).json({
            message: "Worker archived",
            worker
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to archive worker"
        });
    }
}
