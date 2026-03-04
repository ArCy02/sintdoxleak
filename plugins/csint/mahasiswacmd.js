const { Search } = require("../../utils/mahasiswa");

let userMAHASISWA = {};
const processWithTimeout = (handler) => setTimeout(handler, 0);

module.exports = (bot) => {
  bot.callbackQuery("MHSW_CMD", async (ctx) => {
    const chatId = ctx.from.id;
    const db = bot.db;
    const user = await db.getUser(chatId);

    if (!bot.settings.get("features")?.mahasiswa) {
      return ctx.answerCallbackQuery({
        text: "🔴 Mahasiswa feature is currently under maintenance",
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
    userMAHASISWA[chatId] = { status: true };

    let msg = "";
    msg += "📚 *w00w00 Security Platform*\n";
    msg += "*Mahasiswa Lookup Service*\n\n";

    msg += "🔍 *Enter Student Name*\n";
    msg += "Send the **full student name** to search.\n\n";

    msg += "📌 *Example Input:*\n";
    msg += "`HOXKI ARDILA`\n\n";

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
      if (userMAHASISWA[chatId]?.status && text.startsWith("/")) {
        delete userMAHASISWA[chatId];
        return next();
      }

      if (!userMAHASISWA[chatId]?.status) return next();

      if (/^\d+$/.test(text)) {
        return ctx.reply(
          "❌ *Invalid Input*\n\nThis feature accepts **name only**, not NIM.\n\nExample:\n`HOXKI ARDILA`",
          { parse_mode: "Markdown" },
        );
      }

      delete userMAHASISWA[chatId];

      const startTime = Date.now();

      const waitMsg = await ctx.reply(
        "⏳ *Processing Lookup*\n\nSearching student records...\nThis usually takes 3–7 seconds.",
        { parse_mode: "Markdown" },
      );

      try {
        const data = await Search(text);
        const duration = Math.round((Date.now() - startTime) / 1000);

        if (!data || data.length === 0) {
          return ctx.api.editMessageText(
            ctx.chat.id,
            waitMsg.message_id,
            "⚠️ *Lookup Failed*\n\nNo student record matched your query.",
            { parse_mode: "Markdown" },
          );
        }

        const now = new Date();
        const date = `${now.getFullYear()}-${String(
          now.getMonth() + 1,
        ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

        let msg = "";
        msg += "📚 *w00w00 Security Platform*\n";
        msg += "📄 *Mahasiswa Lookup Result*\n\n";

        msg += "🔑 *Search Summary*\n";
        msg += `• Query : \`${text}\`\n`;
        msg += `• Total Records : \`${data.length}\`\n`;
        msg += `• Duration : \`${duration} sec\`\n`;
        if (!db.getUser(chatId).license) {
          msg += `• Cost : \`5 Limit\`\n`;
        }
        msg += `• Date : \`${date}\`\n\n`;

        msg += "━━━━━━━━━━━━━━━━━━━━━━\n";

        data.forEach((item, index) => {
          msg += `🎓 *Result #${index + 1}*\n`;
          msg += `• Name : \`${item.nama || "-"}\`\n`;
          msg += `• NIM : \`${item.nim || "-"}\`\n`;
          msg += `• University : \`${item.nama_pt || "-"}\`\n`;
          msg += `• Campus Code : \`${item.sinkatan_pt || "-"}\`\n`;
          msg += `• Major : \`${item.nama_prodi || "-"}\`\n`;
          msg += "━━━━━━━━━━━━━━━━━━━━━━\n";
        });

        msg += "\n🔐 *Notice:* Data based on official records only.";

        await ctx.api.editMessageText(ctx.chat.id, waitMsg.message_id, msg, {
          parse_mode: "Markdown",
        });

        if (!db.getUser(chatId).license) {
          await db.minusLimit(chatId, 5);
        }
        await db.addHistory(chatId, {
          command: "MAHASISWA",
          input: text.slice(0, 8) + "****",
          cost: 5,
          status: "success",
        });
      } catch (err) {
        await db.addHistory(chatId, {
          command: "MAHASISWA",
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
