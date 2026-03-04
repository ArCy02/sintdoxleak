const { NIKKpu } = require("../../utils/nikkpu");

let userNIKKPU = {};
const processWithTimeout = (handler) => setTimeout(handler, 0);

module.exports = (bot) => {
  bot.callbackQuery("NIKKPU_CMD", async (ctx) => {
    const chatId = ctx.from.id;
    const db = bot.db;
    const user = await db.getUser(chatId);

    if (!bot.settings.get("features")?.nikkpu) {
      return ctx.answerCallbackQuery({
        text: "🔴 NIK Kpu feature is currently under maintenance",
        show_alert: true,
      });
    }
    if (!user.license) {
      if (!user || user.limit < 3) {
        return ctx.answerCallbackQuery({
          text: "🔴 Insufficient limit to use this feature",
          show_alert: true,
        });
      }
    }
    await ctx.answerCallbackQuery();
    if (!userNIKKPU[chatId]) userNIKKPU[chatId] = {};
    userNIKKPU[chatId].status = true;

    let msg = "";
    msg += "📚 *w00w00 Security Platform*\n";
    msg += "*NIK → KPU Lookup Service*\n\n";

    msg += "🔍 *Enter NIK*\n";
    msg += "Please send the 16-digit NIK you want to check in KPU records.\n\n";

    msg += "📌 *Example Input:*\n";
    msg += "`3175056808840004`\n\n";

    msg += "⚠️ *Usage Notice:*\n";
    msg += "• 3 limit will be deducted per lookup.\n";
    msg += "• Results are for authorized use only.\n";
    msg += "• Public sharing is prohibited.\n";

    await ctx.editMessageText(msg, { parse_mode: "Markdown" });
  });

  bot.on("message:text", async (ctx, next) => {
    const chatId = ctx.from.id;
    const text = ctx.message.text.trim();
    const db = bot.db;

    processWithTimeout(async () => {
      if (userNIKKPU[chatId]?.status && text.startsWith("/")) {
        delete userNIKKPU[chatId];
        return next();
      }

      if (!userNIKKPU[chatId]?.status) return next();

      const NIK_REGEX = /^\d{16}$/;
      if (!NIK_REGEX.test(text)) {
        return ctx.reply(
          "❌ *Invalid NIK Format*\n\n" +
            "Please enter a valid 16-digit Indonesian NIK.\n\n" +
            "Example:\n`3175056808840004`",
          { parse_mode: "Markdown" },
        );
      }

      delete userNIKKPU[chatId];

      const startTime = Date.now();

      const waitMsg = await ctx.reply(
        "⏳ *Processing Lookup*\n\n" +
          "Searching official KPU records...\n" +
          "This usually takes 3–7 seconds.",
        { parse_mode: "Markdown" },
      );

      try {
        const data = await NIKKpu(text);
        const duration = Math.round((Date.now() - startTime) / 1000);

        if (!data || !data.NIK) {
          return ctx.api.editMessageText(
            ctx.chat.id,
            waitMsg.message_id,
            "⚠️ *Lookup Failed*\n\nNo KPU record found for this NIK.",
            { parse_mode: "Markdown" },
          );
        }

        const now = new Date();
        const date = `${now.getFullYear()}-${String(
          now.getMonth() + 1,
        ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

        let msg = "";
        msg += "📚 *w00w00 Security Platform*\n";
        msg += "📄 *NIK → KPU Lookup Result*\n\n";

        msg += "🔑 *Lookup Summary*\n";
        msg += `• Query : \`${text}\`\n`;
        msg += `• Duration : \`${duration} sec\`\n`;
        if (!db.getUser(chatId).license) {
          msg += `• Cost : \`3 Limit\`\n`;
        }
        msg += `• Date : \`${date}\`\n\n`;

        msg += "━━━━━━━━━━━━━━━━━━━━━━\n";
        msg += "🧾 *Voter Information*\n";
        msg += `• Full Name : \`${data.NAMA || "-"}\`\n`;
        msg += `• NIK : \`${data.NIK || "-"}\`\n`;
        msg += `• Family Card (KK) : \`${data.KK || "-"}\`\n`;
        msg += `• Gender : \`${data.KELAMIN || "-"}\`\n`;
        msg += `• Birth : \`${data["TGL LAHIR"] || "-"}\`\n`;
        msg += `• Marital Status : \`${data.PERKAWINAN || "-"}\`\n`;
        msg += `• Occupation : \`${data.PEKERJAAN || "-"}\`\n`;
        msg += `• Address : \`${data.ALAMAT || "-"}\`\n`;
        msg += `• RT/RW : \`${data["RT/RW"] || "-"}\`\n`;
        msg += `• Village : \`${data.KELURAHAN || "-"}\`\n`;
        msg += `• District : \`${data.KECAMATAN || "-"}\`\n`;
        msg += `• City : \`${data.KABUPATEN || "-"}\`\n`;
        msg += `• Province : \`${data.PROVINSI || "-"}\`\n`;
        msg += "━━━━━━━━━━━━━━━━━━━━━━\n\n";

        msg += "🔐 *Notice:* Data based on Indonesian records only.";

        await ctx.api.editMessageText(ctx.chat.id, waitMsg.message_id, msg, {
          parse_mode: "Markdown",
        });

        if (!db.getUser(chatId).license) {
          await db.minusLimit(chatId, 3);
        }
        await db.addHistory(chatId, {
          command: "NIKKpu",
          input: text.slice(0, 8) + "****",
          cost: 3,
          status: "success",
        });
      } catch (err) {
        await db.addHistory(chatId, {
          command: "NIKKpu",
          input: text.slice(0, 8) + "****",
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
