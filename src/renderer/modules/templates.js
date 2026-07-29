var TEMPLATES_KEY = 'clearX_templates';
var ACTIVE_TEMPLATE_KEY = 'clearX_active_template';

var editingTemplateId = null;

function loadTemplates() {
  try { return JSON.parse(localStorage.getItem(TEMPLATES_KEY) || '[]'); }
  catch (e) { return []; }
}

function saveTemplates(templates) {
  localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates));
}

function getActiveTemplateId() {
  return localStorage.getItem(ACTIVE_TEMPLATE_KEY) || '__default__';
}

function setActiveTemplateId(id) {
  localStorage.setItem(ACTIVE_TEMPLATE_KEY, id);
}

function renderTemplateList() {
  var templates = loadTemplates();
  var activeId = getActiveTemplateId();

  var templateSelect = document.getElementById('template-select');
  var templateList = document.getElementById('template-list');
  if (!templateSelect || !templateList) return;

  templateSelect.innerHTML = '';
  var defOpt = document.createElement('option');
  defOpt.value = '__default__';
  defOpt.textContent = 'Par défaut';
  templateSelect.appendChild(defOpt);
  templates.forEach(function(t) {
    var opt = document.createElement('option');
    opt.value = t.id;
    opt.textContent = t.name;
    templateSelect.appendChild(opt);
  });
  templateSelect.value = activeId;

  if (templates.length === 0) {
    templateList.innerHTML = '<div class="sidebar-empty">Aucun modèle créé</div>';
    return;
  }
  templateList.innerHTML = '';
  templates.forEach(function(t) {
    var div = document.createElement('div');
    div.className = 'template-item' + (t.id === activeId ? ' active' : '');

    var name = document.createElement('span');
    name.className = 'template-item-name';
    name.textContent = t.name;

    var actions = document.createElement('div');
    actions.className = 'template-item-actions';

    var editBtn = document.createElement('button');
    editBtn.className = 'template-item-btn';
    editBtn.textContent = '\u270F\uFE0F';
    editBtn.title = 'Modifier';
    editBtn.addEventListener('click', function() { openTemplateModal(t.id); });

    var delBtn = document.createElement('button');
    delBtn.className = 'template-item-btn danger';
    delBtn.textContent = '\uD83D\uDDD1\uFE0F';
    delBtn.title = 'Supprimer';
    delBtn.addEventListener('click', function() { deleteTemplate(t.id); });

    var dlBtn = document.createElement('button');
    dlBtn.className = 'template-item-btn';
    dlBtn.textContent = '\uD83D\uDCBE';
    dlBtn.title = 'Télécharger le fichier vierge';
    dlBtn.addEventListener('click', function() { downloadTemplate(t); });

    actions.appendChild(editBtn);
    actions.appendChild(dlBtn);
    actions.appendChild(delBtn);

    div.appendChild(name);
    div.appendChild(actions);
    templateList.appendChild(div);
  });
}

function deleteTemplate(id) {
  if (!confirm('Supprimer ce modèle ?')) return;
  var templates = loadTemplates();
  templates = templates.filter(function(t) { return t.id !== id; });
  saveTemplates(templates);
  if (getActiveTemplateId() === id) setActiveTemplateId('__default__');
  renderTemplateList();
  setStatus('Modèle supprimé');
}

