function buildConfig(settings) {
  var cfg = settings.config || {};
  return {
    columns: {
      intervenant:    cfg.columns ? (cfg.columns.intervenant || 1) : 1,
      etat:           cfg.columns ? (cfg.columns.etat || 4) : 4,
      action:         cfg.columns ? (cfg.columns.action || 5) : 5,
      categorie:      cfg.columns ? (cfg.columns.categorie || 7) : 7,
      sousCategorie:  cfg.columns ? (cfg.columns.sousCategorie || 8) : 8,
      ticket:         cfg.columns ? (cfg.columns.ticket || 9) : 9,
      lien:           cfg.columns ? (cfg.columns.lien || 10) : 10,
      statut:         cfg.columns ? (cfg.columns.statut || 11) : 11,
    },
    enums: {
      etat:   cfg.enums ? (cfg.enums.etat   || ['Facturable', 'Non facturable']) : ['Facturable', 'Non facturable'],
      action: cfg.enums ? (cfg.enums.action || ['Pause', 'Production']) : ['Pause', 'Production'],
    },
    conditional: cfg.conditional || [
      { if: { col: 'action', val: 'Pause' },     then: { col: 'etat', val: 'Non facturable' } },
      { if: { col: 'action', val: 'Production' }, then: { col: 'etat', val: 'Facturable' } },
    ],
    categories: cfg.categories || {
      'VD':         'Production',
      'SF':         'Production',
      'Doc':        'Production',
      'GC':         'Production',
      'Projet':     'Production',
      'Production': 'Production',
      'Réunion':    'Reunion',
      'Reunion':    'Reunion',
      'Formation':  'Formation',
      'Pause/incident/Attentes tickets': 'Pause/incident/Attentes tickets',
    },
    summaries: cfg.summaries || [
      { label: 'Total Production', cats: ['Production'], state: 'Facturable' },
      { label: 'Total Reunion',    cats: ['Reunion', 'Réunion'], state: 'Facturable' },
      { label: 'Total Formation',  cats: ['Formation'], state: 'Non facturable' },
      { label: 'Total Pause/incident/Attentes tickets', cats: ['Pause/incident/Attentes tickets'], state: 'Non facturable' },
      { label: 'Non catégorisé',   cats: ['Non catégorisé'], state: '' },
    ],
  };
}

var _defaultConfigCache = null;
function getDefaultConfig() {
  if (!_defaultConfigCache) _defaultConfigCache = buildConfig({});
  return _defaultConfigCache;
}

function isCustomConfig(config) {
  var def = getDefaultConfig();
  var ce = config.enums || {};
  var de = def.enums || {};
  for (var key in { etat: 1, action: 1 }) {
    if (JSON.stringify(ce[key]) !== JSON.stringify(de[key])) return true;
  }
  if (JSON.stringify(config.conditional || []) !== JSON.stringify(def.conditional || [])) return true;
  return false;
}

module.exports = { buildConfig: buildConfig, getDefaultConfig: getDefaultConfig, isCustomConfig: isCustomConfig };
