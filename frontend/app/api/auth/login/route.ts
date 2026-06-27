import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const RS_PRI = process.env.ARS256_JWT_PRIVATE_KATE?.replace(/\\n/g, '\n') || 'jwt rs256 pri';
const HS_KEY = process.env.SHS256_JWT_SITE_RADAR || 'jwt hs256 key';

export async function POST(request: Request) {
  const { username, password } = await request.json();

  const user = await prisma.user.findUnique({ where: { username } });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
  }

  const token = jwt.sign({ 
    userId: user.id,
    username: user.username, 
    publicName:user.display }, RS_PRI, { algorithm:"RS256", expiresIn: '168h' });
  const csrfToken = jwt.sign({ csrf: true }, HS_KEY, { expiresIn: '24h' });

  const resp = NextResponse.json({ 
    token, 
    userId: user.id,
    publicName:user.display,
    username: user.username });

  resp.cookies.set("authToken",token,{
    httpOnly:true,
    secure:true,
    sameSite:"strict",
    maxAge:60*60*24*7
  });

  resp.cookies.set("csrfToken",csrfToken,{
    httpOnly:true,
    secure:true,
    sameSite:"strict",
    maxAge:60*60*24
  });
  return resp;
}
