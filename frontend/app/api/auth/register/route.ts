import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { validatePassword } from '@/utils/validationPassword';

const RS_PRI = process.env.ARS256_JWT_PRIVATE_KATE?.replace(/\\n/g, '\n') || 'jwt rs256 pri';
const HS_KEY = process.env.SHS256_JWT_SITE_RADAR || 'jwt hs256 key';

export async function POST(req: Request) {
  const { username, display, password, crypto } = await req.json();

  const existingUserInCreator = await prisma.user.findUnique({
    where: { username },
  });

  if (existingUserInCreator) {
    return NextResponse.json({ error: 'Username already exists in Creator' }, { status: 409 });
  }

  const existingDisplayedNameInCreator = await prisma.user.findUnique({
    where: { display },
  });

  if (existingDisplayedNameInCreator) {
    return NextResponse.json({ error: 'DisplayedName already exists in Creator' }, { status: 409 });
  }

  if (!validatePassword(password)) {
    return NextResponse.json(
      { error: 'Password must have at least 7 characters, one uppercase and one lowercase letter' },
      { status: 400 }
    );
  }

  // Hash the password
  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    // Create a new creator
    let newCreator;
    if (crypto!=="") {
      newCreator = await prisma.user.create({
        data: {
          username,
          display,
          password: hashedPassword,
          cryptoAddress: crypto
        },
      });
    } else {
      newCreator = await prisma.user.create({
        data: {
          username,
          display,
          password: hashedPassword,
        },
      });
    }

    const token = jwt.sign(
      {
        userId: newCreator.id,
        username: newCreator.username,
        publicName: newCreator.display
      },
      RS_PRI,
      { algorithm: "RS256", expiresIn: '168h' }
    );

    const csrfToken = jwt.sign({ csrf: true }, HS_KEY, { expiresIn: '24h' });

    const resp = NextResponse.json({
      message: 'User registered successfully',
      token,
      userId: newCreator.id, publicName: display, username: username
    }, { status: 201 });

    resp.cookies.set("authToken", token, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      maxAge: 60 * 60 * 24 * 7,
    });
    resp.cookies.set("csrfToken", csrfToken, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      maxAge: 60 * 60 * 24,
    });

    return resp;
  } catch (error) {
    return NextResponse.json({ error: 'User already exists' }, { status: 400 });
  }
}
