

//Clock in/out for employee

import Employee from "../models/Employee.js";
import Attendance from "../models/Attendence.js";
import { queueAutoCheckOut } from "../inngest/index.js";

const ATTENDANCE_TIME_ZONE = "Asia/Kolkata";
const DAY_MS = 24 * 60 * 60 * 1000;

const getAttendanceDayRange = (date = new Date()) => {
    const parts = new Intl.DateTimeFormat("en", {
        timeZone: ATTENDANCE_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(date);
    const part = (type) => Number(parts.find((value) => value.type === type).value);
    // Asia/Kolkata is UTC+05:30. Store each attendance date at local midnight.
    const start = new Date(Date.UTC(part("year"), part("month") - 1, part("day")) - (5.5 * 60 * 60 * 1000));
    return { start, end: new Date(start.getTime() + DAY_MS) };
};

const getDayType = (hours) => {
    if (hours >= 8) return "Full Day";
    if (hours >= 6) return "Three Quarter Day";
    if (hours >= 4) return "Half Day";
    return "Short Day";
};

//POST / api/attendence
export const clockInOut = async(req, res)=>{
    try {
        const requestedAction = req.body?.action;
        if (requestedAction && !["CHECK_IN", "CHECK_OUT"].includes(requestedAction)) {
            return res.status(400).json({error: "Invalid attendance action"});
        }

        const session =req.session;
        const employee = await Employee.findOne({userId:session.userId})
        if(!employee) return res.status(404).json({error:"Employee not found"});
        if(employee.isDeleted)return res.status(403).json({error:"Your account is deactivated. you cannot clock in/out.",});

        const {start: todayStart, end: tomorrowStart} = getAttendanceDayRange();

        const existing = await Attendance.findOne({
            employeeId: employee._id,
            date: {$gte: todayStart, $lt: tomorrowStart},
        })
        const now  = new Date();
        const action = requestedAction || (existing?.checkIn ? "CHECK_OUT" : "CHECK_IN");

        if (action === "CHECK_IN") {
            if (existing?.checkIn) {
                if (existing.checkOut) {
                    return res.json({success: true, type: "CHECK_OUT", data: existing});
                }

                let autoCheckoutScheduled = existing.autoCheckoutEventSent === true;
                if (!autoCheckoutScheduled) {
                    try {
                        await queueAutoCheckOut({
                            employeeId: employee._id.toString(),
                            attendanceId: existing._id.toString(),
                        });
                        existing.autoCheckoutEventSent = true;
                        autoCheckoutScheduled = true;
                    } catch (error) {
                        console.error("Failed to queue auto-checkout:", error);
                    }
                }

                return res.json({
                    success: true,
                    type: "CHECK_IN",
                    data: existing,
                    autoCheckoutScheduled,
                });
            }

            const isLate = now.getTime() >= todayStart.getTime() + 9 * 60 * 60 * 1000;
            const attendance = existing || new Attendance({
                employeeId: employee._id,
                date:todayStart,
                checkIn: now,
                status: isLate ? "LATE" : "PRESENT",
            });
            attendance.checkIn = now;
            attendance.checkOut = null;
            attendance.status = isLate ? "LATE" : "PRESENT";
            attendance.autoCheckoutEventSent = false;
            await attendance.save();

            let autoCheckoutScheduled = false;
            try {
                await queueAutoCheckOut({
                    employeeId: employee._id.toString(),
                    attendanceId: attendance._id.toString(),
                });
                attendance.autoCheckoutEventSent = true;
                autoCheckoutScheduled = true;
            } catch (error) {
                console.error("Failed to queue auto-checkout:", error);
            }

            return res.json({
                success: true,
                type: "CHECK_IN",
                data: attendance,
                autoCheckoutScheduled,
            });
        }

        if (!existing?.checkIn) {
            return res.status(409).json({error: "You must check in before checking out"});
        }
        if (existing.checkOut) {
            return res.json({success: true, type: "CHECK_OUT", data: existing});
        }

        const checkInTime = new Date(existing.checkIn).getTime()
        const diffMs = now.getTime()- checkInTime;
        const diffHours = diffMs/(1000*60*60)
        const workingHours = Math.max(0, Number(diffHours.toFixed(2)));
        const attendance = await Attendance.findOneAndUpdate(
            {_id: existing._id, checkOut: null},
            {
                $set: {
                    checkOut: now,
                    workingHours,
                    dayType: getDayType(workingHours),
                },
            },
            {new: true, runValidators: true},
        );
        if (attendance) {
            return res.json({success: true, type: "CHECK_OUT", data: attendance});
        }

        const latestAttendance = await Attendance.findById(existing._id);
        if (latestAttendance?.checkOut) {
            return res.json({success: true, type: "CHECK_OUT", data: latestAttendance});
        }
        return res.status(409).json({error: "Attendance changed before checkout could be recorded"});

    } catch (error) {
        console.error("Attendance Error", error);
        return res.status(500).json({error:"Operation failed"});
    }
}

//Get attendance for employee
//GET /api/attendance
export const getAttendance = async(req,res)=>{
    try {
        const session = req.session;
        const employee = await Employee.findOne({userId: session.userId});

        if (!employee) {
            return res.status(404).json({error: "Employee not found"});
        }
        if (employee.isDeleted) {
            return res.status(403).json({error: "Your account is deactivated"});
        }
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 30));
        const {start: todayStart, end: tomorrowStart} = getAttendanceDayRange();
        const [history, todayRecord] = await Promise.all([
            Attendance.find({employeeId: employee._id}).sort({date: -1}).limit(limit),
            Attendance.findOne({
                employeeId: employee._id,
                date: {$gte: todayStart, $lt: tomorrowStart},
            }),
        ]);

        return res.json({
            data: history,
            todayRecord,
            employee: {isDeleted: employee.isDeleted}
    });
    } catch (error) {
        console.error("Get attendance error", error);
        return res.status(500).json({error: "Failed to fetch attendance"});
    }
}
