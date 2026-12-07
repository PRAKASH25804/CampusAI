import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";
import { db } from "@/lib/dynamodb";

export interface PublicFeedbackItem {
  id: string;
  name: string;
  role: string;
  rating: number;
  comment: string;
  createdAt: string;
}

// GET /api/feedback: Fetch 5-star featured reviews + summary stats from DynamoDB
export async function GET() {
  try {
    const items = await db.queryByPK("FEEDBACK#ALL", "REVIEW#");

    const sortedAll = items.sort(
      (a, b) =>
        new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );

    const totalCount = sortedAll.length;
    const sumRatings = sortedAll.reduce((acc, item) => acc + Number(item.rating || 0), 0);
    const averageRating = totalCount > 0 ? Number((sumRatings / totalCount).toFixed(1)) : 5.0;

    // Only 5-star feedback is publicly displayed on the feedback page
    const fiveStarReviews: PublicFeedbackItem[] = sortedAll
      .filter((item) => Number(item.rating) === 5)
      .map((item) => ({
        id: item.id,
        name: item.name || "CampusAI User",
        role: item.role || "Student",
        rating: 5,
        comment: item.comment || "",
        createdAt: item.createdAt,
      }));

    return NextResponse.json({
      reviews: fiveStarReviews,
      stats: {
        totalCount,
        fiveStarCount: fiveStarReviews.length,
        averageRating,
      },
    });
  } catch (error) {
    console.error("Fetch feedback error:", error);
    return NextResponse.json(
      { error: "Failed to load feedback." },
      { status: 500 }
    );
  }
}

// POST /api/feedback: Persist user feedback (1-5 stars) to AWS DynamoDB
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const body = await req.json();

    const rating = Math.round(Number(body?.rating));
    const comment = typeof body?.comment === "string" ? body.comment.trim() : "";
    const rawName = typeof body?.name === "string" ? body.name.trim() : "";
    const rawRole = typeof body?.role === "string" ? body.role.trim() : "";

    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "Please select a rating between 1 and 5 stars." },
        { status: 400 }
      );
    }

    if (comment.length < 3 || comment.length > 500) {
      return NextResponse.json(
        { error: "Feedback message must be between 3 and 500 characters." },
        { status: 400 }
      );
    }

    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const createdAt = new Date().toISOString();
    const name = rawName.slice(0, 60) || session?.user?.name || "CampusAI User";
    const role = rawRole.slice(0, 50) || "Student";

    const item = {
      PK: "FEEDBACK#ALL",
      SK: `REVIEW#${createdAt}#${id}`,
      id,
      name,
      role,
      rating,
      comment,
      userId: (session?.user as any)?.id || null,
      createdAt,
    };

    await db.put(item);

    return NextResponse.json(
      {
        success: true,
        publishedToWall: rating === 5,
        review:
          rating === 5
            ? {
                id,
                name,
                role,
                rating,
                comment,
                createdAt,
              }
            : null,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Submit feedback error:", error);
    return NextResponse.json(
      { error: "Failed to submit feedback." },
      { status: 500 }
    );
  }
}
