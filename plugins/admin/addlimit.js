module.exports = (bot) => {
  bot.command("addlimit", async (ctx) => {
    const adminId = ctx.from.id;
    const db = bot.db;

    const admin = await db.getUser(adminId);
    if (!admin?.admin) return;
    const args = ctx.message.text.split(" ");
    const targetId = args[1];
    const amount = Number(args[2]);

    if (!targetId || !amount) {
      return ctx.reply("Invalid format!\nuse: /addlimit <userId> <amount>", {
        parse_mode: "Markdown",
      });
    }

    await db.addLimit(targetId, amount);
    const user = await db.getUser(targetId);

    ctx.reply(
      `Limit successfully added!\n\nUser: ${targetId}\nCurrent limit: ${user.limit}`,
    );
  });
};
