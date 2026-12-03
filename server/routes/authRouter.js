import {Router} from "express"
import {changePassword, login, requestPasswordReset, resetPassword, session} from "../controller/authController.js"
import { protect } from "../middleware/auth.js";

const authRouter = Router();

authRouter.post("/login",login)
authRouter.post("/forgot-password", requestPasswordReset)
authRouter.post("/reset-password", resetPassword)
authRouter.get("/session",protect,session)
authRouter.post("/change-password",protect,changePassword)

export default authRouter;
