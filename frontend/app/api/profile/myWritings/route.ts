import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import jwt from 'jsonwebtoken';
import { cookies } from "next/headers";

const RS_PUB = process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, '\n') || 'jwt rs256 pub';

export async function GET(request: Request) {
    const cookieStore = cookies();
    const token = cookieStore.get('authToken')?.value;

    if (!token) {
        return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    let decoded: any;
    try {
        decoded = jwt.verify(token, RS_PUB);
    } catch (error) {
        return NextResponse.json({ message: 'Invalid token' }, { status: 403 });
    }

    const userId = typeof decoded.userId === "string" ? parseInt(decoded.userId) : decoded.userId;
    if (isNaN(userId)) {
        return NextResponse.json({ message: 'Invalid user ID' }, { status: 403 });
    }

    try {
        const notes = await prisma.writing.findMany({
            where: {
                story: {
                    userId: userId,
                },
            },
            select: {
                id: true,
                title: true,
                storyId: true,
                updatedAt: true,
                createdAt: true,
                wordCount: true,
                live: true,
                free: true,
                story: {
                    select: {
                        title: true,
                    },
                },
                writing_view: {
                    select: {
                        finger: true,
                    },
                },
            },
            orderBy: {
                updatedAt: 'desc',
            },
        });

        const enrichedNotes = notes.map((note) => {
            const viewCount = note.writing_view
                ? Array.from(new Set(note.writing_view.flatMap((v) => v.finger.split(",").map(Number)))).length
                : 0;
            const { writing_view, ...rest } = note;
            return { ...rest, viewCount };
        });

        return NextResponse.json({ notes: enrichedNotes });
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
            console.error('Error fetching user writings:', error);
        }
        return NextResponse.json({ message: 'Error fetching writings' }, { status: 500 });
    }
}
