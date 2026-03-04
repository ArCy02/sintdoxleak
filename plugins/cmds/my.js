module.exports = (bot) => {
  bot.command("profile", async (ctx) => {
    const userId = ctx.from.id;
    const db = bot.db;
    const user = await db.getUser(userId);

    if (!user) {
      let msg = "";
      msg += "📚 *w00w00 Security Platform*\n";
      msg += "👤 *User Profile*\n\n";
      msg += "━━━━━━━━━━━━━━━━━━━━━━\n";
      msg += "Status : `USER NOT REGISTERED`\n";
      msg += "━━━━━━━━━━━━━━━━━━━━━━";

      return ctx.reply(msg, { parse_mode: "Markdown" });
    }

    const expiredAt = user.license_expired
      ? new Date(user.license_expired).toLocaleString("id-ID", {
          hour12: false,
        })
      : "NOT ACTIVE";

    const limitDisplay = user.license ? "∞ Unlimited" : `${user.limit} Limit`;

    let msg = "";
    msg += "📚 *w00w00 Security Platform*\n";
    msg += "👤 *User Profile*\n\n";

    msg += "━━━━━━━━━━━━━━━━━━━━━━\n";
    msg += "🔹 *Basic Information*\n";
    msg += `• User ID : \`${user.user_id}\`\n`;
    msg += `• Full Name : \`${user.first_name ?? "-"}\`\n`;
    msg += `• Language : \`${(user.lang || "id").toUpperCase()}\`\n\n`;

    msg += "🔹 *Account Status*\n";
    msg += `• Verified : \`${user.verified ? "YES" : "NO"}\`\n`;
    msg += `• License : \`${user.license ? "ACTIVE" : "FREE"}\`\n`;
    msg += `• Limit : \`${limitDisplay}\`\n`;
    msg += `• Expired License : \`${expiredAt}\`\n`;
    msg += "━━━━━━━━━━━━━━━━━━━━━━\n\n";

    msg += "🔐 *Notice:* Profile synced with system database.";

    await ctx.reply(msg, { parse_mode: "Markdown" });
  });
};
