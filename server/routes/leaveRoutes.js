import { Router } from "express";
import { applyLeave, getLeaves, updateLeaveStatus } from "../controller/leaveController.js";
import { protect, protectAdmin } from "../middleware/auth.js";

const leaveRouter = Router();

leaveRouter.get("/", protect, getLeaves);
leaveRouter.post("/", protect, applyLeave);
leaveRouter.patch("/:id", protect, protectAdmin, updateLeaveStatus);

export default leaveRouter;