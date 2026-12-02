import express from "express";
import { upload } from "../middleware/upload.js";

const router = express.Router();

import { getWorkers } from "../components/workers/getWorkers.js";
import { createWorker } from "../components/workers/createWorker.js";
import { editWorker } from "../components/workers/editWorker.js";
import { deleteWorker } from "../components/workers/deleteWorker.js";
import { restoreWorker } from "../components/workers/restoreWorker.js";
import { reorderWorkers } from "../components/workers/reorderWorkers.js";

import { createTips } from "../components/tips/createTips.js";

import { getProducts } from "../components/products/getProducts.js";
import { createProduct } from "../components/products/createProduct.js";
import { deleteProduct } from "../components/products/deleteProduct.js";

import { login } from "../components/auth/login.js";
import { checkAuth } from "../middleware/checkAuth.js";

import { transcribeVoice } from "../components/voice/transcribeVoice.js";

import { getSchedule } from "../components/schedule/getSchedule.js";
import { saveEntry } from "../components/schedule/saveEntry.js";
import { deleteEntry } from "../components/schedule/deleteEntry.js";
import { setOffRange } from "../components/schedule/setOffRange.js";
import { saveDay } from "../components/schedule/saveDay.js";
import { createMark, updateMark, deleteMark } from "../components/schedule/marks.js";
import { getNorms, saveNorm, resetNorm } from "../components/schedule/norms.js";
import { getRules, saveRules } from "../components/schedule/rules.js";
import { generate, clearGenerated } from "../components/schedule/generate.js";

import { ROLES } from "../constants/roles.js";

// LOGIN
router.post("/login", login);

// WORKERS
router.get("/workers", checkAuth, getWorkers);
router.post("/workers", checkAuth, createWorker);

router.patch("/workers/:id", checkAuth, (req, res, next) => {
    console.log("ROUTE MATCHED");
    next();
}, editWorker);

router.delete("/workers/:id", checkAuth, deleteWorker);
router.post("/workers/:id/restore", checkAuth, restoreWorker);
router.put("/workers/order", checkAuth, reorderWorkers);

// TIPS
// router.get("/tips", listShifts);
router.post("/tips", checkAuth, createTips);

// PRODUCTS
router.post(
    "/products",
    checkAuth,
    upload.single("image"),
    createProduct
);

router.get(
    "/products",
    checkAuth,
    getProducts
);

router.delete(
    "/products/:id",
    checkAuth,
    deleteProduct
);

// audio recognizer
router.post(
    "/transcribe",
    upload.single("audio"),
    transcribeVoice
);

// SCHEDULE
router.get("/schedule", checkAuth, getSchedule);
router.put("/schedule/entry", checkAuth, saveEntry);
router.delete("/schedule/entry", checkAuth, deleteEntry);
router.post("/schedule/off-range", checkAuth, setOffRange);
router.put("/schedule/day", checkAuth, saveDay);
router.post("/schedule/marks", checkAuth, createMark);
router.patch("/schedule/marks/:id", checkAuth, updateMark);
router.delete("/schedule/marks/:id", checkAuth, deleteMark);

// SCHEDULE GENERATOR SETTINGS
router.get("/schedule/norms", checkAuth, getNorms);
router.put("/schedule/norms/:dayType", checkAuth, saveNorm);
router.delete("/schedule/norms/:dayType", checkAuth, resetNorm);
router.get("/schedule/rules", checkAuth, getRules);
router.put("/schedule/rules", checkAuth, saveRules);
router.post("/schedule/generate", checkAuth, generate);
router.post("/schedule/clear-generated", checkAuth, clearGenerated);

router.get("/roles", checkAuth, (req, res) => {
    res.json(ROLES);
});

export default router;