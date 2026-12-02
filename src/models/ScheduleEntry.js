import mongoose from "mongoose";

// SCHEDULE ENTRY — одна ячейка графика: один сотрудник в один день.
// Пустая ячейка = записи нет.
const scheduleEntrySchema = new mongoose.Schema({
    worker: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Worker",
        required: true
    },
    // "YYYY-MM-DD"
    date: {
        type: String,
        required: true,
        match: /^\d{4}-\d{2}-\d{2}$/
    },
    // shift — смена, off — выходной (чёрная ячейка), special — особая отметка (C, SH, DJ…)
    kind: {
        type: String,
        enum: ["shift", "off", "special"],
        required: true
    },
    // часы в 24ч; end — только когда конец известен (бармены)
    start: { type: Number, min: 0, max: 23 },
    end: { type: Number, min: 0, max: 24 },
    // голубая заливка — открывается один
    opensAlone: { type: Boolean, default: false },
    // жёлтая заливка — старший / админ смены
    senior: { type: Boolean, default: false },
    // для kind = special
    mark: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ScheduleMark"
    },
    // поставлено генератором; ручная правка снимает флаг
    generated: { type: Boolean, default: false }
}, { timestamps: true });

// одна запись на сотрудника в день
scheduleEntrySchema.index({ worker: 1, date: 1 }, { unique: true });
// быстрый выбор периода
scheduleEntrySchema.index({ date: 1 });

export const ScheduleEntry = mongoose.model("ScheduleEntry", scheduleEntrySchema);
