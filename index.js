// Handle candidate registration
document.getElementById('candidateForm').addEventListener('submit', async (e)=>{
  e.preventDefault();
  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  if(!name || !email) return;

  const { candidateId } = await api('/api/registerCandidate', {
    method: 'POST',
    body: JSON.stringify({ name, email })
  });
  setLS('candidate', { id: candidateId, name, email });
  window.location.href = '/welcome.html';
});
