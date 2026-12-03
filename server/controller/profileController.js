import Employee from "../models/Employee.js";
import User from "../models/User.js";

export const getprofile = async (req, res) => {
    try {
        const [user, employee] = await Promise.all([
            User.findById(req.session.userId).select("email role").lean(),
            Employee.findOne({userId: req.session.userId}).lean(),
        ]);

        if (employee?.isDeleted) {
            return res.status(403).json({error: "Your account is deactivated"});
        }

        return res.json({
            firstName: employee?.firstName || "Admin",
            lastName: employee?.lastName || "",
            email: user?.email || req.session.email,
            role: user?.role || req.session.role,
            position: employee?.position || (req.session.role === "ADMIN" ? "Administrator" : ""),
            bio: employee?.bio || "",
        });
    } catch (error) {
        console.error("Get profile error:", error);
        return res.status(500).json({error: "Failed to fetch profile"});
    }
};

export const updateProfile = async (req, res) => {
    try {
        const employee = await Employee.findOne({userId: req.session.userId});
        if (!employee) return res.status(403).json({error: "Only employee profiles can be updated here"});
        if (employee.isDeleted) {
            return res.status(403).json({error: "Your account is deactivated and cannot be updated"});
        }

        const user = await User.findById(req.session.userId);
        if (!user) return res.status(404).json({error: "User not found"});

        const {firstName, lastName, email, position, bio} = req.body;
        const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : user.email;
        if (!firstName?.trim() || !normalizedEmail) {
            return res.status(400).json({error: "First name and email are required"});
        }

        const emailInUse = await User.exists({email: normalizedEmail, _id: {$ne: user._id}});
        if (emailInUse) return res.status(409).json({error: "Email already exists"});

        employee.firstName = firstName.trim();
        employee.lastName = (lastName || "").trim();
        employee.position = (position || "").trim();
        employee.bio = (bio || "").trim();
        await employee.save();

        user.email = normalizedEmail;
        await user.save();

        return res.json({
            success: true,
            profile: {
                firstName: employee.firstName,
                lastName: employee.lastName,
                email: user.email,
                position: employee.position,
                bio: employee.bio,
            },
        });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({error: "Email already exists"});
        if (error.name === "ValidationError") return res.status(400).json({error: error.message});
        console.error("Update profile error:", error);
        return res.status(500).json({error: "Failed to update profile"});
    }
};
