function showSection(el) { el.classList.add('visible'); }
function hideSection(el) { el.classList.remove('visible'); }

function setStatus(text) {
  var el = document.getElementById('status-text');
  if (el) el.textContent = text;
}

function showModal() {
  var overlay = document.getElementById('modal-overlay');
  if (overlay) overlay.classList.add('visible');
}

function hideModal() {
  var overlay = document.getElementById('modal-overlay');
  if (overlay) overlay.classList.remove('visible');
}
