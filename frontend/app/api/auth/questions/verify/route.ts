import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma'; // Import Prisma client
import jwt from 'jsonwebtoken';
import { cookies } from "next/headers"; // api/auth/questions/verify/route.ts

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
            if (!Array.isArray(securityQA) || securityQA.length !== 3) {
                return NextResponse.json({ message: "Exactly 3 questions answered" }, { status: 400 });
            }

            // Validate input format
            for (const qa of securityQA) {
                if (!qa.questionId || typeof qa.questionId !== 'number' || !qa.answer || typeof qa.answer !== 'string') {
                    return NextResponse.json({ error: "Invalid questionId or answer format" }, { status: 400 });
                }
            }

            // Fetch user's security questions and answers
            const securityRecords = await prisma.security.findMany({
                where: {
                    userId: decoded.userId
                },
                select: {
                    questionId: true,
                    answer: true
                }
            });

            // Check if user has exactly 5 security records
            if (securityRecords.length !== 5) {
                return NextResponse.json({ error: "User must have exactly 5 security questions configured" }, { status: 400 });
            }

            // Extract provided question IDs
            const providedQuestionIds = securityQA.map(qa => qa.questionId);
            const storedQuestionIds = securityRecords.map(record => record.questionId);

            // Check if all provided question IDs exist in the user's security records
            const invalidQuestionIds = providedQuestionIds.filter(id => !storedQuestionIds.includes(id));
            if (invalidQuestionIds.length > 0) {
                return NextResponse.json({ error: "One or more provided questions are not associated with this user" }, { status: 400 });
            }

            // Verify answers
            let correctAnswers = 0;
            for (const qa of securityQA) {
                const storedRecord = securityRecords.find(record => record.questionId === qa.questionId);
                if (storedRecord && storedRecord.answer === qa.answer.trim()) {
                    correctAnswers++;
                }
            }

            // Require all 3 answers to be correct
            if (correctAnswers !== 3) {
                return NextResponse.json({ error: "Invalid answers provided" }, { status: 400 });
            }

            return NextResponse.json({ message: "Security questions verified successfully" }, { status: 200 });
        } catch (error) {
            return NextResponse.json({ message: "Internal server error" }, { status: 500 });
        }
    }
}
