import { Worker } from "../../models/Worker.js";

export async function createWorker(req, res) {
    try {
        const { name, surname, role, baseCoefficient } = req.body;

        const worker = await Worker.create({
            name,
            surname,
            role,
            baseCoefficient
        });

        res.status(201).json(worker);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to create worker"
        });
    }
}