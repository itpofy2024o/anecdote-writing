import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

const RS_PUB = process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, '\n') || 'jwt rs256 pub';

export async function GET(request: Request) {
    const cookieStore = cookies();
    const token = cookieStore.get('authToken')?.value;

    if (token) {
        let decoded: any;
        try {
            decoded = jwt.verify(token, RS_PUB);
        } catch (error) {
            return NextResponse.json({ message: 'Invalid token' }, { status: 403 });
        }

        const userId = decoded.userId;

        try {
            // Fetch user and the specific subscription with plan details using subscriptionId
            const user = await prisma.user.findUnique({
                where: { id: userId },
                include: {
                    subscription: {
                        where: { userId: userId }, // Ensure we get the subscription for this user
                        orderBy: { createdAt: 'desc' },
                        take: 1, // Limit to one subscription (should be unique via subscriptionId)
                        include: {
                            planChosen: true,
                        },
                    },
                },
            });

            if (!user) {
                return NextResponse.json({ message: 'User not found' }, { status: 404 });
            }

            // Extract the first (and only) subscription, or use defaults if none
            const subscription = user.subscription && user.subscription.length > 0 ? user.subscription[0] : null;
            const responseData = subscription
                ? {
                      preColLim: subscription.preColLim,
                      ownColLim: subscription.ownColLim,
                      ownWdLim: subscription.ownWdLim,
                      planId: subscription.planId,
                      subscriptionId: subscription.id,
                      name: subscription.planChosen.name,
                      price: subscription.planChosen.price,
                      ownWdUp: subscription.planChosen.ownWdUp,
                      ownColUp: subscription.planChosen.ownColUp,
                      preColUp: subscription.planChosen.preColUp,
                  }
                : {
                      preColLim: 0,
                      ownColLim: null,
                      ownWdLim: 0,
                      planId: null,
                      subscriptionId: null,
                      name: null,
                      price: 0,
                      ownWdUp: 0,
                      ownColUp: null,
                      preColUp: 0,
                  };

            return NextResponse.json(responseData, { status: 200 });
        } catch (error: any) {
            if (process.env.NODE_ENV !== 'production') {
                console.error('Error fetching user data:', error);
            }
            return NextResponse.json({ message: 'Error fetching user data' }, { status: 500 });
        }
    } else {
        return NextResponse.json({ message: 'No token provided' }, { status: 401 });
    }
}