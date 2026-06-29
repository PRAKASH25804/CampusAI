import { NextResponse } from "next/server";
import { db } from "@/lib/dynamodb";
import { hashPassword } from "@/lib/auth-utils";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const { name, email, password } = await req.json();

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Name, email, and password are required." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();
    const pk = `USER#${normalizedEmail}`;

    // Check if user exists
    const existingUser = await db.get(pk, "METADATA");
    if (existingUser) {
      return NextResponse.json(
        { error: "User with this email already exists." },
        { status: 400 }
      );
    }

    const passwordHash = hashPassword(password);
    const userId = crypto.randomUUID();

    const newUser = {
      PK: pk,
      SK: "METADATA",
      id: userId,
      name,
      email: normalizedEmail,
      passwordHash,
      createdAt: new Date().toISOString(),
    };

    await db.put(newUser);

    return NextResponse.json(
      {
        message: "User registered successfully.",
        user: { id: userId, name, email: normalizedEmail },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Signup error:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
