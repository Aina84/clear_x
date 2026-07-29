function yieldToEventLoop() {
  return new Promise(function(resolve) { setImmediate(resolve); });
}

function parseDuration(val) {
  if (typeof val === 'number') {
    if (val < 1 && val > 0) return val * 1440;
    return val * 60;
  }
  if (val instanceof Date) {
    var h = val.getUTCHours();
    var m = val.getUTCMinutes();
    return h * 60 + m;
  }
  if (!val) return 0;
  var str = String(val).trim().toLowerCase();

  if (str.includes('h')) {
    var parts = str.split('h');
    var h = parseFloat(parts[0].replace(',', '.')) || 0;
    var m = parseFloat(parts[1].replace(',', '.')) || 0;
    return h * 60 + m;
  }

  var parts2 = str.split(':');
  if (parts2.length >= 2) {
    var h2 = parseInt(parts2[0], 10) || 0;
    var m2 = parseInt(parts2[1], 10) || 0;
    return h2 * 60 + m2;
  }

  var n = parseFloat(str.replace(',', '.'));
  return isNaN(n) ? 0 : n * 60;
}

function formatDuration(totalMinutes) {
  var h = totalMinutes / 60;
  return h.toFixed(2).replace('.', ',') + ' h';
}

module.exports = { yieldToEventLoop: yieldToEventLoop, parseDuration: parseDuration, formatDuration: formatDuration };
