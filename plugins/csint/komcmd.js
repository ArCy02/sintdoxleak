const { Kominfo } = require("../../utils/kominfo");

function normalizePhoneNumber(input) {
  if (!input) return null;

  let number = input
    .toString()
    .trim()
    .replace(/[^0-9]/g, "");

  if (number.startsWith("08")) {
    number = "62" + number.slice(1);
  }

  if (number.startsWith("62")) {
    return number;
  }

  return null;
}

let userKOMINFO = {};
const processWithTimeout = (handler) => setTimeout(handler, 0);

module.exports = (bot) => {
  bot.callbackQuery("KOMINFO_CMD", async (ctx) => {
    const chatId = ctx.from.id;
    const db = bot.db;
    const user = await db.getUser(chatId);

    if (!bot.settings.get("features")?.kominfo) {
      return ctx.answerCallbackQuery({
        text: "🔴 Kominfo feature is currently under maintenance",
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
    userKOMINFO[chatId] = { status: true };

    let msg = "";
    msg += "📚 *w00w00 Security Platform*\n";
    msg += "*KOMINFO Lookup Service*\n\n";

    msg += "🔍 *Enter Phone Number*\n";
    msg += "Send the phone number you want to check in KOMINFO records.\n\n";

    msg += "📌 *Format Supported:*\n";
    msg += "• 0812xxxxxxxx\n";
    msg += "• 62812xxxxxxxx\n\n";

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
      if (userKOMINFO[chatId]?.status && text.startsWith("/")) {
        delete userKOMINFO[chatId];
        return next();
      }

      if (!userKOMINFO[chatId]?.status) return next();

      const PHONE_REGEX = /^(?:08|62)\d{9,13}$/;
      if (!PHONE_REGEX.test(text)) {
        return ctx.reply(
          "❌ *Invalid Phone Format*\n\nExample:\n`081234567890`\n`6281234567890`",
          { parse_mode: "Markdown" },
        );
      }

      delete userKOMINFO[chatId];

      const phone = normalizePhoneNumber(text);
      const startTime = Date.now();

      const waitMsg = await ctx.reply(
        "⏳ *Processing Lookup*\n\nChecking KOMINFO registration data...",
        { parse_mode: "Markdown" },
      );

      try {
        const res = await Kominfo(phone);
        const duration = Math.round((Date.now() - startTime) / 1000);

        if (!res?.status || !res.data?.length) {
          return ctx.api.editMessageText(
            ctx.chat.id,
            waitMsg.message_id,
            "⚠️ *Lookup Failed*\n\nNo KOMINFO data found for this number.",
            { parse_mode: "Markdown" },
          );
        }

        const item = res.data[0];
        const now = new Date();
        const date = `${now.getFullYear()}-${String(
          now.getMonth() + 1,
        ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

        let msg = "";
        msg += "📚 *w00w00 Security Platform*\n";
        msg += "📄 *KOMINFO Lookup Result*\n\n";

        msg += "🔑 *Lookup Summary*\n";
        msg += `• Target : \`${phone}\`\n`;
        msg += `• Duration : \`${duration} sec\`\n`;
        if (!db.getUser(chatId).license) {
          msg += `• Cost : \`10 Limit\`\n`;
        }
        msg += `• Date : \`${date}\`\n\n`;

        msg += "━━━━━━━━━━━━━━━━━━━━━━\n";
        msg += "📡 *Registration Data*\n";
        msg += `• Phone : \`${item.Phone || "-"}\`\n`;
        msg += `• Provider : \`${item.Provider || "-"}\`\n`;
        msg += `• NIK : \`${item.Passport || "-"}\`\n`;
        msg += `• Registration Date : \`${item.RegDate || "-"}\`\n`;
        msg += "━━━━━━━━━━━━━━━━━━━━━━\n\n";

        msg += "🔐 *Notice:* Data based on KOMINFO records only.";

        await ctx.api.editMessageText(ctx.chat.id, waitMsg.message_id, msg, {
          parse_mode: "Markdown",
        });

        if (!db.getUser(chatId).license) {
          await db.minusLimit(chatId, 10);
        }
        await db.addHistory(chatId, {
          command: "KOMINFO",
          input: text.slice(0, 8) + "****",
          cost: 10,
          status: "success",
        });
      } catch (err) {
        console.log(err);
        await db.addHistory(chatId, {
          command: "KOMINFO",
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
