import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma'; // Import Prisma client
import jwt from 'jsonwebtoken';
import { cookies } from "next/headers";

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
            const { securityQA } = await request.json();
            if (!Array.isArray(securityQA) || securityQA.length !== 5) {
                return NextResponse.json({ message: "Exactly 5 questions required" }, { status: 400 });
            }

            // Validate unique questions and non-empty answers
            const questionIds = securityQA.map((qa: any) => qa.questionId);
            const answers = securityQA.map((qa: any) => qa.answer.trim());
            if (new Set(questionIds).size !== 5 || questionIds.some((id: number) => id <= 0)) {
                return NextResponse.json({ message: "5 unique questions required" }, { status: 400 });
            }
            if (new Set(answers).size !== 5 || answers.some((a: string) => a === "")) {
                return NextResponse.json({ message: "5 unique, non-empty answers required" }, { status: 400 });
            }

            // Verify questions exist
            const validQuestions = await prisma.question.findMany({
                where: { id: { in: questionIds } },
                select: { id: true },
            });
            if (validQuestions.length !== 5) {
                return NextResponse.json({ message: "Invalid question IDs" }, { status: 400 });
            }

            // Check for existing security questions
            const existingSecurity = await prisma.security.count({
                where: { userId: decoded.userId },
            });
            if (existingSecurity > 0) {
                return NextResponse.json({ message: "Security questions already set for this user" }, { status: 400 });
            }

            // Save security questions
            await prisma.security.createMany({
                data: securityQA.map((qa: any) => ({
                    userId: decoded.userId,
                    questionId: qa.questionId,
                    answer: qa.answer.trim(),
                })),
            });

            return NextResponse.json({ message: "Security questions saved" }, { status: 201 });
        } catch (error) {
            return NextResponse.json({ message: "Internal server error" }, { status: 500 });
        }
    }
}
