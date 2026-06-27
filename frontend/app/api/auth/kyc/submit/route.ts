import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import AWS from "aws-sdk";
import sharp from "sharp";

const RS_PUB = process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, "\n") || "jwt rs256 pub";

export async function POST(request: Request) {
  const cookieStore = cookies();
  const token = cookieStore.get("authToken")?.value;
  if (!token) {
    return NextResponse.json({ message: "No token provided" }, { status: 401 });
  }

  let decoded: any;
  try {
    if (process.env.NODE_ENV !== "production") {
      console.log("Verifying JWT token");
    }
    decoded = jwt.verify(token, RS_PUB);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error("JWT verification failed:", error.stack);
    }
    return NextResponse.json({ message: "Invalid token" }, { status: 403 });
  }

  try {
    const userId = typeof decoded.userId === "string" ? parseInt(decoded.userId) : decoded.userId;
    if (isNaN(userId)) {
      return NextResponse.json({ message: "Invalid user ID in token" }, { status: 403 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    if (user.kycVerified) {
      return NextResponse.json({ message: "KYC already verified" }, { status: 400 });
    }

    const formData = await request.formData();
    const realName = formData.get("realName") as string;
    const email = formData.get("email") as string;
    const idCard = formData.get("idCard") as File;
    const selfie = formData.get("selfie") as File;

    if (!email?.trim()) {
      return NextResponse.json({ message: "email is required" }, { status: 400 });
    }

    if (!email?.trim().endsWith(".com")&&!email?.trim().endsWith(".net")&&!email?.trim().endsWith(".me")) {
      return NextResponse.json({ message: "only com .net .me email is permitted" }, { status: 400 });
    }

    if (!realName?.trim()) {
      return NextResponse.json({ message: "Legal name is required" }, { status: 400 });
    }
    if (!idCard || !["image/png", "image/jpeg"].includes(idCard.type)) {
      return NextResponse.json({ message: "Valid ID card image (PNG/JPG) is required" }, { status: 400 });
    }
    if (!selfie || !["image/png", "image/jpeg"].includes(selfie.type)) {
      return NextResponse.json({ message: "Valid selfie image (PNG/JPG) is required" }, { status: 400 });
    }

    // Initialize AWS S3 client for Backblaze B2
    const bucketName = process.env.AWS_BUCKET_NAME!;
    const s3 = new AWS.S3({
      region: process.env.AWS_BUCKET_REGION,
      endpoint: process.env.AWS_BUCKET_ENDPOINT,
      accessKeyId: process.env.AWS_ACCESS_KEY,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      s3ForcePathStyle: true,
      signatureVersion: "v4",
    });
    const s3Url = process.env.AWS_PUBLIC_S3_URL!;

    // Create folder name: realname + YYYYMMDDHHMM
    const sanitizedRealName = realName.replace(/[^a-zA-Z0-9]/g, "");
    const now = new Date();
    const timestamp = now
      .toISOString()
      .replace(/[^0-9]/g, "")
      .slice(0, 12); // YYYYMMDDHHMM
    const folder = `kyc/${sanitizedRealName}${timestamp}/`;

    // Function to upload to B2 with retry logic
    const uploadToAWS = async (buffer: Buffer, fileName: string): Promise<string> => {
      const filePath = `${folder}${fileName}`;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const params = {
            Bucket: bucketName,
            Key: filePath,
            Body: buffer,
            ContentType: "image/webp",
          };
          await s3.upload(params).promise();
          return `${s3Url}/${filePath}`;
        } catch (error: any) {
          if (attempt === 3) {
            throw new Error(`Failed to upload ${filePath} after 3 attempts: ${error.message}`);
          }
          if (process.env.NODE_ENV !== "production") {
            console.warn(`Upload attempt ${attempt} failed for ${filePath}: ${error.message}`);
          }
          await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
        }
      }
      throw new Error(`Failed to upload ${filePath} after 3 attempts`);
    };

    // Process and upload ID card
    const idCardBuffer = Buffer.from(await idCard.arrayBuffer());
    const idCardWebp = await sharp(idCardBuffer).webp({ quality: 80 }).toBuffer();
    const idCardUrl = await uploadToAWS(idCardWebp, "idCard.webp");

    // Process and upload selfie
    const selfieBuffer = Buffer.from(await selfie.arrayBuffer());
    const selfieWebp = await sharp(selfieBuffer).webp({ quality: 80 }).toBuffer();
    const selfieUrl = await uploadToAWS(selfieWebp, "selfie.webp");

    // Update user with KYC details
    await prisma.user.update({
      where: { id: userId },
      data: {
        realname: realName,
        idCard: idCardUrl,
        selfie: selfieUrl,
        contact: email,
        contactOn: true,
        kycSubmittedAt: now,
        kycVerifiedAt: now,
        kycVerified: true,
      },
    });

    return NextResponse.json({ message: "KYC submitted and verified successfully" }, { status: 200 });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error("KYC submission failed:", error.stack);
    }
    return NextResponse.json({ message: `Failed to submit KYC: ${error.message}` }, { status: 500 });
  }
}