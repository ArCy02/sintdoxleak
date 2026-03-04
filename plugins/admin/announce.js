module.exports = (bot) => {
  bot.command("announce", async (ctx) => {
    const text = ctx.message.caption
      ? ctx.message.caption.replace("/announce", "").trim()
      : ctx.message.text.replace("/announce", "").trim();

    const adminId = ctx.from.id;
    const db = bot.db;

    const admin = await db.getUser(adminId);
    if (!admin?.admin) {
      return ctx.reply("You are not an admin.");
    }

    let photo = ctx.message.photo;

    if (!photo && ctx.message.reply_to_message?.photo) {
      photo = ctx.message.reply_to_message.photo;
    }

    if (!text && !photo) {
      return ctx.reply(
        "Usage: /announce <message> (you can attach an image too)",
      );
    }

    const usersObj = await bot.db.getAllUsers();

    if (!usersObj || Object.keys(usersObj).length === 0) {
      return ctx.reply("No users found in database.");
    }

    const users = Object.values(usersObj);

    let success = 0;
    let failed = 0;

    for (const user of users) {
      const userId = user.user_id;

      try {
        let sentMessage;

        if (photo) {
          const fileId = photo[photo.length - 1].file_id;
          sentMessage = await bot.api.sendPhoto(userId, fileId, {
            caption: text || "",
          });
        } else {
          sentMessage = await bot.api.sendMessage(userId, text);
        }

        await bot.api.pinChatMessage(userId, sentMessage.message_id, {
          disable_notification: false,
        });

        success++;
      } catch {
        failed++;
      }
    }

    await ctx.reply(
      `📢 Broadcast completed!\n\n` +
        `✅ Success: ${success}\n` +
        `❌ Failed: ${failed}`,
    );
  });
};
