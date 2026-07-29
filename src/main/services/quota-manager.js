var path = require('path');
var fs = require('fs-extra');

var MAX_REQUESTS_PER_DAY = 5;

var ADMIN_CODE = process.env.ADMIN_CODE;

function getQuotaFile() {
  var { app } = require('electron');
  return path.join(app.getPath('userData'), 'clearx_quota.json');
}

function checkQuota() {
  var today = new Date().toISOString().slice(0, 10);
  var quotaFile = getQuotaFile();
  var quota = { date: today, count: 0, admin: false };
  try { quota = fs.readJsonSync(quotaFile); } catch (e) {}
  if (quota.date !== today) { quota = { date: today, count: 0, admin: false }; }
  if (quota.admin) return true;
  if (quota.count >= MAX_REQUESTS_PER_DAY) return false;
  quota.count++;
  fs.writeJsonSync(quotaFile, quota);
  return true;
}

function setAdmin() {
  var today = new Date().toISOString().slice(0, 10);
  var quotaFile = getQuotaFile();
  var quota = { date: today, count: 0, admin: false };
  try { quota = fs.readJsonSync(quotaFile); } catch (e) {}
  quota.date = today;
  quota.admin = true;
  fs.writeJsonSync(quotaFile, quota);
}

module.exports = { checkQuota: checkQuota, setAdmin: setAdmin, ADMIN_CODE: ADMIN_CODE };
