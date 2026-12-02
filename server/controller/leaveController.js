import Employee from "../models/Employee.js";
import LeaveApplication from "../models/LeaveApplication.js";
import {inngest} from "../inngest/index.js";

// GET /api/leave
export const getLeaves = async (req, res) => {
    try {
        const session = req.session;
        let leaveApplications;

        if (session.role === "ADMIN") {
            leaveApplications = await LeaveApplication.find()
                .populate("employeeId", "firstName lastName email department")
                .sort({createdAt: -1});
        } else {
            const employee = await Employee.findOne({userId: session.userId});
            if (!employee) {
                return res.status(404).json({error: "Employee not found"});
            }
            if (employee.isDeleted) {
                return res.status(403).json({error: "Your account is deactivated"});
            }

            leaveApplications = await LeaveApplication.find({employeeId: employee._id})
                .sort({createdAt: -1});
        }

        return res.json(leaveApplications);
    } catch (error) {
        console.error("Get leaves error", error);
        return res.status(500).json({error: "Failed to fetch leave applications"});
    }
};

// POST /api/leave
export const applyLeave = async (req, res) => {
    try {
        const session = req.session;
        const employee = await Employee.findOne({userId: session.userId});

        if (!employee) {
            return res.status(404).json({error: "Employee not found"});
        }
        if (employee.isDeleted) {
            return res.status(403).json({error: "Your account is deactivated"});
        }

        const {type, startDate, endDate, reason} = req.body;
        if (!type || !startDate || !endDate || !reason) {
            return res.status(400).json({error: "All leave fields are required"});
        }

        const leaveStart = new Date(startDate);
        const leaveEnd = new Date(endDate);
        if (Number.isNaN(leaveStart.getTime()) || Number.isNaN(leaveEnd.getTime())) {
            return res.status(400).json({error: "Invalid leave dates"});
        }
        if (leaveEnd < leaveStart) {
            return res.status(400).json({error: "End date must be on or after start date"});
        }

        const leaveApplication = await LeaveApplication.create({
            employeeId: employee._id,
            type,
            startDate: leaveStart,
            endDate: leaveEnd,
            reason,
            status: "PENDING",
        });

        await inngest.send({
            name: "leave/pending",
            data: {leaveApplicationId: leaveApplication._id.toString()},
        });

        return res.status(201).json({success: true, data: leaveApplication});
    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({error: error.message});
        }
        console.error("Apply leave error", error);
        return res.status(500).json({error: "Failed to apply for leave"});
    }
};

// PATCH /api/leave/:id
export const updateLeaveStatus = async (req, res) => {
    try {
        if (req.session?.role !== "ADMIN") {
            return res.status(403).json({error: "Admin access required"});
        }

        const {id} = req.params;
        const {status} = req.body;

        if (!["APPROVED", "REJECTED"].includes(status)) {
            return res.status(400).json({error: "Invalid leave status"});
        }

        const leaveApplication = await LeaveApplication.findOneAndUpdate(
            {_id: id, status: "PENDING"},
            {status},
            {new: true, runValidators: true}
        );

        if (!leaveApplication) {
            return res.status(404).json({error: "Pending leave application not found"});
        }

        return res.json({success: true, data: leaveApplication});
    } catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({error: "Invalid leave application ID"});
        }
        console.error("Update leave status error", error);
        return res.status(500).json({error: "Failed to update leave status"});
    }
};
