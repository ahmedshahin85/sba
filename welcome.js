// Exam selection buttons
const candidate = getLS('candidate');
if (!candidate) window.location.replace('/');

document.querySelectorAll('.tile').forEach(btn=>{
  btn.addEventListener('click', async ()=>{
    const examCode = btn.dataset.exam; // 'primary' or 'final'
    const { attemptId, exam } = await api('/api/startExam', {
      method: 'POST',
      body: JSON.stringify({ candidateId: candidate.id, examCode })
    });
    setLS('attempt', { id: attemptId, examCode, exam });
    window.location.href = '/exam.html';
  });
});
