const { cekPaySignal } = require("../../utils/cekPaySignal");

let userCEKPAYSIGNAL = {};
const processWithTimeout = (handler) => setTimeout(handler, 0);

module.exports = (bot) => {
  bot.callbackQuery("CEKPAYSIGNAL_CMD", async (ctx) => {
    const chatId = ctx.from.id;
    const db = bot.db;
    const user = await db.getUser(chatId);

    if (!bot.settings.get("features")?.cekpaysignal) {
      return ctx.answerCallbackQuery({
        text: "🔴 PaySignal feature is currently under maintenance",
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

    if (!userCEKPAYSIGNAL[chatId]) userCEKPAYSIGNAL[chatId] = {};
    userCEKPAYSIGNAL[chatId].status = true;

    let msg = "";
    msg += "📚 *w00w00 Security Platform*\n";
    msg += "*PaySignal Payment Lookup*\n\n";

    msg += "🔍 *Enter Full Name*\n";
    msg += "Send the name to search payment transaction records.\n\n";

    msg += "📌 *Example Input:*\n";
    msg += "`NEIDA DWI AGUSTININGRUM`\n\n";

    msg += "⚠️ *Usage Notice:*\n";
    msg += "• 5 limit will be deducted per lookup.\n";
    msg += "• Maximum 10 results will be displayed.\n";
    msg += "• Results are for authorized use only.\n";

    await ctx.editMessageText(msg, { parse_mode: "Markdown" });
  });

  bot.on("message:text", async (ctx, next) => {
    const chatId = ctx.from.id;
    const text = ctx.message.text.trim();
    const db = bot.db;

    processWithTimeout(async () => {
      if (userCEKPAYSIGNAL[chatId]?.status && text.startsWith("/")) {
        delete userCEKPAYSIGNAL[chatId];
        return next();
      }

      if (!userCEKPAYSIGNAL[chatId]?.status) return next();

      if (text.length < 3) {
        return ctx.reply(
          "❌ *Invalid Name Format*\n\n" +
            "Please enter a valid full name.\n\n" +
            "Example:\n`NEIDA DWI AGUSTININGRUM`",
          { parse_mode: "Markdown" },
        );
      }

      delete userCEKPAYSIGNAL[chatId];

      const startTime = Date.now();

      const waitMsg = await ctx.reply(
        "⏳ *Processing PaySignal Lookup*\n\n" +
          "Searching transaction records...\n" +
          "This usually takes 3–7 seconds.",
        { parse_mode: "Markdown" },
      );

      try {
        const data = await cekPaySignal(text);
        const duration = Math.round((Date.now() - startTime) / 1000);

        if (!data || !Array.isArray(data) || data.length === 0) {
          return ctx.api.editMessageText(
            ctx.chat.id,
            waitMsg.message_id,
            "⚠️ *Lookup Failed*\n\nNo transaction records found.",
            { parse_mode: "Markdown" },
          );
        }

        const results = data.slice(0, 10);

        const now = new Date();
        const date = `${now.getFullYear()}-${String(
          now.getMonth() + 1,
        ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

        let msg = "";
        msg += "📚 *w00w00 Security Platform*\n";
        msg += "📄 *PaySignal Lookup Result*\n\n";

        msg += "🔑 *Lookup Summary*\n";
        msg += `• Query : \`${text}\`\n`;
        msg += `• Duration : \`${duration} sec\`\n`;
        msg += `• Results : \`${results.length}/${data.length}\`\n`;
        if (!db.getUser(chatId).license) {
          msg += `• Cost : \`5 Limit\`\n`;
        }
        msg += `• Date : \`${date}\`\n\n`;

        msg += "━━━━━━━━━━━━━━━━━━━━━━\n";

        results.forEach((item, index) => {
          const total =
            (item.pkb_pokok || 0) +
            (item.pkb_denda || 0) +
            (item.swdkllj_pokok || 0) +
            (item.swdkllj_denda || 0) +
            (item.biaya_kirim || 0);

          msg += `\n*${index + 1}. Transaction #${item.no || "-"}*\n`;
          msg += `• Owner : \`${item.nama_pemilik || "-"}\`\n`;
          msg += `• Plate : \`${item.nrkb || "-"}\`\n`;
          msg += `• Date : \`${item.tanggal_bayar || "-"}\`\n`;
          msg += `• Polda : \`${item.polda || "-"}\`\n`;
          msg += `• City : \`${item.kab_kota || "-"}\`\n`;
          msg += `• Bank : \`${item.bank || "-"}\`\n`;
          msg += `• Total : \`Rp ${total.toLocaleString("id-ID")}\`\n`;
          msg += `• Code : \`${item.kode_bayar || "-"}\`\n`;
          msg += "──────────────────────\n";
        });

        msg += "\n🔐 *Notice:* Data based on Indonesian payment records.";

        await ctx.api.editMessageText(ctx.chat.id, waitMsg.message_id, msg, {
          parse_mode: "Markdown",
        });

        if (!db.getUser(chatId).license) {
          await db.minusLimit(chatId, 5);
        }

        await db.addHistory(chatId, {
          command: "CEKPAYSIGNAL",
          input: text.slice(0, 10) + "...",
          cost: 5,
          status: "success",
        });
      } catch (err) {
        await db.addHistory(chatId, {
          command: "CEKPAYSIGNAL",
          input: text.slice(0, 10) + "...",
          cost: 0,
          status: "failed",
        });

        await ctx.api.editMessageText(
          ctx.chat.id,
          waitMsg.message_id,
          "❌ *System Error*\n\n" +
            "An unexpected error occurred while processing your request.",
          { parse_mode: "Markdown" },
        );
      }

      await next();
    });
  });
};
