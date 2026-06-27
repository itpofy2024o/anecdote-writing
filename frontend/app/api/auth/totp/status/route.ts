import { NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers'; // api/auth/totp/status/route.ts

const RS_PUB = process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, '\n') || 'jwt rs256 pub';

export async function GET(request: Request) {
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
        select: { totpEnabled: true },
      });
      if (!user) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      return NextResponse.json({
        totpEnabled: user.totpEnabled,
      });
    } catch (error) {
      return NextResponse.json({ message: "Internal server error" }, { status: 500 });
    }
  } else {
    const username = request.headers.get("X-Username");
    if (!username) {
      return NextResponse.json({ error: "Username required in X-Username header" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { username: username },
      select: { totpEnabled: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 400 });
    }

    return NextResponse.json({
      totpEnabled: user.totpEnabled,
    }, { status: 200 });
  }
}
