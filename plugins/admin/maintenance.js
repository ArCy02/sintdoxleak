const { InlineKeyboard } = require("grammy");

module.exports = (bot) => {
  bot.command("setmainten", async (ctx) => {
    if (ctx.from.id !== Number(process.env.OWNER_ID)) return;

    const args = ctx.message.text.replace("/setmainten", "").trim();

    if (!args) {
      return ctx.reply(
        "Usage:\n/setmainten REASON,ESTIMATED_TIME\n\nExample:\n/setmainten System update,30 minutes",
      );
    }

    const [reason, estimatedTime] = args.split(",").map((v) => v?.trim());

    if (!reason || !estimatedTime) {
      return ctx.reply(
        "Invalid format.\nUse:\n/setmainten REASON,ESTIMATED_TIME",
      );
    }

    bot.settings.set("maintenance", true);
    bot.settings.set("maintenanceInfo", {
      reason,
      estimatedTime,
    });

    const keyboard = new InlineKeyboard().text(
      "🔴 Disable maintenance",
      "MT_OFF",
    );

    await ctx.reply(
      `🚧 Maintenance enabled\n\nReason: ${reason}\nEstimated time: ${estimatedTime}`,
      { reply_markup: keyboard },
    );
  });

  bot.callbackQuery("MT_OFF", async (ctx) => {
    if (ctx.from.id !== Number(process.env.OWNER_ID)) return;

    bot.settings.set("maintenance", false);
    bot.settings.set("maintenanceInfo", {
      reason: null,
      estimatedTime: null,
    });

    await ctx.editMessageText("✅ Maintenance disabled");
  });
};
