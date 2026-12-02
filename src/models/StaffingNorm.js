import mongoose from "mongoose";
import { DAY_TYPES, SLOT_GROUPS } from "../constants/scheduleDefaults.js";

// STAFFING NORM — сколько людей нужно в день такого типа.
// Одна запись на тип дня; пока записи нет, действует значение по умолчанию.
const slotSchema = new mongoose.Schema({
    group: { type: String, enum: SLOT_GROUPS, required: true },
    start: { type: Number, min: 0, max: 23, required: true },
    count: { type: Number, min: 1, max: 20, default: 1 }
}, { _id: false });

const staffingNormSchema = new mongoose.Schema({
    dayType: {
        type: String,
        enum: DAY_TYPES,
        required: true,
        unique: true
    },
    slots: [slotSchema],
    // сколько должно остаться вечером (фул + пришедшие к 18)
    evening: {
        manager: { type: Number, min: 0, max: 10, default: 1 },
        waiter: { type: Number, min: 0, max: 30, default: 0 }
    }
});

export const StaffingNorm = mongoose.model("StaffingNorm", staffingNormSchema);
