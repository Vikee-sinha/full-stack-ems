import "dotenv/config";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import User from "./models/User.js";

async function registerAdmin() {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
        throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD before running the seed script");
    }

    await connectDB();

    try {
        const emailPattern = new RegExp(
            `^${email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
            "i"
        );
        const existingUser = await User.findOne({email: emailPattern});
        if (existingUser) {
            if (existingUser.role !== "ADMIN") {
                throw new Error("ADMIN_EMAIL is already registered to a non-admin user");
            }

            console.log("Admin account already exists; no changes made");
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        await User.create({email, password: hashedPassword, role: "ADMIN"});
        console.log("Admin account created");
    } finally {
        await mongoose.connection.close();
    }
}

registerAdmin().catch((error) => {
    console.error("Admin seed failed:", error.message);
    process.exitCode = 1;
});
