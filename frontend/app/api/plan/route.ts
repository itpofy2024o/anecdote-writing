import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const plan = await prisma.plan.findMany({
      select: {
        id: true,
        price:true,
        name:true,
        ownColLim: true,
        ownWdLim: true
      },
    });

    if (!plan) {
      return NextResponse.json({ message: "plan not found" }, { status: 404 });
    }

    return NextResponse.json(plan);
  } catch (error) {
    return NextResponse.json({ message: "Error fetching plan" }, { status: 500 });
  }
}
