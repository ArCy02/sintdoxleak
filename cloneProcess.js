require("dotenv").config();
const runBot = require("./plugins/core/runBot");

runBot(process.env.BOT_TOKEN, { isClone: true });
