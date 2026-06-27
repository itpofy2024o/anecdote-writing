import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  const id = parseInt(params.id, 10);

  if (isNaN(id)) {
    return NextResponse.json({ message: "Invalid content ID" }, { status: 400 });
  }

  try {
    const freeCount = await prisma.writing.count({
      where: {
        storyId: id,
        free: true,
      },
    });

    return NextResponse.json({ freeCount });
  } catch (error) {
    return NextResponse.json({ message: "Error fetching fiction" }, { status: 500 });
  }
}
