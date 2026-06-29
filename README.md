# CampusAI - Academic & Career AI Assistant

CampusAI is a production-ready, full-stack AI academic and placement career assistant for college students. It helps them manage coursework, optimize resumes for Applicant Tracking Systems (ATS), simulate live technical/behavioral mock interviews with grades, and generate daily hourly study calendars.

Built for the **AWS + Vercel Hackathon**, the application uses a high-performance **Vercel v0-style glassmorphism dark theme** and is fully optimized for Vercel deployment and AWS cloud storage.

---

## 🛠️ Built With

- **Framework**: Next.js 16.2.9 (App Router)
- **Frontend Engine**: React 19, TypeScript, Tailwind CSS v4, Framer Motion (micro-animations)
- **AI Streaming**: Vercel AI SDK (`@ai-sdk/react` & `@ai-sdk/google`)
- **Intelligence Model**: Google Gemini 1.5 Flash
- **Session Auth**: NextAuth.js (Credentials JWT strategy with secure HTTP-only cookies)
- **Database Backend**: AWS DynamoDB (Single-table architecture via `@aws-sdk/client-dynamodb`)
- **Deployment Platform**: Vercel Serverless & Edge

---

## 🏗️ Architecture & Data Flow

```
User (Browser)
   │
   │ (HTTP-only Session Cookie Verification)
   ▼
Next.js Frontend (React Server & Client Components)
   │
   ├──► NextAuth Session Validator & SignUp/SignIn APIs
   │
   ├──► Vercel AI SDK ──► Google Gemini API (Streaming Completions)
   │
   └──► AWS SDK v3 ─────► AWS DynamoDB (Single-table data persistence)
```

---

## 💾 AWS DynamoDB Single-Table Design Schema

CampusAI uses a single DynamoDB table (configured via `AWS_DYNAMODB_TABLE_NAME`) to store all application data efficiently.

| Entity Type | Partition Key (`PK`) | Sort Key (`SK`) | Attributes |
| :--- | :--- | :--- | :--- |
| **User** | `USER#<email>` | `METADATA` | `id`, `name`, `email`, `passwordHash`, `createdAt` |
| **Chat Session** | `USER#<userId>` | `CHAT#<sessionId>` | `id`, `title`, `messages` (list), `createdAt`, `updatedAt` |
| **Resume Report** | `USER#<userId>` | `RESUME#<reportId>` | `id`, `fileName`, `uploadedAt`, `atsScore`, `missingSkills` (list), `improvements` (list), `targetRole` |
| **Mock Interview** | `USER#<userId>` | `INTERVIEW#<sessionId>` | `id`, `role`, `questions` (list: Qs, user answers, feedback, scores, models), `createdAt`, `status` |
| **Study Plan** | `USER#<userId>` | `PLAN#<planId>` | `id`, `subjects` (list), `dailyHours`, `examDate`, `schedule` (list), `createdAt` |

---

## 🚀 Key Features

1. **AI Chat Assistant**
   - Live text streaming from Gemini 1.5 Flash using the Vercel AI SDK.
   - Built-in secure Markdown parser rendering lists, headers, code formatting, and code block copy actions.
   - Automatically saves and loads chat conversations in AWS DynamoDB.

2. **Resume ATS Analyzer**
   - Drag-and-drop PDF uploader.
   - Zero-dependency client-side PDF text extraction using `pdf.js` via CDN.
   - Displays a dynamic circular ATS score gauge, listing missing placement skills and formatting recommendations.

3. **Placement Mock Interview**
   - Selector for technical, HR, or design roles.
   - Generates three customized mock questions (1 Technical, 1 Behavioral, 1 HR).
   - Candidate types answers, and the AI evaluates response strength (score 1-10), gives recruiter feedback, and displays exemplary answers.

4. **Exam Study Planner**
   - Generates a day-by-day task calendar by inputting target subjects, daily study thresholds, and target exam dates.

---

## ⚙️ Environment Variables

Create a `.env.local` file in the root directory and define the following variables:

```bash
# NextAuth JWT session secret
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_jwt_signing_secret_here

# Google Gemini API Key
GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key_here

# AWS Cloud Credentials
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_aws_access_key_id_here
AWS_SECRET_ACCESS_KEY=your_aws_secret_access_key_here
AWS_DYNAMODB_TABLE_NAME=CampusAI
```

---

## 🏃 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the application.

### 3. Build for Production
Verify typescript compliance and compiler optimizations:
```bash
npm run build
```
