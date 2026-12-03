import Employee from "../models/Employee.js";
import bcrypt from "bcrypt";
import User from "../models/User.js";

export const getEmployees = async (req, res) => {
    try {
        const where = {};
        if (req.query.department) where.department = req.query.department;

        const employees = await Employee.find(where)
            .sort({ createdAt: -1 })
            .populate("userId", "email role")
            .lean();
        return res.json(employees.map((employee) => ({
            ...employee,
            id: employee._id.toString(),
            user: employee.userId
                ? { email: employee.userId.email, role: employee.userId.role }
                : null,
        })));
    } catch (error) {
        console.error("get employees error:", error);
        return res.status(500).json({ error: "Failed to fetch employees" });
    }
};

export const createEmployees = async (req, res) => {
    try {
        const {
            firstName, lastName, email, workEmail, phone, position, department,
            basicSalary, allowances, deductions, joinDate, temporaryPassword,
            password, systemRole, role, bio, employmentStatus,
        } = req.body;
        const accountEmail = (workEmail || email || "").trim().toLowerCase();
        const employeeEmail = (email || "").trim().toLowerCase();
        const accountPassword = temporaryPassword || password;

        if (!employeeEmail || !accountEmail || !accountPassword || !firstName || !lastName || !phone || !joinDate) {
            return res.status(400).json({ error: "First name, last name, both emails, phone, join date, and password are required" });
        }

        const user = await User.create({
            email: accountEmail,
            password: await bcrypt.hash(accountPassword, 10),
            role: systemRole || role || "EMPLOYEE",
        });
        const employee = await Employee.create({
            userId: user._id,
            firstName,
            lastName,
            email: employeeEmail,
            phone,
            position,
            department: department || "Engineering",
            basicSalary: Number(basicSalary) || 0,
            allowances: Number(allowances) || 0,
            deductions: Number(deductions) || 0,
            joinDate: new Date(joinDate),
            employmentStatus: employmentStatus || "ACTIVE",
            bio: bio || "",
        });
        const result = await Employee.findById(employee._id).populate("userId", "email role").lean();
        return res.status(201).json({
            success: true,
            employee: { ...result, id: result._id.toString(), user: result.userId },
        });
    } catch (error) {
        if (error.code === 11000) return res.status(400).json({ error: "Email already exists" });
        console.error("create employee error:", error);
        return res.status(500).json({ error: "Failed to create employee" });
    }
};

export const updateEmployee = async (req, res) => {
    try {
        const { id } = req.params;
        const employee = await Employee.findById(id);
        if (!employee) return res.status(404).json({ error: "Employee not found" });

        const {
            firstName, lastName, email, workEmail, phone, position, department,
            basicSalary, allowances, deductions, joinDate, temporaryPassword,
            password, systemRole, role, bio, employmentStatus,
        } = req.body;
        const accountEmail = (workEmail || email || "").trim().toLowerCase();
        const employeeEmail = (email || accountEmail).trim().toLowerCase();

        Object.assign(employee, {
            firstName,
            lastName,
            email: employeeEmail,
            phone,
            position,
            department: department || "Engineering",
            basicSalary: Number(basicSalary) || 0,
            allowances: Number(allowances) || 0,
            deductions: Number(deductions) || 0,
            ...(joinDate ? { joinDate: new Date(joinDate) } : {}),
            employmentStatus: employmentStatus || "ACTIVE",
            bio: bio || "",
        });
        await employee.save();

        const userUpdate = { email: accountEmail };
        const accountRole = systemRole || role;
        const newPassword = temporaryPassword || password;
        if (accountRole) userUpdate.role = accountRole;
        if (newPassword) userUpdate.password = await bcrypt.hash(newPassword, 10);
        await User.findByIdAndUpdate(employee.userId, userUpdate, { runValidators: true });

        return res.json({ success: true });
    } catch (error) {
        if (error.code === 11000) return res.status(400).json({ error: "Email already exists" });
        console.error("update employee error:", error);
        return res.status(500).json({ error: "Failed to update employee" });
    }
};

export const deleteEmployee = async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id);
        if (!employee) return res.status(404).json({ error: "Employee not found" });

        employee.isDeleted = true;
        employee.employmentStatus = "INACTIVE";
        await employee.save();
        return res.json({ success: true });
    } catch (error) {
        console.error("delete employee error:", error);
        return res.status(500).json({ error: "Failed to delete employee" });
    }
};
