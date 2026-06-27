import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma'; // Import Prisma client
import jwt from 'jsonwebtoken';
import { cookies } from "next/headers";

const RS_PUB = process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, '\n') || 'jwt rs256 pub';

export async function GET(request: Request) {
    const cookieStore = cookies();
    const token = cookieStore.get('authToken')?.value;

    if (token) {
        let decoded: any;
        try {
            decoded = jwt.verify(token, RS_PUB);
        } catch (error) {
            return NextResponse.json({ message: 'Invalid token' }, { status: 403 }); // Forbidden
        }

        const userId = decoded.userId;

        try {
            // Fetch user profile for the authenticated user
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: {
                    display: true,
                    username: true,
                    introduction: true,
                    subscriptionId: true,
                    totpEnabled: true,
                    createdAt: true,
                },
            });

            if (!user) {
                return NextResponse.json({ message: 'User not found' }, { status: 404 });
            }

            const format = {
                ...user, createAt: user.createdAt.toLocaleDateString(),
            }
            return NextResponse.json({ profile: format, token });
        } catch (error) {
            return NextResponse.json({ message: 'Error fetching user profile' }, { status: 500 });
        }
    }
}