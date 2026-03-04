const { TNKB } = require("../../utils/nopol");

const userTNKB = new Map();
const processWithTimeout = (handler) => setTimeout(handler, 0);

module.exports = (bot) => {
  bot.callbackQuery("TNKB_CMD", async (ctx) => {
    const chatId = ctx.from.id;
    const db = bot.db;
    const user = await db.getUser(chatId);

    if (!bot.settings.get("features")?.tnkb_single) {
      return ctx.answerCallbackQuery({
        text: "🔴 TNKB (Single) feature is currently under maintenance",
        show_alert: true,
      });
    }
    if (!user.license) {
      if (!user || user.limit < 1) {
        return ctx.answerCallbackQuery({
          text: "🔴 Insufficient limit to use this feature",
          show_alert: true,
        });
      }
    }
    await ctx.answerCallbackQuery();
    userTNKB.set(chatId, { status: true });

    let msg = "";
    msg += "📚 *w00w00 Security Platform*\n";
    msg += "*TNKB / Plate Lookup Service*\n\n";

    msg += "🔍 *Enter Vehicle Plate*\n";
    msg += "Please send the vehicle plate number you want to check.\n\n";

    msg += "📌 *Format Supported:*\n";
    msg += "• B1234XYZ\n";
    msg += "• D45ABC\n\n";

    msg += "⚠️ *Usage Notice:*\n";
    msg += "• 1 limit will be deducted per lookup.\n";
    msg += "• Results are for authorized use only.\n";
    msg += "• Public sharing is prohibited.\n";

    await ctx.editMessageText(msg, { parse_mode: "Markdown" });
  });

  bot.on("message:text", async (ctx, next) => {
    const chatId = ctx.from.id;
    const text = ctx.message.text.trim();
    const db = bot.db;

    processWithTimeout(async () => {
      if (userTNKB.get(chatId)?.status && text.startsWith("/")) {
        userTNKB.delete(chatId);
        return next();
      }

      if (!userTNKB.get(chatId)?.status) return next();

      const PLATE_REGEX = /^[A-Z]{1,2}\d{1,4}[A-Z]{0,3}$/i;
      if (!PLATE_REGEX.test(text)) {
        return ctx.reply(
          "❌ *Invalid Plate Format*\n\n" +
            "Please enter a valid Indonesian plate number.\n\n" +
            "Example:\n`B1234XYZ`",
          { parse_mode: "Markdown" },
        );
      }

      userTNKB.delete(chatId);

      const startTime = Date.now();

      const waitMsg = await ctx.reply(
        "⏳ *Processing Lookup*\n\n" +
          "Validating plate with official records...\n" +
          "This usually takes 3–7 seconds.",
        { parse_mode: "Markdown" },
      );

      try {
        const data = await TNKB(text);
        const duration = Math.round((Date.now() - startTime) / 1000);

        if (!data) {
          return ctx.api.editMessageText(
            ctx.chat.id,
            waitMsg.message_id,
            "⚠️ *Lookup Failed*\n\nNo official data found for this plate.",
            { parse_mode: "Markdown" },
          );
        }

        const now = new Date();
        const date = `${now.getFullYear()}-${String(
          now.getMonth() + 1,
        ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

        const plateNumber = `${data.SeriWilayah}-${data.Nopol}-${data.Seri}`;

        let msg = "";
        msg += "📚 *w00w00 Security Platform*\n";
        msg += "📄 *TNKB Lookup Result*\n\n";

        msg += "🔑 *Lookup Summary*\n";
        msg += `• Target : \`${text}\`\n`;
        msg += `• Duration : \`${duration} sec\`\n`;
        if (!db.getUser(chatId).license) {
          msg += `• Cost : \`1 Limit\`\n`;
        }
        msg += `• Date : \`${date}\`\n\n`;

        msg += "━━━━━━━━━━━━━━━━━━━━━━\n";
        msg += "🚗 *Vehicle Information*\n";
        msg += `• License Plate : \`${plateNumber}\`\n`;
        msg += `• Brand : \`${data.Merk || "-"}\`\n`;
        msg += `• Type : \`${data.Type || "-"}\`\n`;
        msg += `• Year : \`${data.TahunPembuatan || "-"}\`\n`;
        msg += `• Engine CC : \`${data.IsiCylinder || "-"}\`\n`;
        msg += `• Color : \`${data.Warna || "-"}\`\n\n`;

        msg += "👤 *Owner Information*\n";
        msg += `• Owner : \`${data.NamaPemilik}\`\n`;
        msg += `• NIK : \`${data.NoKTP}\`\n`;
        msg += `• Job : \`${data.Pekerjaan || "-"}\`\n`;
        msg += `• Address : \`${data.Alamat}\`\n\n`;

        msg += "ℹ️ *Additional Information*\n";
        msg += `• Chassis : \`${data.NoRangka}\`\n`;
        msg += `• Engine No : \`${data.NoMesin}\`\n`;
        msg += `• BPKB : \`${data.NoBPKB}\`\n`;
        msg += `• STNK : \`${data.NoSTNK}\`\n`;
        msg += `• Reg Date : \`${data.TanggalDaftar || "-"}\`\n`;
        msg += "━━━━━━━━━━━━━━━━━━━━━━\n\n";

        msg += "🔐 *Notice:* Data based on Indonesian records only.";

        await ctx.api.editMessageText(ctx.chat.id, waitMsg.message_id, msg, {
          parse_mode: "Markdown",
        });

        if (!db.getUser(chatId).license) {
          await db.minusLimit(chatId, 1);
        }
        await db.addHistory(chatId, {
          command: "NOPOL",
          input: text.slice(0, 8) + "****",
          cost: 1,
          status: "success",
        });
      } catch (err) {
        await db.addHistory(chatId, {
          command: "NOPOL",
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
