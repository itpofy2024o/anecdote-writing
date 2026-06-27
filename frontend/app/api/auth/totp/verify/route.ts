import { NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import speakeasy from "speakeasy"; // totp/verify/route.ts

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
            const { code, clientTimestamp } = await request.json();
            if (!code) {
                return NextResponse.json({ error: "TOTP code required" }, { status: 400 });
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
                return NextResponse.json({ error: "Invalid TOTP code",valid:isValid });
            }
            return NextResponse.json({ message: "TOTP code verified",valid:isValid });
        } catch (error) {
            return NextResponse.json({ error: "Internal server error" }, { status: 500 });
        }
    } else {
        const username = request.headers.get("X-Username");
        if (!username) {
            return NextResponse.json({ error: "Username required in X-Username header" }, { status: 400 });
        }
        let user;
        try {
            user = await prisma.user.findUnique({
                where: { username },
                select: { totpEnabled: true, totpSecret: true, id: true },
            });
        } catch (error) {
            return NextResponse.json({ error: "Internal server error" }, { status: 500 });
        }
        const unauthuser = await prisma.user.findUnique({
            where: { id: user?.id },
            select: { totpEnabled: true, totpSecret: true },
        });
        if (!unauthuser || !unauthuser.totpEnabled || !unauthuser.totpSecret) {
            return NextResponse.json({ error: "TOTP not enabled" }, { status: 400 });
        }
        const { code, clientTimestamp } = await request.json();
        if (!code) {
            return NextResponse.json({ error: "TOTP code required" }, { status: 400 });
        }
        if (!clientTimestamp) {
            return NextResponse.json({ error: "Client timestamp required" }, { status: 400 });
        }

        const keyy = unauthuser.totpSecret;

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
            return NextResponse.json({ error: "Invalid TOTP code",valid:isValid });
        }
        return NextResponse.json({ message: "TOTP code verified",valid:isValid });
    }
}

// import { NextResponse } from 'next/server';
// import prisma from "@/lib/prisma";
// import jwt from 'jsonwebtoken';
// import { cookies } from 'next/headers';
// import speakeasy from 'speakeasy';

// const RS_PUB = process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, '\n') || 'jwt rs256 pub';

// export async function POST(request: Request) {
//     try {
//         const { code, clientTimestamp, userId } = await request.json();

//         if (!code || typeof code !== 'string' || !code.match(/^\d{6}$/)) {
//             return NextResponse.json({ error: "Invalid TOTP code" }, { status: 400 });
//         }
//         if (!clientTimestamp || typeof clientTimestamp !== 'number') {
//             return NextResponse.json({ error: "Client timestamp is required" }, { status: 400 });
//         }

//         let targetUserId: number;
//         if (userId) {
//             // Non-authenticated flow (forgot password)
//             if (typeof userId !== 'number' || isNaN(userId)) {
//                 return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
//             }
//             targetUserId = userId;
//         } else {
//             // Authenticated flow
//             const cookieStore = cookies();
//             const token = cookieStore.get("authToken")?.value;
//             if (!token) {
//                 return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
//             }

//             let decoded: any;
//             try {
//                 decoded = jwt.verify(token, RS_PUB);
//             } catch (error) {
//                 return NextResponse.json({ message: "Invalid token" }, { status: 403 });
//             }
//             targetUserId = decoded.userId;
//         }

//         const user = await prisma.user.findUnique({
//             where: { id: targetUserId },
//             select: { totpSecret: true, totpEnabled: true },
//         });

//         if (!user || !user.totpSecret || !user.totpEnabled) {
//             return NextResponse.json({ error: "TOTP not enabled for this user" }, { status: 400 });
//         }

//         const verified = speakeasy.totp.verify({
//             secret: user.totpSecret,
//             encoding: 'base32',
//             token: code,
//             window: 1,
//         });

//         if (!verified) {
//             return NextResponse.json({ error: "Invalid TOTP code" }, { status: 400 });
//         }

//         console.log(`TOTP verification successful for user ${targetUserId}`);
//         return NextResponse.json({ message: "TOTP code verified successfully" }, { status: 200 });
//     } catch (error) {
//         return NextResponse.json({ error: "Internal server error" }, { status: 500 });
//     }
// }