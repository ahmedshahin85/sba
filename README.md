# Anaesthesia Education – SBA Practice Exam (Full Stack)

## Quick start
1. Install Node.js (v18+ recommended).
2. Open a terminal in this folder and run:
   ```bash
   npm install
   npm start
   ```
3. Open http://localhost:3000 in your browser.

## What’s included
- **Frontend**: static HTML/CSS/JS in `/frontend`
- **Backend**: Express + SQLite in `/backend`
- **Database**: SQLite file auto-created on first run at `/backend/database.sqlite`

## Flow
- **Landing**: collect name + email -> creates candidate in DB.
- **Welcome**: choose exam (Primary / Final) -> creates an attempt.
- **Exam**: 100 placeholder questions, 5 options each. Navigate with Previous/Next. Submit on final question.
- **Submit**: attempt marked submitted and stored server-side.

## Replace with real questions
Edit `questionsForExam()` in `backend/server.js` to load your real questions from a JSON file or database.
