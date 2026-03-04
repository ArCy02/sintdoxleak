const i18n = require("../utils/i18n");
const { mainMenuKeyboard } = require("../utils/keyboard");

async function sendWelcome(ctx, bot = {}) {
  if (!ctx?.reply) return;

  const firstName = ctx.from?.first_name || ctx.chat?.first_name || "there";

  const t = i18n("en");

  return ctx.reply(t.welcome(firstName), {
    parse_mode: "Markdown",
    reply_markup: mainMenuKeyboard(false, Boolean(bot?.cloneId)),
  });
}

module.exports = sendWelcome;
