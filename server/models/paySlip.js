import mongoose from "mongoose";

const paySlipSchema = new mongoose.Schema({
    employeeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Employee",
        required: true,
    },
    month: {
        type: Number,
        required: true,
        min: 1,
        max: 12,
        validate: Number.isInteger,
    },
    year: {
        type: Number,
        required: true,
        min: 2000,
        validate: Number.isInteger,
    },
    basicSalary: {
        type: Number,
        required: true,
        min: 0,
    },
    allowances: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
    },
    deductions: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
    },
    netSalary: {
        type: Number,
        required: true,
        min: 0,
    },
}, {timestamps: true});

paySlipSchema.index({employeeId: 1, year: 1, month: 1}, {unique: true});

const PaySlip =
    mongoose.models.PaySlip ||
    mongoose.model("PaySlip", paySlipSchema);

export default PaySlip;