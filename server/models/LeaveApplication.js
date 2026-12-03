import mongoose from "mongoose";

const leaveApplicationSchema = new mongoose.Schema({
    employeeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Employee",
        required: true,
    },
    requestId: {
        type: String,
        trim: true,
        maxlength: 128,
        select: false,
    },
    type: {
        type: String,
        enum: ["SICK", "CASUAL", "ANNUAL"],
        required: true,
    },
    startDate: {
        type: Date,
        required: true,
    },
    endDate: {
        type: Date,
        required: true,
        validate: {
            validator: function (endDate) {
                return !this.startDate || endDate >= this.startDate;
            },
            message: "End date must be on or after start date",
        },
    },
    reason: {
        type: String,
        required: true,
        trim: true,
        minlength: 5,
        maxlength: 500,
    },
    status: {
        type: String,
        enum: ["PENDING", "APPROVED", "REJECTED"],
        default: "PENDING",
    },
    reminderEventSent: {
        type: Boolean,
        default: false,
    },
}, { timestamps: true });

leaveApplicationSchema.index({ employeeId: 1, createdAt: -1 });
leaveApplicationSchema.index(
    { employeeId: 1, requestId: 1 },
    { unique: true, partialFilterExpression: { requestId: { $type: "string" } } },
);

const LeaveApplication =
    mongoose.models.LeaveApplication ||
    mongoose.model("LeaveApplication", leaveApplicationSchema);

export default LeaveApplication;