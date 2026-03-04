const { InlineKeyboard } = require("grammy");
const { getClone } = require("../../utils/cloneStore");
const { restartClone } = require("../../utils/cloneRunner");

module.exports = (bot) => {
  bot.callbackQuery("mirror_restart", async (ctx) => {
    await ctx.answerCallbackQuery();
    const userId = ctx.from.id;
    const clone = getClone(userId);

    if (!clone) {
      return ctx.editMessageText("No active bot was found for your account.", {
        parse_mode: "Markdown",
      });
    }

    const keyboard = new InlineKeyboard()
      .text("🔄 Restart Now", "mirror_restart_confirm")
      .text("❌ Cancel", "clone");

    await ctx.editMessageText(
      "This action will restart your bot service.\n\n" +
        "Temporary downtime may occur during the process.\n\n" +
        "Do you want to continue?",
      {
        parse_mode: "Markdown",
        reply_markup: keyboard,
      },
    );
  });

  bot.callbackQuery("mirror_restart_confirm", async (ctx) => {
    await ctx.answerCallbackQuery();
    const userId = ctx.from.id;
    const clone = getClone(userId);

    restartClone(userId, clone.token);

    await ctx.editMessageText(
      "The bot service is currently restarting.\n\n" +
        "Please wait a few seconds while the process completes.",
      { parse_mode: "Markdown" },
    );
  });
};
