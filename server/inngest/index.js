import { Inngest } from "inngest";
import Attendance from "../models/Attendence.js";
import Employee from "../models/Employee.js";
import LeaveApplication from "../models/LeaveApplication.js";
import sendEmail from "../config/nodemailer.js";

export const inngest = new Inngest({id: "Full Stack EMS"});

export const queueAutoCheckOut = async ({employeeId, attendanceId}) => {
  await inngest.send({
    name: "employee/check-in",
    data: {employeeId, attendanceId},
  });
  await Attendance.updateOne(
    {_id: attendanceId},
    {$set: {autoCheckoutEventSent: true}},
  );
};

export const queueLeaveReminder = async (leaveApplicationId) => {
  await inngest.send({
    name: "leave/pending",
    data: {leaveApplicationId: leaveApplicationId.toString()},
  });
  await LeaveApplication.updateOne(
    {_id: leaveApplicationId},
    {$set: {reminderEventSent: true}},
  );
};

const autoCheckOut = inngest.createFunction(
  {
    id: "auto-check-out",
    idempotency: "event.data.attendanceId",
    triggers: [{event: "employee/check-in"}],
  },
  async ({event, step}) => {
    const {employeeId, attendanceId} = event.data;
    const attendance = await Attendance.findById(attendanceId);
    if (!attendance?.checkIn || attendance.checkOut) return;

    const checkInTime = new Date(attendance.checkIn);
    const reminderAt = new Date(checkInTime.getTime() + 9 * 60 * 60 * 1000);
    const autoCheckOutAt = new Date(checkInTime.getTime() + 10 * 60 * 60 * 1000);

    await step.sleepUntil("wait-until-checkout-reminder", reminderAt);

    const attendanceAtReminder = await Attendance.findById(attendanceId);
    if (attendanceAtReminder && !attendanceAtReminder.checkOut) {
      const employee = await Employee.findById(employeeId);
      if (employee?.email) {
        try {
          await step.run("send-checkout-reminder", () => sendEmail({
            to: employee.email,
            subject: "Reminder: Please check out",
            body: `<div style="max-width: 600px;">
              <h2>Hi ${employee.firstName || "there"},</h2>
              <p>You checked in at ${checkInTime.toLocaleTimeString()}.</p>
              <p>Please check out when you finish your workday.</p>
              <p>Best regards,<br />EMS</p>
            </div>`,
          }));
        } catch (error) {
          // A mail provider outage must not stop auto-checkout from running.
          console.error("Checkout reminder email failed:", error);
        }
      }
    }

    await step.sleepUntil("wait-until-auto-checkout", autoCheckOutAt);

    await step.run("save-auto-checkout", async () => {
      const currentAttendance = await Attendance.findById(attendanceId);
      if (!currentAttendance?.checkIn || currentAttendance.checkOut) return;

      const workingHours = Number(((autoCheckOutAt - new Date(currentAttendance.checkIn)) / 3600000).toFixed(2));
      const dayType = workingHours >= 8
        ? "Full Day"
        : workingHours >= 6
          ? "Three Quarter Day"
          : workingHours >= 4
            ? "Half Day"
            : "Short Day";
      await Attendance.findOneAndUpdate(
        {_id: currentAttendance._id, checkOut: null},
        {$set: {checkOut: autoCheckOutAt, workingHours, dayType}},
        {runValidators: true},
      );
    });
  }
);


//send email to admin, if admin doesn't take action within 24 hours after employee apply for leave. 
const leaveApplication = inngest.createFunction(
    {
        id: "leave-application",
        idempotency: "event.data.leaveApplicationId",
        triggers: [{event: "leave/pending"}],
    },
    async ({event, step}) => {
        const { leaveApplicationId } = event.data;
    // wait for 24 hours
        await step.sleepUntil("wait-for-the-24-hours", new Date(new Date().getTime() + 24 * 60 * 60 * 1000))
        const leaveApplication = await LeaveApplication.findById(leaveApplicationId)

        if (leaveApplication?.status !== "PENDING") return;

        const employee = await Employee.findById(leaveApplication.employeeId)
        if (!employee) {
            throw new Error(`Employee not found for pending leave application ${leaveApplicationId}`)
        }

        await sendEmail({
                        to: process.env.ADMIN_EMAIL,
                        subject: "Leave Application Reminder",
                        body: `<div style="max-width: 600px;">
                                    <h2>Hi Admin, </h2>
                                    <p style="font-size: 16px;">You have a leave application in
                                    ${employee.department} today:</p>
                                    <p style="font-size: 18px; font-weight: bold; color:
                                    #007bff; margin: 8px 0;">${leaveApplication?.startDate?.toLocaleDateString()}</p>
                                    <p style="font-size: 16px;">Please make sure to take action
                                    on this leave application.</p>
                                    <br />
                                    <p style="font-size: 16px; ">Best Regards,</p>
                                    <p style="font-size: 16px; ">EMS</p>
                                </div>`,
                    });
    }
);

