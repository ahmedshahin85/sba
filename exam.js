let attempt = getLS('attempt');
const candidate = getLS('candidate');
if (!attempt || !candidate) window.location.replace('/');

let questions = [];
let currentIndex = 0;
let savedAnswers = {};

async function loadQuestions() {
  const data = await api(`/api/questions?exam=${encodeURIComponent(attempt.examCode)}`);
  questions = data.questions;
  document.getElementById('examMeta').textContent = `${attempt.exam.title} — 100 Questions`;
  await loadSaved();
  render();
}

async function loadSaved() {
  const detail = await api(`/api/attempt/${attempt.id}`);
  if (detail.answers) {
    for (const a of detail.answers) savedAnswers[a.question_index] = a.answer;
  }
}

function render() {
  const q = questions[currentIndex];
  const stem = document.getElementById('questionStem');
  stem.textContent = `Q${currentIndex+1}. ${q.stem}`;

  const form = document.getElementById('optionsForm');
  form.innerHTML = '';
  q.options.forEach((opt, idx)=>{
    const id = `opt_${idx}`;
    const wrap = document.createElement('label');
    wrap.className = 'option';
    wrap.innerHTML = `<input type="radio" name="answer" value="${idx}" id="${id}"><span>${opt}</span>`;
    form.appendChild(wrap);
  });

  // Preselect if saved
  if (savedAnswers[currentIndex] !== undefined) {
    const idx = parseInt(savedAnswers[currentIndex], 10);
    const input = form.querySelector(`input[value="${idx}"]`);
    if (input) input.checked = true;
  }

  // Progress bar
  const fill = document.getElementById('progressFill');
  fill.style.width = (((currentIndex)/questions.length)*100).toFixed(1) + '%';

  // Buttons
  document.getElementById('prevBtn').disabled = currentIndex === 0;
  document.getElementById('nextBtn').style.display = currentIndex < questions.length-1 ? 'inline-block' : 'none';
  document.getElementById('submitBtn').style.display = currentIndex === questions.length-1 ? 'inline-block' : 'none';
}

async function saveCurrentSelection() {
  const selected = document.querySelector('input[name="answer"]:checked');
  if (!selected) return;
  const answerIndex = parseInt(selected.value, 10);
  await api('/api/saveAnswer', {
    method: 'POST',
    body: JSON.stringify({ attemptId: attempt.id, questionIndex: currentIndex, answer: answerIndex })
  });
  savedAnswers[currentIndex] = answerIndex;
}

document.getElementById('prevBtn').addEventListener('click', async ()=>{
  await saveCurrentSelection();
  if (currentIndex > 0) { currentIndex--; render(); }
});

document.getElementById('nextBtn').addEventListener('click', async ()=>{
  await saveCurrentSelection();
  if (currentIndex < questions.length-1) { currentIndex++; render(); }
});

document.getElementById('submitBtn').addEventListener('click', async ()=>{
  await saveCurrentSelection();
  await api('/api/submit', { method: 'POST', body: JSON.stringify({ attemptId: attempt.id }) });
  localStorage.removeItem('attempt');
  window.location.href = '/done.html';
});

loadQuestions();
