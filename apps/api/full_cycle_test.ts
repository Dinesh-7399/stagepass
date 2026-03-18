import { execSync } from "child_process";
import crypto from "crypto";
import { PrismaClient } from "@prisma/client";

const API_URL = "http://localhost:4000/api/v1";
const EMAIL = "sahoodineshkumar410@gmail.com";
const ORIGINAL_PWD = "Original@123456";
const NEW_PWD = "NewSecure@123456";
const DB_URL = "postgresql://postgres:postgres@127.0.0.1:5440/stagepass";

const prisma = new PrismaClient({ datasourceUrl: DB_URL });

async function run() {
    console.log("--- STARTING FULL CYCLE TEST ---");

    // 1. DELETE USER IF EXISTS
    console.log("1. Cleaning up existing user...");
    await prisma.user.deleteMany({ where: { email: EMAIL } });
    console.log("Cleanup done.");

    // 2. REGISTER
    console.log("\n2. Registering new account...");
    const regRes = execSync(`curl -s -X POST ${API_URL}/auth/register -H "Content-Type: application/json" -d "{\\\"name\\\": \\\"Dinesh Kumar\\\", \\\"email\\\": \\\"${EMAIL}\\\", \\\"password\\\": \\\"${ORIGINAL_PWD}\\\"}"`).toString();
    console.log("Register Res:", regRes);

    // 3. FORGOT PASSWORD
    console.log("\n3. Triggering forgot password...");
    const forgotRes = execSync(`curl -s -X POST ${API_URL}/auth/forgot-password -H "Content-Type: application/json" -d "{\\\"email\\\": \\\"${EMAIL}\\\"}"`).toString();
    console.log("Forgot Password Res:", forgotRes);

    // 4. MOCK TOKEN IN DB
    console.log("\n4. Injecting known token into DB...");
    const MOCK_TOKEN = "test-token-789";
    const hashedToken = crypto.createHash("sha256").update(MOCK_TOKEN).digest("hex");
    
    await prisma.user.update({ 
        where: { email: EMAIL }, 
        data: { 
            resetPasswordToken: hashedToken, 
            resetPasswordExpiresAt: new Date(Date.now() + 3600000) 
        } 
    });
    console.log("Token injected.");

    // 5. RESET PASSWORD
    console.log("\n5. Resetting password...");
    const resetRes = execSync(`curl -s -X POST ${API_URL}/auth/reset-password -H "Content-Type: application/json" -d "{\\\"token\\\": \\\"${MOCK_TOKEN}\\\", \\\"password\\\": \\\"${NEW_PWD}\\\"}"`).toString();
    console.log("Reset Password Res:", resetRes);

    // 6. LOGIN
    console.log("\n6. Verifying login with NEW password...");
    const loginRes = execSync(`curl -s -X POST ${API_URL}/auth/login -H "Content-Type: application/json" -d "{\\\"email\\\": \\\"${EMAIL}\\\", \\\"password\\\": \\\"${NEW_PWD}\\\"}"`).toString();
    console.log("Login Res:", loginRes);

    console.log("\n--- TEST COMPLETE ---");
}

run().catch(console.error).finally(() => prisma.$disconnect());
