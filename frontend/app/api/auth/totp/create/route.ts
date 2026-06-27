import * as QRCode from "qrcode";
import speakeasy from "speakeasy";
import { NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

const RS_PUB = process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, '\n') || 'jwt rs256 pub';

export async function GET() {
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
        select: { totpEnabled: true, display: true },
      });
      if (!user) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      const secret = speakeasy.generateSecret({
        length: 20,
        name: `Nocative: ${user?.display}`,
        issuer: "Nocative",
      });
      const qrCodeUrl = await new Promise<string>((resolve, reject) => {
        QRCode.toDataURL(secret.otpauth_url!, (err, dataUrl) => {
          if (err) reject(err);
          else resolve(dataUrl);
        });
      });

      return NextResponse.json({
        secret: secret.base32,
        qrCodeUrl,
      });
    } catch (error) {
      return NextResponse.json({ message: "Internal server error" }, { status: 500 });
    }
  }
}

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
      const { secret, code, clientTimestamp } = await request.json();
      if (!secret || !code) {
        return NextResponse.json({ error: "Secret and code required" }, { status: 400 });
      }
      if (!clientTimestamp) {
        return NextResponse.json({ error: "Client timestamp required" }, { status: 400 });
      }

      const clientNow = Math.floor(clientTimestamp / 1000); // Client UNIX timestamp in seconds

      // Use client timestamp for TOTP verification
      const now = clientNow;

      const isValid = speakeasy.totp.verify({
        secret,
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

      return NextResponse.json({ message: "TOTP setup complete" }, { status: 201 });
    } catch (error) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  }


}
