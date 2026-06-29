"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  MessageSquare,
  FileText,
  UserCheck,
  Calendar,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Award,
  BookOpen,
  History,
  AlertTriangle,
} from "lucide-react";
import { Sidebar } from "@/components/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface DashboardMetrics {
  resumeCount: number;
  latestResumeScore: number | null;
  latestResumeName: string;
  interviewCount: number;
  averageInterviewScore: number | null;
  planCount: number;
  latestPlanExamDate: string;
  latestPlanSubjectCount: number;
  chatCount: number;
}

interface RecentChat {
  id: string;
  title: string;
  updatedAt: string;
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [recentChats, setRecentChats] = useState<RecentChat[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [warning, setWarning] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        const response = await fetch("/api/dashboard");
        if (!response.ok) throw new Error("Failed to load metrics");
        const data = await response.json();
        setMetrics(data.metrics);
        setRecentChats(data.recentChats || []);
        if (data.warning) setWarning(data.warning);
      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    }

    if (session) {
      fetchDashboardData();
    }
  }, [session]);

  const quickActions = [
    {
      title: "Chat with Gemini",
      description: "Ask technical questions, explain code blocks, or brainstorm essays.",
      href: "/chat",
      icon: MessageSquare,
      color: "text-violet-400 bg-violet-500/10 border-violet-500/20 hover:bg-violet-500/20",
    },
    {
      title: "Resume ATS Score",
      description: "Analyze your PDF resume for placement match and get suggestions.",
      href: "/resume",
      icon: FileText,
      color: "text-blue-400 bg-blue-500/10 border-blue-500/20 hover:bg-blue-500/20",
    },
    {
      title: "Mock Interview Prep",
      description: "Generate role-based mock questions and get instant AI scoring.",
      href: "/interview",
      icon: UserCheck,
      color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/20",
    },
    {
      title: "Study Schedule Planner",
      description: "Create an hourly dashboard study calendar matching exam targets.",
      href: "/planner",
      icon: Calendar,
      color: "text-amber-400 bg-amber-500/10 border-amber-500/20 hover:bg-amber-500/20",
    },
  ];

  return (
    <Sidebar>
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="relative rounded-2xl overflow-hidden border border-white/5 bg-gradient-to-r from-zinc-900 via-zinc-900 to-violet-950/20 p-6 md:p-8">
          <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-violet-600/10 blur-[80px] rounded-full pointer-events-none" />
          <div className="relative space-y-2">
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-400 text-xs font-medium">
              <Sparkles className="h-3.5 w-3.5" />
              <span>CampusAI Copilot Active</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white">
              Welcome back, {session?.user?.name || "Student"}!
            </h1>
            <p className="text-zinc-400 max-w-xl text-sm leading-relaxed">
              Supercharge your career prep today. Check your resume standing, run a placement simulation, or continue planning your exams.
            </p>
          </div>
        </div>

        {/* Warning notification */}
        {warning && (
          <div className="flex items-center space-x-3 p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 text-amber-400 text-sm">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>{warning}</span>
          </div>
        )}

        {/* Metrics Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Resume ATS */}
          <Card className="bg-zinc-900/20 border-white/5">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Resume Score</span>
              <Award className="h-4 w-4 text-blue-400" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="h-8 w-24 bg-zinc-800 animate-pulse rounded-lg mt-1" />
              ) : metrics?.latestResumeScore !== null && metrics?.latestResumeScore !== undefined ? (
                <div className="space-y-1">
                  <div className="text-2xl font-bold text-white">{metrics.latestResumeScore}%</div>
                  <p className="text-xs text-zinc-500 truncate">{metrics.latestResumeName}</p>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="text-xl font-bold text-zinc-500">Unscored</div>
                  <Link href="/resume" className="text-xs text-blue-400 hover:underline">
                    Upload resume
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Card 2: Interview Grader */}
          <Card className="bg-zinc-900/20 border-white/5">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Interview Rating</span>
              <TrendingUp className="h-4 w-4 text-emerald-400" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="h-8 w-24 bg-zinc-800 animate-pulse rounded-lg mt-1" />
              ) : metrics?.averageInterviewScore !== null && metrics?.averageInterviewScore !== undefined ? (
                <div className="space-y-1">
                  <div className="text-2xl font-bold text-white">{metrics.averageInterviewScore}/10</div>
                  <p className="text-xs text-zinc-500">Avg answer score ({metrics.interviewCount} mocks)</p>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="text-xl font-bold text-zinc-500">0 Mocks Run</div>
                  <Link href="/interview" className="text-xs text-emerald-400 hover:underline">
                    Practice interview
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Card 3: Study Planner */}
          <Card className="bg-zinc-900/20 border-white/5">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Study Plans</span>
              <BookOpen className="h-4 w-4 text-amber-400" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="h-8 w-24 bg-zinc-800 animate-pulse rounded-lg mt-1" />
              ) : metrics?.planCount && metrics.planCount > 0 ? (
                <div className="space-y-1">
                  <div className="text-2xl font-bold text-white">{metrics.planCount} Active</div>
                  <p className="text-xs text-zinc-500">
                    Next target: {new Date(metrics.latestPlanExamDate).toLocaleDateString()}
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="text-xl font-bold text-zinc-500">None</div>
                  <Link href="/planner" className="text-xs text-amber-400 hover:underline">
                    Create calendar
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Card 4: AI Chats */}
          <Card className="bg-zinc-900/20 border-white/5">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">AI Assistants</span>
              <MessageSquare className="h-4 w-4 text-violet-400" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="h-8 w-24 bg-zinc-800 animate-pulse rounded-lg mt-1" />
              ) : (
                <div className="space-y-1">
                  <div className="text-2xl font-bold text-white">{metrics?.chatCount || 0} Chats</div>
                  <Link href="/chat" className="text-xs text-violet-400 hover:underline">
                    Ask Gemini a question
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Core Quick Launcher */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-white tracking-wide">Quick Launcher</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {quickActions.map((action, idx) => {
              const Icon = action.icon;
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-white/5 bg-zinc-900/20 hover:bg-zinc-900/40 p-5 flex items-start space-x-4 transition duration-200 group hover:border-white/10"
                >
                  <div className={`p-3 rounded-xl border shrink-0 ${action.color} transition duration-200`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-white group-hover:text-violet-300 transition duration-200">
                      {action.title}
                    </h3>
                    <p className="text-xs text-zinc-400 mt-1 leading-normal">
                      {action.description}
                    </p>
                    <Link href={action.href} className="inline-flex items-center space-x-1.5 text-xs text-violet-400 hover:text-violet-300 font-semibold mt-3 group-hover:underline">
                      <span>Launch Tool</span>
                      <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Lower Row: Recent Chats & Activity Log */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent AI Chats */}
          <Card className="lg:col-span-2 bg-zinc-900/20 border-white/5 flex flex-col">
            <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-white/5 mb-4">
              <div className="flex items-center space-x-2">
                <History className="h-5 w-5 text-violet-400" />
                <CardTitle className="text-base font-bold">Recent Conversations</CardTitle>
              </div>
              <Link href="/chat">
                <Button variant="outline" size="sm" className="h-8 text-xs rounded-lg">
                  Open Chat
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-center">
              {isLoading ? (
                <div className="space-y-3">
                  <div className="h-10 bg-zinc-800 animate-pulse rounded-xl" />
                  <div className="h-10 bg-zinc-800 animate-pulse rounded-xl" />
                </div>
              ) : recentChats.length > 0 ? (
                <div className="space-y-2.5">
                  {recentChats.map((c) => (
                    <Link
                      key={c.id}
                      href={`/chat?session=${c.id}`}
                      className="flex items-center justify-between p-3 rounded-xl border border-white/5 bg-zinc-950/20 hover:bg-zinc-950/50 hover:border-white/10 transition duration-150"
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        <MessageSquare className="h-4 w-4 text-zinc-400 shrink-0" />
                        <span className="text-sm font-medium text-zinc-200 truncate pr-2">
                          {c.title || "Gemini Chat Session"}
                        </span>
                      </div>
                      <span className="text-xxs text-zinc-500 whitespace-nowrap">
                        {new Date(c.updatedAt).toLocaleDateString()}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <p className="text-sm text-zinc-500">No recent chat history found.</p>
                  <Link href="/chat" className="text-xs text-violet-400 hover:underline mt-1 inline-block">
                    Start a new conversation
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Tips / Activity Sidebar */}
          <Card className="bg-zinc-900/20 border-white/5">
            <CardHeader className="pb-3 border-b border-white/5 mb-4">
              <CardTitle className="text-base font-bold flex items-center space-x-2">
                <Sparkles className="h-5 w-5 text-amber-400" />
                <span>AI Tip of the Day</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 rounded-xl bg-violet-600/10 border border-violet-500/20 text-xs leading-relaxed text-zinc-300">
                <strong>Placement Hack:</strong> When tailoring your resume for ATS algorithms, ensure your skills section lists direct, exact keywords mentioned in the job description (e.g., use "PostgreSQL" rather than just "Databases"). Let the <strong>Resume Analyzer</strong> identify those missing matches.
              </div>
              <div className="p-4 rounded-xl bg-zinc-950/40 border border-white/5 text-xs leading-relaxed text-zinc-400">
                <strong>Study Hack:</strong> Spaced repetition helps double retention rates. Utilize the <strong>Study Planner</strong> to schedule active recall sessions 3 days before exam date to optimize grade scores.
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Sidebar>
  );
}
