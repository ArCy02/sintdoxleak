const axios = require("axios");
const { startClone } = require("../../utils/cloneRunner");
const { getClone, addClone } = require("../../utils/cloneStore");

async function validateToken(token) {
  try {
    const res = await axios.get(`https://api.telegram.org/bot${token}/getMe`);
    return res.data.ok ? res.data.result : false;
  } catch {
    return false;
  }
}

module.exports = (bot) => {
  bot.callbackQuery("mirror_create", async (ctx) => {
    await ctx.answerCallbackQuery();

    const userId = ctx.from.id;

    if (getClone(userId)) {
      return ctx.editMessageText(
        "*🪞 Bot Manager Dashboard*\n\n" +
          "⚠️ An active bot is already linked to your account.\n\n" +
          "To create a new instance, please delete your existing bot first.",
        { parse_mode: "Markdown" },
      );
    }

    ctx.session.waitingCloneToken = true;

    await ctx.editMessageText(
      "*🔐 Bot Registration Required*\n\n" +
        "Please send your Telegram **BOT TOKEN** to proceed.\n\n" +
        "Make sure the token is:\n" +
        "• Valid\n" +
        "• Not previously used\n" +
        "• Generated from @BotFather",
      { parse_mode: "Markdown" },
    );
  });

  bot.on("message:text", async (ctx, next) => {
    if (!ctx.session.waitingCloneToken) return next();

    ctx.session.waitingCloneToken = false;

    const token = ctx.message.text.trim();
    const userId = ctx.from.id;

    if (getClone(userId)) {
      return ctx.reply(
        "*⚠️ Registration Blocked*\n\n" +
          "Your account already has an active bot instance.\n\n" +
          "Only **one bot per user** is permitted.",
        { parse_mode: "Markdown" },
      );
    }

    const info = await validateToken(token);
    if (!info) {
      return ctx.reply(
        "*❌ Invalid BOT TOKEN*\n\n" +
          "The token you provided could not be verified or accessed.\n\n" +
          "Please check it carefully and try again.",
        { parse_mode: "Markdown" },
      );
    }

    startClone(userId, token);

    addClone({
      userId,
      token,
      name: info.first_name,
      username: info.username,
      createdAt: Date.now(),
    });

    await ctx.reply(
      "*✅ Bot Deployment Successful*\n\n" +
        "Your personal OSINT bot has been verified and launched.\n\n" +
        `🤖 Bot Name : ${info.first_name}\n` +
        `🌐 Username : @${info.username}\n\n` +
        "You can now manage, restart, or configure your bot from the Admin Dashboard.",
      { parse_mode: "Markdown" },
    );
  });
};
