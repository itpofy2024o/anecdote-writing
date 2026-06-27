import { NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { validatePassword } from '@/utils/validationPassword';

const RS_PUB = process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, '\n') || 'jwt rs256 pub';

export async function POST(request: Request) {
    // Check if user is authenticated
    const cookieStore = cookies();
    const token = cookieStore.get("authToken")?.value;
    if (token) {
        let decoded: any;
        try {
            decoded = jwt.verify(token, RS_PUB);
        } catch (error) {
            return NextResponse.json({ error: "Invalid token" }, { status: 403 });
        }

        try {
            // Parse request body
            const { password } = await request.json();
            if (!password || typeof password !== 'string') {
                return NextResponse.json({ error: "Password is required and must be a string" }, { status: 400 });
            }
            if (password.length > 99) {
                return NextResponse.json({ error: "Password must be 99 characters or less" }, { status: 400 });
            }
            if (!validatePassword(password)) {
                return NextResponse.json(
                    { error: 'Password must have at least 7 characters, one uppercase and one lowercase letter' },
                    { status: 400 }
                );
            }

            // Hash and update password
            const hashedPassword = await bcrypt.hash(password, 10);
            await prisma.user.update({
                where: { id: decoded.userId },
                data: { password: hashedPassword },
            });

            return NextResponse.json({ message: "Password reset successfully" }, { status: 200 });
        } catch (error) {
            return NextResponse.json({ error: "Internal server error" }, { status: 500 });
        }
    } else {
        const username = request.headers.get("X-Username");
        if (!username) {
            return NextResponse.json({ error: "Username required in X-Username header" }, { status: 400 });
        }
        const user = await prisma.user.findUnique({
            where: { username: username },
            select: {id:true}
        });

        try {
            // Parse request body
            const { password } = await request.json();
            if (!password || typeof password !== 'string') {
                return NextResponse.json({ error: "Password is required and must be a string" }, { status: 400 });
            }
            if (password.length > 99) {
                return NextResponse.json({ error: "Password must be 99 characters or less" }, { status: 400 });
            }
            if (!validatePassword(password)) {
                return NextResponse.json(
                    { error: 'Password must have at least 7 characters, one uppercase and one lowercase letter' },
                    { status: 400 }
                );
            }

            // Hash and update password
            const hashedPassword = await bcrypt.hash(password, 10);
            await prisma.user.update({
                where: { id: user?.id },
                data: { password: hashedPassword },
            });

            return NextResponse.json({ message: "Password reset successfully" }, { status: 200 });
        } catch (error) {
            return NextResponse.json({ error: "Internal server error" }, { status: 500 });
        }
    }
}