import mongoose, { Schema } from "mongoose";

const userSchema = new mongoose.Schema({
    email: {type : String, required: true, unique: true},
    password: {type : String, required: true},
    role: {type : String, enum :["ADMIN", "EMPLOYEE"], default:"EMPLOYEE"},
    passwordResetTokenHash: {type: String, default: null},
    passwordResetExpiresAt: {type: Date, default: null},
},{timestamps: true})

const User = mongoose.models.User || mongoose.model("User",userSchema)

export default User;
