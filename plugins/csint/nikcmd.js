const { NIK } = require("../../utils/nik");

let userNIK = {};
const processWithTimeout = (handler) => setTimeout(handler, 0);

module.exports = (bot) => {
  bot.callbackQuery("NIK_CMD", async (ctx) => {
    const chatId = ctx.from.id;
    const db = bot.db;
    const user = await db.getUser(chatId);

    if (!bot.settings.get("features")?.nik) {
      return ctx.answerCallbackQuery({
        text: "🔴 NIK feature is currently under maintenance",
        show_alert: true,
      });
    }
    if (!user.license) {
      if (!user || user.limit < 15) {
        return ctx.answerCallbackQuery({
          text: "🔴 Insufficient limit to use this feature",
          show_alert: true,
        });
      }
    }
    await ctx.answerCallbackQuery();
    if (!userNIK[chatId]) userNIK[chatId] = {};
    userNIK[chatId].status = true;

    let msg = "";
    msg += "📚 *w00w00 Security Platform*\n";
    msg += "*NIK Verification Service*\n\n";

    msg += "🔍 *Enter NIK*\n";
    msg += "Please send the 16-digit NIK you want to verify.\n\n";

    msg += "📌 *Example Input:*\n";
    msg += "`3175056808840004`\n\n";

    msg += "⚠️ *Usage Notice:*\n";
    msg += "• 15 limit will be deducted per lookup.\n";
    msg += "• Results are for authorized use only.\n";
    msg += "• Public sharing is prohibited.\n";

    await ctx.editMessageText(msg, { parse_mode: "Markdown" });
  });

  bot.on("message:text", async (ctx, next) => {
    const chatId = ctx.from.id;
    const text = ctx.message.text.trim();
    const db = bot.db;

    processWithTimeout(async () => {
      if (userNIK[chatId]?.status && text.startsWith("/")) {
        delete userNIK[chatId];
        return next();
      }

      if (!userNIK[chatId]?.status) return next();

      const NIK_REGEX = /^\d{16}$/;
      if (!NIK_REGEX.test(text)) {
        return ctx.reply(
          "❌ *Invalid NIK Format*\n\nPlease enter a valid 16-digit Indonesian NIK.\n\nExample:\n`3175056808840004`",
          { parse_mode: "Markdown" },
        );
      }

      delete userNIK[chatId];

      const startTime = Date.now();

      const waitMsg = await ctx.reply(
        "⏳ *Processing Lookup*\n\nValidating NIK with official records...\nThis usually takes 3–7 seconds.",
        { parse_mode: "Markdown" },
      );

      try {
        const data = await NIK(text);
        const duration = Math.round((Date.now() - startTime) / 1000);

        if (!data || !data.nik) {
          return ctx.api.editMessageText(
            ctx.chat.id,
            waitMsg.message_id,
            "⚠️ *Lookup Failed*\n\nNo official data found for this NIK.",
            { parse_mode: "Markdown" },
          );
        }

        const now = new Date();
        const date = `${now.getFullYear()}-${String(
          now.getMonth() + 1,
        ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

        let msg = "";
        msg += "📚 *w00w00 Security Platform*\n";
        msg += "📄 *NIK Verification Result*\n\n";

        msg += "🔑 *Lookup Summary*\n";
        msg += `• Query : \`${text}\`\n`;
        msg += `• Duration : \`${duration} sec\`\n`;
        if (!db.getUser(chatId).license) {
          msg += `• Cost : \`15 Limit\`\n`;
        }
        msg += `• Date : \`${date}\`\n\n`;

        msg += "━━━━━━━━━━━━━━━━━━━━━━\n";
        msg += "🧾 *Identity Information*\n";
        msg += `• Full Name : \`${data.nama_lengkap || "-"}\`\n`;
        msg += `• NIK : \`${data.nik || "-"}\`\n`;
        msg += `• Gender : \`${data.jenis_kelamin || "-"}\`\n`;
        msg += `• Birth : \`${data.tanggal_lahir || "-"}\`\n`;
        msg += `• Address : \`${data.alamat || "-"}\`\n`;
        msg += `• Village : \`${data.kelurahan || "-"}\`\n`;
        msg += `• District : \`${data.kecamatan || "-"}\`\n`;
        msg += `• City : \`${data.kabupaten || "-"}\`\n`;
        msg += `• Province : \`${data.provinsi || "-"}\`\n`;
        msg += "━━━━━━━━━━━━━━━━━━━━━━\n\n";

        msg += "🔐 *Notice:* Data based on Indonesian records only.";

        await ctx.api.editMessageText(ctx.chat.id, waitMsg.message_id, msg, {
          parse_mode: "Markdown",
        });

        if (!db.getUser(chatId).license) {
          await db.minusLimit(chatId, 15);
        }
        await db.addHistory(chatId, {
          command: "NIK",
          input: text.slice(0, 8) + "****",
          cost: 15,
          status: "success",
        });
      } catch (err) {
        await db.addHistory(chatId, {
          command: "NIK",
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
