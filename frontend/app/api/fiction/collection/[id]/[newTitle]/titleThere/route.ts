import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

const RS_PUB =
    process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, "\n") ||
    "jwt rs256 pub";

export async function GET(
    request: Request,
    { params }: { params: { id: string; newTitle: string } }
) {
    const cookieStore = cookies();
    const token = cookieStore.get("authToken")?.value;
    if (token) {
        let decoded: any;
        try {
            decoded = jwt.verify(token, RS_PUB);
        } catch (error) {
            return NextResponse.json({ message: "Invalid token" }, { status: 403 });
        }

        try {
            const collectionId = parseInt(params.id);
            const newName = params.newTitle;
            if (isNaN(collectionId)) {
                return NextResponse.json({ message: "Invalid story ID" }, { status: 400 });
            }
            if (!newName) {
                return NextResponse.json({ message: "No new title" }, { status: 400 });
            }
            const thisFiction = await prisma.story.findUnique({
                where: { id: collectionId },
                include: {
                    author: true,
                    chapters: {
                        select: { title: true }
                    }
                },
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

            const existingChapter = await prisma.writing.findFirst({
                where: {
                    storyId: collectionId,
                    title: newName,
                },
            });

            if (existingChapter) {
                return NextResponse.json(
                    { existed: true },
                );
            } else {
                return NextResponse.json(
                    { existed: false },
                );
            }

        } catch (error: any) {
            return NextResponse.json({ message: "Failed to check title" }, { status: 500 });
        }
    }
}