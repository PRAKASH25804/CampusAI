import NextAuth, { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { db } from "@/lib/dynamodb";
import { verifyPassword } from "@/lib/auth-utils";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Please enter your email and password.");
        }

        const email = credentials.email.toLowerCase().trim();
        const pk = `USER#${email}`;
        
        try {
          const user = await db.get(pk, "METADATA");
          if (!user) {
            throw new Error("No user found with this email.");
          }

          const isValid = verifyPassword(credentials.password, user.passwordHash);
          if (!isValid) {
            throw new Error("Incorrect password.");
          }

          return {
            id: user.id,
            name: user.name,
            email: user.email,
          };
        } catch (error: any) {
          console.error("Auth authorize error:", error);
          throw new Error(error.message || "Authentication failed.");
        }
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.name = user.name;
        token.email = user.email;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).name = token.name;
        (session.user as any).email = token.email;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions);

export async function GET(req: Request, context: any) {
  // Bridge Next.js 16 Promise-based params for NextAuth compatibility
  const resolvedParams = context?.params instanceof Promise ? await context.params : context?.params;
  return handler(req, { ...context, params: resolvedParams });
}

export async function POST(req: Request, context: any) {
  const resolvedParams = context?.params instanceof Promise ? await context.params : context?.params;
  return handler(req, { ...context, params: resolvedParams });
}
