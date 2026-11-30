import mongoose, { Schema } from "mongoose";
import { DEPARTMENTS } from "../constant/depatment.js";

const employeeSchema = new mongoose.Schema({
    userId: {type : mongoose.Schema.Types.ObjectId, ref : "User", required: true, unique: true},
    firstName: {type:string, required:true},
    LastName: {type:string, required:true},
    email: {type:string, required:true},
    phone: {type:string, required:true},
    position: {type:string, default:0},
    allowance: {type:Number, default:0},
    dedection: {type:Number, default:0},
    employementStatus:{type:string , enum:["ACTIVE", "INACTIVE"],default:"ACTIVE"},
    joiningDate: {type:Date, required:true},
    isDeleted: {type:Boolean, default:false},
    bio: {type: string , default:""},
    departments:{type: string, enum: DEPARTMENTS}

},{timestamps: true})

const Employee = mongoose.model.Employee || mongoose.model("User",employeeSchema)

export default Employee;