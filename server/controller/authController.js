import User from "../models/User.js"
import Employee from "../models/Employee.js"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import { createHash, randomBytes } from "node:crypto"
import sendEmail from "../config/nodemailer.js"

//Login for Employee and Admin
//POST api/auth/login

export const login = async(req, res) =>{
    try{
        const {email,password, role_type} = req.body;

        if( !email || !password){
            return res.status(400).json({error: "Email and password are required"});
        }

        const user = await User.findOne({email})
        if(!user){
            return res.status(401).json({error: "Invalid credentials"})
        }

        if(role_type === "admin" && user.role !=="ADMIN" ){
            return res.status(401).json({error:"Not authorized as admin"});
        }

        if(role_type === "employee" && user.role !=="EMPLOYEE" ){
            return res.status(401).json({error:"Not authorized as employee"});
        }

        const isValid = await bcrypt.compare(password, user.password)
        if(!isValid){
            return res.status(401).json({error: "Invalid credemtials"})
        }

        if (user.role === "EMPLOYEE") {
            const activeEmployee = await Employee.exists({
                userId: user._id,
                isDeleted: { $ne: true },
                employmentStatus: { $ne: "INACTIVE" },
            });
            if (!activeEmployee) {
                return res.status(403).json({error: "Employee account is inactive"});
            }
        }

        const payload = {
            userId : user._id.toString(),
            role : user.role,
            email : user.email
        }

        const token = jwt.sign(payload,process.env.JWT_SECRET,{expiresIn:"7d"});
        return res.json({user: payload,token });
    }catch (error){
        console.error("Login error",error);
        return res.status(500).json({error: "Login failed"});
    }
}

export const requestPasswordReset = async (req, res) => {
    try {
        if (!process.env.SMTP_USER || !process.env.SMTP_PASS || !process.env.SENDER_EMAIL) {
            return res.status(503).json({error: "Password reset email service is not configured"});
        }
        const email = String(req.body.email || "").trim().toLowerCase();
        if (!email) return res.status(400).json({error: "Email is required"});

        const user = await User.findOne({email});
        if (user) {
            const token = randomBytes(32).toString("hex");
            user.passwordResetTokenHash = createHash("sha256").update(token).digest("hex");
            user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
            await user.save();

            const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "");
            const resetUrl = new URL("/reset-password", clientUrl);
            resetUrl.searchParams.set("token", token);

            try {
                await sendEmail({
                    to: user.email,
                    subject: "Reset your Employee MS password",
                    body: `<p>We received a request to reset your password.</p><p><a href="${resetUrl.toString()}">Reset your password</a></p><p>This link expires in 30 minutes. If you did not request a reset, you can ignore this email.</p>`,
                });
            } catch (emailError) {
                user.passwordResetTokenHash = null;
                user.passwordResetExpiresAt = null;
                await user.save();
                console.error("Password reset email failed:", emailError);
            }
        }

        // Use the same response whether or not the account exists.
        return res.json({message: "If an account exists for that email, a reset link has been sent."});
    } catch (error) {
        console.error("Password reset request failed:", error);
        return res.status(500).json({error: "Could not process password reset request"});
    }
};

export const resetPassword = async (req, res) => {
    try {
        const {token, newPassword} = req.body;
        if (!token || !newPassword) {
            return res.status(400).json({error: "Reset token and new password are required"});
        }
        if (typeof newPassword !== "string" || newPassword.length < 8) {
            return res.status(400).json({error: "New password must be at least 8 characters"});
        }

        const passwordResetTokenHash = createHash("sha256").update(token).digest("hex");
        const user = await User.findOne({
            passwordResetTokenHash,
            passwordResetExpiresAt: {$gt: new Date()},
        });
        if (!user) return res.status(400).json({error: "Reset link is invalid or expired"});

        user.password = await bcrypt.hash(newPassword, 10);
        user.passwordResetTokenHash = null;
        user.passwordResetExpiresAt = null;
        await user.save();

        return res.json({success: true, message: "Password has been reset"});
    } catch (error) {
        console.error("Password reset failed:", error);
        return res.status(500).json({error: "Could not reset password"});
    }
};

//Get session for employee and admin
//GET /api/auth/session
export const session = (req,res)=>{
    const session = req.session;
    return res.json({user:session})
}

//Change password for employee and admin
//POST /api/auth/change password

export const changePassword =async(req,res)=>{
    try{
        const session = req.session;
        const{currentPassword, newPassword}= req.body;
        if(!currentPassword || !newPassword){
            return res.status(400).json({error:"Both passwords are required"});
        }

        const user = await User.findById(session.userId)
        if(!user)return res.status(404).json({error:"User not found"});

        const isValid = await bcrypt.compare(currentPassword,user.password);
        if(!isValid)return res.status(400).json({error:"Current password is incorrect"});

        if (newPassword.length < 8) {
            return res.status(400).json({error:"New password must be at least 8 characters"});
        }

        const hashed = await bcrypt.hash(newPassword,10)
        await User.findByIdAndUpdate(session.userId,{password:hashed})
        
        return res.json({success: true});
    }catch(error){
        return res.status(500).json({error:"Failed to return the password"});
    }
}