const dispatchPendingEvents = inngest.createFunction(
    {
        id: "dispatch-pending-outbox-events",
        triggers: [{cron: "*/5 * * * *"}],
    },
    async ({step}) => {
        const pending = await step.run("find-pending-outbox-events", async () => {
            const [attendance, leaveApplications] = await Promise.all([
                Attendance.find({
                    checkIn: {$ne: null},
                    checkOut: null,
                    autoCheckoutEventSent: {$ne: true},
                })
                    .sort({createdAt: 1})
                    .limit(100)
                    .select("_id employeeId")
                    .lean(),
                LeaveApplication.find({
                    status: "PENDING",
                    reminderEventSent: {$ne: true},
                })
                    .sort({createdAt: 1})
                    .limit(100)
                    .select("_id")
                    .lean(),
            ]);

            return {
                attendance: attendance.map((record) => ({
                    attendanceId: record._id.toString(),
                    employeeId: record.employeeId.toString(),
                })),
                leaveApplicationIds: leaveApplications.map((record) => record._id.toString()),
            };
        });

        await Promise.all([
            ...pending.attendance.map(({attendanceId, employeeId}) =>
                step.run(`queue-auto-checkout-${attendanceId}`, () =>
                    queueAutoCheckOut({attendanceId, employeeId}),
                ),
            ),
            ...pending.leaveApplicationIds.map((leaveApplicationId) =>
                step.run(`queue-leave-reminder-${leaveApplicationId}`, () =>
                    queueLeaveReminder(leaveApplicationId),
                ),
            ),
        ]);

        return {
            attendanceEventsQueued: pending.attendance.length,
            leaveEventsQueued: pending.leaveApplicationIds.length,
        };
    },
);

// Cron: Check attendance at 11:30 AM IST (06:00 UTC) and email absent employees
const attendanceReminder = inngest.createFunction(
    {
        id: "attendance-reminder",
        // Inngest cron uses UTC; 06:00 UTC is 11:30 AM in Asia/Kolkata.
        triggers: [{cron: "0 6 * * 1-5"}],
    },
    async ({step}) => {
        const timeZone = "Asia/Kolkata";
        const now = new Date();
        const {employeesChecked, absentEmployees} = await step.run("find-absent-employees", async () => {
            const dateParts = new Intl.DateTimeFormat("en", {
                timeZone,
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
            }).formatToParts(now);
            const part = (type) => dateParts.find((value) => value.type === type).value;
            const today = `${part("year")}-${part("month")}-${part("day")}`;

            const [employees, employeesWithCheckIn] = await Promise.all([
                Employee.find({isDeleted: false, employmentStatus: "ACTIVE"})
                    .select("_id firstName email department")
                    .lean(),
                Attendance.distinct("employeeId", {
                    checkIn: {$ne: null, $lte: now},
                    $expr: {
                        $eq: [
                            {
                                $dateToString: {
                                    format: "%Y-%m-%d",
                                    date: "$checkIn",
                                    timezone: timeZone,
                                },
                            },
                            today,
                        ],
                    },
                }),
            ]);

            const checkedInIds = new Set(employeesWithCheckIn.map((id) => id.toString()));
            return {
                employeesChecked: employees.length,
                absentEmployees: employees
                    .filter((employee) => !checkedInIds.has(employee._id.toString()))
                    .map((employee) => ({
                        employeeId: employee._id.toString(),
                        firstName: employee.firstName,
                        email: employee.email,
                        department: employee.department,
                    })),
            };
        });

        await Promise.all(absentEmployees.map((employee) =>
            step.run(`send-reminder-${employee.employeeId}`, async () => {
                await sendEmail({
                    to: employee.email,
                    subject: "Attendance Reminder - Please Mark Your Attendance",
                    body: `<div style="max-width: 600px; font-family: Arial, sans-serif;">
                        <h2>Hi ${employee.firstName},</h2>
                        <p>We noticed you haven't marked your attendance yet today.</p>
                        <p>The deadline was <strong>11:30 AM</strong> and your attendance is still missing.</p>
                        <p>Please check in as soon as possible or contact your admin if you're facing any issues.</p>
                        <p style="font-size: 14px; color: #666;">Department: ${employee.department}</p>
                        <p>Best Regards,<br /><strong>QuickEMS</strong></p>
                    </div>`,
                });
                return {sent: true};
            }),
        ));

        return {
            checkedAt: now.toISOString(),
            employeesChecked,
            absentCount: absentEmployees.length,
        };
    },
);


export const functions = [autoCheckOut, leaveApplication, dispatchPendingEvents, attendanceReminder];