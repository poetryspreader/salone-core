import mongoose from "mongoose";
import { ROLES } from "../constants/roles.js";

// Настройки для генератора графика. Не заполнено = без ограничений:
// менеджер — по роли manager, может открываться, ритм 4-2.
const hours = {
    type: [Number],
    default: undefined,
    validate: {
        validator: (list) => list.every((h) => Number.isInteger(h) && h >= 0 && h <= 23),
        message: "Hours must be whole numbers 0–23"
    }
};

const schedulingSchema = new mongoose.Schema({
    // true — генератор этого человека не ставит (только вручную), например ген. менеджер
    manualOnly: { type: Boolean },
    isManager: { type: Boolean },
    canOpen: { type: Boolean },          // может быть голубым
    canBeSenior: { type: Boolean },      // может быть жёлтым
    maxInRow: { type: Number, min: 1, max: 7 },
    rhythm: { type: String, enum: ["3-2", "4-2", "5-2"] },
    prefer: { type: String, enum: ["any", "morning", "evening"] },
    // жёстко: в этот день недели — только эти часы прихода (24ч)
    allowedByWeekday: {
        mon: hours,
        tue: hours,
        wed: hours,
        thu: hours,
        fri: hours,
        sat: hours,
        sun: hours
    }
}, { _id: false });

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
    },
    scheduling: {
        type: schedulingSchema,
        default: undefined
    },
    // позиция внутри своего блока в графике (меньше — выше); без неё — по фамилии
    scheduleOrder: {
        type: Number
    }
});
export const Worker = mongoose.model("Worker", workerSchema);