function openTemplateModal(id) {
  editingTemplateId = id || null;
  var templates = loadTemplates();
  var tmpl = id ? templates.find(function(t) { return t.id === id; }) : null;

  var templateModalTitle = document.getElementById('template-modal-title');
  var templateFormName = document.getElementById('template-form-name');
  var templateFormDelay = document.getElementById('template-form-delay');
  var templateFormRules = document.getElementById('template-form-rules');
  var colsTbody = document.getElementById('cols-tbody');

  if (templateModalTitle) templateModalTitle.textContent = id ? 'Modifier : ' + tmpl.name : 'Nouveau modèle';
  if (templateFormName) templateFormName.value = tmpl ? tmpl.name : '';
  if (templateFormDelay) templateFormDelay.value = tmpl ? (tmpl.delayCol || 'Délai') : 'Délai';
  if (templateFormRules) templateFormRules.value = tmpl ? JSON.stringify(tmpl.rules || {}, null, 2) : '';
  if (colsTbody) colsTbody.innerHTML = '';

  var cols = tmpl ? tmpl.columns : [
    { label: 'Intervenant', index: 1, type: 'text', values: '' },
    { label: 'État', index: 4, type: 'list', values: 'Facturable, Non facturable' },
    { label: 'Action', index: 5, type: 'list', values: 'Pause, Production' },
    { label: 'Catégorie', index: 7, type: 'text', values: '' },
    { label: 'Sous-catégorie', index: 8, type: 'text', values: '' },
    { label: 'Ticket', index: 9, type: 'text', values: '' },
    { label: 'Lien', index: 10, type: 'text', values: '' },
    { label: 'Statut', index: 11, type: 'text', values: '' },
    { label: 'Délai', index: 16, type: 'duration', values: '' },
  ];
  cols.forEach(function(c) { addColRow(c.label, c.index, c.type, c.values || ''); });

  var templateModal = document.getElementById('template-modal');
  if (templateModal) templateModal.classList.add('visible');
}

function closeTemplateModal() {
  var templateModal = document.getElementById('template-modal');
  if (templateModal) templateModal.classList.remove('visible');
  editingTemplateId = null;
}

function addColRow(label, index, type, values) {
  var colsTbody = document.getElementById('cols-tbody');
  if (!colsTbody) return;
  var tr = document.createElement('tr');
  tr.innerHTML =
    '<td><input type="text" class="col-label" value="' + escapeAttr(label || '') + '" placeholder="Libellé" /></td>' +
    '<td><input type="number" class="col-index" value="' + (index || '') + '" min="1" /></td>' +
    '<td>' +
    '  <select class="col-type">' +
    '    <option value="text"' + (type === 'text' ? ' selected' : '') + '>Texte</option>' +
    '    <option value="list"' + (type === 'list' ? ' selected' : '') + '>Liste</option>' +
    '    <option value="duration"' + (type === 'duration' ? ' selected' : '') + '>Durée</option>' +
    '  </select>' +
    '</td>' +
    '<td><input type="text" class="col-values" value="' + escapeAttr(values || '') + '" placeholder="val1, val2" /></td>' +
    '<td><button type="button" class="col-del-btn">&times;</button></td>';
  tr.querySelector('.col-del-btn').addEventListener('click', function() { tr.remove(); });
  tr.querySelector('.col-type').addEventListener('change', function(e) {
    var valsInput = tr.querySelector('.col-values');
    if (valsInput) valsInput.disabled = e.target.value !== 'list';
  });
  colsTbody.appendChild(tr);
}

function getColsFromForm() {
  var colsTbody = document.getElementById('cols-tbody');
  if (!colsTbody) return [];
  var rows = colsTbody.querySelectorAll('tr');
  return Array.from(rows).map(function(tr) {
    return {
      label: (tr.querySelector('.col-label') ? tr.querySelector('.col-label').value : '').trim(),
      index: parseInt(tr.querySelector('.col-index') ? tr.querySelector('.col-index').value : '1', 10) || 1,
      type: tr.querySelector('.col-type') ? tr.querySelector('.col-type').value : 'text',
      values: (tr.querySelector('.col-values') ? tr.querySelector('.col-values').value : '').trim(),
    };
  }).filter(function(c) { return c.label; });
}

