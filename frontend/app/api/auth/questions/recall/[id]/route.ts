import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import jwt from 'jsonwebtoken';
import { cookies } from "next/headers";

const RS_PUB = process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, '\n') || 'jwt rs256 pub';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  const cookieStore = cookies();
  const token = cookieStore.get("authToken")?.value;

  if (!token) {
    return NextResponse.json({ error: "No authentication token provided" }, { status: 401 });
  }

  if (!params.id) {
    return NextResponse.json({ error: "No user ID provided" }, { status: 400 });
  }

  let decoded: any;
  try {
    decoded = jwt.verify(token, RS_PUB);
  } catch (error) {
    return NextResponse.json({ error: "Invalid token" }, { status: 403 });
  }

  try {
    const userId = parseInt(params.id);
    if (isNaN(userId)) {
      return NextResponse.json({ error: "Invalid user ID format" }, { status: 400 });
    }

    const questionsAns = await prisma.security.findMany({
      where: { userId },
      select: { questionId: true, answer: true },
    });

    if (questionsAns.length === 0) {
      return NextResponse.json({ error: "No security questions found for user" }, { status: 404 });
    }

    return NextResponse.json(questionsAns);
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch security questions", details: error.message }, { status: 500 });
  }
}