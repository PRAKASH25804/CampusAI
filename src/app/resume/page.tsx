"use client";

import React, { useState, useEffect } from "react";
import {
  FileText,
  Upload,
  AlertCircle,
  Award,
  ListPlus,
  BookOpen,
  ArrowLeft,
  ChevronRight,
  TrendingUp,
  RefreshCw,
  PlusCircle,
} from "lucide-react";
import { Sidebar } from "@/components/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

interface ResumeReport {
  id: string;
  fileName: string;
  uploadedAt: string;
  atsScore: number;
  missingSkills: string[];
  improvements: string[];
  targetRole: string;
}

export default function ResumePage() {
  const { toast } = useToast();
  
  const [file, setFile] = useState<File | null>(null);
  const [targetRole, setTargetRole] = useState("Software Engineer");
  const [pasteText, setPasteText] = useState("");
  const [showPaste, setShowPaste] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [reports, setReports] = useState<ResumeReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<ResumeReport | null>(null);

  // Load previous resume reports
  const loadReports = async () => {
    try {
      const res = await fetch("/api/resume/analyze");
      if (res.ok) {
        const data = await res.json();
        setReports(data);
        if (data.length > 0 && !selectedReport) {
          setSelectedReport(data[0]);
        }
      }
    } catch (err) {
      console.error("Failed to load reports:", err);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  // Dynamically load PDF.js from CDN
  const loadPdfJs = (): Promise<any> => {
    return new Promise((resolve, reject) => {
      if ((window as any).pdfjsLib) {
        resolve((window as any).pdfjsLib);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.min.js";
      script.onload = () => {
        const pdfjsLib = (window as any).pdfjsLib;
        pdfjsLib.GlobalWorkerOptions.workerSrc =
          "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js";
        resolve(pdfjsLib);
      };
      script.onerror = (err) => reject(err);
      document.head.appendChild(script);
    });
  };

  // Browser-side PDF text extraction
  const extractTextFromPDF = async (pdfFile: File): Promise<string> => {
    const pdfjsLib = await loadPdfJs();
    const arrayBuffer = await pdfFile.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;
    let fullText = "";

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item: any) => item.str).join(" ");
      fullText += pageText + "\n";
    }
    return fullText;
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type === "application/pdf") {
        setFile(droppedFile);
      } else {
        toast("Please upload a PDF file only.", "error");
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const runAnalysis = async () => {
    let resumeText = pasteText;
    let fileName = "pasted_text.txt";

    if (!showPaste) {
      if (!file) {
        toast("Please drag or select a PDF resume file.", "error");
        return;
      }
      setIsLoading(true);
      fileName = file.name;
      try {
        toast("Reading PDF content...", "info");
        resumeText = await extractTextFromPDF(file);
      } catch (err) {
        console.error(err);
        toast("Could not read PDF. Try pasting text instead.", "error");
        setIsLoading(false);
        return;
      }
    }

    if (!resumeText.trim()) {
      toast("Please enter or paste your resume content.", "error");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    toast("AI is analyzing ATS compatibility...", "info");

    try {
      const response = await fetch("/api/resume/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeText,
          fileName,
          targetRole,
        }),
      });

      if (!response.ok) throw new Error("Analysis failed");

      const report = await response.json();
      toast("Analysis completed successfully!", "success");
      setSelectedReport(report);
      loadReports();
      // Reset uploader state
      setFile(null);
      setPasteText("");
    } catch (err) {
      console.error(err);
      toast("Failed to evaluate resume. Try again.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  // Color mappings for scores
  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-emerald-400 stroke-emerald-500";
    if (score >= 60) return "text-amber-400 stroke-amber-500";
    return "text-red-400 stroke-red-500";
  };

  return (
    <Sidebar>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Workspace panel (Left/Center) */}
        <div className="lg:col-span-3 space-y-6">
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Resume Analyzer</h1>
              <p className="text-xs text-zinc-400">ATS (Applicant Tracking System) compatibility feedback</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Uploader Card */}
            <Card className="bg-zinc-900/20 border-white/5">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold">Upload Resume</CardTitle>
                <CardDescription>Tailor analysis to your placement job category</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xxs font-bold text-zinc-400 uppercase tracking-wider pl-1">Target Placement Role</label>
                  <select
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    disabled={isLoading}
                    className="flex h-11 w-full rounded-xl border border-white/10 bg-zinc-950/40 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition duration-200"
                  >
                    <option value="Software Engineer">Software Engineer</option>
                    <option value="AI Engineer">AI Engineer</option>
                    <option value="Data Analyst">Data Analyst</option>
                    <option value="Product Manager">Product Manager</option>
                    <option value="UI/UX Designer">UI/UX Designer</option>
                  </select>
                </div>

                <div className="flex space-x-4 border-b border-white/5 pb-2">
                  <button
                    type="button"
                    onClick={() => { setShowPaste(false); setFile(null); }}
                    className={`text-xs font-bold pb-2 transition border-b-2 ${
                      !showPaste
                        ? "border-blue-500 text-white"
                        : "border-transparent text-zinc-500 hover:text-zinc-300"
                    }`}
                  >
                    Upload PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowPaste(true); setFile(null); }}
                    className={`text-xs font-bold pb-2 transition border-b-2 ${
                      showPaste
                        ? "border-blue-500 text-white"
                        : "border-transparent text-zinc-500 hover:text-zinc-300"
                    }`}
                  >
                    Paste Plain Text
                  </button>
                </div>

                {!showPaste ? (
                  <div
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    className={`border-2 border-dashed rounded-xl p-8 text-center flex flex-col items-center justify-center cursor-pointer transition ${
                      file
                        ? "border-blue-500/50 bg-blue-500/5"
                        : "border-white/10 hover:border-white/20 bg-zinc-950/20"
                    }`}
                  >
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={handleFileChange}
                      className="hidden"
                      id="resume-file-input"
                      disabled={isLoading}
                    />
                    <label htmlFor="resume-file-input" className="cursor-pointer w-full h-full flex flex-col items-center">
                      <Upload className={`h-10 w-10 mb-3 ${file ? "text-blue-400" : "text-zinc-500"}`} />
                      {file ? (
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-white truncate max-w-xs">{file.name}</p>
                          <p className="text-xxs text-zinc-500">{(file.size / 1024).toFixed(1)} KB • PDF Format</p>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <p className="text-sm text-zinc-300 font-semibold">Drag & drop your resume PDF</p>
                          <p className="text-xxs text-zinc-500">or click to browse from files</p>
                        </div>
                      )}
                    </label>
                  </div>
                ) : (
                  <textarea
                    placeholder="Paste the raw text copy of your resume here..."
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    rows={6}
                    disabled={isLoading}
                    className="w-full rounded-xl border border-white/10 bg-zinc-950/40 p-4 text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition duration-200"
                  />
                )}

                <Button
                  onClick={runAnalysis}
                  className="w-full font-semibold rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 shadow-blue-500/10 hover:from-blue-500 hover:to-indigo-500 border-blue-500/30"
                  isLoading={isLoading}
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Analyze Score
                </Button>
              </CardContent>
            </Card>

            {/* ATS Score Meter Card */}
            {selectedReport ? (
              <Card className="bg-zinc-900/20 border-white/5 flex flex-col items-center justify-center p-6 text-center">
                <CardHeader className="p-0 pb-4">
                  <CardTitle className="text-base font-bold">ATS Score</CardTitle>
                </CardHeader>
                <div className="relative h-36 w-36 mb-4 flex items-center justify-center">
                  {/* Circular SVG gauge */}
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      className="stroke-zinc-800"
                      strokeWidth="8"
                      fill="transparent"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      className={`transition-all duration-1000 ${getScoreColor(selectedReport.atsScore)}`}
                      strokeWidth="8"
                      strokeDasharray="251.2"
                      strokeDashoffset={251.2 - (251.2 * selectedReport.atsScore) / 100}
                      strokeLinecap="round"
                      fill="transparent"
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center justify-center">
                    <span className="text-3xl font-extrabold text-white">{selectedReport.atsScore}%</span>
                    <span className="text-xxs font-bold text-zinc-500 uppercase tracking-widest mt-0.5">Rating</span>
                  </div>
                </div>
                <CardDescription className="text-xs text-zinc-400">
                  Target: {selectedReport.targetRole} • analyzed {new Date(selectedReport.uploadedAt).toLocaleDateString()}
                </CardDescription>
              </Card>
            ) : (
              <Card className="bg-zinc-900/20 border-white/5 flex flex-col items-center justify-center p-8 text-center text-zinc-500">
                <Award className="h-10 w-10 text-zinc-600 mb-2" />
                <p className="text-sm">No analysis reports loaded yet.</p>
                <p className="text-xxs text-zinc-600 mt-1">Upload a PDF to view metrics.</p>
              </Card>
            )}
          </div>

          {/* Analysis Feedback Details */}
          {selectedReport && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Missing skills */}
              <Card className="bg-zinc-900/20 border-white/5">
                <CardHeader className="pb-3 border-b border-white/5 mb-4">
                  <CardTitle className="text-sm font-bold flex items-center space-x-2">
                    <ListPlus className="h-4.5 w-4.5 text-blue-400" />
                    <span>Missing Skills & Keywords</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {selectedReport.missingSkills && selectedReport.missingSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {selectedReport.missingSkills.map((skill, i) => (
                        <span
                          key={i}
                          className="px-3 py-1.5 rounded-xl border border-blue-500/10 bg-blue-500/5 text-blue-300 text-xs font-semibold"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-500">No missing skills identified.</p>
                  )}
                </CardContent>
              </Card>

              {/* Improvements */}
              <Card className="bg-zinc-900/20 border-white/5">
                <CardHeader className="pb-3 border-b border-white/5 mb-4">
                  <CardTitle className="text-sm font-bold flex items-center space-x-2">
                    <BookOpen className="h-4.5 w-4.5 text-indigo-400" />
                    <span>ATS Recommendations</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {selectedReport.improvements && selectedReport.improvements.length > 0 ? (
                    <ul className="space-y-3">
                      {selectedReport.improvements.map((imp, i) => (
                        <li key={i} className="flex items-start space-x-3 text-xs leading-normal">
                          <AlertCircle className="h-4.5 w-4.5 text-zinc-500 shrink-0 mt-0.5" />
                          <span className="text-zinc-300">{imp}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-zinc-500">Your resume layout looks solid.</p>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* Previous Reports List (Right Sidebar) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Reports Library</span>
          </div>

          <div className="space-y-2.5 overflow-y-auto max-h-[calc(100vh-12rem)]">
            {reports.length > 0 ? (
              reports.map((rep) => (
                <div
                  key={rep.id}
                  onClick={() => setSelectedReport(rep)}
                  className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                    selectedReport?.id === rep.id
                      ? "bg-blue-600/15 text-blue-400 border-blue-500/20"
                      : "border-white/5 bg-zinc-950/20 hover:bg-zinc-950/40 text-zinc-400 hover:text-white"
                  }`}
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <FileText className="h-4.5 w-4.5 shrink-0" />
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-semibold truncate max-w-[130px]">
                        {rep.fileName}
                      </span>
                      <span className="text-xxs text-zinc-500 truncate">
                        {rep.targetRole}
                      </span>
                    </div>
                  </div>
                  <span className={`text-xs font-bold shrink-0 pl-1 ${
                    rep.atsScore >= 80 ? "text-emerald-400" : rep.atsScore >= 60 ? "text-amber-400" : "text-red-400"
                  }`}>
                    {rep.atsScore}%
                  </span>
                </div>
              ))
            ) : (
              <div className="text-center py-8 border border-dashed border-white/5 rounded-xl text-zinc-600 text-xs">
                No past reports found.
              </div>
            )}
          </div>
        </div>
      </div>
    </Sidebar>
  );
}
