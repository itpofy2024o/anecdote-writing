import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import jwt from 'jsonwebtoken';
import { cookies } from "next/headers";

const RS_PUB = process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, '\n') || 'jwt rs256 pub';

export async function PUT(request: Request,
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
            const { securityQA } = await request.json();
            if (!Array.isArray(securityQA) || securityQA.length !== 5) {
                return NextResponse.json({ message: "Exactly 5 questions required" }, { status: 400 });
            }

            const questionIds = securityQA.map((qa: any) => qa.questionId);
            const answers = securityQA.map((qa: any) => qa.answer.trim());
            if (new Set(questionIds).size !== 5 || questionIds.some((id: number) => id <= 0)) {
                return NextResponse.json({ message: "5 unique questions required" }, { status: 400 });
            }
            if (new Set(answers).size !== 5 || answers.some((a: string) => a === "")) {
                return NextResponse.json({ message: "5 unique, non-empty answers required" }, { status: 400 });
            }

            const validQuestions = await prisma.question.findMany({
                where: { id: { in: questionIds } },
                select: { id: true },
            });
            if (validQuestions.length !== 5) {
                return NextResponse.json({ message: "Invalid question IDs" }, { status: 400 });
            }
            const existingSecurity = await prisma.security.findMany({
                where: { userId: userId },
            });
            await prisma.$transaction(
                securityQA.map((qa: any, index: number) =>
                    prisma.security.update({
                        where: { id: existingSecurity[index].id },
                        data: {
                            questionId: qa.questionId,
                            answer: qa.answer.trim(),
                        },
                    })
                )
            );

            return NextResponse.json({ message: "Security questions updated" }, { status: 200 });
        } catch (error) {
            return NextResponse.json({ message: "500 http code" }, { status: 500 });
        }
    }
}
