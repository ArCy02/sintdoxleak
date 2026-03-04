const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const createBot = require("../../config/bot");
const { getCloneDb } = require("../../utils/dbClone");
const mainDb = require("../../utils/db");

function getCloneId(token) {
  return crypto.createHash("sha256").update(token).digest("hex").slice(0, 16);
}

function loadFolderRecursive(bot, folderPath) {
  if (!fs.existsSync(folderPath)) return;

  fs.readdirSync(folderPath, { withFileTypes: true }).forEach((entry) => {
    if (entry.isDirectory() && entry.name === "core") return;

    const fullPath = path.join(folderPath, entry.name);

    if (entry.isDirectory()) {
      loadFolderRecursive(bot, fullPath);
    } else if (
      entry.isFile() &&
      entry.name.endsWith(".js") &&
      entry.name !== "runBot.js"
    ) {
      const plugin = require(fullPath);
      if (typeof plugin === "function") {
        plugin(bot);
      }
    }
  });
}

function runBot(token, { isClone = false } = {}) {
  const bot = createBot(token);

  if (isClone) {
    const cloneId = getCloneId(token);
    bot.cloneId = cloneId;
    bot.db = getCloneDb(cloneId);
    bot.dbType = "clone";
  } else {
    bot.db = mainDb;
    bot.dbType = "main";
  }

  loadFolderRecursive(bot, path.resolve(__dirname, ".."));
  loadFolderRecursive(bot, path.resolve(__dirname, "../../handlers"));

  bot.start();
  return bot;
}

module.exports = runBot;
