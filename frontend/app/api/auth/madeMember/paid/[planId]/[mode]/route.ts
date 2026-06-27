import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers"; // maybe used in profile to urge choosing

const RS_PUB =
    process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, "\n") ||
    "jwt rs256 pub";

export async function POST(request: Request,
    { params }: { params: { planId: string; mode: string } }) {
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

        const planId = parseInt(params.planId);
        const modeDurat = params.mode;
        if (isNaN(planId)) {
            return NextResponse.json({ message: "Invalid ID" }, { status: 400 });
        }
        if (!modeDurat) {
            return NextResponse.json({ message: "No new mode" }, { status: 400 });
        }

        if (!['monthly', 'annual'].includes(modeDurat)) {
            return NextResponse.json({ message: "Invalid listing type." }, { status: 400 });
        }

        const latestSub = await prisma.subscription.findFirst({
            where: { userId: userId },
            orderBy: { createdAt: "desc" },
            select: { createdAt: true, status: true, planId: true },
        });

        if (latestSub && latestSub.status === "active" && latestSub.planId !== 1) {
            // if free plan allow bypass to end
            // if not paid:
            // and it is active, wait until this cycle end
            return NextResponse.json({ message: "already a subscription" });
        } else {
            // create a free
            const ifuserfreeplan = await prisma.subscription.findFirst({
                where: { userId: userId },
                orderBy: { createdAt: "desc" },
                select: { status: true, planId: true, id: true }
            });
            if (ifuserfreeplan && ifuserfreeplan.status === "active" && ifuserfreeplan.planId === 1) {
                await prisma.subscription.update({
                    where: { id: ifuserfreeplan.id },
                    data: {
                        status: "expired"
                    }
                })
            }
            const plan = await prisma.plan.findUnique({
                where: { id: planId },
            });
            if (!plan) {
                return NextResponse.json({ message: "no such plan" });
            }
            const now = new Date();
            let later;
            if (modeDurat === "monthly") {
                later =new Date(now.getTime() + 31 * 24 * 60 * 60 * 1000);
            } else {
                later=new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
            }

            const newSubscription = await prisma.subscription.create({
                data: {
                    status: 'active',
                    paymentMethod: 'crypto',
                    mode: modeDurat as 'monthly' | 'annual',
                    planChosen: {
                        connect: { id: plan.id },
                    },
                    endDateThisRound: later,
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
            return NextResponse.json({ subId: newSubscription.id, message: "done paid sub" }, { status: 200 });
        }
    } catch (error: any) {
        if (process.env.NODE_ENV !== "production") {
            console.error("Failed to fetch KYC status:", error.stack);
        }
        return NextResponse.json({ message: `Failed to fetch KYC status: ${error.message}` }, { status: 500 });
    }
}