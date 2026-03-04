const { cekImei } = require("../../utils/cekimei");

const userCEKIMEI = new Map();
const processWithTimeout = (handler) => setTimeout(handler, 0);

module.exports = (bot) => {
  bot.callbackQuery("CEKIMEI_CMD", async (ctx) => {
    const chatId = ctx.from.id;
    const db = bot.db;
    const user = await db.getUser(chatId);

    if (!bot.settings.get("features")?.imei) {
      return ctx.answerCallbackQuery({
        text: "🔴 IMEI feature is currently under maintenance",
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
    userCEKIMEI.set(chatId, { status: true });

    let msg = "";
    msg += "📚 *w00w00 Security Platform*\n";
    msg += "*IMEI Lookup Service*\n\n";

    msg += "🔍 *Enter IMEI*\n";
    msg += "Please send a 15-digit IMEI number to check.\n\n";

    msg += "📌 *Example Input:*\n";
    msg += "`356xxxxxxxxxxxxx`\n\n";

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
      if (userCEKIMEI.get(chatId)?.status && text.startsWith("/")) {
        userCEKIMEI.delete(chatId);
        return next();
      }

      if (!userCEKIMEI.get(chatId)?.status) return next();
      userCEKIMEI.delete(chatId);

      const startTime = Date.now();

      const waitMsg = await ctx.reply(
        "⏳ *Processing Lookup*\n\nChecking IMEI records...\nThis usually takes 3–7 seconds.",
        { parse_mode: "Markdown" },
      );

      try {
        const result = await cekImei(text);

        let cleanResult = "-";
        if (result?.imei_results?.result) {
          cleanResult = result.imei_results.result
            .replace(/<br>/g, "\n")
            .replace(/IMEI:/g, "• IMEI :")
            .replace(/Manufacturer:/g, "• Brand :")
            .replace(/Model Code:/g, "• Model Code :")
            .replace(/Model Name:/g, "• Model :");
        }

        const duration = Math.round((Date.now() - startTime) / 1000);

        if (!result) {
          return ctx.api.editMessageText(
            ctx.chat.id,
            waitMsg.message_id,
            "⚠️ *Lookup Failed*\n\nNo IMEI record found.",
            { parse_mode: "Markdown" },
          );
        }

        const now = new Date();
        const date = `${now.getFullYear()}-${String(
          now.getMonth() + 1,
        ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

        let msg = "";
        msg += "📚 *w00w00 Security Platform*\n";
        msg += "📄 *IMEI Lookup Result*\n\n";

        msg += "🔑 *Lookup Summary*\n";
        msg += `• Query : \`${text}\`\n`;
        msg += `• Duration : \`${duration} sec\`\n`;
        if (!db.getUser(chatId).license) {
          msg += `• Cost : \`5 Limit\`\n`;
        }
        msg += `• Date : \`${date}\`\n\n`;

        msg += "━━━━━━━━━━━━━━━━━━━━━━\n";
        msg += "📱 *Device Information*\n";
        msg += cleanResult + "\n";
        msg += "━━━━━━━━━━━━━━━━━━━━━━\n\n";

        msg += "🔐 *Notice:* Data based on official records only.";

        await ctx.api.editMessageText(ctx.chat.id, waitMsg.message_id, msg, {
          parse_mode: "Markdown",
        });

        if (!db.getUser(chatId).license) {
          await db.minusLimit(chatId, 5);
        }
        await db.addHistory(chatId, {
          command: "CEK IMEI",
          input: text.slice(0, 8) + "****",
          cost: 5,
          status: "success",
        });
      } catch (err) {
        await db.addHistory(chatId, {
          command: "CEK IMEI",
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
