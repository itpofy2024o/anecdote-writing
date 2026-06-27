import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const name = searchParams.get("username");

    if (!name) {
      return NextResponse.json({ message: "username is required" }, { status: 400 });
    }
    // Fetch the user with purchase details
    const user = await prisma.user.findUnique({
      where: { username: name },
    });

    if (!user) {
      return NextResponse.json({ existed:false }, { status: 200 });
    } else if (user) {
      return NextResponse.json({ existed:true }, { status: 200 });
    }
  } catch (error: any) {
    if (process.env.NODE_ENV!=="production") {
      console.error(`Failed`, error.stack);
    }
    return NextResponse.json({ message: "Failed" }, { status: 500 });
  }
}