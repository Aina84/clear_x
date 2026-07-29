var HISTORY_KEY = 'clearX_history';

function loadHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); }
  catch (e) { return []; }
}

function saveHistory(entries) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(entries));
}

function addHistoryEntry(savedPath, savedErrorsPath, sourceName, stats) {
  var entries = loadHistory();
  entries.unshift({
    id: Date.now(),
    date: formatDateTime(),
    sourceName: sourceName,
    xlsxPath: savedPath,
    errorsPath: savedErrorsPath,
    hasErrors: stats.invalid > 0,
    stats: {
      total: stats.total,
      valid: stats.valid,
      invalid: stats.invalid,
      intervenants: stats.intervenants,
      intervenantsList: stats.intervenantsList,
    },
  });
  if (entries.length > 50) entries.length = 50;
  saveHistory(entries);
  renderHistory();
}

function renderHistory(query) {
  var sidebarList = document.getElementById('sidebar-list');
  if (!sidebarList) return;

  var entries = loadHistory();
  var q = query ? query.toLowerCase() : '';
  var filtered = q ? entries.filter(function(e) { return e.sourceName.toLowerCase().includes(q); }) : entries;
  if (filtered.length === 0) {
    var emptyText = __('sidebar.empty');
    sidebarList.innerHTML = '<div class="sidebar-empty">' + emptyText + '</div>';
    return;
  }
  sidebarList.innerHTML = '';
  filtered.forEach(function(entry) {
    var item = document.createElement('div');
    item.className = 'sidebar-item' + (entry.hasErrors ? ' has-errors' : '');

    var icon = document.createElement('span');
    icon.className = 'sidebar-item-icon';
    icon.textContent = entry.hasErrors ? '\u26A0\uFE0F' : '\u2705';

    var body = document.createElement('div');
    body.className = 'sidebar-item-body';

    var name = document.createElement('div');
    name.className = 'sidebar-item-name';
    name.textContent = entry.sourceName;

    var meta = document.createElement('div');
    meta.className = 'sidebar-item-meta';
    meta.innerHTML =
      '<span>' + entry.date + '</span>' +
      '<span>' + __('sidebar.lines', { count: entry.stats.total }) + '</span>' +
      '<span>' + __('sidebar.intervenants', { count: entry.stats.intervenants }) + '</span>';

    var statsRow = document.createElement('div');
    statsRow.className = 'sidebar-item-stats';
    if (entry.hasErrors) {
      statsRow.innerHTML = '<span class="sidebar-error-badge">\u26A0 ' + __('sidebar.errors', { count: entry.stats.invalid }) + '</span>';
    } else {
      statsRow.innerHTML = '<span style="color:var(--success)">' + __('sidebar.noErrors') + '</span>';
    }

    body.appendChild(name);
    body.appendChild(meta);
    body.appendChild(statsRow);

    var actions = document.createElement('div');
    actions.className = 'sidebar-item-actions';
    var openBtn = document.createElement('button');
    openBtn.className = 'sidebar-item-action-btn';
    openBtn.textContent = '\uD83D\uDCC2';
    openBtn.title = __('sidebar.openFile');
    openBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      window.clearX.openFile(entry.xlsxPath);
    });
    actions.appendChild(openBtn);

    if (entry.errorsPath) {
      var errBtn = document.createElement('button');
      errBtn.className = 'sidebar-item-action-btn danger';
      errBtn.textContent = '\u26A0';
      errBtn.title = __('sidebar.openErrors');
      errBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        window.clearX.openFile(entry.errorsPath);
      });
      actions.appendChild(errBtn);
    }

    item.appendChild(icon);
    item.appendChild(body);
    item.appendChild(actions);

    item.addEventListener('click', function() {
      window.clearX.openFile(entry.xlsxPath);
    });

    sidebarList.appendChild(item);
  });
}

function clearHistory() {
  saveHistory([]);
  renderHistory();
}

function toggleSidebar() {
  var sidebar = document.getElementById('sidebar');
  if (sidebar) sidebar.classList.toggle('closed');
}

function closeSidebar() {
  var sidebar = document.getElementById('sidebar');
  if (sidebar) sidebar.classList.add('closed');
}

(function() {
  var btnSidebarToggle = document.getElementById('btn-sidebar-toggle');
  var btnSidebarClear = document.getElementById('btn-sidebar-clear');
  var sidebarSearch = document.getElementById('sidebar-search');

  if (btnSidebarToggle) btnSidebarToggle.addEventListener('click', toggleSidebar);
  if (btnSidebarClear) btnSidebarClear.addEventListener('click', clearHistory);
  if (sidebarSearch) sidebarSearch.addEventListener('input', function(e) {
    renderHistory(e.target.value);
  });
})();
