import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma'; // Import Prisma client
import jwt from 'jsonwebtoken';
import { cookies } from "next/headers";

const RS_PUB = process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, '\n') || 'jwt rs256 pub';

export async function GET(request: Request,
    { params }: { params: { id: string } }) {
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
            const userId = parseInt(params.id);
            if (isNaN(userId)) {
                return NextResponse.json({ message: "Invalid ID" }, { status: 400 });
            }
            const questionsAns = await prisma.security.findMany(
                {
                    where: { userId: userId },
                    select: { questionId: true }
                },
            );
            return NextResponse.json(questionsAns);
        } catch (error) {
            return NextResponse.json({ message: "500 http code" }, { status: 500 });
        }
    }
}
