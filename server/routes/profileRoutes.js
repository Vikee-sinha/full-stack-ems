import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { getprofile, updateProfile } from "../controller/profileController.js";

const profileRouter = Router();

profileRouter.get("/", protect, getprofile)
profileRouter.put("/",protect,updateProfile)

export default profileRouter;
