import { Inngest } from "inngest";
import Attendance from "../models/Attendence.js";
import Employee from "../models/Employee.js";
import LeaveApplication from "../models/LeaveApplication.js";

export const inngest = new Inngest({id: "Full Stack EMS"});

const autoCheckOut = inngest.createFunction(
  {
    id: "auto-check-out",
    triggers: [{event: "employee/check-out"}],
  },
  async ({event, step}) => {
    const {employeeId, attendanceId} = event.data;
    // Wait for 9 hours
    await step.sleepUntil("wait-for-the-9-hours", new Date(new Date
    ().getTime() + 9 * 60 * 60 * 1000))
    // get Attendance data
    let attendance = await Attendance.findById(attendanceId)
    if (!attendance?.checkOut) {
        // get Employee data
        const employee = await Employee.findById(employeeId)
        // Send reminder email
        await sendEmail({
            to: employee.email,
            subject: "Reminder: Please check out",
            body:   `<div style="max-width: 600px;">
                        <h2>Hi ${employee.firstName}, </h2>
                        <p style="font-size: 16px; ">You have a check-in in $
                        {employee.department} today:</p>
                        <p style="font-size: 18px; font-weight: bold; color:
                        #007bff; margin: 8px 0;">${attendance?.checkIn?.toLocaleTimeString()}</p>
                        <p style="font-size: 16px;">Please make sure to
                        check-out in one hour.</p>
                        <p style="font-size: 16px;">If you have any questions,
                        please contact your admin.</p>
                        <br />
                        <p style="font-size: 16px; ">Best Regards,</p>
                        <p style="font-size: 16px; ">EMS</p>
                    </div>`
        })

        // After 10 hours, mark attendance as checked out with status "LATE" 
            await step.sleepUntil("wait-for-the-1-hour", new Date(new Date().getTime() + 1 * 60 * 60 * 1000))
            attendance = await Attendance.findById(attendanceId)
            if(attendance && !attendance.checkOut){
                attendance.checkOut = new Date(attendance.checkIn.getTime() + 4 * 60 * 60 * 1000);
                attendance.workingHours = 4;
                attendance.dayType = "Half Day";
                attendance.status = "LATE";
                await attendance.save();
        }
    }
});


//send email to admin, if admin doesn't take action within 24 hours after employee apply for leave. 
const leaveApplication = inngest.createFunction(
    {
        id: "leave-application",
        triggers: [{event: "leave/pending"}],
    },
    async ({event, step}) => {
        const { leaveApplicationId } = event.data;
    // wait for 24 hours
        await step.sleepUntil("wait-for-the-24-hours", new Date(new Date().getTime() + 24 * 60 * 60 * 1000))
        const leaveApplication = await LeaveApplication.findById(leaveApplicationId)
        
        if (leaveApplication?.status === "PENDING"){
            const employee = await Employee.findById(leaveApplication.employeeId)
        }
        //send email to admin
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

// Cron: Check attendance at 11:30 AM IST (06:00 UTC) and email absent employees
const attendanceReminder = inngest.createFunction(
    {
        id: "attendance-reminder",
        // Inngest cron uses UTC; 06:00 UTC is 11:30 AM in Asia/Kolkata.
        triggers: [{cron: "0 6 * * 1-5"}],
    },
    async ({step}) => step.run("find-absent-employees", async () => {
        const timeZone = "Asia/Kolkata";
        const now = new Date();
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
                .select("_id firstName lastName email")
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
        const absentEmployees = employees.filter(
            (employee) => !checkedInIds.has(employee._id.toString()),
        );

        // Step 6: Send reminder emails
        if(absentEmployees.length > 0){await step.run("send-reminder-emails", async ()=>{
                const emailPromises = absentEmployees.map(async (emp) => {
                    // send email
                    await sendEmail({
                        to: emp.email,
                        subject: "Attendance Reminder - Please Mark Your Attendance",
                        body: `<div style="max-width: 600px; font-family: Arial, sans-serif;">
                                    <h2>Hi ${emp.firstName}, </h2>
                                    <p style="font-size: 16px;">We noticed you haven't marked your attendance yet today.</ p>
                                    <p style="font-size: 16px;">The deadline was <strong>11:30 AM</strong> and your attendance is still missing.</p>
                                    <p style="font-size: 16px; ">Please check in as soon as possible or contact your admin if you're facing any issues.</p>
                                      <br />
                                    <p style="font-size: 14px; color: #666;
                                    ">Department: ${emp.department}</p>
                                    <br />
                                    <p style="font-size: 16px; ">Best Regards,</
                                    p>
                                    <p style="font-size: 16px;
                                    "><strong>QuickEMS</strong></p>
                                </div>`,
                    });
        });
    })
}

        // TODO: Send each absent employee an email using the configured email provider.
        return {
            checkedAt: now.toISOString(),
            employeesChecked: employees.length,
            absentCount: absentEmployees.length,
        };
    }),
);


export const functions = [autoCheckOut, leaveApplication, attendanceReminder];