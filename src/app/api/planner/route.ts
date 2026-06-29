import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";
import { db } from "@/lib/dynamodb";
import { aiModel, generateTextWithRetry } from "@/lib/gemini";
import crypto from "crypto";

// GET: Fetch all study plans for the user
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const pk = `USER#${userId}`;

    const plans = await db.queryByPK(pk, "PLAN#");
    // Sort by createdAt desc
    const sorted = plans.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return NextResponse.json(sorted);
  } catch (error: any) {
    console.error("Fetch plans error:", error);
    return NextResponse.json({ error: "Failed to fetch study plans." }, { status: 500 });
  }
}

// POST: Generate study schedule using Gemini and persist to AWS DynamoDB
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const pk = `USER#${userId}`;

    const { subjects, dailyHours, examDate } = await req.json();

    if (!subjects || !dailyHours || !examDate) {
      return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
    }

    const subjectsList = Array.isArray(subjects)
      ? subjects
      : subjects.split(",").map((s: string) => s.trim()).filter(Boolean);

    if (subjectsList.length === 0) {
      return NextResponse.json({ error: "At least one subject is required." }, { status: 400 });
    }

    const today = new Date();
    const exam = new Date(examDate);
    const timeDiff = exam.getTime() - today.getTime();
    const daysRemaining = Math.max(1, Math.ceil(timeDiff / (1000 * 3600 * 24)));
    
    // Cap schedule generation at 14 days to keep completion fast and clean
    const scheduleLength = Math.min(daysRemaining, 14);

    const prompt = `You are an expert academic advisor and scheduler.
Create a detailed, day-by-day study schedule for a college student preparing for exams.
Subjects to study: ${JSON.stringify(subjectsList)}
Available hours per day: ${dailyHours} hours
Days remaining until exam: ${daysRemaining} days.
Create a calendar for the next ${scheduleLength} days.

For each day, allocate a logical subject and list 2-3 specific topics they should study, ensuring equal and organized coverage across all subjects.
Include a lighter revision day on the final day before the exam.

Format your output as a raw JSON object containing:
- "schedule": an array of objects, where each object represents one day and contains:
  - "day": number (e.g. 1, 2, 3...)
  - "date": string (formatted like "MMM DD", e.g. "Jun 30")
  - "subject": string (the subject assigned for this day)
  - "topics": array of strings (2-3 specific subtopics to cover)
  - "duration": number (study hours, e.g. ${dailyHours})

Return ONLY the raw JSON object. Do not wrap the JSON output in markdown formatting (like \`\`\`json).`;

    let scheduleResult;
    try {
      const { text } = await generateTextWithRetry({
        model: aiModel,
        prompt,
      });
      const cleaned = text.replace(/```json/g, "").replace(/```/g, "").trim();
      scheduleResult = JSON.parse(cleaned);
    } catch (geminiError: any) {
      console.warn("Gemini study plan generation failed or rate limited (e.g. 503). Using mock schedule:", geminiError.message);
      
      // Fallback schedule generator
      const fallbackSchedule = [];
      const tempDate = new Date();
      for (let i = 1; i <= scheduleLength; i++) {
        tempDate.setDate(tempDate.getDate() + 1);
        const subIndex = (i - 1) % subjectsList.length;
        fallbackSchedule.push({
          day: i,
          date: tempDate.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
          subject: subjectsList[subIndex],
          topics: ["Core concepts review", "Practice standard questions", "Solve past papers"],
          duration: Number(dailyHours),
        });
      }
      scheduleResult = { schedule: fallbackSchedule };
    }

    const planId = crypto.randomUUID();
    const studyPlanItem = {
      PK: pk,
      SK: `PLAN#${planId}`,
      id: planId,
      subjects: subjectsList,
      dailyHours: Number(dailyHours),
      examDate,
      schedule: scheduleResult.schedule || [],
      createdAt: new Date().toISOString(),
    };

    await db.put(studyPlanItem);

    return NextResponse.json(studyPlanItem);
  } catch (error: any) {
    console.error("Study plan generate error:", error);
    return NextResponse.json({ error: "Failed to generate study plan." }, { status: 500 });
  }
}

// DELETE: Delete a study plan
export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const pk = `USER#${userId}`;
    const { searchParams } = new URL(req.url);
    const planId = searchParams.get("planId");

    if (!planId) {
      return NextResponse.json({ error: "Plan ID is required." }, { status: 400 });
    }

    await db.delete(pk, `PLAN#${planId}`);
    return NextResponse.json({ message: "Study plan deleted successfully." });
  } catch (error: any) {
    console.error("Delete plan error:", error);
    return NextResponse.json({ error: "Failed to delete study plan." }, { status: 500 });
  }
}
