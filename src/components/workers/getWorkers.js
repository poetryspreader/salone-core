import { Worker } from "../../models/Worker.js";

// GET /workers            → активные сотрудники
// GET /workers?archived=1 → только архив
// у старых записей поля active нет, поэтому сравниваем с false, а не с true

export async function getWorkers(req, res) {
    try {
        const archived = req.query.archived === "1" || req.query.archived === "true";
        const filter = archived ? { active: false } : { active: { $ne: false } };

        const workers = await Worker.find(filter).sort({ name: 1 });

        res.status(200).json(workers);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to get workers"
        });
    }
}
