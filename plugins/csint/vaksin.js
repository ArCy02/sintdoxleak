const { Vaksin } = require("../../utils/vaksin");

let userVAKSIN = {};
const processWithTimeout = (handler) => setTimeout(handler, 0);

module.exports = (bot) => {
  bot.callbackQuery("VAKSIN_CMD", async (ctx) => {
    const chatId = ctx.from.id;
    const db = bot.db;
    const user = await db.getUser(chatId);

    if (!bot.settings.get("features")?.vaksin) {
      return ctx.answerCallbackQuery({
        text: "🔴 Data Vaksin feature is currently under maintenance",
        show_alert: true,
      });
    }
    if (!user.license) {
      if (!user || user.limit < 10) {
        return ctx.answerCallbackQuery({
          text: "🔴 Insufficient limit to use this feature",
          show_alert: true,
        });
      }
    }
    await ctx.answerCallbackQuery();
    userVAKSIN[chatId] = { status: true };

    let msg = "";
    msg += "📚 *w00w00 Security Platform*\n";
    msg += "*Vaksin Lookup Service*\n\n";

    msg += "🔍 *Enter Name to Search*\n";
    msg += "Send the person’s FULL NAME.\n\n";

    msg += "📌 *Example Input:*\n";
    msg += "`ABDULLAH SUCIPTO`\n\n";

    msg += "⚠️ *Usage Notice:*\n";
    msg += "• 10 limit will be deducted per lookup.\n";
    msg += "• Results are for authorized use only.\n";
    msg += "• Public sharing is prohibited.\n";

    await ctx.editMessageText(msg, { parse_mode: "Markdown" });
  });

  bot.on("message:text", async (ctx, next) => {
    const chatId = ctx.from.id;
    const text = ctx.message.text.trim();
    const db = bot.db;

    processWithTimeout(async () => {
      if (userVAKSIN[chatId]?.status && text.startsWith("/")) {
        delete userVAKSIN[chatId];
        return next();
      }

      if (!userVAKSIN[chatId]?.status) return next();

      delete userVAKSIN[chatId];

      const startTime = Date.now();

      const waitMsg = await ctx.reply(
        "⏳ *Processing Lookup*\n\nSearching vaccination database...\nThis usually takes 3–7 seconds.",
        { parse_mode: "Markdown" },
      );

      try {
        const data = await Vaksin(text);
        const duration = Math.round((Date.now() - startTime) / 1000);

        if (!data || !Array.isArray(data) || data.length === 0) {
          return ctx.api.editMessageText(
            ctx.chat.id,
            waitMsg.message_id,
            "⚠️ *Lookup Failed*\n\nNo vaccination records matched your query.",
            { parse_mode: "Markdown" },
          );
        }

        const now = new Date();
        const date = `${now.getFullYear()}-${String(
          now.getMonth() + 1,
        ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

        let msg = "";
        msg += "📚 *w00w00 Security Platform*\n";
        msg += "📄 *Vaksin Lookup Result*\n\n";

        msg += "🔑 *Search Summary*\n";
        msg += `• Query : \`${text}\`\n`;
        msg += `• Total Records : \`${data.length}\`\n`;
        msg += `• Duration : \`${duration} sec\`\n`;
        if (!db.getUser(chatId).license) {
          msg += `• Cost : \`10 Limit\`\n`;
        }
        msg += `• Date : \`${date}\`\n\n`;

        msg += "━━━━━━━━━━━━━━━━━━━━━━\n";

        data.forEach((item, index) => {
          msg += `💉 *Result #${index + 1}*\n`;
          msg += `• Name : \`${item.nama || "-"}\`\n`;
          msg += `• NIK : \`${item.nik || "-"}\`\n`;
          msg += `• Birth : ${item.tempat_lahir || "-"}, ${item.tgl_lahir || "-"}\n`;
          msg += `• Dose : ${item.dosis || "-"}\n`;
          msg += `• Vaccine : ${item.jenis_vaksin_nama || "-"}\n`;
          msg += `• Site : ${item.gerai_nama || "-"}\n`;
          msg += `• City : ${item.kota_nama || "-"}\n`;
          msg += `• Note : ${item.keterangan || "-"}\n`;
          msg += "━━━━━━━━━━━━━━━━━━━━━━\n";
        });

        msg += "\n🔐 *Notice:* Data sourced from vaccination records.";

        await ctx.api.editMessageText(ctx.chat.id, waitMsg.message_id, msg, {
          parse_mode: "Markdown",
        });

        if (!db.getUser(chatId).license) {
          await db.minusLimit(chatId, 10);
        }
        await db.addHistory(chatId, {
          command: "VAKSIN",
          input: text.slice(0, 8) + "****",
          cost: 10,
          status: "success",
        });
      } catch (err) {
        console.log(err);

        await db.addHistory(chatId, {
          command: "VAKSIN",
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
