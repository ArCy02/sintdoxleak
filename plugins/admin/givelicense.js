function parseDuration(text) {
  const days = Number(text);
  return days && days > 0 ? days : null;
}

module.exports = (bot) => {
  bot.command("givelicense", async (ctx) => {
    const adminId = ctx.from.id;
    const db = bot.db;

    const admin = await db.getUser(adminId);
    if (!admin?.admin) return;

    const args = ctx.message.text.split(" ");
    const targetId = args[1];
    const durationText = args[2];

    if (!targetId || !durationText) {
      return ctx.reply(
        "Invalid format!\nUse: /givelicense <userId> <jumlah_hari>",
      );
    }

    const days = parseDuration(durationText);
    if (!days) {
      return ctx.reply("Invalid duration. Gunakan angka hari (contoh: 10).");
    }

    await db.giveLicense(targetId, days);
    const user = await db.getUser(targetId);

    const expireDate = new Date(user.license_expired).toLocaleString();

    ctx.reply(
      `License granted!\n\nUser: ${targetId}\nDuration: ${days} days\nExpires: ${expireDate}`,
    );
  });
};
