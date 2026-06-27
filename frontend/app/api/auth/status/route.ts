import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import {cookies}from "next/headers";

const RS_PUB = process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, '\n') || 'jwt rs256 pub';

export async function GET(request: Request) {
    const cookieStore = cookies();
    const token = cookieStore.get('authToken')?.value;
    var status = false;

    if (!token) {
        return NextResponse.json({ authStatus:status });
    }

    let decoded: any;
    try {
        decoded = jwt.verify(token, RS_PUB);
        status = true;
    } catch (error) {
        return NextResponse.json({ message: 'Invalid token' }, { status: 403 }); // Forbidden
    }
    
    const userId = decoded.userId;

    return NextResponse.json({ authStatus:status, loggedUserId:userId });
}