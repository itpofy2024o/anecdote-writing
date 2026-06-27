import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

const RS_PUB =
    process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, "\n") ||
    "jwt rs256 pub";

export async function POST(
    request: Request,
    { params }: { params: { id: string; noteId: string } }
) {
    const cookieStore = cookies();
    const token = cookieStore.get("authToken")?.value;
    if (!token) {
        return NextResponse.json({ message: "No token provided" }, { status: 401 });
    }

    let decoded: any;
    try {
        decoded = jwt.verify(token, RS_PUB);
    } catch (error) {
        return NextResponse.json({ message: "Invalid token" }, { status: 403 });
    }

    try {
        const collectionId = parseInt(params.id);
        const writingId = parseInt(params.noteId);
        if (isNaN(collectionId)) {
            return NextResponse.json({ message: "Invalid story ID" }, { status: 400 });
        }
        if (isNaN(writingId)) {
            return NextResponse.json({ message: "Invalid writing ID" }, { status: 400 });
        }

        const thisFiction = await prisma.story.findUnique({
            where: { id: collectionId },
            include: { author: true },
        });

        if (!thisFiction) {
            return NextResponse.json({ message: "Story not found" }, { status: 404 });
        }

        const userId = typeof decoded.userId === "string" ? parseInt(decoded.userId) : decoded.userId;
        if (isNaN(userId)) {
            return NextResponse.json({ message: "Invalid user ID in token" }, { status: 403 });
        }

        if (thisFiction.userId !== userId) {
            return NextResponse.json(
                { message: "Unauthorized: You are not the creator of this fiction" },
                { status: 403 }
            );
        }

        // Fetch all writings (notes) for the story to count free notes
        const writings = await prisma.writing.findMany({
            where: { storyId: collectionId }, // Assuming storyId links writing to story
        });

        const freeNotesCount = writings.filter(writing => writing.free).length;

        // Fetch the specific writing to check its current free state
        const writing = await prisma.writing.findUnique({
            where: { id: writingId },
        });

        if (!writing) {
            return NextResponse.json({ message: "Note not found" }, { status: 404 });
        }

        // Determine the new free state
        const newFreeState = !writing.free;
        const newFreeNotesCount = newFreeState
            ? freeNotesCount + 1 // Toggling from false to true
            : freeNotesCount - 1; // Toggling from true to false

        if (newFreeNotesCount < 3) {
            return NextResponse.json({ message: "not allow" });
        }

        const updatedWriting = await prisma.writing.update({
            where: { id: writingId },
            data: { free: newFreeState },
        });

        if (newFreeState) {
            await prisma.story.update({
                where: { id: collectionId },
                data: { numFree: { increment: 1 } },
            });
        } else {
            await prisma.story.update({
                where: { id: collectionId },
                data: { numFree: { decrement: 1 } },
            });
        }

        return NextResponse.json({
            message: "Free state toggled successfully",
            free: updatedWriting.free,
        });
    } catch (error: any) {
        if (process.env.NODE_ENV!=="production") {
            console.error("Error toggling free state:", {
                message: error.message,
                stack: error.stack,
                code: error.code,
            });
        }
        return NextResponse.json({ message: "Failed to toggle free state" }, { status: 500 });
    }
}