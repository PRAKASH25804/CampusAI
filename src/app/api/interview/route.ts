import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";
import { db } from "@/lib/dynamodb";

// GET: Fetch all interview sessions or details of a specific session
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const pk = `USER#${userId}`;
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("sessionId");

    if (sessionId) {
      const interview = await db.get(pk, `INTERVIEW#${sessionId}`);
      if (!interview) {
        return NextResponse.json({ error: "Interview session not found." }, { status: 404 });
      }
      return NextResponse.json(interview);
    }

    // Get all sessions
    const sessions = await db.queryByPK(pk, "INTERVIEW#");
    // Sort by createdAt desc
    const sorted = sessions.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return NextResponse.json(sorted);
  } catch (error: any) {
    console.error("Fetch interviews error:", error);
    return NextResponse.json({ error: "Failed to fetch interviews." }, { status: 500 });
  }
}
