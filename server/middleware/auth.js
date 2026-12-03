import Employee from "../models/Employee.js";
import jwt from "jsonwebtoken";

export const protect = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
        return res.status(401).json({error: "Unauthorized"});
    }

    const token = authHeader.slice(7).trim();
    let session;
    try {
        session = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        return res.status(401).json({error: "Unauthorized"});
    }

    if (session.role === "EMPLOYEE") {
        const activeEmployee = await Employee.exists({
            userId: session.userId,
            isDeleted: { $ne: true },
            employmentStatus: { $ne: "INACTIVE" },
        });
        if (!activeEmployee) {
            return res.status(401).json({error: "Unauthorized"});
        }
    }

    req.session = session;
    return next();
};

export const protectAdmin = (req, res, next) => {
    if (req?.session.role !== "ADMIN") {
        return res.status(403).json({error:"Admin access required"});
    }
    return next();
};