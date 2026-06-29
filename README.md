# 🎓 CampusAI

An AI-powered academic assistant that helps students with resume analysis, interview preparation, AI chat, and personalized study planning.

![Next.js](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![AWS DynamoDB](https://img.shields.io/badge/AWS-DynamoDB-orange)
![Gemini](https://img.shields.io/badge/Google-Gemini-blue)
![License](https://img.shields.io/badge/License-MIT-green)

---

## 🌐 Live Demo & Walkthrough

- **Web App**: https://campus-ai-one.vercel.app
- **Video Walkthrough**: https://youtu.be/SuLYujkhR8E

---

## ✨ Features

- 🤖 AI Chat Assistant (Google Gemini)
- 📄 Resume Analyzer with ATS Scoring
- 🎤 Placement Interview Simulator
- 📅 AI Study Planner
- 🔐 Secure Authentication
- ☁️ AWS DynamoDB Cloud Storage
- 📱 Responsive Design

---

## 🛠 Tech Stack

### Frontend
- Next.js 16
- React 19
- TypeScript
- Tailwind CSS

### Backend
- Next.js API Routes
- Google Gemini 2.5 Flash
- NextAuth

### Database
- AWS DynamoDB

### Deployment
- Vercel

---

## 📸 Screenshots

### Landing Page

![Landing](screenshots/landing.png)

### Login

![Login](screenshots/login.png)

### Dashboard

![Dashboard](screenshots/dashboard.png)

### AI Chat

![Chat](screenshots/chat.png)

### Resume Analyzer

![Resume](screenshots/resume.png)

### Interview Prep

![Interview](screenshots/interview.png)

### Study Planner

![Planner](screenshots/planner.png)

### AWS DynamoDB

![DynamoDB](screenshots/dynamodb.png)

---

## ☁️ AWS DynamoDB

CampusAI stores all user data securely in AWS DynamoDB.

Data stored includes:

- AI Chat History
- Resume Analysis
- Interview Sessions
- Study Plans

The application follows a scalable single-table design.

---

## 🚀 Installation

```bash
git clone https://github.com/PRAKASH25804/CampusAI.git

cd CampusAI

npm install

npm run dev
```

---

## 🔑 Environment Variables

Create a `.env.local` file in your root directory and define the following variables:

```env
GOOGLE_GENERATIVE_AI_API_KEY=

NEXTAUTH_SECRET=

NEXTAUTH_URL=

AWS_ACCESS_KEY_ID=

AWS_SECRET_ACCESS_KEY=

AWS_REGION=

DYNAMODB_TABLE=
```

---

## 📂 Project Structure

```text
src/
 ├── app/
 ├── components/
 ├── lib/
 ├── hooks/
 ├── styles/

screenshots/

README.md
```

---

## 🚀 Future Improvements

- AI PDF Notes
- Voice Assistant
- Calendar Sync
- Assignment Reminder
- Mobile App

---

## 👨💻 Author

Prakash S

GitHub:
https://github.com/PRAKASH25804

LinkedIn:
[Prakash S](https://linkedin.com)

---

## 📜 License

This project is licensed under the MIT License.
