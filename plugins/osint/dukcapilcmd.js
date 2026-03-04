const { Dukcapil } = require("../../utils/dukcapil2023");

let userDUKCAPIL = {};
const processWithTimeout = (handler) => setTimeout(handler, 0);

module.exports = (bot) => {
  bot.callbackQuery("DUKCAPIL_CMD", async (ctx) => {
    const chatId = ctx.from.id;
    const db = bot.db;
    const user = await db.getUser(chatId);

    if (!bot.settings.get("features")?.dukcapil) {
      return ctx.answerCallbackQuery({
        text: "🔴 DUKCAPIL feature is currently under maintenance",
        show_alert: true,
      });
    }

    if (!user.license) {
      if (!user || user.limit < 5) {
        return ctx.answerCallbackQuery({
          text: "🔴 Insufficient limit to use this feature",
          show_alert: true,
        });
      }
    }
    await ctx.answerCallbackQuery();
    userDUKCAPIL[chatId] = { status: true };

    let msg = "";
    msg += "🪪 *w00w00 Security Platform*\n";
    msg += "*DUKCAPIL Lookup Service*\n\n";

    msg += "🔍 *Enter Name to Search*\n";
    msg += "Send the full name you want to search.\n\n";

    msg += "📌 *Example Input:*\n";
    msg += "`ESLINA SINAGA`\n\n";

    msg += "⚠️ *Usage Notice:*\n";
    msg += "• 5 limit will be deducted per lookup.\n";
    msg += "• Results are for authorized use only.\n";
    msg += "• Public sharing is prohibited.\n";

    await ctx.editMessageText(msg, { parse_mode: "Markdown" });
  });

  bot.on("message:text", async (ctx, next) => {
    const chatId = ctx.from.id;
    const text = ctx.message.text.trim();
    const db = bot.db;

    processWithTimeout(async () => {
      if (userDUKCAPIL[chatId]?.status && text.startsWith("/")) {
        delete userDUKCAPIL[chatId];
        return next();
      }

      if (!userDUKCAPIL[chatId]?.status) return next();

      delete userDUKCAPIL[chatId];

      const startTime = Date.now();

      const waitMsg = await ctx.reply(
        "⏳ *Processing Lookup*\n\nSearching DUKCAPIL database...\nThis usually takes 3–7 seconds.",
        { parse_mode: "Markdown" },
      );

      try {
        const data = await Dukcapil(text);
        const duration = Math.round((Date.now() - startTime) / 1000);

        if (!data || !data.data || data.data.length === 0) {
          return ctx.api.editMessageText(
            ctx.chat.id,
            waitMsg.message_id,
            "⚠️ *Lookup Failed*\n\nNo records matched your query.",
            { parse_mode: "Markdown" },
          );
        }

        const now = new Date();
        const date = `${now.getFullYear()}-${String(
          now.getMonth() + 1,
        ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

        let msg = "";
        msg += "🪪 *w00w00 Security Platform*\n";
        msg += "📄 *DUKCAPIL Lookup Result*\n\n";

        msg += "🔑 *Search Summary*\n";
        msg += `• Query : \`${text}\`\n`;
        msg += `• Total Records : \`${data.data.length}\`\n`;
        msg += `• Duration : \`${duration} sec\`\n`;
        if (!db.getUser(chatId).license) {
          msg += `• Cost : \`5 Limit\`\n`;
        }
        msg += `• Date : \`${date}\`\n\n`;

        msg += "━━━━━━━━━━━━━━━━━━━━━━\n";

        data.data.forEach((item, index) => {
          msg += `🧑 *Result #${index + 1}*\n`;
          msg += `• Name : \`${item.FullName || "-"}\`\n`;
          msg += `• Gender : \`${item.Gender || "-"}\`\n`;
          msg += `• Birth : \`${item.BDay || "-"}\`\n`;
          msg += `• Region : \`${item.Region || "-"}\`\n`;
          msg += `• Location : \`${item.Location || "-"}\`\n`;
          msg += `• District : \`${item.District || "-"}\`\n`;
          msg += `• Phone : \`${item.Phone || "-"}\`\n`;
          msg += `• Passport/NIK : \`${item.Passport || "-"}\`\n`;
          msg += `• Address : \`${item.Address || "-"}\`\n`;
          msg += "━━━━━━━━━━━━━━━━━━━━━━\n";
        });

        msg += "\n🔐 *Notice:* Data sourced from DUKCAPIL records.";

        await ctx.api.editMessageText(ctx.chat.id, waitMsg.message_id, msg, {
          parse_mode: "Markdown",
        });

        await db.minusLimit(chatId, 5);
        await db.addHistory(chatId, {
          command: "DUKCAPIL",
          input: text.slice(0, 8) + "****",
          cost: 5,
          status: "success",
        });
      } catch (err) {
        await db.addHistory(chatId, {
          command: "DUKCAPIL",
          input: text.slice(0, 8) + "****",
          cost: 0,
          status: "failed",
        });

        await ctx.api.editMessageText(
          ctx.chat.id,
          waitMsg.message_id,
          "❌ *System Error*\n\nAn unexpected error occurred while processing your request.",
          { parse_mode: "Markdown" },
        );
      }

      await next();
    });
  });
};
