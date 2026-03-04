const { CPTelkom } = require("../../utils/cptelkom");
const { locationToLatLong } = require("../../utils/geo");

function normalizePhoneNumber(input) {
  if (!input) return null;

  let number = input
    .toString()
    .trim()
    .replace(/[^0-9]/g, "");

  if (number.startsWith("08")) number = "62" + number.slice(1);
  if (number.startsWith("62")) return number;

  return null;
}

let userCPTelkom = {};
const processWithTimeout = (handler) => setTimeout(handler, 0);

module.exports = (bot) => {
  bot.callbackQuery("CPTELKOM_CMD", async (ctx) => {
    const chatId = ctx.from.id;
    const db = bot.db;
    const user = await db.getUser(chatId);

    if (!bot.settings.get("features")?.hlr) {
      return ctx.answerCallbackQuery({
        text: "🔴 CP Telkomsel feature is currently under maintenance",
        show_alert: true,
      });
    }
    if (!user.license) {
      if (!user || user.limit < 30) {
        return ctx.answerCallbackQuery({
          text: "🔴 Insufficient limit to use this feature",
          show_alert: true,
        });
      }
    }

    await ctx.answerCallbackQuery();
    if (!userCPTelkom[chatId]) userCPTelkom[chatId] = {};
    userCPTelkom[chatId].status = true;

    let msg = "";
    msg += "📚 *w00w00 Security Platform*\n";
    msg += "*Telkomsel CP Lookup Service*\n\n";

    msg += "🔍 *Enter Telkomsel Number*\n";
    msg += "Please send the Telkomsel phone number you want to check.\n\n";

    msg += "📌 *Format Supported:*\n";
    msg += "• 0813xxxxxxxx\n";
    msg += "• 62813xxxxxxxx\n\n";

    msg += "⚠️ *Usage Notice:*\n";
    msg += "• 30 limit will be deducted per lookup.\n";
    msg += "• Results are for authorized use only.\n";
    msg += "• Public sharing is prohibited.\n";

    await ctx.editMessageText(msg, { parse_mode: "Markdown" });
  });

  bot.on("message:text", async (ctx, next) => {
    const chatId = ctx.from.id;
    const text = ctx.message.text.trim();
    const db = bot.db;

    processWithTimeout(async () => {
      if (userCPTelkom[chatId]?.status && text.startsWith("/")) {
        delete userCPTelkom[chatId];
        return next();
      }

      if (!userCPTelkom[chatId]?.status) return next();

      const PHONE_REGEX = /^(?:08|62)\d{9,13}$/;
      if (!PHONE_REGEX.test(text)) {
        return ctx.reply(
          "❌ *Invalid Phone Format*\n\nPlease enter a valid Indonesian number.\n\nExample:\n`081234567890`\n`6281234567890`",
          { parse_mode: "Markdown" },
        );
      }

      delete userCPTelkom[chatId];

      const phone = normalizePhoneNumber(text);
      const startTime = Date.now();

      const waitMsg = await ctx.reply(
        "⏳ *Processing Lookup*\n\nValidating Telkomsel data and location...\nThis usually takes 3–7 seconds.",
        { parse_mode: "Markdown" },
      );

      try {
        const data = await CPTelkom(phone);

        if (!data || !data.msisdn) {
          return ctx.api.editMessageText(
            ctx.chat.id,
            waitMsg.message_id,
            "⚠️ *Lookup Failed*\n\nNo official Telkomsel data found for this number.",
            { parse_mode: "Markdown" },
          );
        }

        const loc = await locationToLatLong(data.location);
        const latitude = loc?.lat ?? "-";
        const longitude = loc?.lon ?? "-";
        const displayName = loc?.display_name ?? "Unknown area";

        const duration = Math.round((Date.now() - startTime) / 1000);
        const now = new Date();
        const date = `${now.getFullYear()}-${String(
          now.getMonth() + 1,
        ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

        let msg = "";
        msg += "📚 *w00w00 Security Platform*\n";
        msg += "📄 *Telkomsel CP Lookup Result*\n\n";

        msg += "🔑 *Lookup Summary*\n";
        msg += `• Target : \`${text}\`\n`;
        msg += `• Duration : \`${duration} sec\`\n`;
        if (!db.getUser(chatId).license) {
          msg += `• Cost : \`30 Limit\`\n`;
        }
        msg += `• Date : \`${date}\`\n\n`;

        msg += "━━━━━━━━━━━━━━━━━━━━━━\n";
        msg += "📡 *Subscriber Information*\n";
        msg += `• MSISDN : \`${data.msisdn}\`\n`;
        msg += `• Card Type : \`${data.subscriber_type || "-"}\`\n`;
        msg += `• Ownership : \`${data.is_corporate ? "Corporate" : "Personal"}\`\n\n`;

        msg += "📍 *Location Information*\n";
        msg += `• Latitude : \`${latitude}\`\n`;
        msg += `• Longitude : \`${longitude}\`\n`;
        msg += `• Location : \`${displayName}\`\n`;
        msg += "━━━━━━━━━━━━━━━━━━━━━━\n\n";

        msg += "🔐 *Notice:* Data based on Indonesian records only.";

        await ctx.api.editMessageText(ctx.chat.id, waitMsg.message_id, msg, {
          parse_mode: "Markdown",
        });

        if (!db.getUser(chatId).license) {
          await db.minusLimit(chatId, 30);
        }
        await db.addHistory(chatId, {
          command: "CP Telkomsel",
          input: text.slice(0, 8) + "****",
          cost: 30,
          status: "success",
        });
      } catch (err) {
        console.error(err);

        await db.addHistory(chatId, {
          command: "CP Telkomsel",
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
