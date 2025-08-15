// Common header injection and helpers
(function(){
  const header = document.querySelector('.site-header');
  if (header) {
    const img = document.createElement('img');
    img.src = 'static/logo.png';
    img.alt = 'Anaesthesia Education Logo';
    const title = document.createElement('div');
    title.className = 'title';
    title.textContent = 'Anaesthesia Education';
    header.appendChild(img);
    header.appendChild(title);
  }
})();

const API_BASE = '';

async function api(path, options={}) {
  const res = await fetch(API_BASE + path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers||{}) },
    credentials: 'same-origin',
    ...options
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(txt || res.statusText);
  }
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) return res.json();
  return res.text();
}

function getLS(key){ try { return JSON.parse(localStorage.getItem(key)); } catch{ return null; } }
function setLS(key, val){ localStorage.setItem(key, JSON.stringify(val)); }
