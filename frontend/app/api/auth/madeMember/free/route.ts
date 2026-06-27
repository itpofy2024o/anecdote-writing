import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

const RS_PUB =
    process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, "\n") ||
    "jwt rs256 pub";

export async function POST(request: Request) {
    const cookieStore = cookies();
    const token = cookieStore.get("authToken")?.value;
    if (!token) {
        return NextResponse.json({ message: "No token provided" }, { status: 401 });
    }

    let decoded: any;
    try {
        decoded = jwt.verify(token, RS_PUB);
    } catch (error: any) {
        return NextResponse.json({ message: "Invalid token" }, { status: 403 });
    }

    try {
        const userId = typeof decoded.userId === "string" ? parseInt(decoded.userId) : decoded.userId;
        if (isNaN(userId)) {
            return NextResponse.json({ message: "Invalid user ID in token" }, { status: 403 });
        }

        const activeFreePlan = await prisma.subscription.findFirst({
            where: {
                userId: userId,
                status: "active",
                planId: 1
            },
            orderBy: { createdAt: "desc" },
        });

        // If active free plan exists, expire it first
        if (activeFreePlan) {
            await prisma.subscription.update({
                where: { id: activeFreePlan.id },
                data: { status: "expired" }
            });
        }




        const latestSub = await prisma.subscription.findFirst({
            where: { userId: userId },
            orderBy: { createdAt: "desc" },
            select: { createdAt: true, status: true, planId: true },
        });

        if (latestSub && latestSub.status === "active" && latestSub.planId !== 1) {
            return NextResponse.json({ message: "already a subscription and it is paid" });
        } else {
            const ifuserfreeplan = await prisma.subscription.findFirst({
                where: { userId: userId },
                orderBy: { createdAt: "desc" },
                select: { status: true, planId: true, id: true }
            });
            if (ifuserfreeplan && ifuserfreeplan.status === "active" && ifuserfreeplan.planId === 1) {
                if (process.env.NODE_ENV !== "production") {
                    console.log("another free")
                }
                await prisma.subscription.update({
                    where: { id: ifuserfreeplan.id },
                    data: {
                        status: "expired"
                    }
                })
            }
            // create a free
            const plan = await prisma.plan.findUnique({
                where: { id: 1 },
            });
            if (!plan) {
                return NextResponse.json({ message: "no such plan" });
            }
            const now = new Date();
            const later = new Date(now.getTime() + 31 * 24 * 60 * 60 * 1000);

            const newSubscription = await prisma.subscription.create({
                data: {
                    status: 'active',
                    paymentMethod: 'crypto',
                    mode: "forever",
                    planChosen: {
                        connect: { id: 1 },
                    },
                    endDateThisRound: new Date('2100-01-01'),
                    user: { connect: { id: decoded.userId } },
                    preColLim: plan.preColLim,    // Use plan's limit
                    ownColLim: plan.ownColLim,    // Use plan's limit
                    ownWdLim: plan.ownWdLim,      // Use plan's limit
                    paymentstatus: "completed"
                },
            });
            await prisma.user.update({
                where: { id: decoded.userId },
                data: {
                    subscriptionId: newSubscription.id,
                }
            })
            return NextResponse.json({ subId: newSubscription.id, message: "done free sub" }, { status: 200 });
        }
    } catch (error: any) {
        if (process.env.NODE_ENV !== "production") {
            console.error("Failed to fetch KYC status:", error.stack);
        }
        return NextResponse.json({ message: `Failed to fetch KYC status: ${error.message}` }, { status: 500 });
    }
}