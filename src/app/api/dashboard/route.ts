import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";
import { db } from "@/lib/dynamodb";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const pk = `USER#${userId}`;

    // Query DynamoDB entities
    const [resumes, plans, interviews, chats] = await Promise.all([
      db.queryByPK(pk, "RESUME#"),
      db.queryByPK(pk, "PLAN#"),
      db.queryByPK(pk, "INTERVIEW#"),
      db.queryByPK(pk, "CHAT#"),
    ]);

    // Calculate resume stats
    const resumeCount = resumes.length;
    let latestResumeScore = null;
    let latestResumeName = "";
    if (resumeCount > 0) {
      const sorted = [...resumes].sort(
        (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
      );
      latestResumeScore = sorted[0].atsScore;
      latestResumeName = sorted[0].fileName;
    }

    // Calculate interview stats
    const interviewCount = interviews.length;
    let averageInterviewScore = null;
    if (interviewCount > 0) {
      let sum = 0;
      let count = 0;
      interviews.forEach((itm) => {
        if (itm.questions && Array.isArray(itm.questions)) {
          itm.questions.forEach((q: any) => {
            if (q.score !== undefined) {
              sum += q.score;
              count++;
            }
          });
        }
      });
      if (count > 0) {
        averageInterviewScore = Math.round(sum / count);
      }
    }

    // Calculate planner stats
    const planCount = plans.length;
    let latestPlanSubjectCount = 0;
    let latestPlanExamDate = "";
    if (planCount > 0) {
      const sorted = [...plans].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      latestPlanExamDate = sorted[0].examDate;
      latestPlanSubjectCount = sorted[0].subjects ? sorted[0].subjects.length : 0;
    }

    // Return metrics
    return NextResponse.json({
      metrics: {
        resumeCount,
        latestResumeScore,
        latestResumeName,
        interviewCount,
        averageInterviewScore,
        planCount,
        latestPlanExamDate,
        latestPlanSubjectCount,
        chatCount: chats.length,
      },
      recentChats: chats
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 3)
        .map((c) => ({
          id: c.id,
          title: c.title,
          updatedAt: c.updatedAt,
        })),
    });
  } catch (error: any) {
    console.error("Dashboard API Error:", error);
    // During local development build check, if DynamoDB credentials are not yet configured,
    // let's return a safe mock state so the dashboard page works cleanly out-of-the-box.
    if (error.message && error.message.includes("AWS credentials")) {
      return NextResponse.json({
        metrics: {
          resumeCount: 0,
          latestResumeScore: null,
          latestResumeName: "",
          interviewCount: 0,
          averageInterviewScore: null,
          planCount: 0,
          latestPlanExamDate: "",
          latestPlanSubjectCount: 0,
          chatCount: 0,
        },
        recentChats: [],
        warning: "AWS DynamoDB is not yet configured. Dashboard is running in demo mode.",
      });
    }

    return NextResponse.json(
      { error: "Failed to fetch dashboard metrics." },
      { status: 500 }
    );
  }
}
