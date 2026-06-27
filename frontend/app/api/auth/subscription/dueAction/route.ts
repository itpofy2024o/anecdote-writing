import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers"; // maybe used in profile to urge choosing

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
            where: { userId: userId, status:"active" },
            orderBy: { createdAt: "desc" },
            select: { createdAt: true, status: true, planId: true, endDateThisRound: true, id: true },
        });

        if (!latestSub) {
            return NextResponse.json({ isActiveSub: false }, { status: 200 });
        }

        const now = new Date();
        const end = latestSub.endDateThisRound;
        const timeDiff = end.getTime() - now.getTime(); // in ms
        const dayDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

        if (process.env.NODE_ENV!=="production") {
            console.log(dayDiff)
            console.log(latestSub)
        }

        if (dayDiff < 0
        ) {
            await prisma.subscription.update({
                where: { id: latestSub.id },
                data: {
                    status: "expired"
                }
            })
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
                    mode: "monthly",
                    planChosen: {
                        connect: { id: 1 },
                    },
                    endDateThisRound: later,
                    user: { connect: { id: userId } },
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
            return NextResponse.json({
                msg: "expire due date subscription and added new free"
            }, { status: 200 });
        } else {
            return NextResponse.json({
                msg: "subscription not due yet"
            }, { status: 200 });
        }
    } catch (error: any) {
        if (process.env.NODE_ENV !== "production") {
            console.error("Failed to fetch KYC status:", error.stack);
        }
        return NextResponse.json({ message: `Failed to fetch KYC status: ${error.message}` }, { status: 500 });
    }
}

// import { NextResponse } from "next/server";
// import prisma from "@/lib/prisma";
// import jwt from "jsonwebtoken";
// import { cookies } from "next/headers";

// const RS_PUB =
//     process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, "\n") ||
//     "jwt rs256 pub";

// export async function POST(request: Request) {
//     const cookieStore = cookies();
//     const token = cookieStore.get("authToken")?.value;
//     if (!token) {
//         return NextResponse.json({ message: "No token provided" }, { status: 401 });
//     }

//     let decoded: any;
//     try {
//         decoded = jwt.verify(token, RS_PUB);
//     } catch (error: any) {
//         return NextResponse.json({ message: "Invalid token" }, { status: 403 });
//     }

//     try {
//         const userId = typeof decoded.userId === "string" ? parseInt(decoded.userId) : decoded.userId;
//         if (isNaN(userId)) {
//             return NextResponse.json({ message: "Invalid user ID in token" }, { status: 403 });
//         }

//         // Run in a transaction to ensure atomicity
//         return await prisma.$transaction(async (tx) => {

//             // Find and expire latest subscription if needed
//             const latestSub = await tx.subscription.findFirst({
//                 where: { userId, status: "active" },
//                 orderBy: { createdAt: "desc" },
//                 select: { createdAt: true, status: true, planId: true, endDateThisRound: true, id: true },
//             });

//             if (latestSub) {
//                 const now = new Date();
//                 const end = latestSub.endDateThisRound;
//                 const timeDiff = end.getTime() - now.getTime();
//                 const dayDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
//                 console.log(dayDiff)
//                 if (dayDiff < 0) {
//                     await tx.subscription.update({
//                         where: { id: latestSub.id },
//                         data: { status: "expired" },
//                     });
//                 } else {
//                     return NextResponse.json({
//                         msg: "Subscription not due yet",
//                         isActiveSub: true,
//                         planId: latestSub.planId,
//                         expiresIn: dayDiff,
//                     }, { status: 200 });
//                 }
//             }

//             // Create new free subscription
//             const plan = await tx.plan.findUnique({ where: { id: 1 } });
//             if (!plan) {
//                 return NextResponse.json({ message: "No such plan" }, { status: 404 });
//             }

//             const now = new Date();
//             const later = new Date(now.getTime() + 31 * 24 * 60 * 60 * 1000);

//             const newSubscription = await tx.subscription.create({
//                 data: {
//                     status: "active",
//                     paymentMethod: "crypto",
//                     mode: "monthly",
//                     planChosen: { connect: { id: 1 } },
//                     endDateThisRound: later,
//                     user: { connect: { id: userId } },
//                     digiGridLim: plan.digiGridLim,
//                     gridImgLim: plan.gridImgLim,
//                     preColLim: plan.preColLim,
//                     ownColLim: plan.ownColLim,
//                     ownWdLim: plan.ownWdLim,
//                     paymentstatus: "completed",
//                 },
//             });

//             await tx.user.update({
//                 where: { id: userId },
//                 data: { subscriptionId: newSubscription.id },
//             });

//             return NextResponse.json({
//                 msg: "Expired subscription updated and new free subscription created",
//                 isActiveSub: true,
//                 planId: newSubscription.planId,
//                 expiresIn: 31,
//             }, { status: 200 });
//         });
//     } catch (error: any) {
//         if (process.env.NODE_ENV !== "production") {
//             console.error("Failed to process subscription:", error.stack);
//         }
//         return NextResponse.json({ message: `Failed to process subscription: ${error.message}` }, { status: 500 });
//     }
// }