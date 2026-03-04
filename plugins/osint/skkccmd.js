const { cekSkk } = require("../../utils/cekSkk");

let userCEKSKK = {};
const processWithTimeout = (handler) => setTimeout(handler, 0);

module.exports = (bot) => {
  bot.callbackQuery("CEKSKK_CMD", async (ctx) => {
    const chatId = ctx.from.id;
    const db = bot.db;
    const user = await db.getUser(chatId);

    if (!bot.settings.get("features")?.cekskk) {
      return ctx.answerCallbackQuery({
        text: "🔴 SKK feature is currently under maintenance",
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

    if (!userCEKSKK[chatId]) userCEKSKK[chatId] = {};
    userCEKSKK[chatId].status = true;

    let msg = "";
    msg += "📚 *w00w00 Security Platform*\n";
    msg += "*SKK Professional Lookup Service*\n\n";

    msg += "🔍 *Enter Full Name*\n";
    msg += "Please send the full name to check SKK certification data.\n\n";

    msg += "📌 *Example Input:*\n";
    msg += "`J. Afandi Saputra`\n\n";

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
      if (userCEKSKK[chatId]?.status && text.startsWith("/")) {
        delete userCEKSKK[chatId];
        return next();
      }

      if (!userCEKSKK[chatId]?.status) return next();

      if (text.length < 3) {
        return ctx.reply(
          "❌ *Invalid Name Format*\n\n" +
            "Please enter a valid full name.\n\n" +
            "Example:\n`J. Afandi Saputra`",
          { parse_mode: "Markdown" },
        );
      }

      delete userCEKSKK[chatId];

      const startTime = Date.now();

      const waitMsg = await ctx.reply(
        "⏳ *Processing SKK Lookup*\n\n" +
          "Searching professional certification records...\n" +
          "This usually takes 3–7 seconds.",
        { parse_mode: "Markdown" },
      );

      try {
        const data = await cekSkk(text);
        const duration = Math.round((Date.now() - startTime) / 1000);

        if (!data || !data.name) {
          return ctx.api.editMessageText(
            ctx.chat.id,
            waitMsg.message_id,
            "⚠️ *Lookup Failed*\n\nNo SKK record found for this name.",
            { parse_mode: "Markdown" },
          );
        }

        const now = new Date();
        const date = `${now.getFullYear()}-${String(
          now.getMonth() + 1,
        ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

        let msg = "";
        msg += "📚 *w00w00 Security Platform*\n";
        msg += "📄 *SKK Lookup Result*\n\n";

        msg += "🔑 *Lookup Summary*\n";
        msg += `• Query : \`${text}\`\n`;
        msg += `• Duration : \`${duration} sec\`\n`;
        if (!db.getUser(chatId).license) {
          msg += `• Cost : \`5 Limit\`\n`;
        }
        msg += `• Date : \`${date}\`\n\n`;

        msg += "━━━━━━━━━━━━━━━━━━━━━━\n";
        msg += "👤 *Profile Information*\n";
        msg += `• Name : \`${data.name || "-"}\`\n`;
        msg += `• NIK : \`${data.nik || "-"}\`\n`;
        msg += "━━━━━━━━━━━━━━━━━━━━━━\n\n";

        if (data.certificates && data.certificates.length > 0) {
          msg += "📜 *Certificates:*\n";

          data.certificates
            .filter((cert) => cert.title && cert.title.trim() !== "")
            .forEach((cert, index) => {
              msg += `\n*${index + 1}. ${cert.title}*\n`;
              if (cert.description) {
                msg += `• Status : \`${cert.description}\`\n`;
              }
              if (cert.details && cert.details.length > 0) {
                cert.details.forEach((d) => {
                  msg += `• ${d}\n`;
                });
              }
            });
        } else {
          msg += "📜 No certificate data found.\n";
        }

        msg += "\n━━━━━━━━━━━━━━━━━━━━━━\n";
        msg +=
          "🔐 *Notice:* Data based on Indonesian construction certification records.";

        await ctx.api.editMessageText(ctx.chat.id, waitMsg.message_id, msg, {
          parse_mode: "Markdown",
        });

        if (!db.getUser(chatId).license) {
          await db.minusLimit(chatId, 5);
        }

        await db.addHistory(chatId, {
          command: "CEKSKK",
          input: text.slice(0, 10) + "...",
          cost: 5,
          status: "success",
        });
      } catch (err) {
        await db.addHistory(chatId, {
          command: "CEKSKK",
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
