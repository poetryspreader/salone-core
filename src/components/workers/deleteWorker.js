
import { Worker } from "../../models/Worker.js";

export async function deleteWorker(req, res) {
    try {
        const { id } = req.params;

        const worker = await Worker.findByIdAndDelete(id);

        if (!worker) {
            return res.status(404).json({
                message: "Worker not found"
            });
        }

        res.status(200).json({
            message: "Worker successfully deleted",
            worker
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to delete worker"
        });
    }
}
