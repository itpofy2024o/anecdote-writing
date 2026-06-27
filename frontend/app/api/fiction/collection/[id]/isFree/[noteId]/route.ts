import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(
    request: Request,
    { params }: { params: { id: string; noteId: string } }
) {
    try {
        const collectionId = parseInt(params.id);
        const writingId = parseInt(params.noteId);
        if (isNaN(collectionId)) {
            return NextResponse.json({ message: "Invalid story ID" });
        }
        if (isNaN(writingId)) {
            return NextResponse.json({ message: "Invalid writing ID" });
        }
        const thisFiction = await prisma.story.findUnique({
            where: { id: collectionId },
            include: {
                author: true,
            },
        });

        if (!thisFiction) {
            return NextResponse.json({ message: "Story not found" }, { status: 404 });
        }

        const isFree = await prisma.writing.findFirst({
            where: {
                id: writingId,
            },
        });

        if (!isFree) {
            return NextResponse.json({ message: "Story not found" }, { status: 404 });
        }

        if (isFree.free) {
            return NextResponse.json(
                { ftr: true },
            );
        } else {
            return NextResponse.json(
                { ftr: false },
            );
        }

    } catch (error: any) {
        return NextResponse.json({ message: "Failed to check title" }, { status: 500 });
    }
}