const { NikToPhone } = require("../../utils/niktophone");

let userNIK = {};
const processWithTimeout = (handler) => setTimeout(handler, 0);

module.exports = (bot) => {
  bot.callbackQuery("NIKTOPHONE_CMD", async (ctx) => {
    const chatId = ctx.from.id;
    const db = bot.db;
    const user = await db.getUser(chatId);

    if (!bot.settings.get("features")?.niktophone) {
      return ctx.answerCallbackQuery({
        text: "🔴 NIK To Phone feature is currently under maintenance",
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
    if (!userNIK[chatId]) userNIK[chatId] = {};
    userNIK[chatId].status = true;

    let msg = "";
    msg += "📚 *w00w00 Security Platform*\n";
    msg += "*NIK → Phone Lookup Service*\n\n";

    msg += "🔍 *Enter NIK*\n";
    msg +=
      "Please send the 16-digit NIK you want to resolve to a phone number.\n\n";

    msg += "📌 *Example Input:*\n";
    msg += "`3175056808840004`\n\n";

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
        "⏳ *Processing Lookup*\n\nResolving NIK to registered phone number...\nThis usually takes 3–7 seconds.",
        { parse_mode: "Markdown" },
      );

      try {
        const data = await NikToPhone(text);
        const duration = Math.round((Date.now() - startTime) / 1000);

        if (!data || !data.NoHp) {
          return ctx.api.editMessageText(
            ctx.chat.id,
            waitMsg.message_id,
            "⚠️ *Lookup Failed*\n\nNo phone number linked to this NIK was found.",
            { parse_mode: "Markdown" },
          );
        }

        const now = new Date();
        const date = `${now.getFullYear()}-${String(
          now.getMonth() + 1,
        ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

        let msg = "";
        msg += "📚 *w00w00 Security Platform*\n";
        msg += "📄 *NIK → Phone Lookup Result*\n\n";

        msg += "🔑 *Lookup Summary*\n";
        msg += `• Query : \`${text}\`\n`;
        msg += `• Duration : \`${duration} sec\`\n`;
        if (!db.getUser(chatId).license) {
          msg += `• Cost : \`10 Limit\`\n`;
        }
        msg += `• Date : \`${date}\`\n\n`;

        msg += "━━━━━━━━━━━━━━━━━━━━━━\n";
        msg += "🧾 *Resolved Identity*\n";
        msg += `• Full Name : \`${data.Nama || "-"}\`\n`;
        msg += `• NIK : \`${data.Nik || text}\`\n`;
        msg += `• Phone Number : \`${data.NoHp || "-"}\`\n`;
        msg += "━━━━━━━━━━━━━━━━━━━━━━\n\n";

        msg += "🔐 *Notice:* Data based on Indonesian records only.";

        await ctx.api.editMessageText(ctx.chat.id, waitMsg.message_id, msg, {
          parse_mode: "Markdown",
        });

        if (!db.getUser(chatId).license) {
          await db.minusLimit(chatId, 10);
        }
        await db.addHistory(chatId, {
          command: "NIK To Phone",
          input: text.slice(0, 8) + "****",
          cost: 10,
          status: "success",
        });
      } catch (err) {
        await db.addHistory(chatId, {
          command: "NIK To Phone",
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
