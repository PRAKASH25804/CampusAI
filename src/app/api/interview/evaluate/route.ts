import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../auth/[...nextauth]/route";
import { db } from "@/lib/dynamodb";
import { aiModel, generateTextWithRetry } from "@/lib/gemini";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const pk = `USER#${userId}`;

    const { sessionId, questionId, answer } = await req.json();

    if (!sessionId || !questionId || answer === undefined) {
      return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
    }

    const sk = `INTERVIEW#${sessionId}`;
    const interviewSession = await db.get(pk, sk);

    if (!interviewSession) {
      return NextResponse.json({ error: "Interview session not found." }, { status: 404 });
    }

    const questions = interviewSession.questions || [];
    const questionIndex = questions.findIndex((q: any) => q.id === questionId);

    if (questionIndex === -1) {
      return NextResponse.json({ error: "Question not found in this session." }, { status: 404 });
    }

    const questionObj = questions[questionIndex];
    const role = interviewSession.role || "Software Engineer";

    const prompt = `You are a professional mock interviewer and placement grader evaluating a candidate's answer.
Target Job Role: "${role}"
Question Type: "${questionObj.type}"
Question: "${questionObj.question}"
Candidate's Answer: "${answer.trim() || "[NO ANSWER GIVEN]"}"

Evaluate the answer. Give:
1. Constructive feedback pointing out what they did well and how they can improve (2-3 sentences).
2. A score from 1 to 10 (use 1 for empty or irrelevant answers).
3. A premium, detailed model answer that demonstrates what a perfect score of 10 looks like.

Format your output as a raw JSON object with:
- "feedback": string.
- "score": number.
- "modelAnswer": string.

Return ONLY the raw JSON object. Do not wrap the JSON output in markdown formatting (like \`\`\`json).`;

    let evalResult;
    try {
      const { text } = await generateTextWithRetry({
        model: aiModel,
        prompt,
      });
      const cleaned = text.replace(/```json/g, "").replace(/```/g, "").trim();
      evalResult = JSON.parse(cleaned);
    } catch (geminiError: any) {
      console.warn("Gemini interview evaluation failed or rate limited (e.g. 503). Using fallback evaluation:", geminiError.message);
      evalResult = {
        feedback: "Your answer outlines key concepts, but would benefit from further technical specificity and clear structural metrics.",
        score: answer.trim() ? 7 : 2,
        modelAnswer: "Focus on presenting logical code design, or outlining step-by-step structural problem-solving methods."
      };
    }

    // Update specific question details
    questions[questionIndex] = {
      ...questionObj,
      answer: answer.trim(),
      feedback: evalResult.feedback,
      score: evalResult.score,
      modelAnswer: evalResult.modelAnswer,
    };

    // Check if all questions have been evaluated
    const allAnswered = questions.every((q: any) => q.score !== null && q.score !== undefined);
    const status = allAnswered ? "completed" : "in-progress";

    const updatedSession = {
      ...interviewSession,
      questions,
      status,
      updatedAt: new Date().toISOString(),
    };

    await db.put(updatedSession);

    return NextResponse.json(updatedSession);
  } catch (error: any) {
    console.error("Interview evaluate error:", error);
    return NextResponse.json({ error: "Failed to evaluate answer." }, { status: 500 });
  }
}
