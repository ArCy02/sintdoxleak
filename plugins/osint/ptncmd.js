const { Kominfo } = require("../../utils/kominfo");
const { NIK } = require("../../utils/nik");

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

let userNO = {};
const processWithTimeout = (handler) => setTimeout(handler, 0);

module.exports = (bot) => {
  bot.callbackQuery("NOTONIK_CMD", async (ctx) => {
    const chatId = ctx.from.id;
    const db = bot.db;
    const user = await db.getUser(chatId);

    if (!bot.settings.get("features")?.notonik) {
      return ctx.answerCallbackQuery({
        text: "🔴 No To NIK feature is currently under maintenance",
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
    userNO[chatId] = { status: true };

    let msg = "";
    msg += "📚 *w00w00 Security Platform*\n";
    msg += "*No → NIK Lookup Service*\n\n";

    msg += "🔍 *Enter Target Number*\n";
    msg += "Please send the phone number you want to check.\n\n";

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
      if (!userNO[chatId]?.status) return next();
      if (text.startsWith("/")) {
        delete userNO[chatId];
        return next();
      }

      const PHONE_REGEX = /^(?:08|62)\d{9,13}$/;
      if (!PHONE_REGEX.test(text)) {
        return ctx.reply(
          "❌ *Invalid Input*\n\n" +
            "Please enter a valid Indonesian phone number.\n\n" +
            "Examples:\n" +
            "`081234567890`\n" +
            "`6281234567890`",
          { parse_mode: "Markdown" },
        );
      }

      delete userNO[chatId];

      const phone = normalizePhoneNumber(text);
      const startTime = Date.now();

      const waitMsg = await ctx.reply(
        "⏳ *Processing Lookup*\n\n" +
          "Validating plate with official records...\n" +
          "This usually takes 3–7 seconds.",
        { parse_mode: "Markdown" },
      );

      try {
        const kominfo = await Kominfo(phone);

        if (!kominfo?.status || !kominfo.data?.length) {
          return ctx.api.editMessageText(
            ctx.chat.id,
            waitMsg.message_id,
            "⚠️ *Lookup Failed*\n\n" +
              "No official Kominfo records were found for this number.",
            { parse_mode: "Markdown" },
          );
        }

        const provider = kominfo.data[0]?.Provider || "-";
        const nikList = [
          ...new Set(kominfo.data.map((x) => x.Passport).filter(Boolean)),
        ];

        let resultMsg = "";
        resultMsg += "📚 *w00w00 Security Platform*\n";
        resultMsg += "📄 *No → NIK Lookup Result*\n\n";

        resultMsg += "🔑 *Lookup Information*\n";
        resultMsg += `• Key : \`${phone}\`\n`;
        resultMsg += `• Provider : \`${provider}\`\n`;
        resultMsg += `• Duration : \`${Math.round(
          (Date.now() - startTime) / 1000,
        )} seconds\`\n`;
        if (!db.getUser(chatId).license) {
          resultMsg += `• Cost : \`10 Limit\`\n`;
        }
        resultMsg += `• Date : \`${new Date().toISOString().slice(0, 10)}\`\n\n`;

        if (!nikList.length) {
          resultMsg += "⚠️ *No linked NIK found in records.*\n";
        } else {
          for (let i = 0; i < nikList.length; i++) {
            const nik = nikList[i];
            const data = await NIK(nik);
            if (!data?.nik) continue;

            resultMsg += "━━━━━━━━━━━━━━━━━━━━━━\n";
            resultMsg += `🧾 *Result #${i + 1}*\n`;
            resultMsg += `• Name : \`${data.nama_lengkap || "-"}\`\n`;
            resultMsg += `• Phone : \`${phone} (${provider})\`\n`;
            resultMsg += `• NIK : \`${data.nik}\`\n`;
            resultMsg += `• Gender : \`${data.jenis_kelamin || "-"}\`\n`;
            resultMsg += `• Birth : \`${data.tanggal_lahir || "-"}\`\n`;
            resultMsg += `• Address : \`${data.alamat || "-"}\`\n`;
            resultMsg += `• Village : \`${data.kelurahan || "-"}\`\n`;
            resultMsg += `• District : \`${data.kecamatan || "-"}\`\n`;
            resultMsg += `• City : \`${data.kabupaten || "-"}\`\n`;
            resultMsg += `• Province : \`${data.provinsi || "-"}\`\n`;
          }

          resultMsg += "━━━━━━━━━━━━━━━━━━━━━━\n";
        }

        resultMsg +=
          "\n🔐 *Notice:* Data sourced from Indonesian records only.";

        await ctx.api.editMessageText(
          ctx.chat.id,
          waitMsg.message_id,
          resultMsg,
          { parse_mode: "Markdown" },
        );

        if (!db.getUser(chatId).license) {
          await db.minusLimit(chatId, 10);
        }
        await db.addHistory(chatId, {
          command: "No To NIK",
          input: text.slice(0, 8) + "****",
          cost: 10,
          status: "success",
        });
      } catch (err) {
        await db.addHistory(chatId, {
          command: "No To NIK",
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
