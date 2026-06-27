import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

const RS_PUB = process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, "\n")||"";
const RS_PRIV = process.env.ARS256_JWT_PRIVATE_KATE?.replace(/\\n/g, "\n")||"";

if (!RS_PUB || !RS_PRIV) {
  throw new Error("Missing RS256 keys in environment variables");
}

export async function GET() {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get("authToken")?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized: No auth cookie" }, { status: 401 });
    }

    let decoded: any;
    try {
      decoded = jwt.verify(token, RS_PUB);
    } catch {
      return NextResponse.json({ error: "Unauthorized: Invalid auth token" }, { status: 401 });
    }

    // Issue short-lived token with minimal scope
    const shortLivedToken = jwt.sign(
      {
        userId: decoded.userId,
        scope: "external-fiction-api",
      },
      RS_PRIV,
      {
        algorithm: "RS256",
        expiresIn: 13,
      }
    );

    return NextResponse.json({ shortLivedToken });
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
