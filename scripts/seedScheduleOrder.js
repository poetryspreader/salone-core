// Одноразовый скрипт: расставить сотрудников в графике в том порядке,
// как в старых таблицах. Запуск из папки salone-core:  node scripts/seedScheduleOrder.js
// Ищет по фамилии (без учёта регистра). Кого не нашёл — пишет в консоль, ничего не ломает.
// Дальше порядок меняется стрелками в графике (режим Edit).

import mongoose from "mongoose";
import dotenv from "dotenv";
import { Worker } from "../src/models/Worker.js";

dotenv.config();

// внутри каждого блока — сверху вниз
const ORDER = [
    // менеджеры
    "Kazenova", "Kazenov", "Kavalerov",
    // sommelier
    "Kapralov",
    // waiters
    "Avaliani", "Iatsina", "Vakhitova", "Nikonova", "Lastowska", "Bartle",
    "Stavropoulou", "Kechagias", "Lifshic", "Gurduz", "Stoianov", "Baisultanova",
    // runners
    "Starikov", "Moskalenko", "Gruvman", "Lynnyk", "Polymatidis", "Skutane", "Valiullina",
    // shibui
    "Hakimi", "Joya",
    // hostess
    "Tkacheva", "Saprukina", "Sharipova", "Otverchenko",
    // bartenders
    "Skachkov", "Fedko", "Shevchuk", "Loburtsev", "Yaroshenko", "Naumov", "Visik", "Motuzka"
];

async function main() {
    await mongoose.connect(process.env.MONGO_URL);
    const workers = await Worker.find();

    const missing = [];
    for (const [index, surname] of ORDER.entries()) {
        const matches = workers.filter((w) =>
            w.surname?.trim().toLowerCase() === surname.toLowerCase() ||
            w.name?.trim().toLowerCase() === surname.toLowerCase()
        );

        if (matches.length === 0) {
            missing.push(surname);
            continue;
        }

        for (const w of matches) {
            await Worker.updateOne({ _id: w._id }, { $set: { scheduleOrder: (index + 1) * 10 } });
            console.log(`${String((index + 1) * 10).padStart(4)}  ${w.surname} ${w.name}  (${w.role})`);
        }
    }

    const ordered = new Set(ORDER.map((s) => s.toLowerCase()));
    const notInList = workers.filter((w) =>
        !ordered.has(w.surname?.trim().toLowerCase()) && !ordered.has(w.name?.trim().toLowerCase())
    );

    if (missing.length) console.log("\nNot found in the database:", missing.join(", "));
    if (notInList.length) {
        console.log("\nNot in the list (will be sorted by surname at the end of their block):");
        notInList.forEach((w) => console.log(`  ${w.surname} ${w.name} (${w.role})`));
    }

    await mongoose.disconnect();
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
