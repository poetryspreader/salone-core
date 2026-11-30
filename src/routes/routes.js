import express from "express";
import { upload } from "../middleware/upload.js";

const router = express.Router();

import { getWorkers } from "../components/workers/getWorkers.js";
import { createWorker } from "../components/workers/createWorker.js";
import { editWorker } from "../components/workers/editWorker.js";
import { deleteWorker } from "../components/workers/deleteWorker.js";
import { restoreWorker } from "../components/workers/restoreWorker.js";

import { createTips } from "../components/tips/createTips.js";

import { getProducts } from "../components/products/getProducts.js";
import { createProduct } from "../components/products/createProduct.js";
import { deleteProduct } from "../components/products/deleteProduct.js";

import { login } from "../components/auth/login.js";
import { checkAuth } from "../middleware/checkAuth.js";

import { transcribeVoice } from "../components/voice/transcribeVoice.js";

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

router.get("/roles", checkAuth, (req, res) => {
    res.json(ROLES);
});

export default router;