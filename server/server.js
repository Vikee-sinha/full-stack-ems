import express from "express";
import cors from "cors";
import multer from "multer";
import "dotenv/config"
import connectDB from "./config/db.js";
import authRouter from "./routes/authRouter.js";
import employeeRouter from "./routes/employeeRoutes.js";
import profileRouter from "./routes/profileRoutes.js";
import attendanceRouter from "./routes/attendanceRoutes.js";
import leaveRouter from "./routes/leaveRoutes.js";
import paySlipsRouter from "./routes/paySlipsRoutes.js";
import dashboardRouter from "./routes/dashboardRouter.js";
import { serve } from "inngest/express";
import { inngest, functions } from "./inngest/index.js"

const app = express()
const PORT = process.env.PORT || 4000;

//Middleware
app.use(cors())
app.use(express.json())
app.use(multer().none())

//Route
app.get("/",(req,res)=> res.send("Server is running"))
app.use("/api/auth", authRouter)
app.use("/api/employee", employeeRouter)
app.use("/api/profile", profileRouter)
app.use("/api/attendance", attendanceRouter)
app.use("/api/leave", leaveRouter)
app.use("/api/payslips",paySlipsRouter )
app.use("/api/dashboard",dashboardRouter)

app.use("/api/inngest", serve({ client: inngest, functions }));

await connectDB()
app.listen(PORT, ()=> console.log(`Server running on port ${PORT}`))