import { NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

const RS_PUB = process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, '\n') || 'jwt rs256 pub';

export async function DELETE(request: Request) {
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
            const user = await prisma.user.findUnique({
                where: { id: decoded.userId },
                select: { totpEnabled: true, totpSecret: true },
            });
            if (!user || !user.totpEnabled || !user.totpSecret) {
                return NextResponse.json({ error: "TOTP not enabled" }, { status: 400 });
            }
            await prisma.user.update({
                where: { id: decoded.userId },
                data: {
                    totpSecret: null,
                    totpEnabled: false,
                },
            });

            return NextResponse.json({ message: "TOTP authentication removed" }, { status: 200 });
        } catch (error) {
            return NextResponse.json({ error: "Internal server error" }, { status: 500 });
        }
    }
}