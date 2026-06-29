import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../auth/[...nextauth]/route";
import { db } from "@/lib/dynamodb";
import { aiModel, generateTextWithRetry } from "@/lib/gemini";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const pk = `USER#${userId}`;

    const { role } = await req.json();

    if (!role) {
      return NextResponse.json({ error: "Role is required." }, { status: 400 });
    }

    const prompt = `You are an expert technical interviewer and HR manager.
Generate 3 interview questions for a student applying for a placement role as: "${role}".

The questions must include exactly:
1. One Technical question (covering core frameworks, coding logic, or system design relevant to "${role}").
2. One Behavioral question (assessing conflict resolution, teamwork, or leadership using the STAR context).
3. One HR question (evaluating motivation, cultural fit, or career alignment).

Format your output as a raw JSON array of objects with the following fields:
- "id": a string (e.g. "q1", "q2", "q3").
- "question": the question text.
- "type": string (either "technical", "behavioral", or "hr").
- "answer": ""
- "feedback": ""
- "score": null
- "modelAnswer": ""

Return ONLY the raw JSON array. Do not wrap the JSON output in markdown formatting (like \`\`\`json).`;

    let questions;
    try {
      const { text } = await generateTextWithRetry({
        model: aiModel,
        prompt,
      });
      const cleaned = text.replace(/```json/g, "").replace(/```/g, "").trim();
      questions = JSON.parse(cleaned);
    } catch (geminiError: any) {
      console.warn("Gemini interview generation failed or rate limited (e.g. 503). Using mock questions:", geminiError.message);
      questions = [
        {
          id: "q1",
          question: `Explain a challenging technical project you worked on for a ${role} position and the technical stack choices you made.`,
          type: "technical",
          answer: "",
          feedback: "",
          score: null,
          modelAnswer: "Focus on discussing the architecture, the specific problem, your individual contribution, and why you selected specific libraries.",
        },
        {
          id: "q2",
          question: "Describe a situation where you had a disagreement with a project team member. How did you resolve it?",
          type: "behavioral",
          answer: "",
          feedback: "",
          score: null,
          modelAnswer: "Use the STAR method: explain the Situation, the Task at hand, the Action you took to resolve it diplomatically, and the positive Result.",
        },
        {
          id: "q3",
          question: "Why do you want to join our campus placement cohort, and how do you see your skills aligned to a long term career here?",
          type: "hr",
          answer: "",
          feedback: "",
          score: null,
          modelAnswer: "Highlight how your personal interests align with development, showing curiosity and commitment to growth.",
        },
      ];
    }

    const sessionId = crypto.randomUUID();
    const interviewSession = {
      PK: pk,
      SK: `INTERVIEW#${sessionId}`,
      id: sessionId,
      role,
      questions,
      createdAt: new Date().toISOString(),
      status: "in-progress",
    };

    await db.put(interviewSession);

    return NextResponse.json(interviewSession);
  } catch (error: any) {
    console.error("Interview generate error:", error);
    return NextResponse.json({ error: "Failed to generate interview questions." }, { status: 500 });
  }
}
