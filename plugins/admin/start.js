module.exports = (bot) => {
  bot.command("myadmins", async (ctx) => {
    const adminId = ctx.from.id;
    const db = bot.db;
    const admin = await db.getUser(adminId);
    if (!admin?.admin) {
      return ctx.reply("You are not an admin.");
    }

    let capt = "You can control me by sending these commands:\n\n";

    capt += "*System Tools*\n";
    capt += "/stats — Live system metrics\n";
    capt += "/health — Check service status\n";
    capt += "/logs — View activity history\n\n";

    capt += "*Users Management*\n";
    capt += "/users — List all users\n";
    capt += "/givelicense — Grant or revoke access\n";
    capt += "/addlimit — usage restrictions for users\n";
    capt += "/minlimit — minimum usage limit for users\n";
    capt += "/ban — Suspend a user\n";
    capt += "/unban — Restore access\n\n";

    capt += "*Communication*\n";
    capt += "/broadcast — Send global message\n";
    capt += "/announce — Pin system notice\n\n";

    capt += "*Bot Config*\n";
    capt += "/setmainten — Toggle maintenance mode\n";
    capt += "/setdesc — Update description\n";
    capt += "/setpic — Change profile photo\n";
    capt += "/setcmd — Update command list\n";

    return ctx.reply(capt, {
      parse_mode: "Markdown",
    });
  });
};
