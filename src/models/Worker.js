import mongoose from "mongoose";
import { ROLES } from "../constants/roles.js";

// WORKER MODEL
const workerSchema = new mongoose.Schema({
    name: { type: String, required: true },
    surname: { type: String, required: true },
    role: {
        type: String,
        enum: ROLES
    },
    baseCoefficient: {
        type: Number,
        default: 0.5
    },
    // false = в архиве: скрыт из списков, но остаётся в истории графика
    active: {
        type: Boolean,
        default: true
    }
});
export const Worker = mongoose.model("Worker", workerSchema);