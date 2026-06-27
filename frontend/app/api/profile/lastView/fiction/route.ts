import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma'; // Import Prisma client
import jwt from 'jsonwebtoken';
import { cookies } from "next/headers";

const RS_PUB = process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, '\n') || 'jwt rs256 pub';

export async function GET(request: Request) {
    const cookieStore = cookies();
    const token = cookieStore.get('authToken')?.value;

    if (token) {
        let decoded: any;
        try {
            decoded = jwt.verify(token, RS_PUB);
        } catch (error) {
            return NextResponse.json({ message: 'Invalid token' }, { status: 403 }); // Forbidden
        }

        const userId = decoded.userId;

        try {
            // Fetch user's lastViewFiction
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { lastViewFiction: true },
            });

            if (!user) {
                return NextResponse.json({ message: 'User not found' }, { status: 404 });
            }

            // Parse lastViewFiction into an array of note IDs
            const noteIds = user.lastViewFiction
                ? user.lastViewFiction
                    .split(',')
                    .map(id => Number(id.trim()))
                    .filter(id => !isNaN(id))
                : [];

            // Fetch details for each note ID
            const notes = await Promise.all(
                noteIds.map(async (noteId) => {
                    const note = await prisma.writing.findUnique({
                        where: { id: noteId },
                        select: {
                            id: true,
                            title: true,
                            storyId:true,
                            story: {
                                select: {
                                    title: true,
                                    author: {
                                        select: { display: true },
                                    },
                                },
                            },
                        },
                    });

                    if (!note) {
                        return null;
                    }

                    return {
                        id: note.id,
                        title: note.title,
                        storyId: note.storyId,
                        storyTitle: note.story?.title || 'No Collection',
                        authorDisplay: note.story?.author?.display || 'Unknown',
                    };
                })
            );

            // Filter out null results (non-existent notes) and maintain order
            const validNotes = notes.filter(note => note !== null);

            return NextResponse.json({ notes: validNotes });
        } catch (error) {
            if (process.env.NODE_ENV!=="production") {
                console.error('Error fetching last view fiction:', error);
            }
            return NextResponse.json({ message: 'Error fetching last view fiction' }, { status: 500 });
        }
    }
}