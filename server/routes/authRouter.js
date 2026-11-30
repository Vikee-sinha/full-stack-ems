import {Router} from "express"
import {changepassword, login, session} from "../controller/authController.js"
import { protect } from "../middleware/auth.js";

const authRouter = Router();

authRoutes.post("/login",login)
authRoutes.get("/session",protect,session)
authRoutes.post("/change-password",protect,changepassword)

export default authRouter;