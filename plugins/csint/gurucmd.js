const { Teacher } = require("../../utils/dataguru");

let userGURU = {};
const processWithTimeout = (handler) => setTimeout(handler, 0);

module.exports = (bot) => {
  bot.callbackQuery("GURU_CMD", async (ctx) => {
    const chatId = ctx.from.id;
    const db = bot.db;
    const user = await db.getUser(chatId);

    if (!bot.settings.get("features")?.guru) {
      return ctx.answerCallbackQuery({
        text: "🔴 Data Guru feature is currently under maintenance",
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
    userGURU[chatId] = { status: true };

    let msg = "";
    msg += "📚 *w00w00 Security Platform*\n";
    msg += "*Teacher (GURU) Lookup Service*\n\n";

    msg += "🔍 *Enter Name to Search*\n";
    msg += "Send the teacher’s name you want to search.\n\n";

    msg += "📌 *Example Input:*\n";
    msg += "`SYAMSURI`\n\n";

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
      if (userGURU[chatId]?.status && text.startsWith("/")) {
        delete userGURU[chatId];
        return next();
      }

      if (!userGURU[chatId]?.status) return next();

      delete userGURU[chatId];

      const startTime = Date.now();

      const waitMsg = await ctx.reply(
        "⏳ *Processing Lookup*\n\nSearching teacher database...\nThis usually takes 3–7 seconds.",
        { parse_mode: "Markdown" },
      );

      try {
        const data = await Teacher(text);
        const duration = Math.round((Date.now() - startTime) / 1000);

        if (!data || !data.data || data.data.length === 0) {
          return ctx.api.editMessageText(
            ctx.chat.id,
            waitMsg.message_id,
            "⚠️ *Lookup Failed*\n\nNo teacher records matched your query.",
            { parse_mode: "Markdown" },
          );
        }

        const now = new Date();
        const date = `${now.getFullYear()}-${String(
          now.getMonth() + 1,
        ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

        let msg = "";
        msg += "📚 *w00w00 Security Platform*\n";
        msg += "📄 *Teacher Lookup Result*\n\n";

        msg += "🔑 *Search Summary*\n";
        msg += `• Query : \`${text}\`\n`;
        msg += `• Total Records : \`${data.total}\`\n`;
        msg += `• Page : \`${data.current_page}/${data.last_page}\`\n`;
        msg += `• Duration : \`${duration} sec\`\n`;
        if (!db.getUser(chatId).license) {
          msg += `• Cost : \`10 Limit\`\n`;
        }
        msg += `• Date : \`${date}\`\n\n`;

        msg += "━━━━━━━━━━━━━━━━━━━━━━\n";

        data.data.forEach((item, index) => {
          msg += `👨‍🏫 *Result #${index + 1}*\n`;
          msg += `• Name : \`${item.nama || "-"}\`\n`;
          msg += `• PTK ID : \`${item.ptk_id || "-"}\`\n`;
          msg += `• NUPTK : \`${item.nuptk || "-"}\`\n`;
          msg += `• NIK (masked) : \`${item.nik_masked || "-"}\`\n`;
          msg += `• School : \`${item.instansi || "-"}\`\n`;
          msg += `• Sync Time : \`${item.wkt_sinkron || "-"}\`\n`;
          msg += "━━━━━━━━━━━━━━━━━━━━━━\n";
        });

        msg += "\n🔐 *Notice:* Data sourced from official teacher records.";

        await ctx.api.editMessageText(ctx.chat.id, waitMsg.message_id, msg, {
          parse_mode: "Markdown",
        });

        if (!db.getUser(chatId).license) {
          await db.minusLimit(chatId, 10);
        }
        await db.addHistory(chatId, {
          command: "GURU",
          input: text.slice(0, 8) + "****",
          cost: 10,
          status: "success",
        });
      } catch (err) {
        await db.addHistory(chatId, {
          command: "GURU",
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
