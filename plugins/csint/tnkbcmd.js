const { TNKB } = require("../../utils/tnkb");

const userTNKBv2 = new Map();
const processWithTimeout = (handler) => setTimeout(handler, 0);

module.exports = (bot) => {
  bot.callbackQuery("TNKBv2_CMD", async (ctx) => {
    const chatId = ctx.from.id;
    const db = bot.db;
    const user = await db.getUser(chatId);

    if (!bot.settings.get("features")?.tnkb_multi) {
      return ctx.answerCallbackQuery({
        text: "🔴 TNKB (Multi) feature is currently under maintenance",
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
    userTNKBv2.set(chatId, { status: true });

    let msg = "";
    msg += "📚 *w00w00 Security Platform*\n";
    msg += "*TNKB v2 Multi Lookup*\n\n";

    msg += "🔍 *Enter Query*\n";
    msg += "You may input:\n";
    msg += "• Plate number (e.g. B-1-MA)\n";
    msg += "• Chassis number\n";
    msg += "• Engine number\n";
    msg += "• Owner name\n\n";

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
      if (userTNKBv2.get(chatId)?.status && text.startsWith("/")) {
        userTNKBv2.delete(chatId);
        return next();
      }

      if (!userTNKBv2.get(chatId)?.status) return next();

      userTNKBv2.delete(chatId);

      const startTime = Date.now();

      const waitMsg = await ctx.reply(
        "⏳ *Processing Lookup*\n\nSearching TNKB records...\nThis usually takes 3–7 seconds.",
        { parse_mode: "Markdown" },
      );

      try {
        const duration = Math.round((Date.now() - startTime) / 1000);

        const result = await TNKB(text);

        if (!result) {
          return ctx.api.editMessageText(
            ctx.chat.id,
            waitMsg.message_id,
            "⚠️ *Lookup Failed*\n\nNo matching vehicle record found.",
            { parse_mode: "Markdown" },
          );
        }

        const data = result[0];

        const now = new Date();
        const date = `${now.getFullYear()}-${String(
          now.getMonth() + 1,
        ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

        let msg = "";
        msg += "📚 *w00w00 Security Platform*\n";
        msg += "📄 *TNKB v2 Lookup Result*\n\n";

        msg += "🔑 *Lookup Summary*\n";
        msg += `• Query : \`${text}\`\n`;
        msg += `• Duration : \`${duration} sec\`\n`;
        if (!db.getUser(chatId).license) {
          msg += `• Cost : \`15 Limit\`\n`;
        }
        msg += `• Date : \`${date}\`\n\n`;

        msg += "━━━━━━━━━━━━━━━━━━━━━━\n";
        msg += "🚗 *Vehicle Information*\n";
        msg += `• Plate : \`${data.wilayah || "-"}-${data.nopol || "-"}-${data.seri || "-"}\`\n`;
        msg += `• Brand : \`${data.Merk || "-"}\`\n`;
        msg += `• Type : \`${data.Type || "-"}\`\n`;
        msg += `• Year : \`${data.TahunPembuatan || "-"}\`\n`;
        msg += `• Engine CC : \`${data.IsiCylinder || "-"}\`\n`;
        msg += `• Color : \`${data.Warna || "-"}\`\n\n`;

        msg += "👤 *Owner & Registration*\n";
        msg += `• Owner : \`${data.NamaPemilik || "-"}\`\n`;
        msg += `• Address : \`${data.alamat || "-"}\`\n`;
        msg += `• Reg Date : \`${data.TanggalDaftar || "-"}\`\n\n`;

        msg += "ℹ️ *Technical Data*\n";
        msg += `• Chassis : \`${data.NoRangka || "-"}\`\n`;
        msg += `• Engine No : \`${data.NoMesin || "-"}\`\n`;
        msg += `• BPKB : \`${data.NoBPKB || "-"}\`\n`;
        msg += `• APM : \`${data.APM || "-"}\`\n`;
        msg += "━━━━━━━━━━━━━━━━━━━━━━\n\n";

        msg += "🔐 *Notice:* Data based on Indonesian records only.";

        await ctx.api.editMessageText(ctx.chat.id, waitMsg.message_id, msg, {
          parse_mode: "Markdown",
        });

        if (!db.getUser(chatId).license) {
          await db.minusLimit(chatId, 15);
        }
        await db.addHistory(chatId, {
          command: "TNKB v2",
          input: text.slice(0, 8) + "****",
          cost: 15,
          status: "success",
        });
      } catch (err) {
        await db.addHistory(chatId, {
          command: "TNKB v2",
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
