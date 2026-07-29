var i18n = require('../renderer/i18n');
var t = i18n.t;
var configModule = require('./config');
var isCustomConfig = configModule.isCustomConfig;

function toSheetName(rawValue) {
  if (rawValue instanceof Date) {
    var y = rawValue.getFullYear();
    var m = String(rawValue.getMonth() + 1).padStart(2, '0');
    var d = String(rawValue.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }
  var name = String(rawValue).trim().replace(/[*?:\\/[\]\x00-\x1f]/g, '');
  if (name.length > 31) name = name.substring(0, 31);
  return name || 'Sheet';
}

function colIdxToLetter(idx) {
  if (idx >= 1 && idx <= 26) return String.fromCharCode(64 + idx);
  return 'Col' + idx;
}

function validate(row, config, lang) {
  var errors = [];
  var columns = config.columns;
  var enums = config.enums;
  var conditional = config.conditional;

  function getStr(idx) {
    var v = row.getCell(idx).value;
    return v !== null && v !== undefined ? String(v).trim() : '';
  }

  var idxE = columns.etat;
  var idxA = columns.action;
  var idxG = columns.categorie;
  var idxH = columns.sousCategorie;
  var idxI = columns.ticket;
  var idxJ = columns.lien;
  var idxK = columns.statut;

  var strEtat = getStr(idxE);
  var strAction = getStr(idxA);
  var strG = getStr(idxG);
  var strH = getStr(idxH);
  var strI = getStr(idxI);
  var strJ = getStr(idxJ);
  var strK = getStr(idxK);

  var etatLower = strEtat.toLowerCase();
  var actionLower = strAction.toLowerCase();
  var etatVals = (enums.etat || []).map(function(v) { return v.toLowerCase(); });
  var actionVals = (enums.action || []).map(function(v) { return v.toLowerCase(); });

  var custom = isCustomConfig(config);

  if (etatVals.length > 0 && !etatVals.includes(etatLower)) {
    if (custom) {
      errors.push(colIdxToLetter(columns.etat) + ' invalide ("' + strEtat + '") : doit être ' + enums.etat.join(', '));
    } else {
      errors.push(t('validation.D.invalid', lang, { value: strEtat }));
    }
  }

  if (actionVals.length > 0 && !actionVals.includes(actionLower)) {
    if (custom) {
      errors.push(colIdxToLetter(columns.action) + ' invalide ("' + strAction + '") : doit être ' + enums.action.join(', '));
    } else {
      errors.push(t('validation.E.invalid', lang, { value: strAction }));
    }
  }

  for (var i = 0; i < conditional.length; i++) {
    var rule = conditional[i];
    var condCol = rule.if.col;
    var thenCol = rule.then.col;
    var condVal = rule.if.val;
    var thenVal = rule.then.val;

    var condStr = condCol === 'etat' ? strEtat : condCol === 'action' ? strAction : '';
    var thenStr = thenCol === 'etat' ? strEtat : thenCol === 'action' ? strAction : '';

    if (condStr.toLowerCase() === condVal.toLowerCase() && thenStr.toLowerCase() !== thenVal.toLowerCase()) {
      if (custom) {
        var condLetter = colIdxToLetter(columns[condCol] || 0);
        var thenLetter = colIdxToLetter(columns[thenCol] || 0);
        errors.push(condLetter + '=' + condVal + ' → ' + thenLetter + ' doit être ' + thenVal);
      } else {
        errors.push(t('validation.D.E.' + condVal.toLowerCase(), lang));
      }
    }
  }

  if (strH !== '' && strG === '') {
    if (custom) {
      errors.push('Si ' + colIdxToLetter(columns.sousCategorie) + ' est remplie, ' + colIdxToLetter(columns.categorie) + ' ne doit pas être vide');
    } else {
      errors.push(t('validation.G.H', lang));
    }
  }

  if (strI !== '' && strJ !== '' && strK === '') {
    if (custom) {
      errors.push('Si ' + colIdxToLetter(columns.ticket) + ' et ' + colIdxToLetter(columns.lien) + ' sont remplis, ' + colIdxToLetter(columns.statut) + ' ne doit pas être vide');
    } else {
      errors.push(t('validation.I.J.K', lang));
    }
  }

  return errors;
}

module.exports = { toSheetName: toSheetName, colIdxToLetter: colIdxToLetter, validate: validate };
