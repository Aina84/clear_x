(function () {
  var btnToggle  = document.getElementById('chatbot-btn');
  var windowEl   = document.getElementById('chatbot-window');
  var header     = document.getElementById('chatbot-header');
  var btnClose   = document.getElementById('chatbot-close');
  var msgArea    = document.getElementById('chatbot-messages');
  var input      = document.getElementById('chatbot-input');
  var btnSend    = document.getElementById('chatbot-send');
  var apiBtn     = document.getElementById('chatbot-api-btn');
  var exportBtn  = document.getElementById('chatbot-export-btn');
  var apiConfig  = document.getElementById('chatbot-api-config');
  var apiInput   = document.getElementById('chatbot-api-input');
  var apiSave    = document.getElementById('chatbot-api-save');

  var isOpen = false;
  var isDragging = false;
  var dragOffsetX = 0;
  var dragOffsetY = 0;

  var HISTORY_KEY = 'clearX_chat_history';
  var API_KEY_STORAGE_KEY = 'clearX_gemini_key';

  function loadHistory() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); }
    catch (e) { return []; }
  }

  function saveHistory(msgs) {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(msgs));
  }

  var messages = loadHistory();

  if (messages.length === 0) {
    messages.push({ role: 'bot', text: 'Bonjour ! Je suis <strong>clearXBot</strong> 🤖<br><br>Posez-moi des questions sur ClearX : architecture, code, règles métier, utilisation… Je connais tout le codebase !' });
  }

  function addMessage(role, text) {
    messages.push({ role: role, text: text });
    if (messages.length > 50) messages.splice(0, messages.length - 50);
    saveHistory(messages);
  }

  function renderMessages() {
    msgArea.innerHTML = '';
    for (var i = 0; i < messages.length; i++) {
      appendMessageDOM(messages[i].role, messages[i].text, false);
    }
    scrollToBottom();
  }

  function appendMessageDOM(role, text, animate) {
    if (animate === undefined) animate = true;
    var div = document.createElement('div');
    div.className = 'chatbot-msg ' + role;
    if (!animate) div.style.animation = 'none';

    var content = document.createElement('div');
    content.className = 'chatbot-msg-content';
    content.innerHTML = text;
    div.appendChild(content);
    msgArea.appendChild(div);
    scrollToBottom();
  }

  function scrollToBottom() {
    msgArea.scrollTop = msgArea.scrollHeight;
  }

  function removeTyping() {
    var typing = msgArea.querySelector('.chatbot-typing');
    if (typing) typing.remove();
  }

  function showTyping() {
    removeTyping();
    var div = document.createElement('div');
    div.className = 'chatbot-msg bot chatbot-typing';
    div.innerHTML = '<div class="chatbot-msg-content" style="display:flex;gap:4px;padding:12px 16px;">' +
      '<span class="chatbot-typing-dot"></span>' +
      '<span class="chatbot-typing-dot"></span>' +
      '<span class="chatbot-typing-dot"></span>' +
      '</div>';
    msgArea.appendChild(div);
    scrollToBottom();
  }

  function getApiKey() {
    return localStorage.getItem(API_KEY_STORAGE_KEY) || '';
  }

  function escapeHtml(str) {
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  async function sendMessage() {
    var text = input.value.trim();
    if (!text) return;

    input.value = '';
    btnSend.disabled = true;

    appendMessageDOM('user', escapeHtml(text));

    var apiKey = getApiKey();
    var history = messages.slice(-20).map(function(m) { return { role: m.role, text: m.text }; });

    showTyping();

    try {
      var result = await window.clearX.chat.send(text, history, apiKey);

      removeTyping();

      if (result.error) {
        appendMessageDOM('error', '\u274C ' + escapeHtml(result.error));
        return;
      }

      var reply = result.reply.replace(/\n/g, '<br>');
      appendMessageDOM('bot', reply);
      addMessage('user', text);
      addMessage('bot', result.reply);
    } catch (err) {
      removeTyping();
      appendMessageDOM('error', '\u274C Erreur : ' + escapeHtml(err.message));
    } finally {
      btnSend.disabled = false;
      input.focus();
    }
  }

  var savedKey = getApiKey();
  if (savedKey) {
    if (apiInput) apiInput.value = savedKey;
  }

  if (apiSave) {
    apiSave.addEventListener('click', function() {
      var key = apiInput.value.trim();
      if (key) {
        localStorage.setItem(API_KEY_STORAGE_KEY, key);
        if (apiConfig) apiConfig.classList.remove('open');
        appendMessageDOM('bot', '\uD83D\uDD11 Clé API enregistrée !');
      }
    });
  }

  if (apiInput) {
    apiInput.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' && apiSave) apiSave.click();
    });
  }

  if (btnToggle) {
    btnToggle.addEventListener('click', function() {
      isOpen = !isOpen;
      if (windowEl) windowEl.classList.toggle('open', isOpen);
      if (isOpen) {
        renderMessages();
        if (input) input.focus();
      }
    });
  }

  if (btnClose) {
    btnClose.addEventListener('click', function() {
      isOpen = false;
      if (windowEl) windowEl.classList.remove('open');
    });
  }

  var suggestionsEl = document.getElementById('chatbot-suggestions');
  if (suggestionsEl) {
    suggestionsEl.addEventListener('click', function(e) {
      var chip = e.target.closest('.chatbot-chip');
      if (chip) {
        input.value = chip.dataset.question;
        sendMessage();
      }
    });
  }

  if (btnSend) btnSend.addEventListener('click', sendMessage);
  if (input) {
    input.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });
  }

  if (exportBtn) {
    exportBtn.addEventListener('click', async function() {
      var result = await window.clearX.chat.export(messages);
      if (!result.canceled) {
        appendMessageDOM('bot', '\uD83D\uDCBE Historique exporté : <code>' + result.filePath + '</code>');
      }
    });
  }

  if (apiBtn && apiConfig) {
    apiBtn.addEventListener('click', function() {
      apiConfig.classList.toggle('open');
      if (apiConfig.classList.contains('open') && apiInput) {
        apiInput.focus();
      }
    });
  }

  if (header) {
    header.addEventListener('mousedown', function(e) {
      if (e.target.closest('.chatbot-header-actions')) return;
      isDragging = true;
      var rect = windowEl.getBoundingClientRect();
      dragOffsetX = e.clientX - rect.left;
      dragOffsetY = e.clientY - rect.top;
      windowEl.style.transition = 'none';
      windowEl.style.position = 'fixed';
      windowEl.style.bottom = 'auto';
      windowEl.style.right = 'auto';
      windowEl.style.left = rect.left + 'px';
      windowEl.style.top = rect.top + 'px';
    });
  }

  document.addEventListener('mousemove', function(e) {
    if (!isDragging) return;
    var x = e.clientX - dragOffsetX;
    var y = e.clientY - dragOffsetY;
    x = Math.max(0, Math.min(x, window.innerWidth - windowEl.offsetWidth));
    y = Math.max(0, Math.min(y, window.innerHeight - windowEl.offsetHeight));
    windowEl.style.left = x + 'px';
    windowEl.style.top = y + 'px';
  });

  document.addEventListener('mouseup', function() {
    if (!isDragging) return;
    isDragging = false;
    windowEl.style.transition = '';
  });

  var savedPos = localStorage.getItem('clearX_chat_pos');
  if (savedPos && windowEl) {
    try {
      var pos = JSON.parse(savedPos);
      windowEl.style.left = pos.x + 'px';
      windowEl.style.top = pos.y + 'px';
      windowEl.style.bottom = 'auto';
      windowEl.style.right = 'auto';
    } catch (e) {}
  }

  function savePosition() {
    if (windowEl && windowEl.style.left && windowEl.style.top) {
      localStorage.setItem('clearX_chat_pos', JSON.stringify({
        x: parseInt(windowEl.style.left),
        y: parseInt(windowEl.style.top)
      }));
    }
  }

  window.addEventListener('beforeunload', savePosition);
})();
