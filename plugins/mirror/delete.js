const { InlineKeyboard } = require("grammy");
const { stopClone } = require("../../utils/cloneRunner");
const { getClone, removeClone } = require("../../utils/cloneStore");

module.exports = (bot) => {
  bot.callbackQuery("mirror_delete", async (ctx) => {
    await ctx.answerCallbackQuery();
    const userId = ctx.from.id;
    const clone = getClone(userId);

    if (!clone) {
      return ctx.editMessageText("No active bot was found for your account.", {
        parse_mode: "Markdown",
      });
    }

    const keyboard = new InlineKeyboard()
      .text("🗑️ Yes, Delete Bot", "mirror_delete_confirm")
      .text("❌ Cancel", "clone");

    await ctx.editMessageText(
      "You are about to permanently delete your bot.\n\n" +
        "This action cannot be undone.\n\n" +
        "Are you sure you want to continue?",
      { parse_mode: "Markdown", reply_markup: keyboard },
    );
  });

  bot.callbackQuery("mirror_delete_confirm", async (ctx) => {
    await ctx.answerCallbackQuery();
    const userId = ctx.from.id;

    stopClone(userId);
    removeClone(userId);

    await ctx.editMessageText(
      "The bot has been stopped and removed from the system.\n\n" +
        "You can create a new bot anytime from the dashboard.",
      { parse_mode: "Markdown" },
    );
  });
};
