require("dotenv").config();
const runBot = require("./plugins/core/runBot");
const { loadClones } = require("./utils/cloneStore");
const { startClone } = require("./utils/cloneRunner");

if (process.env.BOT_TOKEN) {
  runBot(process.env.BOT_TOKEN);
}

const clones = loadClones();
for (const clone of clones) {
  startClone(clone.userId, clone.token);
}
