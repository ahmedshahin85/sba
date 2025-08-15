import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import bodyParser from 'body-parser';
import sqlite3 from 'sqlite3';
import cors from 'cors';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// DB Setup
const dbFile = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbFile);

db.serialize(()=>{
  db.run(`CREATE TABLE IF NOT EXISTS candidates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS exams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    candidate_id INTEGER NOT NULL,
    exam_id INTEGER NOT NULL,
    started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    submitted_at DATETIME,
    UNIQUE(candidate_id, exam_id),
    FOREIGN KEY(candidate_id) REFERENCES candidates(id),
    FOREIGN KEY(exam_id) REFERENCES exams(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS answers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    attempt_id INTEGER NOT NULL,
    question_index INTEGER NOT NULL,
    answer TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(attempt_id, question_index),
    FOREIGN KEY(attempt_id) REFERENCES attempts(id)
  )`);

  // Seed exams
  db.run(`INSERT OR IGNORE INTO exams (code, title) VALUES
    ('primary', 'Primary Anaesthesia and Intensive Care Practice Exam'),
    ('final', 'Final Anaesthesia and Intensive Care Practice Exam')`);
});

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// Helpers
function questionsForExam(examCode) {
  // Placeholder: generate 100 templated questions with 5 options each
  const questions = [];
  for (let i=1; i<=100; i++) {
    questions.push({
      id: i,
      stem: `Placeholder ${examCode} Question ${i}: When you provide real questions, replace this text.`,
      options: [
        `Option A for Q${i}`,
        `Option B for Q${i}`,
        `Option C for Q${i}`,
        `Option D for Q${i}`,
        `Option E for Q${i}`,
      ]
    });
  }
  return questions;
}

// Routes
app.post('/api/registerCandidate', (req, res)=>{
  const { name, email } = req.body || {};
  if (!name || !email) return res.status(400).send('Name and email are required.');

  db.run(`INSERT INTO candidates (name, email) VALUES (?, ?)`, [name, email], function(err){
    if (err) return res.status(500).send('DB error');
    res.json({ candidateId: this.lastID });
  });
});

app.post('/api/startExam', (req, res)=>{
  const { candidateId, examCode } = req.body || {};
  if (!candidateId || !examCode) return res.status(400).send('candidateId and examCode required');

  db.get(`SELECT id, title FROM exams WHERE code = ?`, [examCode], (err, exam)=>{
    if (err || !exam) return res.status(400).send('Invalid exam code');
    // Ensure attempt exists (unique per candidate/exam)
    db.run(`INSERT OR IGNORE INTO attempts (candidate_id, exam_id) VALUES (?, ?)`, [candidateId, exam.id], (err2)=>{
      if (err2) return res.status(500).send('DB error creating attempt');
      db.get(`SELECT id FROM attempts WHERE candidate_id = ? AND exam_id = ?`, [candidateId, exam.id], (err3, attempt)=>{
        if (err3 || !attempt) return res.status(500).send('Could not fetch attempt');
        res.json({ attemptId: attempt.id, exam: { id: exam.id, code: examCode, title: exam.title } });
      });
    });
  });
});

app.get('/api/questions', (req, res)=>{
  const { exam } = req.query;
  if (!exam) return res.status(400).send('exam query required');
  const questions = questionsForExam(exam);
  res.json({ questions });
});

app.post('/api/saveAnswer', (req, res)=>{
  const { attemptId, questionIndex, answer } = req.body || {};
  if (attemptId == null || questionIndex == null || answer == null) return res.status(400).send('attemptId, questionIndex, answer required');

  const upsert = `INSERT INTO answers (attempt_id, question_index, answer) VALUES (?, ?, ?)
                  ON CONFLICT(attempt_id, question_index) DO UPDATE SET answer=excluded.answer, updated_at=CURRENT_TIMESTAMP`;
  db.run(upsert, [attemptId, questionIndex, String(answer)], function(err){
    if (err) return res.status(500).send('DB error saving answer');
    res.json({ ok: true });
  });
});

app.post('/api/submit', (req, res)=>{
  const { attemptId } = req.body || {};
  if (!attemptId) return res.status(400).send('attemptId required');
  db.run(`UPDATE attempts SET submitted_at = CURRENT_TIMESTAMP WHERE id = ?`, [attemptId], function(err){
    if (err) return res.status(500).send('DB error submitting');
    res.json({ submitted: true });
  });
});

app.get('/api/attempt/:id', (req, res)=>{
  const attemptId = req.params.id;
  db.get(`SELECT a.id, a.started_at, a.submitted_at, e.code as exam_code, e.title as exam_title
          FROM attempts a JOIN exams e ON a.exam_id = e.id WHERE a.id = ?`, [attemptId], (err, attempt)=>{
    if (err || !attempt) return res.status(404).send('Attempt not found');
    db.all(`SELECT question_index, answer FROM answers WHERE attempt_id = ? ORDER BY question_index`, [attemptId], (err2, rows)=>{
      if (err2) return res.status(500).send('DB error');
      res.json({ attempt, answers: rows });
    });
  });
});

// Fallback to SPA-like routing for frontend pages that are actual files
app.get('/', (req, res)=> res.sendFile(path.join(__dirname, '../frontend/index.html')));

app.listen(PORT, ()=>{
  console.log(`Anaesthesia Education SBA server running on http://localhost:${PORT}`);
});