var LABEL_TO_KEY = {
  'intervenant':      'intervenant',
  'etat':             'etat',
  'état':             'etat',
  'action':           'action',
  'categorie':        'categorie',
  'catégorie':        'categorie',
  'sous-categorie':   'sousCategorie',
  'sous-catégorie':   'sousCategorie',
  'souscategorie':    'sousCategorie',
  'ticket':           'ticket',
  'lien':             'lien',
  'statut':           'statut',
  'delai':            'delai',
  'délai':            'delai',
  'durée':            'delai',
  'duree':            'delai',
};

var LETTER_TO_IDX = { A:1,B:2,C:3,D:4,E:5,F:6,G:7,H:8,I:9,J:10,K:11,L:12,M:13,N:14,O:15,P:16 };

var DEFAULT_IDX_TO_KEY = { 1:'intervenant', 4:'etat', 5:'action', 7:'categorie', 8:'sousCategorie', 9:'ticket', 10:'lien', 11:'statut' };

function buildIdxToKey(formCols) {
  var map = {};
  formCols.forEach(function(c) {
    var key = LABEL_TO_KEY[c.label.toLowerCase()] || c.label.toLowerCase();
    map[c.index] = key;
  });
  return map;
}

function convertArrayRulesToObject(rulesArray, formCols) {
  var idxToKey = formCols ? buildIdxToKey(formCols) : DEFAULT_IDX_TO_KEY;
  var result = { enums: {}, conditional: [] };

  for (var i = 0; i < rulesArray.length; i++) {
    var entry = rulesArray[i];
    if (entry.col && entry.type === 'enum' && Array.isArray(entry.values)) {
      var colIdx = LETTER_TO_IDX[entry.col.toUpperCase()];
      if (colIdx) {
        var key = idxToKey[colIdx] || ('col' + colIdx);
        result.enums[key] = entry.values;
      }
    }
    if (entry.if && entry.then) {
      var ifIdx = LETTER_TO_IDX[entry.if.col ? entry.if.col.toUpperCase() : ''];
      var thenIdx = LETTER_TO_IDX[entry.then.col ? entry.then.col.toUpperCase() : ''];
      var ifKey = ifIdx ? (idxToKey[ifIdx] || ('col' + ifIdx)) : entry.if.col;
      var thenKey = thenIdx ? (idxToKey[thenIdx] || ('col' + thenIdx)) : entry.then.col;
      result.conditional.push({
        if: { col: ifKey, val: entry.if.val },
        then: { col: thenKey, val: entry.then.val }
      });
    }
  }

  return result;
}

function saveTemplateFromForm() {
  var templateFormName = document.getElementById('template-form-name');
  var templateFormRules = document.getElementById('template-form-rules');
  var templateFormDelay = document.getElementById('template-form-delay');
  if (!templateFormName || !templateFormRules || !templateFormDelay) return;

  var name = templateFormName.value.trim();
  if (!name) { alert('Nom du modèle requis'); return; }

  var formCols = getColsFromForm();
  if (formCols.length === 0) { alert('Ajoutez au moins une colonne'); return; }

  var rules = {};
  try {
    var r = templateFormRules.value.trim();
    if (r) rules = JSON.parse(r);
  } catch (e) { alert('JSON des règles invalide'); return; }

  if (Array.isArray(rules)) {
    var converted = convertArrayRulesToObject(rules, formCols);
    rules = converted;
  }

  rules.columns = {};
  var keys = ['intervenant', 'etat', 'action', 'categorie', 'sousCategorie', 'ticket', 'lien', 'statut', 'delai'];
  keys.forEach(function(key) {
    var match = formCols.find(function(c) { return key === (LABEL_TO_KEY[c.label.toLowerCase()] || c.label.toLowerCase()); });
    if (match) rules.columns[key] = match.index;
  });

  if (!rules.enums) rules.enums = {};
  formCols.filter(function(c) { return c.type === 'list' && c.values; }).forEach(function(c) {
    var key = LABEL_TO_KEY[c.label.toLowerCase()] || c.label.toLowerCase();
    if (!rules.enums[key]) {
      rules.enums[key] = c.values.split(',').map(function(v) { return v.trim(); }).filter(Boolean);
    }
  });

  var delayCol = templateFormDelay.value.trim() || 'Délai';

  var templates = loadTemplates();
  if (editingTemplateId) {
    var idx = templates.findIndex(function(t) { return t.id === editingTemplateId; });
    if (idx !== -1) {
      templates[idx] = { id: templates[idx].id, name: name, columns: formCols, rules: rules, delayCol: delayCol };
    }
  } else {
    templates.push({
      id: 'tmpl_' + Date.now(),
      name: name,
      columns: formCols,
      rules: rules,
      delayCol: delayCol,
    });
  }
  saveTemplates(templates);
  renderTemplateList();
  closeTemplateModal();
  setStatus('Modèle "' + name + '" enregistré');
}

