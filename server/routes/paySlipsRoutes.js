import { Router } from "express";
import {
    createPaySlip,
    getPaySlip,
    getPaySlips,
} from "../controller/paySlipController.js";
import { protect, protectAdmin } from "../middleware/auth.js";

const paySlipsRouter = Router();

paySlipsRouter.get("/", protect, getPaySlips);
paySlipsRouter.get("/:id", protect, getPaySlip);
paySlipsRouter.post("/", protect, protectAdmin, createPaySlip);

export default paySlipsRouter;