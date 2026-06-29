"use client";

import React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";
import {
  GraduationCap,
  MessageSquare,
  FileText,
  UserCheck,
  Calendar,
  ArrowRight,
  Sparkles,
  Zap,
  Shield,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  const { data: session } = useSession();

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" as const } },
  };

  const features = [
    {
      icon: MessageSquare,
      title: "AI Chat Assistant",
      description: "Chat with Gemini to resolve complex concepts, brainstorm essay topics, or explain code steps.",
      color: "from-violet-500 to-fuchsia-500",
    },
    {
      icon: FileText,
      title: "Resume Analyzer",
      description: "Upload your PDF resume to receive a real-time ATS score evaluation, missing skill gaps, and styling tips.",
      color: "from-blue-500 to-indigo-500",
    },
    {
      icon: UserCheck,
      title: "Interview Prep Simulator",
      description: "Practice technical, behavioral, and HR questions tailored to your target job role. Receive AI grading and model answers.",
      color: "from-emerald-500 to-teal-500",
    },
    {
      icon: Calendar,
      title: "Study Calendar Planner",
      description: "Generate structured study timelines by inputting your course list, available study hours, and exam date.",
      color: "from-amber-500 to-orange-500",
    },
  ];

  const testimonials = [
    {
      name: "Alex Johnson",
      role: "Computer Science Junior",
      text: "The Mock Interview simulator helped me land my summer software engineering internship. The AI feedback on my behavioral answers was incredibly precise!",
      stars: 5,
    },
    {
      name: "Sarah Miller",
      role: "Business Administration Senior",
      text: "The Resume Analyzer is magic. I adjusted my resume according to the ATS suggestions, and my interview call rates increased immediately.",
      stars: 5,
    },
    {
      name: "David Chen",
      role: "Electrical Engineering Freshman",
      text: "Study Planner literally saved my final exams week. It broke down 3 subjects into hourly tasks that made preparing stress-free.",
      stars: 5,
    },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-violet-600/10 blur-[150px] rounded-full pointer-events-none -z-10" />
      <div className="absolute bottom-10 right-1/4 w-[600px] h-[600px] bg-indigo-600/10 blur-[150px] rounded-full pointer-events-none -z-10" />

      {/* Header */}
      <header className="px-6 py-5 md:px-12 flex items-center justify-between border-b border-white/5 bg-zinc-950/60 backdrop-blur-md sticky top-0 z-40">
        <Link href="/" className="flex items-center space-x-2">
          <GraduationCap className="h-8 w-8 text-violet-500 animate-pulse" />
          <span className="font-bold text-xl tracking-wider bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
            CampusAI
          </span>
        </Link>
        <div className="flex items-center space-x-4">
          {session ? (
            <Link href="/dashboard">
              <Button variant="default">Go to Dashboard</Button>
            </Link>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost">Sign In</Button>
              </Link>
              <Link href="/signup">
                <Button variant="default">Sign Up</Button>
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section className="px-6 md:px-12 pt-20 pb-16 flex flex-col items-center text-center max-w-4xl mx-auto z-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full border border-violet-500/20 bg-violet-500/5 text-violet-400 text-xs font-semibold mb-6 tracking-wide uppercase"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Your Complete Academic & Placement Sidekick</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-4xl md:text-6xl font-extrabold tracking-tight leading-none mb-6"
        >
          Supercharge Your College Success with{" "}
          <span className="bg-gradient-to-r from-violet-400 via-indigo-400 to-fuchsia-400 bg-clip-text text-transparent">
            CampusAI
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-lg md:text-xl text-zinc-400 max-w-2xl mb-8 leading-relaxed"
        >
          Master your coursework, craft ATS-optimized resumes, practice simulated mock interviews, and build automated study schedules in seconds.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex flex-col sm:flex-row gap-4 w-full justify-center"
        >
          <Link href={session ? "/dashboard" : "/signup"}>
            <Button size="lg" className="w-full sm:w-auto text-base font-semibold group rounded-xl">
              Get Started Free
              <ArrowRight className="ml-2 h-5 w-5 transition-transform duration-200 group-hover:translate-x-1" />
            </Button>
          </Link>
          <a href="#features">
            <Button size="lg" variant="outline" className="w-full sm:w-auto text-base rounded-xl">
              Explore Features
            </Button>
          </a>
        </motion.div>
      </section>

      {/* Features Section */}
      <section id="features" className="px-6 md:px-12 py-20 border-t border-white/5 bg-zinc-950/20 z-10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 tracking-tight">Four Tools. One Powerful Assistant.</h2>
            <p className="text-zinc-400">Everything a student needs to excel academically and stand out in the placements market.</p>
          </div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            {features.map((feature, idx) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={idx}
                  variants={itemVariants}
                  whileHover={{ y: -4 }}
                  className="rounded-2xl border border-white/5 bg-zinc-900/40 backdrop-blur-md p-6 md:p-8 flex flex-col space-y-4 hover:border-white/15 hover:bg-zinc-900/60 transition-all duration-300"
                >
                  <div className={`h-12 w-12 rounded-xl bg-gradient-to-r ${feature.color} flex items-center justify-center text-white shrink-0`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white mb-2">{feature.title}</h3>
                    <p className="text-sm text-zinc-400 leading-relaxed">{feature.description}</p>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* How it Works / Trust Pillars */}
      <section className="px-6 md:px-12 py-20 border-t border-white/5 z-10">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex flex-col items-center text-center space-y-3 p-4">
              <div className="h-12 w-12 rounded-full bg-violet-600/20 border border-violet-500/20 flex items-center justify-center text-violet-400">
                <Zap className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Instant Generation</h3>
              <p className="text-sm text-zinc-400">Gemini-powered completions stream answers, schedules, and mock answers in milliseconds.</p>
            </div>
            <div className="flex flex-col items-center text-center space-y-3 p-4">
              <div className="h-12 w-12 rounded-full bg-indigo-600/20 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <Shield className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Secure AWS Storage</h3>
              <p className="text-sm text-zinc-400">All study timelines, resume evaluations, and mock session ratings are safely saved to AWS DynamoDB.</p>
            </div>
            <div className="flex flex-col items-center text-center space-y-3 p-4">
              <div className="h-12 w-12 rounded-full bg-fuchsia-600/20 border border-fuchsia-500/20 flex items-center justify-center text-fuchsia-400">
                <Sparkles className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-white">ATS Placement-Ready</h3>
              <p className="text-sm text-zinc-400">Engineered alongside recruiters to analyze resume criteria, making you placement-ready.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="px-6 md:px-12 py-20 border-t border-white/5 bg-zinc-950/20 z-10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 tracking-tight">Loved by Students</h2>
            <p className="text-zinc-400">See how students from top campuses are using CampusAI to improve their placements and grades.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((test, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-white/5 bg-zinc-900/30 p-6 flex flex-col justify-between space-y-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center space-x-0.5">
                    {Array.from({ length: test.stars }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <p className="text-sm text-zinc-300 italic leading-relaxed">"{test.text}"</p>
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white">{test.name}</h4>
                  <p className="text-xs text-zinc-500">{test.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-6 md:px-12 py-24 border-t border-white/5 text-center relative z-10">
        <div className="absolute inset-0 bg-gradient-to-r from-violet-600/5 to-indigo-600/5 pointer-events-none" />
        <div className="max-w-3xl mx-auto space-y-8 relative">
          <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight">Ready to Land Your Dream Placement?</h2>
          <p className="text-lg text-zinc-400 max-w-xl mx-auto">
            Create an account in seconds and unlock resume scoring, interview simulators, and customized study calendars today.
          </p>
          <div className="flex justify-center">
            <Link href={session ? "/dashboard" : "/signup"}>
              <Button size="lg" className="px-8 font-semibold rounded-xl">
                Get Started for Free
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto px-6 md:px-12 py-8 border-t border-white/5 text-center text-xs text-zinc-600 flex flex-col sm:flex-row items-center justify-between gap-4">
        <span>© 2026 CampusAI. Created for the AWS + Vercel Hackathon.</span>
        <div className="flex space-x-6 text-zinc-500">
          <span className="hover:text-zinc-400 cursor-pointer">Terms of Service</span>
          <span className="hover:text-zinc-400 cursor-pointer">Privacy Policy</span>
          <span className="hover:text-zinc-400 cursor-pointer">Built With Next.js & AWS</span>
        </div>
      </footer>
    </div>
  );
}
