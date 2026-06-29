"use client";

import React, { useState, useEffect } from "react";
import {
  UserCheck,
  Award,
  BookOpen,
  ArrowRight,
  TrendingUp,
  Brain,
  Sparkles,
  ClipboardList,
  AlertCircle,
  Play,
  RotateCcw,
  CheckCircle,
} from "lucide-react";
import { Sidebar } from "@/components/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

interface Question {
  id: string;
  question: string;
  type: "technical" | "behavioral" | "hr";
  answer: string;
  feedback: string;
  score: number | null;
  modelAnswer: string;
}

interface InterviewSession {
  id: string;
  role: string;
  questions: Question[];
  createdAt: string;
  status: "in-progress" | "completed";
}

export default function InterviewPage() {
  const { toast } = useToast();
  
  const [role, setRole] = useState("Software Engineer");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [activeSession, setActiveSession] = useState<InterviewSession | null>(null);
  
  // Interactive flow states
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState("");
  const [showExplanation, setShowExplanation] = useState(false);

  // Load previous interviews
  const loadSessions = async () => {
    try {
      const res = await fetch("/api/interview");
      if (res.ok) {
        const data = await res.json();
        setSessions(data);
      }
    } catch (err) {
      console.error("Failed to load interview sessions:", err);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const startMockInterview = async () => {
    setIsLoading(true);
    toast("Generating custom questions for your role...", "info", "Interviewer Setting Up");
    
    try {
      const response = await fetch("/api/interview/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });

      if (!response.ok) throw new Error("Generation failed");

      const sessionData = await response.json();
      toast("Interview questions generated successfully!", "success", "Let's Begin");
      setActiveSession(sessionData);
      setCurrentQuestionIndex(0);
      setUserAnswer("");
      setShowExplanation(false);
      loadSessions();
    } catch (err) {
      console.error(err);
      toast("Failed to setup mock interview. Try again.", "error", "Setup Error");
    } finally {
      setIsLoading(false);
    }
  };

  const submitAnswer = async () => {
    if (!activeSession) return;
    if (!userAnswer.trim()) {
      toast("Please type your response before submitting.", "error");
      return;
    }

    setIsSubmitting(true);
    toast("Grading answer and generating model solutions...", "info", "AI Evaluating");

    const currentQuestion = activeSession.questions[currentQuestionIndex];

    try {
      const response = await fetch("/api/interview/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: activeSession.id,
          questionId: currentQuestion.id,
          answer: userAnswer,
        }),
      });

      if (!response.ok) throw new Error("Evaluation failed");

      const updatedSession = await response.json();
      setActiveSession(updatedSession);
      setShowExplanation(true);
      toast("Response graded!", "success", "Grading Complete");
      loadSessions();
    } catch (err) {
      console.error(err);
      toast("Failed to submit response. Try again.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNext = () => {
    if (!activeSession) return;
    setUserAnswer("");
    setShowExplanation(false);
    
    if (currentQuestionIndex < activeSession.questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
    }
  };

  const handleReviewSession = async (sessionToReview: InterviewSession) => {
    setActiveSession(sessionToReview);
    setCurrentQuestionIndex(0);
    setUserAnswer("");
    setShowExplanation(sessionToReview.status === "completed" || sessionToReview.questions[0].score !== null);
  };

  const calculateAverageScore = (questions: Question[]) => {
    let sum = 0;
    let count = 0;
    questions.forEach((q) => {
      if (q.score !== null && q.score !== undefined) {
        sum += q.score;
        count++;
      }
    });
    return count > 0 ? (sum / count).toFixed(1) : "0.0";
  };

  const getQuestionTypeLabel = (type: string) => {
    switch (type) {
      case "technical":
        return "Technical Assessment";
      case "behavioral":
        return "Behavioral (STAR Method)";
      case "hr":
        return "HR & Culture Fit";
      default:
        return "General Question";
    }
  };

  const getScoreColor = (score: number | null) => {
    if (score === null) return "text-zinc-500";
    if (score >= 8) return "text-emerald-400";
    if (score >= 6) return "text-amber-400";
    return "text-red-400";
  };

  // Determine active view state
  const isInterviewFinished = activeSession?.status === "completed" || 
    (activeSession && activeSession.questions.every((q) => q.score !== null));

  return (
    <Sidebar>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Main Work Area (Left/Center) */}
        <div className="lg:col-span-3 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <UserCheck className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">Placement Interview Simulator</h1>
                <p className="text-xs text-zinc-400">Practice questions, get immediate feedback, and review model answers</p>
              </div>
            </div>
            {activeSession && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveSession(null)}
                className="h-9 text-xs rounded-xl"
              >
                Exit Session
              </Button>
            )}
          </div>

          {/* Setup view (no active session) */}
          {!activeSession ? (
            <Card className="bg-zinc-900/20 border-white/5 max-w-2xl">
              <CardHeader>
                <div className="flex items-center space-x-2 text-violet-400 mb-2">
                  <Brain className="h-5 w-5" />
                  <span className="text-xs font-semibold uppercase tracking-wider">AI Interactive Prep</span>
                </div>
                <CardTitle className="text-xl font-bold">Configure Mock Interview</CardTitle>
                <CardDescription>Select your target role to generate customized HR, behavioral, and technical placement challenges.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xxs font-bold text-zinc-400 uppercase tracking-wider pl-1">Target Placement Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    disabled={isLoading}
                    className="flex h-11 w-full rounded-xl border border-white/10 bg-zinc-950/40 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition duration-200"
                  >
                    <option value="Software Engineer">Software Engineer</option>
                    <option value="AI Engineer">AI Engineer</option>
                    <option value="Data Analyst">Data Analyst</option>
                    <option value="Product Manager">Product Manager</option>
                    <option value="UI/UX Designer">UI/UX Designer</option>
                  </select>
                </div>
              </CardContent>
              <CardFooter>
                <Button
                  onClick={startMockInterview}
                  className="w-full font-semibold rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 shadow-emerald-500/10 hover:from-emerald-500 hover:to-teal-500 border-emerald-500/30 group"
                  isLoading={isLoading}
                >
                  <Play className="h-4 w-4 mr-2" />
                  Start Placement Simulation
                  <ArrowRight className="h-4 w-4 ml-2 transition-transform group-hover:translate-x-1" />
                </Button>
              </CardFooter>
            </Card>
          ) : isInterviewFinished ? (
            /* Interview Finished Summary View */
            <div className="space-y-6">
              <Card className="bg-zinc-900/20 border-white/5 border-emerald-500/20 bg-gradient-to-r from-zinc-900 via-zinc-900 to-emerald-950/15">
                <CardContent className="pt-6 flex flex-col md:flex-row items-center justify-between gap-6">
                  <div className="space-y-2 text-center md:text-left">
                    <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-semibold">
                      <CheckCircle className="h-3.5 w-3.5" />
                      <span>Interview Complete</span>
                    </div>
                    <h2 className="text-xl font-bold text-white">Evaluation Scorecard: {activeSession.role}</h2>
                    <p className="text-xs text-zinc-400 max-w-md leading-normal">
                      Excellent work completing the simulation. Review the graded feedback and exemplary answers below to perfect your answers.
                    </p>
                  </div>
                  <div className="flex flex-col items-center justify-center border border-white/5 bg-zinc-950/40 p-5 rounded-2xl shrink-0 text-center w-36 h-36">
                    <span className="text-4xl font-extrabold text-white">
                      {calculateAverageScore(activeSession.questions)}
                    </span>
                    <span className="text-xxs font-bold text-zinc-500 uppercase tracking-widest mt-1">Average Grade</span>
                  </div>
                </CardContent>
              </Card>

              <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider pl-1">Detailed Breakdown</h3>

              <div className="space-y-4">
                {activeSession.questions.map((q, idx) => (
                  <Card key={q.id} className="bg-zinc-900/10 border-white/5">
                    <CardHeader className="pb-2 flex flex-row items-start justify-between">
                      <div className="space-y-1">
                        <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 text-xxs font-semibold uppercase tracking-wide">
                          Q{idx + 1} • {getQuestionTypeLabel(q.type)}
                        </span>
                        <CardTitle className="text-base font-bold pt-1">{q.question}</CardTitle>
                      </div>
                      <span className={`text-lg font-bold shrink-0 pl-4 ${getScoreColor(q.score)}`}>
                        {q.score}/10
                      </span>
                    </CardHeader>
                    <CardContent className="space-y-4 text-xs pt-0">
                      <div className="space-y-1.5 border-t border-white/5 pt-3">
                        <span className="font-bold text-zinc-400">Your Answer:</span>
                        <p className="text-zinc-300 italic bg-zinc-950/20 p-3 rounded-xl border border-white/5 leading-relaxed">
                          "{q.answer || "[No answer provided]"}"
                        </p>
                      </div>
                      <div className="space-y-1.5">
                        <span className="font-bold text-emerald-400 flex items-center space-x-1.5">
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>AI Recruiter Feedback:</span>
                        </span>
                        <p className="text-zinc-300 leading-normal">{q.feedback}</p>
                      </div>
                      <div className="space-y-1.5">
                        <span className="font-bold text-violet-400 flex items-center space-x-1.5">
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>Model Exemplary Answer:</span>
                        </span>
                        <p className="text-zinc-300 bg-zinc-950/40 p-4 rounded-xl border border-white/5 leading-relaxed">
                          {q.modelAnswer}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="flex justify-center">
                <Button
                  onClick={() => setActiveSession(null)}
                  className="px-8 font-semibold rounded-xl"
                  variant="outline"
                >
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Try Another Mock Role
                </Button>
              </div>
            </div>
          ) : (
            /* Interactive Q&A view (in-progress) */
            <div className="space-y-6">
              {/* Progress and status */}
              <div className="flex items-center justify-between text-xs text-zinc-400 bg-zinc-950/30 border border-white/5 p-3 rounded-xl">
                <span>
                  Question {currentQuestionIndex + 1} of {activeSession.questions.length}
                </span>
                <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 font-semibold uppercase text-xxs tracking-wider">
                  {getQuestionTypeLabel(activeSession.questions[currentQuestionIndex].type)}
                </span>
              </div>

              {/* Question card */}
              <Card className="bg-zinc-900/20 border-white/5 p-6 space-y-4">
                <h3 className="text-lg font-bold text-white leading-snug">
                  {activeSession.questions[currentQuestionIndex].question}
                </h3>
              </Card>

              {/* Answer submission block */}
              {!showExplanation ? (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xxs font-bold text-zinc-400 uppercase tracking-wider pl-1">Your Response</label>
                    <textarea
                      placeholder="Type your response here. For behavioral questions, structure it with Situation, Task, Action, and Result (STAR method)..."
                      value={userAnswer}
                      onChange={(e) => setUserAnswer(e.target.value)}
                      rows={6}
                      disabled={isSubmitting}
                      className="w-full rounded-xl border border-white/10 bg-zinc-950/40 p-4 text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition duration-200"
                    />
                  </div>
                  <Button
                    onClick={submitAnswer}
                    className="w-full font-semibold rounded-xl bg-gradient-to-r from-emerald-600 to-indigo-600 hover:from-emerald-500 hover:to-indigo-500 shadow-lg shadow-emerald-500/5 border-emerald-500/20"
                    isLoading={isSubmitting}
                  >
                    Submit Response
                  </Button>
                </div>
              ) : (
                /* Graded explanation block */
                <div className="space-y-6">
                  <Card className="bg-zinc-900/10 border-white/5">
                    <CardHeader className="pb-3 border-b border-white/5 mb-4 flex flex-row items-center justify-between">
                      <div className="flex items-center space-x-2 text-emerald-400">
                        <TrendingUp className="h-5 w-5" />
                        <span className="text-sm font-bold">Grader Evaluation</span>
                      </div>
                      <span className={`text-xl font-extrabold ${getScoreColor(activeSession.questions[currentQuestionIndex].score)}`}>
                        {activeSession.questions[currentQuestionIndex].score}/10
                      </span>
                    </CardHeader>
                    <CardContent className="space-y-4 text-xs">
                      <div className="space-y-1">
                        <span className="font-bold text-zinc-400">Your Response:</span>
                        <p className="text-zinc-300 italic bg-zinc-950/20 p-3 rounded-xl border border-white/5 leading-relaxed">
                          "{activeSession.questions[currentQuestionIndex].answer}"
                        </p>
                      </div>
                      <div className="space-y-1">
                        <span className="font-bold text-emerald-400 flex items-center space-x-1">
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>AI Feedback:</span>
                        </span>
                        <p className="text-zinc-300 leading-relaxed">
                          {activeSession.questions[currentQuestionIndex].feedback}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <span className="font-bold text-violet-400 flex items-center space-x-1">
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>Model Perfect Response:</span>
                        </span>
                        <p className="text-zinc-300 bg-zinc-950/40 p-4 rounded-xl border border-white/5 leading-relaxed">
                          {activeSession.questions[currentQuestionIndex].modelAnswer}
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  <Button
                    onClick={
                      currentQuestionIndex < activeSession.questions.length - 1
                        ? handleNext
                        : async () => {
                            // Finish session: reload history list
                            loadSessions();
                          }
                    }
                    className="w-full font-semibold rounded-xl bg-gradient-to-r from-zinc-800 to-zinc-700 hover:from-zinc-700 hover:to-zinc-600 border-zinc-700/50"
                  >
                    {currentQuestionIndex < activeSession.questions.length - 1
                      ? "Next Question"
                      : "Finish and View Summary"}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Previous Mock sessions (Right Sidebar) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Placement History</span>
          </div>

          <div className="space-y-2.5 overflow-y-auto max-h-[calc(100vh-12rem)]">
            {sessions.length > 0 ? (
              sessions.map((s) => (
                <div
                  key={s.id}
                  onClick={() => handleReviewSession(s)}
                  className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                    activeSession?.id === s.id
                      ? "bg-emerald-600/15 text-emerald-400 border-emerald-500/20"
                      : "border-white/5 bg-zinc-950/20 hover:bg-zinc-950/40 text-zinc-400 hover:text-white"
                  }`}
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <ClipboardList className="h-4.5 w-4.5 shrink-0" />
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-semibold truncate max-w-[130px]">
                        {s.role}
                      </span>
                      <span className="text-xxs text-zinc-500 truncate">
                        {new Date(s.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  {s.status === "completed" || s.questions.every((q) => q.score !== null) ? (
                    <span className="text-xs font-bold text-emerald-400 shrink-0 pl-1">
                      {calculateAverageScore(s.questions)}/10
                    </span>
                  ) : (
                    <span className="text-xxs font-semibold bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded shrink-0 pl-1">
                      Pending
                    </span>
                  )}
                </div>
              ))
            ) : (
              <div className="text-center py-8 border border-dashed border-white/5 rounded-xl text-zinc-600 text-xs">
                No past sessions found.
              </div>
            )}
          </div>
        </div>
      </div>
    </Sidebar>
  );
}
