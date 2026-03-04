module.exports = (bot) => {
  bot.command("minlimit", async (ctx) => {
    const adminId = ctx.from.id;
    const db = bot.db;

    const admin = await db.getUser(adminId);
    if (!admin?.admin) {
      return ctx.reply("You are not an admin.");
    }

    const args = ctx.message.text.split(" ");
    const targetId = args[1];
    const amount = Number(args[2]);

    if (!targetId || !amount) {
      return ctx.reply("Invalid format!\nUse: /minlimit <userId> <amount>", {
        parse_mode: "Markdown",
      });
    }

    await db.minusLimit(targetId, amount);
    const user = await db.getUser(targetId);

    ctx.reply(
      `Limit successfully reduced!\n\nUser: ${targetId}\nCurrent limit: ${user.limit}`,
    );
  });
};
