import mongoose from "mongoose";
import Employee from "../models/Employee.js";
import PaySlip from "../models/paySlip.js";

// GET /api/payslips
export const getPaySlips = async (req, res) => {
    try {
        let paySlips;

        if (req.session.role === "ADMIN") {
            paySlips = await PaySlip.find()
                .populate("employeeId", "firstName lastName email department")
                .sort({year: -1, month: -1, createdAt: -1});
        } else {
            const employee = await Employee.findOne({userId: req.session.userId});
            if (!employee) {
                return res.status(404).json({error: "Employee not found"});
            }
            if (employee.isDeleted) {
                return res.status(403).json({error: "Your account is deactivated"});
            }

            paySlips = await PaySlip.find({employeeId: employee._id})
                .sort({year: -1, month: -1, createdAt: -1});
        }

        return res.json(paySlips);
    } catch (error) {
        console.error("Get payslips error", error);
        return res.status(500).json({error: "Failed to fetch payslips"});
    }
};

// POST /api/payslips
export const createPaySlip = async (req, res) => {
    try {
        if (req.session?.role !== "ADMIN") {
            return res.status(403).json({error: "Admin access required"});
        }

        const {employeeId, month, year, basicSalary, allowances = 0, deductions = 0} = req.body;
        const numericMonth = Number(month);
        const numericYear = Number(year);
        const amounts = [basicSalary, allowances, deductions].map(Number);

        if (!employeeId || month === undefined || year === undefined || basicSalary === undefined) {
            return res.status(400).json({error: "Employee, period, and basic salary are required"});
        }
        if (
            !Number.isInteger(numericMonth) || numericMonth < 1 || numericMonth > 12
            || !Number.isInteger(numericYear) || numericYear < 2000
            || amounts.some((amount) => !Number.isFinite(amount) || amount < 0)
        ) {
            return res.status(400).json({error: "Invalid payslip period or salary amounts"});
        }
        if (!mongoose.Types.ObjectId.isValid(employeeId)) {
            return res.status(400).json({error: "Invalid employee ID"});
        }

        const employee = await Employee.findById(employeeId);
        if (!employee) {
            return res.status(404).json({error: "Employee not found"});
        }
        if (employee.isDeleted) {
            return res.status(403).json({error: "Cannot create a payslip for a deactivated employee"});
        }

        const [salary, allowanceAmount, deductionAmount] = amounts;
        const paySlip = await PaySlip.create({
            employeeId: employee._id,
            month: numericMonth,
            year: numericYear,
            basicSalary: salary,
            allowances: allowanceAmount,
            deductions: deductionAmount,
            netSalary: salary + allowanceAmount - deductionAmount,
        });

        return res.status(201).json({success: true, data: paySlip});
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({error: "A payslip already exists for this employee and period"});
        }
        if (error.name === "ValidationError") {
            return res.status(400).json({error: error.message});
        }
        console.error("Create payslip error", error);
        return res.status(500).json({error: "Failed to create payslip"});
    }
};

// GET /api/payslips/:id
export const getPaySlip = async (req, res) => {
    try {
        const {id} = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({error: "Invalid payslip ID"});
        }

        const paySlip = await PaySlip.findById(id)
            .populate("employeeId", "firstName lastName email department position userId isDeleted");
        if (!paySlip) {
            return res.status(404).json({error: "Payslip not found"});
        }

        if (req.session.role !== "ADMIN") {
            const employee = await Employee.findOne({userId: req.session.userId});
            if (!employee) {
                return res.status(404).json({error: "Employee not found"});
            }
            if (employee.isDeleted) {
                return res.status(403).json({error: "Your account is deactivated"});
            }
            if (paySlip.employeeId._id.toString() !== employee._id.toString()) {
                return res.status(403).json({error: "You cannot access this payslip"});
            }
        }

        return res.json(paySlip);
    } catch (error) {
        console.error("Get payslip error", error);
        return res.status(500).json({error: "Failed to fetch payslip"});
    }
};
