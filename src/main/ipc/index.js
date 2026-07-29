var { setupWindowControls } = require('./window-controls');
var { setupFileHandlers } = require('./file-handlers');
var { setupProcessHandlers } = require('./process-handlers');
var { setupChatbotHandlers } = require('../services/chatbot-service');

function setupAllHandlers() {
  setupWindowControls();
  setupFileHandlers();
  setupProcessHandlers();
  setupChatbotHandlers();
}

module.exports = { setupAllHandlers: setupAllHandlers };
