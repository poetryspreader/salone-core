import mongoose from "mongoose";

// SCHEDULE DAY — отметки на весь день (шапка графика).
const scheduleDaySchema = new mongoose.Schema({
    // "YYYY-MM-DD"
    date: {
        type: String,
        required: true,
        unique: true,
        match: /^\d{4}-\d{2}-\d{2}$/
    },
    // зелёный день: админом работает ген. менеджер
    gmAdmin: { type: Boolean, default: false },
    // ресторан закрыт (например STAFF PARTY)
    closed: { type: Boolean, default: false },
    label: { type: String, trim: true, default: "" },
    // праздник в будний: открытие как в выходной, вечер как в воскресенье
    holiday: { type: Boolean, default: false },
    // бизнес-завтрак: к 8 менеджер + официант + раннер
    businessBreakfast: { type: Boolean, default: false }
});

export const ScheduleDay = mongoose.model("ScheduleDay", scheduleDaySchema);
