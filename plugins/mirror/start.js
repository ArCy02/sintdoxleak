const { InlineKeyboard } = require("grammy");

module.exports = (bot) => {
  bot.command("mirror", async (ctx) => {
    if (bot.cloneId) return;

    const user = await bot.db.getUser(ctx.from.id);

    let keyboard = new InlineKeyboard();

    if (!user?.mirror) {
      keyboard
        .url("🪪 Buy License • 7 Days — Rp200.000", "https://t.me/itsroseart")
        .row()
        .url("🪪 Buy License • 30 Days — Rp500.000", "https://t.me/itsroseart");

      return ctx.reply(
        `👋 Hello *Developer.*

🚀 *Deploy Your Own OSINT Bot Instantly!*  
Run a fully private and isolated Telegram bot powered by a professional OSINT environment.

🛡️ *Why Use This Mirror?*  
• 🔐 Completely private instance  
• ⚡ Fast and stable bot runtime  
• ♾️ Unlimited restarts  
• 🤖 One personal bot per user  
• 🧠 Built specifically for OSINT & reconnaissance  
• 👑 Priority support for licensed users  

*Select a license below to unlock full access:*`,
        {
          parse_mode: "Markdown",
          reply_markup: keyboard,
        },
      );
    }

    keyboard
      .text("🤖 Create New Bot", "mirror_create")
      .row()
      .text("🗑️ Delete Bot", "mirror_delete")
      .row()
      .text("🔄 Restart Bot", "mirror_restart")
      .row()
      .text("⚙️ Bot Settings", "mirror_settings");

    await ctx.reply(
      `Welcome, Operator.  
Manage and monitor your personal OSINT bot from this dashboard.

*Bot Management Options*  
Use the buttons below to control your instance:`,
      {
        parse_mode: "Markdown",
        reply_markup: keyboard,
      },
    );
  });
};
