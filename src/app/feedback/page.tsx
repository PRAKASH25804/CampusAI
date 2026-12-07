"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Star,
  Send,
  Sparkles,
  ArrowLeft,
  MessageSquareHeart,
  Award,
  CheckCircle2,
} from "lucide-react";
import { Sidebar } from "@/components/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { triggerHaptic } from "@/lib/android-bridge";

interface FeedbackReview {
  id: string;
  name: string;
  role: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface FeedbackStats {
  totalCount: number;
  fiveStarCount: number;
  averageRating: number;
}

export default function FeedbackPage() {
  const { data: session } = useSession();
  const { toast } = useToast();

  const [reviews, setReviews] = useState<FeedbackReview[]>([]);
  const [stats, setStats] = useState<FeedbackStats>({
    totalCount: 0,
    fiveStarCount: 0,
    averageRating: 5.0,
  });
  const [isLoading, setIsLoading] = useState(true);

  const [name, setName] = useState("");
  const [role, setRole] = useState("Student");
  const [rating, setRating] = useState(5);
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (session?.user?.name && !name) {
      setName(session.user.name);
    }
  }, [session?.user?.name, name]);

  const loadFeedback = async () => {
    try {
      const res = await fetch("/api/feedback");
      if (res.ok) {
        const data = await res.json();
        setReviews(data.reviews || []);
        if (data.stats) setStats(data.stats);
      }
    } catch (err) {
      console.error("Failed to fetch feedback:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadFeedback();
  }, []);

  const handleStarSelect = (star: number) => {
    setRating(star);
    triggerHaptic(star === 5 ? "success" : "light");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) {
      triggerHaptic("error");
      toast("Please write a short feedback message.", "error");
      return;
    }

    setIsSubmitting(true);
    triggerHaptic("medium");

    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || session?.user?.name || "CampusAI User",
          role: role.trim() || "Student",
          rating,
          comment: comment.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        triggerHaptic("error");
        toast(data.error || "Could not submit feedback.", "error");
        return;
      }

      triggerHaptic("success");
      setComment("");
      if (data.publishedToWall && data.review) {
        setReviews((prev) => [data.review, ...prev]);
        setStats((prev) => ({
          totalCount: prev.totalCount + 1,
          fiveStarCount: prev.fiveStarCount + 1,
          averageRating: prev.averageRating,
        }));
        toast("Thank you for the 5-star review! Featured below.", "success");
      } else {
        setStats((prev) => ({
          ...prev,
          totalCount: prev.totalCount + 1,
        }));
        toast("Thank you for your feedback! Saved to help improve CampusAI.", "success");
      }
    } catch (err) {
      console.error(err);
      triggerHaptic("error");
      toast("Network error while submitting feedback.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeStars = hoveredStar ?? rating;

  const content = (
    <div className="space-y-8">
      {/* Page Hero Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-600/15 border border-violet-500/20 text-violet-300 text-xs font-medium mb-3">
            <MessageSquareHeart className="h-3.5 w-3.5" />
            <span>Community Feedback</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
            Share Your Experience
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Rate CampusAI and explore verified 5-star highlights from students and reviewers.
          </p>
        </div>

        {/* Summary Stats */}
        <div className="flex items-center gap-3">
          <div className="px-4 py-2.5 rounded-2xl bg-zinc-900/50 border border-white/10 text-center">
            <div className="flex items-center justify-center gap-1 text-amber-400 font-bold text-lg">
              <Star className="h-4 w-4 fill-amber-400" />
              <span>{stats.fiveStarCount}</span>
            </div>
            <div className="text-[11px] text-zinc-400">5-Star Reviews</div>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-zinc-900/50 border border-white/10 text-center">
            <div className="flex items-center justify-center gap-1 text-emerald-400 font-bold text-lg">
              <Award className="h-4 w-4" />
              <span>{stats.averageRating.toFixed(1)}</span>
            </div>
            <div className="text-[11px] text-zinc-400">Avg Rating</div>
          </div>
        </div>
      </div>

      {/* Main Split: Submit Form + 5-Star Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Submit Feedback Card */}
        <Card className="lg:col-span-5 bg-zinc-900/40 border-white/10 rounded-3xl backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="text-lg text-white flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-violet-400" />
              <span>Leave Feedback</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Interactive Star Rating */}
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-2">
                  Your Rating
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const filled = star <= activeStars;
                    return (
                      <motion.button
                        key={star}
                        type="button"
                        whileTap={{ scale: 0.85 }}
                        whileHover={{ scale: 1.12 }}
                        onMouseEnter={() => setHoveredStar(star)}
                        onMouseLeave={() => setHoveredStar(null)}
                        onClick={() => handleStarSelect(star)}
                        aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                        className="p-1.5 rounded-xl bg-white/5 border border-white/10 transition"
                      >
                        <Star
                          className={`h-6 w-6 transition-colors ${
                            filled
                              ? "text-amber-400 fill-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.45)]"
                              : "text-zinc-600"
                          }`}
                        />
                      </motion.button>
                    );
                  })}
                  <span className="ml-2 text-xs font-medium text-zinc-300">
                    {activeStars === 5 ? "Loved it!" : `${activeStars} / 5`}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Your Name
                  </label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Johnson"
                    maxLength={60}
                    className="rounded-xl bg-zinc-950/60 border-white/10 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-zinc-950/60 border border-white/10 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                  >
                    <option value="Student">Student</option>
                    <option value="Interviewer">Interviewer</option>
                    <option value="Developer">Developer</option>
                    <option value="Mentor">Mentor</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Your Review
                </label>
                <textarea
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share what you liked about CampusAI..."
                  maxLength={500}
                  className="w-full p-3 rounded-2xl bg-zinc-950/60 border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none"
                />
                <div className="text-[11px] text-zinc-500 text-right mt-1">
                  {comment.length}/500
                </div>
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-2xl h-11 bg-violet-600 hover:bg-violet-500 text-white font-medium flex items-center justify-center gap-2"
              >
                <Send className="h-4 w-4" />
                <span>{isSubmitting ? "Submitting..." : "Submit Feedback"}</span>
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Featured 5-Star Wall */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-amber-400" />
              <span>Featured 5-Star Reviews</span>
            </h2>
            <span className="text-xs text-zinc-400">
              Showing {reviews.length} five-star {reviews.length === 1 ? "review" : "reviews"}
            </span>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-36 rounded-3xl bg-zinc-900/40 border border-white/10 animate-pulse"
                />
              ))}
            </div>
          ) : reviews.length === 0 ? (
            <Card className="bg-zinc-900/40 border-white/10 rounded-3xl">
              <CardContent className="p-8 text-center space-y-2">
                <Star className="h-8 w-8 text-amber-400 mx-auto opacity-80" />
                <p className="text-sm font-medium text-white">
                  No 5-star reviews yet — be the first!
                </p>
                <p className="text-xs text-zinc-400">
                  Submit a 5-star review on the left to feature it here.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <AnimatePresence>
                {reviews.map((item) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <Card className="h-full bg-zinc-900/40 border-white/10 rounded-3xl backdrop-blur-xl hover:border-white/20 transition">
                      <CardContent className="p-5 flex flex-col justify-between h-full space-y-4">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  className="h-3.5 w-3.5 text-amber-400 fill-amber-400"
                                />
                              ))}
                            </div>
                            <span className="text-[11px] text-zinc-500">
                              {new Date(item.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-sm text-zinc-200 leading-relaxed">
                            &ldquo;{item.comment}&rdquo;
                          </p>
                        </div>

                        <div className="flex items-center gap-3 pt-3 border-t border-white/5">
                          <div className="h-8 w-8 rounded-full bg-violet-600/25 border border-violet-500/25 flex items-center justify-center text-xs font-bold text-violet-300 shrink-0">
                            {item.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">
                              {item.name}
                            </div>
                            <div className="text-[11px] text-zinc-400 truncate">
                              {item.role}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (session) {
    return <Sidebar>{content}</Sidebar>;
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      <header className="px-6 py-4 flex items-center justify-between border-b border-white/5 bg-zinc-950/70 backdrop-blur-xl sticky top-0 z-40">
        <Link
          href="/"
          onClick={() => triggerHaptic("light")}
          className="inline-flex items-center gap-2 text-sm text-zinc-300 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to CampusAI</span>
        </Link>
        <Link href="/login">
          <Button size="sm" variant="outline" className="rounded-xl">
            Sign In
          </Button>
        </Link>
      </header>
      <main className="flex-1 p-5 pb-24 md:p-10 max-w-6xl mx-auto w-full">
        {content}
      </main>
    </div>
  );
}
