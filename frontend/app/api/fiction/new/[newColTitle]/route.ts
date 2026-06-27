import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

const RS_PUB =
    process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, "\n") ||
    "jwt rs256 pub";

export async function GET(
    request: Request,
    { params }: { params: { newColTitle: string } }
) {
    const cookieStore = cookies();
    const token = cookieStore.get("authToken")?.value;

    if (!token) {
        return NextResponse.json({ message: "No token provided" }, { status: 401 });
    }
    if (token) {
        let decoded: any;
        try {
            decoded = jwt.verify(token, RS_PUB);
        } catch (error) {
            return NextResponse.json({ message: "Invalid token" }, { status: 403 });
        }

        try {
            const newName = params.newColTitle;
            if (!newName) {
                return NextResponse.json({ message: "No new title" }, { status: 400 });
            }
            const thisFiction = await prisma.story.findFirst({
                where: { title: newName },
            });

            if (!thisFiction) {
                return NextResponse.json(
                    { existed: false },
                );
            } else {
                return NextResponse.json(
                    { existed: true },
                );
            }
        } catch (error: any) {
            return NextResponse.json({ message: "Failed to check title" }, { status: 500 });
        }
    }
}