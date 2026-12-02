import mongoose from "mongoose";

// SCHEDULE MARK — справочник особых отметок: C (кейтеринг), SH (Shibui), DJ…
const scheduleMarkSchema = new mongoose.Schema({
    code: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    title: {
        type: String,
        trim: true,
        default: ""
    },
    color: {
        type: String,
        default: "#ff0000",
        match: /^#[0-9a-fA-F]{6}$/
    }
});

export const ScheduleMark = mongoose.model("ScheduleMark", scheduleMarkSchema);
