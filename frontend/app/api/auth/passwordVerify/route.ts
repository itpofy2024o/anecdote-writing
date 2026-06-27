import { NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';

const RS_PUB = process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, '\n') || 'jwt rs256 pub';

export async function POST(request: Request) {
    // Check if user is authenticated
    const cookieStore = cookies();
    const token = cookieStore.get("authToken")?.value;
    if (!token) {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    let decoded: any;
    try {
        decoded = jwt.verify(token, RS_PUB);
    } catch (error) {
        return NextResponse.json({ message: "Invalid token" }, { status: 403 });
    }

    try {
        // Parse request body
        const { password } = await request.json();
        if (!password || typeof password !== 'string') {
            return NextResponse.json({ error: "Password is required and must be a string" }, { status: 400 });
        }

        // Fetch user's stored password
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
            select: { password: true },
        });

        if (!user || !user.password) {
            return NextResponse.json({ error: "User not found or password not set" }, { status: 400 });
        }

        // Compare provided password with stored hash
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return NextResponse.json({ isValid: false, error: "Invalid password" });
        }

        return NextResponse.json({ isValid: true, message: "Password verified successfully" });
    } catch (error) {
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}