require("dotenv").config();

function required(key) {
  if (!process.env[key]) {
    throw new Error(`❌ ENV ${key} is required`);
  }
  return process.env[key];
}

module.exports = {
  BOT_TOKEN: required("BOT_TOKEN"),
  OWNER_ID: Number(required("OWNER_ID")),
  BOT_NAME: process.env.BOT_NAME || "TelegramBot",
  NODE_ENV: process.env.NODE_ENV || "development",
};
