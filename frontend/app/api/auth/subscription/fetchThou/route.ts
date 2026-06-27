import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers"; // maybe used in profile to urge choosing

const RS_PUB =
    process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, "\n") ||
    "jwt rs256 pub";

export async function GET(request: Request) {
    const cookieStore = cookies();
    const token = cookieStore.get("authToken")?.value;
    if (!token) {
        return NextResponse.json({ message: "No token provided" }, { status: 401 });
    }

    let decoded: any;
    try {
        // console.log("Verifying JWT token");
        decoded = jwt.verify(token, RS_PUB);
        // console.log("JWT token verified successfully");
    } catch (error: any) {
        // console.error("JWT verification failed:", error.stack);
        return NextResponse.json({ message: "Invalid token" }, { status: 403 });
    }

    try {
        const userId = typeof decoded.userId === "string" ? parseInt(decoded.userId) : decoded.userId;
        if (isNaN(userId)) {
            return NextResponse.json({ message: "Invalid user ID in token" }, { status: 403 });
        }

        const latestSub = await prisma.subscription.findFirst({
            where: { userId: userId },
            orderBy: { createdAt: "desc" },
            select: { createdAt: true, status: true, planId: true,endDateThisRound:true },
        });

        if (!latestSub) {
            return NextResponse.json({ isActiveSub: false }, { status: 200 });
        }

        const now = new Date();
        const end = latestSub.endDateThisRound;
        const timeDiff = end.getTime() - now.getTime(); // in ms
        const dayDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

        let expiresIn: string | null = null;

        if (dayDiff > 0
            &&dayDiff<=5
        ) {
            expiresIn = dayDiff === 1 ? "1 day" : `${dayDiff} days`;
        } 

        const isActive = latestSub.status === "active";
        return NextResponse.json({ 
            isActiveSub: isActive, 
            planIID: latestSub.planId,
            expiresIn
        }, { status: 200 });
    } catch (error: any) {
        if (process.env.NODE_ENV !== "production") {
            console.error("Failed to fetch KYC status:", error.stack);
        }
        return NextResponse.json({ message: `Failed to fetch KYC status: ${error.message}` }, { status: 500 });
    }
}