import { NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import speakeasy from "speakeasy";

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
            const user = await prisma.user.findUnique({
                where: { id: decoded.userId },
                select: { totpEnabled: true, totpSecret: true },
            });
            if (!user || !user.totpEnabled || !user.totpSecret) {
                return NextResponse.json({ error: "TOTP not enabled" }, { status: 400 });
            }
            const { secret, code, clientTimestamp } = await request.json();
            if (!secret || !code) {
                return NextResponse.json({ error: "Secret and code required" }, { status: 400 });
            }

            if (!clientTimestamp) {
                return NextResponse.json({ error: "Client timestamp required" }, { status: 400 });
            }

            const keyy = user.totpSecret;

            const clientNow = Math.floor(clientTimestamp / 1000); // Client UNIX timestamp in seconds

            // Use client timestamp for TOTP verification
            const now = clientNow;

            const isValid = speakeasy.totp.verify({
                secret: keyy,
                encoding: "base32",
                token: code,
                window: 1, // Strict 30-second window
                step: 30,
                time: now // Use client timestamp
            });

            if (!isValid) {
                return NextResponse.json({ error: "Invalid TOTP code" }, { status: 400 });
            }

            await prisma.user.update({
                where: { id: decoded.userId },
                data: {
                    totpSecret: secret,
                    totpEnabled: true,
                },
            });

            return NextResponse.json({ message: "TOTP updated successfully" }, { status: 200 });
        } catch (error) {
            return NextResponse.json({ error: "Internal server error" }, { status: 500 });
        }
    }
}