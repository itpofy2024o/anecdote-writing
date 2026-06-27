import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import prisma from '@/lib/prisma';

const RS_PUB = process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, '\n') || 'jwt rs256 pub';

export async function GET() {
    const cookieStore = cookies();
    const authToken = cookieStore.get("authToken")?.value;
    if (!authToken) {
        return NextResponse.json({ loggedIn: false, message: 'User not authenticated' });
    }
    let decoded: any;
    try {
        decoded = jwt.verify(authToken, RS_PUB);
    } catch (error) {
        return NextResponse.json({ error: 'Invalid token', loggedIn: false }, { status: 403 }); // Forbidden
    }
    if (decoded) {
        const setQA = await prisma.security.findFirst({
            where: { userId: decoded.userId }
        });
        const user = await prisma.user.findFirst({
            where: { id: decoded.userId },
        });
        let k;
        if (user) {
            k = user.admin;
        } else {
            k = false;
        }
        let f;
        if (setQA) {
            f = true;
        } else {
            f = false;
        }
        const latestSub = await prisma.subscription.findFirst({
            where: { userId: decoded.userId },
            orderBy: { createdAt: "desc" },
            select: { createdAt: true, status: true },
        });
        return NextResponse.json({
            loggedIn: true,
            authToken,
            userId: decoded.userId,
            publicName: decoded.publicName,
            username: decoded.username,
            securityQuestionSet: f,
            isKYC: user?.kycVerified,
            isAdmin: k,
            isActiveInSub: latestSub ? true: false
        });
    } else {
        return NextResponse.json({
            loggedIn: false
        })
    }
}