async function downloadTemplate(tmpl) {
  var columns = tmpl.columns || [];
  if (columns.length === 0) { alert('Aucune colonne à exporter'); return; }

  var result = await window.clearX.generateTemplate(columns);
  if (!result.success) { alert(result.error || 'Erreur génération'); return; }

  var saveResult = await window.clearX.saveFile(result.path, null);
  if (!saveResult.canceled) {
    setStatus('Fichier vierge "' + saveResult.filePath + '"');
  }
}

(function() {
  var btnTemplateNew = document.getElementById('btn-template-new');
  var btnTemplateModalClose = document.getElementById('btn-template-modal-close');
  var templateModal = document.getElementById('template-modal');
  var btnTemplateFormCancel = document.getElementById('btn-template-form-cancel');
  var btnTemplateFormSave = document.getElementById('btn-template-form-save');
  var btnTemplateFormDownload = document.getElementById('btn-template-form-download');
  var btnTemplateAddCol = document.getElementById('btn-template-add-col');
  var btnBackMain2 = document.getElementById('btn-back-main2');
  var templateSelect = document.getElementById('template-select');

  if (btnTemplateNew) btnTemplateNew.addEventListener('click', function() { openTemplateModal(null); });
  if (btnTemplateModalClose) btnTemplateModalClose.addEventListener('click', closeTemplateModal);
  if (templateModal) templateModal.addEventListener('click', function(e) { if (e.target === templateModal) closeTemplateModal(); });
  if (btnTemplateFormCancel) btnTemplateFormCancel.addEventListener('click', closeTemplateModal);
  if (btnTemplateFormSave) btnTemplateFormSave.addEventListener('click', saveTemplateFromForm);
  if (btnTemplateFormDownload) btnTemplateFormDownload.addEventListener('click', function() {
    var templateFormName = document.getElementById('template-form-name');
    if (!templateFormName) return;
    var name = templateFormName.value.trim();
    if (!name) { alert('Nom du modèle requis'); return; }
    var columns = getColsFromForm();
    if (columns.length === 0) { alert('Ajoutez au moins une colonne'); return; }
    downloadTemplate({ name: name, columns: columns });
  });
  if (btnTemplateAddCol) btnTemplateAddCol.addEventListener('click', function() { addColRow('', '', 'text', ''); });
  if (templateSelect) templateSelect.addEventListener('change', function() {
    setActiveTemplateId(templateSelect.value);
    renderTemplateList();
  });
  if (btnBackMain2) btnBackMain2.addEventListener('click', showMain);

  var templateTabs = document.querySelectorAll('.settings-tab');
  templateTabs.forEach(function(btn) {
    btn.addEventListener('click', function() {
      templateTabs.forEach(function(b) { b.classList.remove('active'); });
      btn.classList.add('active');
      var tab = btn.dataset.tab;
      document.querySelectorAll('.settings-tab-content').forEach(function(el) { el.classList.remove('visible'); });
      var target = document.getElementById('settings-tab-' + tab);
      if (target) target.classList.add('visible');
      if (tab === 'templates') renderTemplateList();
    });
  });
})();
