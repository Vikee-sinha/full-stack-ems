import { Router } from "express";
import { protect } from "../middleware/auth";
import { getprofile, updateProfile } from "../controller/profileController";

const profileRouter = Router();

profileRouter.get("/", protect,getprofile)
profileRouter.post("/",protect,updateProfile)

export default profileRouter;