module.exports = (bot) => {
  bot.use(async (ctx, next) => {
    const ownerId = Number(process.env.OWNER_ID);
    const userId = ctx.from?.id;
    if (!userId) return;

    const isMaintenance = bot.settings.get("maintenance");
    if (!isMaintenance || userId === ownerId) {
      return next();
    }

    const title =
      bot.settings.get("maintenanceMessage") ||
      "🚧 The bot is currently under maintenance.";

    const info = bot.settings.get("maintenanceInfo") || {};
    const reason = info.reason ? `\n\nReason: ${info.reason}` : "";
    const eta = info.estimatedTime
      ? `\nEstimated time: ${info.estimatedTime}`
      : "";

    return ctx.reply(`${title}${reason}${eta}`);
  });
};
