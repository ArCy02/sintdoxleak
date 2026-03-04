const { Kpu } = require("../../utils/kpu");

let userNKKKPU = {};
const processWithTimeout = (handler) => setTimeout(handler, 0);

function splitMessage(text, maxLength = 4000) {
  const parts = [];
  let current = "";

  for (const line of text.split("\n")) {
    if ((current + line + "\n").length > maxLength) {
      parts.push(current);
      current = "";
    }
    current += line + "\n";
  }

  if (current) parts.push(current);
  return parts;
}

module.exports = (bot) => {
  bot.callbackQuery("NKKKPU_CMD", async (ctx) => {
    const chatId = ctx.from.id;
    const db = bot.db;
    const user = await db.getUser(chatId);

    if (!bot.settings.get("features")?.nkkkpu) {
      return ctx.answerCallbackQuery({
        text: "🔴 NKK Kpu feature is currently under maintenance",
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
    if (!userNKKKPU[chatId]) userNKKKPU[chatId] = {};
    userNKKKPU[chatId].status = true;

    let msg = "";
    msg += "📚 *w00w00 Security Platform*\n";
    msg += "*KPU NKK Lookup Service*\n\n";

    msg += "🔍 *Enter Family Card Number (KK)*\n";
    msg += "Send the KK number you want to search.\n\n";

    msg += "📌 *Example Input:*\n";
    msg += "`3277XXXXXXXXXXXX`\n\n";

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
      if (userNKKKPU[chatId]?.status && text.startsWith("/")) {
        delete userNKKKPU[chatId];
        return next();
      }

      if (!userNKKKPU[chatId]?.status) return next();
      delete userNKKKPU[chatId];

      const startTime = Date.now();

      const waitMsg = await ctx.reply(
        "⏳ *Processing Lookup*\n\n" +
          "Searching official KPU voter records by KK...\n" +
          "This usually takes 3–7 seconds.",
        { parse_mode: "Markdown" },
      );

      try {
        const data = await Kpu(text);
        const duration = Math.round((Date.now() - startTime) / 1000);

        if (!data || data.length === 0) {
          return ctx.api.editMessageText(
            ctx.chat.id,
            waitMsg.message_id,
            "⚠️ *Lookup Failed*\n\n" +
              "No KPU voter records matched the provided KK.",
            { parse_mode: "Markdown" },
          );
        }

        const now = new Date();
        const date = `${now.getFullYear()}-${String(
          now.getMonth() + 1,
        ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

        let msg = "";
        msg += "📚 *w00w00 Security Platform*\n";
        msg += "📄 *KPU NKK Lookup Result*\n\n";

        msg += "🔑 *Lookup Summary*\n";
        msg += `• Query (KK) : \`${text}\`\n`;
        msg += `• Total Records : \`${data.length}\`\n`;
        msg += `• Duration : \`${duration} sec\`\n`;
        if (!db.getUser(chatId).license) {
          msg += `• Cost : \`3 Limit\`\n`;
        }
        msg += `• Date : \`${date}\`\n\n`;

        msg += "━━━━━━━━━━━━━━━━━━━━━━\n";

        data.forEach((item, index) => {
          msg += `🧾 *Result #${index + 1}*\n`;
          msg += `• Full Name : \`${item.NAMA || "-"}\`\n`;
          msg += `• NIK : \`${item.NIK || "-"}\`\n`;
          msg += `• Family Card (KK) : \`${item.KK || "-"}\`\n`;
          msg += `• Gender : \`${item.KELAMIN || "-"}\`\n`;
          msg += `• Birth : \`${item["TGL LAHIR"] || "-"}\`\n`;
          msg += `• Marital Status : \`${item.PERKAWINAN || "-"}\`\n`;
          msg += `• Occupation : \`${item.PEKERJAAN || "-"}\`\n`;
          msg += `• Address : \`${item.ALAMAT || "-"}\`\n`;
          msg += `• RT/RW : \`${item["RT/RW"] || "-"}\`\n`;
          msg += `• Village : \`${item.KELURAHAN || "-"}\`\n`;
          msg += `• District : \`${item.KECAMATAN || "-"}\`\n`;
          msg += `• City : \`${item.KABUPATEN || "-"}\`\n`;
          msg += `• Province : \`${item.PROVINSI || "-"}\`\n`;
          msg += "━━━━━━━━━━━━━━━━━━━━━━\n";
        });

        msg += "\n🔐 *Notice:* Data based on Indonesian records only.";

        const chunks = splitMessage(msg);

        await ctx.api.editMessageText(
          ctx.chat.id,
          waitMsg.message_id,
          chunks[0],
          { parse_mode: "Markdown" },
        );

        if (!db.getUser(chatId).license) {
          await db.minusLimit(chatId, 3);
        }
        await db.addHistory(chatId, {
          command: "NKKKPU",
          input: text.slice(0, 8) + "****",
          cost: 3,
          status: "success",
        });

        for (let i = 1; i < chunks.length; i++) {
          await ctx.reply(chunks[i], { parse_mode: "Markdown" });
        }
      } catch (err) {
        await db.addHistory(chatId, {
          command: "NKKKPU",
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
