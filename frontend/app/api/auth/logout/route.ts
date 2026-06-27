// app/api/auth/logout.ts
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

const RS_PUB = process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, '\n') || 'jwt rs256 pub';

export async function POST() {
  const cookieStore = cookies();
  const authToken = cookieStore.get("authToken")?.value;
  if (!authToken) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  let decoded: any;
  try {
    decoded = jwt.verify(authToken, RS_PUB);
  } catch (error) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 403 }); // Forbidden
  }
  if (decoded) {
    cookieStore.set("authToken", "", { httpOnly: true, secure: true, sameSite: "strict", maxAge: 0 });
    cookieStore.set("csrfToken", "", { httpOnly: true, secure: true, sameSite: "strict", maxAge: 0 });

    return NextResponse.json({ message: 'Logged out' }, { status: 200 });
  }
}
