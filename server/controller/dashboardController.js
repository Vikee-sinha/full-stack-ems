import Employee from "../models/Employee.js";
import Attendance from "../models/Attendence.js";
import LeaveApplication from "../models/LeaveApplication.js";
import PaySlip from "../models/paySlip.js";

// GET /api/dashboard
export const getDashboard = async (req, res) => {
    try {
        const now = new Date();
        const todayStart = new Date(now);
        todayStart.setHours(0, 0, 0, 0);
        const tomorrowStart = new Date(todayStart);
        tomorrowStart.setDate(tomorrowStart.getDate() + 1);
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);

        if (req.session.role === "ADMIN") {
            const activeEmployees = {isDeleted: false, employmentStatus: "ACTIVE"};
            const [
                totalEmployees,
                departments,
                todayAttendance,
                pendingLeaves,
            ] = await Promise.all([
                Employee.countDocuments(activeEmployees),
                Employee.distinct("department", {
                    ...activeEmployees,
                    department: {$exists: true, $ne: ""},
                }),
                Attendance.countDocuments({
                    date: {$gte: todayStart, $lt: tomorrowStart},
                    checkIn: {$ne: null},
                }),
                LeaveApplication.countDocuments({status: "PENDING"}),
            ]);

            return res.json({
                role: "ADMIN",
                totalEmployees,
                totalDepartments: departments.length,
                todayAttendance,
                pendingLeaves,
            });
        }

        const employee = await Employee.findOne({userId: req.session.userId});
        if (!employee) {
            return res.status(404).json({error: "Employee not found"});
        }
        if (employee.isDeleted) {
            return res.status(403).json({error: "Your account is deactivated"});
        }

        const [currentMonthAttendance, pendingLeaves, latestPayslip] = await Promise.all([
            Attendance.countDocuments({
                employeeId: employee._id,
                date: {$gte: monthStart, $lt: nextMonthStart},
                checkIn: {$ne: null},
            }),
            LeaveApplication.countDocuments({
                employeeId: employee._id,
                status: "PENDING",
            }),
            PaySlip.findOne({employeeId: employee._id})
                .sort({year: -1, month: -1})
                .select("month year netSalary"),
        ]);

        return res.json({
            role: "EMPLOYEE",
            currentMonthAttendance,
            pendingLeaves,
            latestPayslip,
            employee: {
                firstName: employee.firstName,
                lastName: employee.lastName,
                position: employee.position,
                department: employee.department,
            },
        });
    } catch (error) {
        console.error("Get dashboard error", error);
        return res.status(500).json({error: "Failed to fetch dashboard data"});
    }
};