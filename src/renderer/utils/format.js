function formatBytes(bytes) {
  if (bytes < 1024)           return bytes + ' B';
  if (bytes < 1024 * 1024)   return (bytes / 1024).toFixed(1) + ' Ko';
  return (bytes / (1024 * 1024)).toFixed(1) + ' Mo';
}

function formatDateTime() {
  var d = new Date();
  var day  = String(d.getDate()).padStart(2, '0');
  var m    = String(d.getMonth() + 1).padStart(2, '0');
  var y    = d.getFullYear();
  var h    = String(d.getHours()).padStart(2, '0');
  var min  = String(d.getMinutes()).padStart(2, '0');
  return day + '/' + m + '/' + y + ' ' + h + ':' + min;
}

function animateValue(el, target, duration) {
  if (!duration) duration = 700;
  var start = Date.now();
  var from  = parseInt(el.textContent, 10) || 0;
  function tick() {
    var p = Math.min((Date.now() - start) / duration, 1);
    var e = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(from + (target - from) * e);
    if (p < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function readFileAsArrayBuffer(file) {
  return new Promise(function(resolve, reject) {
    var reader = new FileReader();
    reader.onload  = function(e) { resolve(e.target.result); };
    reader.onerror = function() { reject(new Error('Erreur de lecture du fichier')); };
    reader.readAsArrayBuffer(file);
  });
}

function delay(ms) { return new Promise(function(res) { setTimeout(res, ms); }); }

function escapeAttr(s) {
  return String(s).replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function getDisplayName(file) {
  var fullPath = file.path || file.name || '';
  var name = fullPath.startsWith('file://') ? fullPath.substring(7) : fullPath;
  var parts = name.split(/[/\\]/);
  var baseName = parts[parts.length - 1];
  return baseName || 'fichier.xlsx';
}
