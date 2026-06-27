import { NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { validatePassword } from '@/utils/validationPassword';

const RS_PUB = process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, '\n') || 'jwt rs256 pub';

export async function POST(request: Request) {
    const cookieStore = cookies();
    const token = cookieStore.get("authToken")?.value;
    if (token) {
        let decoded: any;
        try {
            decoded = jwt.verify(token, RS_PUB);
        } catch (error) {
            return NextResponse.json({ message: "Invalid token" }, { status: 403 }); // Forbidden
        }

        try {
            const { display, username, password } = await request.json();

            if (!display || display.length > 110) {
                return NextResponse.json({ error: "Display name is required and must be 110 characters or less" }, { status: 400 });
            }
            if (!username || username.length > 88) {
                return NextResponse.json({ error: "Username is required and must be 88 characters or less" }, { status: 400 });
            }
            if (username === display) {
                return NextResponse.json({ error: "username cannot be same as display" }, { status: 400 })
            }
            if (password && password.length > 99) {
                return NextResponse.json({ error: "Password must be 99 characters or less" }, { status: 400 });
            }
            if (password && !validatePassword(password)) {
                return NextResponse.json(
                    { error: 'Password must have at least 7 characters, one uppercase and one lowercase letter' },
                    { status: 400 }
                );
            }

            // Check for unique display and username
            const existingDisplay = await prisma.user.findFirst({
                where: { display, id: { not: decoded.userId } },
            });
            if (existingDisplay) {
                return NextResponse.json({ error: "Display name is already taken" }, { status: 400 });
            }

            const existingUsername = await prisma.user.findFirst({
                where: { username, id: { not: decoded.userId } },
            });
            if (existingUsername) {
                return NextResponse.json({ error: "Username is already taken" }, { status: 400 });
            }

            // Prepare update data
            const updateData: { display: string; username: string; password?: string } = {
                display,
                username,
            };

            if (password) {
                const hashedPassword = await bcrypt.hash(password, 10);
                updateData.password = hashedPassword;
            }

            await prisma.user.update({
                where: { id: decoded.userId },
                data: updateData,
            });

            return NextResponse.json({ message: "Profile updated successfully" }, { status: 200 });
        } catch (error) {
            return NextResponse.json({ error: "Internal server error" }, { status: 500 });
        }
    }
}
