"use client";

import React, { useState, useEffect } from "react";
import {
  Calendar as CalendarIcon,
  BookOpen,
  Clock,
  Sparkles,
  ArrowRight,
  PlusCircle,
  Trash2,
  AlertCircle,
  Layers,
  CheckSquare,
} from "lucide-react";
import { Sidebar } from "@/components/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

interface StudyDay {
  day: number;
  date: string;
  subject: string;
  topics: string[];
  duration: number;
}

interface StudyPlan {
  id: string;
  subjects: string[];
  dailyHours: number;
  examDate: string;
  schedule: StudyDay[];
  createdAt: string;
}

export default function PlannerPage() {
  const { toast } = useToast();

  const [subjectsInput, setSubjectsInput] = useState("");
  const [dailyHours, setDailyHours] = useState("4");
  const [examDate, setExamDate] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [plans, setPlans] = useState<StudyPlan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<StudyPlan | null>(null);

  // Load previous study plans
  const loadPlans = async () => {
    try {
      const res = await fetch("/api/planner");
      if (res.ok) {
        const data = await res.json();
        setPlans(data);
        if (data.length > 0 && !selectedPlan) {
          setSelectedPlan(data[0]);
        }
      }
    } catch (err) {
      console.error("Failed to load plans:", err);
    }
  };

  useEffect(() => {
    loadPlans();
  }, []);

  const generatePlan = async () => {
    if (!subjectsInput.trim()) {
      toast("Please enter your subjects.", "error");
      return;
    }
    if (!dailyHours || Number(dailyHours) <= 0) {
      toast("Please enter a valid number of study hours.", "error");
      return;
    }
    if (!examDate) {
      toast("Please select an exam date.", "error");
      return;
    }

    setIsLoading(true);
    toast("AI is compiling your calendar schedule...", "info", "Creating Plan");

    try {
      const response = await fetch("/api/planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjects: subjectsInput,
          dailyHours: Number(dailyHours),
          examDate,
        }),
      });

      if (!response.ok) throw new Error("Planner generation failed");

      const planData = await response.json();
      toast("Study planner generated successfully!", "success");
      setSelectedPlan(planData);
      loadPlans();
      // Reset input form
      setSubjectsInput("");
      setExamDate("");
    } catch (err) {
      console.error(err);
      toast("Failed to generate plan. Try again.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const deletePlan = async (idToDelete: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    if (!confirm("Are you sure you want to delete this study plan?")) return;

    try {
      const response = await fetch(`/api/planner?planId=${idToDelete}`, {
        method: "DELETE",
      });

      if (response.ok) {
        toast("Study plan deleted.", "success");
        setPlans((prev) => prev.filter((p) => p.id !== idToDelete));
        if (selectedPlan?.id === idToDelete) {
          setSelectedPlan(null);
        }
      } else {
        toast("Failed to delete plan.", "error");
      }
    } catch (err) {
      console.error(err);
      toast("Error deleting plan.", "error");
    }
  };

  const getSubjectColorDot = (subjName: string, subjectsList: string[]) => {
    const idx = subjectsList.indexOf(subjName);
    const colors = [
      "bg-violet-500",
      "bg-blue-500",
      "bg-emerald-500",
      "bg-amber-500",
      "bg-pink-500",
      "bg-rose-500",
    ];
    return idx !== -1 ? colors[idx % colors.length] : "bg-zinc-500";
  };

  return (
    <Sidebar>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Workspace panel (Left/Center) */}
        <div className="lg:col-span-3 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                <CalendarIcon className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">Study Planner</h1>
                <p className="text-xs text-zinc-400">Generate optimized daily study tasks and subtopic tracks</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Input Config Card */}
            <Card className="bg-zinc-900/20 border-white/5 md:col-span-1 h-fit">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold">Configure Study Calendar</CardTitle>
                <CardDescription>Enter course details to layout hours</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xxs font-bold text-zinc-400 uppercase tracking-wider pl-1">Subjects (Comma Separated)</label>
                  <textarea
                    placeholder="Operating Systems, DBMS, Machine Learning"
                    value={subjectsInput}
                    onChange={(e) => setSubjectsInput(e.target.value)}
                    disabled={isLoading}
                    rows={3}
                    className="w-full rounded-xl border border-white/10 bg-zinc-950/40 p-3 text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition duration-200"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xxs font-bold text-zinc-400 uppercase tracking-wider pl-1">Available Study Hours/Day</label>
                  <Input
                    type="number"
                    min="1"
                    max="12"
                    placeholder="4"
                    value={dailyHours}
                    onChange={(e) => setDailyHours(e.target.value)}
                    disabled={isLoading}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xxs font-bold text-zinc-400 uppercase tracking-wider pl-1">Target Exam Date</label>
                  <Input
                    type="date"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    disabled={isLoading}
                  />
                </div>

                <Button
                  onClick={generatePlan}
                  className="w-full font-semibold rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 shadow-amber-500/10 hover:from-amber-500 hover:to-orange-500 border-amber-500/30 group"
                  isLoading={isLoading}
                >
                  Generate Calendar
                  <ArrowRight className="h-4 w-4 ml-2 transition-transform group-hover:translate-x-1" />
                </Button>
              </CardContent>
            </Card>

            {/* Display Active Calendar Grid */}
            <div className="md:col-span-2 space-y-4">
              {selectedPlan ? (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 rounded-xl border border-white/5 bg-zinc-900/10 gap-3">
                    <div className="space-y-1">
                      <h2 className="text-sm font-bold text-white flex items-center space-x-1.5">
                        <Layers className="h-4 w-4 text-amber-400" />
                        <span>Active Study Calendar</span>
                      </h2>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {selectedPlan.subjects.map((subj, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 text-xxs font-semibold"
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${getSubjectColorDot(subj, selectedPlan.subjects)}`} />
                            <span>{subj}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xxs font-bold text-zinc-500 uppercase block">Target Exam</span>
                      <span className="text-xs font-semibold text-white">
                        {new Date(selectedPlan.examDate).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* Daily list */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[calc(100vh-22rem)] overflow-y-auto pr-1">
                    {selectedPlan.schedule.map((day) => (
                      <Card key={day.day} className="bg-zinc-900/20 border-white/5 p-4 flex flex-col justify-between hover:border-white/10 transition duration-200">
                        <div className="space-y-3">
                          <div className="flex justify-between items-center border-b border-white/5 pb-2">
                            <span className="text-xxs font-bold text-zinc-500 uppercase">Day {day.day}</span>
                            <span className="text-xxs text-zinc-300 font-semibold bg-zinc-800 px-2 py-0.5 rounded">
                              {day.date}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center space-x-2">
                              <span className={`h-2 w-2 rounded-full shrink-0 ${getSubjectColorDot(day.subject, selectedPlan.subjects)}`} />
                              <h4 className="text-sm font-bold text-white truncate">{day.subject}</h4>
                            </div>
                            
                            <div className="space-y-1.5 pl-4 pt-1.5">
                              {day.topics.map((topic, tIdx) => (
                                <div key={tIdx} className="flex items-start space-x-2 text-xxs text-zinc-400">
                                  <CheckSquare className="h-3 w-3 text-zinc-600 shrink-0 mt-0.5" />
                                  <span>{topic}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center space-x-1.5 text-xxs font-semibold text-zinc-500 mt-4 border-t border-white/5 pt-2">
                          <Clock className="h-3.5 w-3.5" />
                          <span>Allocate: {day.duration} hours</span>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              ) : (
                <Card className="bg-zinc-900/20 border-white/5 flex flex-col items-center justify-center p-12 text-center text-zinc-500 h-80">
                  <BookOpen className="h-10 w-10 text-zinc-600 mb-2" />
                  <p className="text-sm">No study planner loaded.</p>
                  <p className="text-xxs text-zinc-600 mt-1">Configure subjects on the left to generate schedule tasks.</p>
                </Card>
              )}
            </div>
          </div>
        </div>

        {/* Previous Plans Sidebar (Right Sidebar) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Plan Library</span>
          </div>

          <div className="space-y-2.5 overflow-y-auto max-h-[calc(100vh-12rem)]">
            {plans.length > 0 ? (
              plans.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setSelectedPlan(p)}
                  className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                    selectedPlan?.id === p.id
                      ? "bg-amber-600/15 text-amber-400 border-amber-500/20"
                      : "border-white/5 bg-zinc-950/20 hover:bg-zinc-950/40 text-zinc-400 hover:text-white"
                  }`}
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <CalendarIcon className="h-4.5 w-4.5 shrink-0" />
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-semibold truncate max-w-[130px]">
                        {p.subjects.slice(0, 2).join(", ")}
                        {p.subjects.length > 2 && "..."}
                      </span>
                      <span className="text-xxs text-zinc-500 truncate">
                        Exam: {new Date(p.examDate).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => deletePlan(p.id, e)}
                    className="text-zinc-600 hover:text-red-400 p-1 rounded transition shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            ) : (
              <div className="text-center py-8 border border-dashed border-white/5 rounded-xl text-zinc-600 text-xs">
                No past planners found.
              </div>
            )}
          </div>
        </div>
      </div>
    </Sidebar>
  );
}
