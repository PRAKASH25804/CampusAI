import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";
import { db } from "@/lib/dynamodb";
import { aiModel } from "@/lib/gemini";
import { streamText, convertToModelMessages } from "ai";

// GET handler: fetch all chat sessions or a single chat session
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
      // Get single chat session
      const chat = await db.get(pk, `CHAT#${sessionId}`);
      if (!chat) {
        return NextResponse.json({ error: "Chat session not found." }, { status: 404 });
      }
      return NextResponse.json(chat);
    }

    // Get all chat sessions for user
    const chats = await db.queryByPK(pk, "CHAT#");
    // Sort by updatedAt desc
    const sortedChats = chats
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .map((c) => ({
        id: c.id,
        title: c.title,
        updatedAt: c.updatedAt,
        createdAt: c.createdAt,
      }));

    return NextResponse.json(sortedChats);
  } catch (error: any) {
    console.error("Fetch chats error:", error);
    return NextResponse.json({ error: "Failed to fetch chat history." }, { status: 500 });
  }
}

// Helper to safely extract text from user messages in different AI SDK versions
function getMessageText(message: any): string {
  if (typeof message?.content === "string") return message.content;
  if (message?.parts && Array.isArray(message.parts)) {
    return message.parts
      .filter((part: any) => part.type === "text")
      .map((part: any) => part.text)
      .join("\n");
  }
  return "";
}

// POST handler: stream chat completions and persist to DynamoDB
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const pk = `USER#${userId}`;
    
    const { messages, sessionId, title } = await req.json();
    console.log("Incoming messages:", JSON.stringify(messages, null, 2));

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: "Messages are required." }, { status: 400 });
    }

    if (!sessionId) {
      return NextResponse.json({ error: "Session ID is required." }, { status: 400 });
    }

    const lastMessage = messages[messages.length - 1];
    console.log("lastMessage:", lastMessage);
    console.log("getMessageText(lastMessage):", getMessageText(lastMessage));
    const sk = `CHAT#${sessionId}`;

    // Get existing chat to preserve created time
    const existingChat = await db.get(pk, sk);
    const createdAt = existingChat?.createdAt || new Date().toISOString();
    
    const lastMessageText = getMessageText(lastMessage);
    const chatTitle = title || existingChat?.title || lastMessageText.slice(0, 40) || "New Chat";

    const converted = await convertToModelMessages(messages);
    console.log("Converted messages:", JSON.stringify(converted, null, 2));

    console.log("Starting stream...");
    
    try {
      // Setup Vercel AI SDK text stream
      const result = streamText({
        model: aiModel,
        system: `You are CampusAI, a helpful, encouraging, and intelligent college academic and career assistant.
You help students with coursework explanations, coding concepts, placement interview advice, study suggestions, and career navigation.
Format your responses beautifully in GitHub Flavored Markdown. Ensure code snippets have correct programming language highlights.
Keep answers structured, concise, and professional.`,
        messages: converted,
        onFinish: async ({ text }) => {
          console.log("onFinish fired");
          console.log("Generated text:", text);
          
          // Build the complete list of messages including user message and final AI completion
          const updatedMessages = [
            ...messages.slice(0, -1),
            {
              role: lastMessage.role,
              content: getMessageText(lastMessage),
              id: lastMessage.id || Math.random().toString(),
              createdAt: lastMessage.createdAt || new Date().toISOString(),
            },
            {
              role: "assistant",
              content: text,
              id: Math.random().toString(),
              createdAt: new Date().toISOString(),
            },
          ];

          // Save conversation history to AWS DynamoDB
          const chatItem = {
            PK: pk,
            SK: sk,
            id: sessionId,
            title: chatTitle,
            messages: updatedMessages,
            createdAt,
            updatedAt: new Date().toISOString(),
          };

          try {
            await db.put(chatItem);
            console.log("Saved chat:", sessionId);
            const verify = await db.get(pk, sk);
            console.log("Verify:", verify ? "Found in DB" : "Not Found");
          } catch (dbErr) {
            console.error("Failed to save chat to DynamoDB onFinish:", dbErr);
          }
        },
      });

      console.log("Stream created successfully");
      console.log("streamText OK");

      return result.toTextStreamResponse();
    } catch (err) {
      console.error("Error in streamText execution:", err);
      throw err;
    }
  } catch (error: any) {
    console.error("Chat completion error:", error);
    return NextResponse.json({ error: "Something went wrong in the chat stream." }, { status: 500 });
  }
}

// DELETE handler: delete a chat session
export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const pk = `USER#${userId}`;
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("sessionId");

    if (!sessionId) {
      return NextResponse.json({ error: "Session ID is required." }, { status: 400 });
    }

    await db.delete(pk, `CHAT#${sessionId}`);
    return NextResponse.json({ message: "Chat deleted successfully." });
  } catch (error: any) {
    console.error("Delete chat error:", error);
    return NextResponse.json({ error: "Failed to delete chat session." }, { status: 500 });
  }
}
