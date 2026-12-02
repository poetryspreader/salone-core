import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config({ path: process.argv[2] + "/.env", quiet: true });
await mongoose.connect(process.env.MONGO_URL, { serverSelectionTimeoutMS: 15000 });
const ws = await mongoose.connection.db.collection("workers").find({}, { projection: { name: 1, surname: 1, role: 1, active: 1, scheduleOrder: 1 } }).toArray();
for (const w of ws.filter(w => /skach|скач/i.test(`${w.name} ${w.surname}`))) console.log("MATCH:", JSON.stringify(w));
console.log("roles:", JSON.stringify(ws.reduce((a, w) => (a[w.role ?? "(none)"] = (a[w.role ?? "(none)"] || 0) + 1, a), {})));
console.log("bartender-ish:", ws.filter(w => /bar/i.test(w.role ?? "")).map(w => `${w.surname} ${w.name} [${w.role}]${w.active === false ? " archived" : ""}`).join("; "));
await mongoose.disconnect();
