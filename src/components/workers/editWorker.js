
import { Worker } from "../../models/Worker.js";

export async function editWorker(req, res) {
    console.log("EDIT WORKER ROUTE HIT");
    console.log("ID:", req.params.id);
    try {
        const { id } = req.params;
        const { name, surname, role, baseCoefficient, scheduling } = req.body;

        const updates = {};

        if (name !== undefined) updates.name = name;
        if (surname !== undefined) updates.surname = surname;
        if (role !== undefined) updates.role = role;
        if (baseCoefficient !== undefined) updates.baseCoefficient = baseCoefficient;
        // настройки для генератора графика заменяются целиком
        if (scheduling !== undefined) {
            if (scheduling !== null && typeof scheduling !== "object") {
                return res.status(400).json({ message: "scheduling must be an object" });
            }
            updates.scheduling = scheduling;
        }

        const worker = await Worker.findByIdAndUpdate(
            id,
            { $set: updates },
            {
                new: true,
                runValidators: true
            }
        );

        if (!worker) {
            return res.status(404).json({
                message: "Worker not found"
            });
        }

        res.status(200).json(worker);

    } catch (error) {
        if (error?.name === "ValidationError" || error?.name === "CastError") {
            return res.status(400).json({ message: error.message });
        }

        console.error(error);

        res.status(500).json({
            message: "Failed to update worker"
        });
    }
}
