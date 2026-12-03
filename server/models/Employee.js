import mongoose from "mongoose";
import { DEPARTMENTS } from "../constant/depatment.js";

const employeeSchema = new mongoose.Schema({
    userId: {type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true},
    firstName: {type: String, required: true},
    lastName: {type: String, required: true},
    email: {type: String, required: true},
    phone: {type: String, required: true},
    position: {type: String, default: ""},
    basicSalary: {type: Number, default: 0},
    allowances: {type: Number, default: 0},
    deductions: {type: Number, default: 0},
    employmentStatus: {type: String, enum: ["ACTIVE", "INACTIVE", "ON_LEAVE"], default: "ACTIVE"},
    joinDate: {type: Date, required: true},
    isDeleted: {type: Boolean, default: false},
    bio: {type: String, default: ""},
    department: {type: String, enum: DEPARTMENTS}

},{timestamps: true})

const Employee = mongoose.models.Employee || mongoose.model("Employee", employeeSchema)

export default Employee;
