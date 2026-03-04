const { InlineKeyboard } = require("grammy");
const { mainMenuKeyboard } = require("../utils/keyboard");
const i18n = require("../utils/i18n");
const featureStatus = require("../utils/featureStatus");

module.exports = (bot) => {
  bot.callbackQuery("menu_command", async (ctx) => {
    const chatId = ctx.from.id;
    const user = await bot.db.getUser(ctx.from.id);
    await ctx.answerCallbackQuery();

    const caption =
      "🔍 Select Intelligence Features\n" +
      "• Some data is retrieved in real-time, while others rely on periodically updated sources.\n" +
      "• Accuracy and freshness depend on the provider and availability.";

    await ctx.editMessageText(caption, {
      parse_mode: "Markdown",
      reply_markup: new InlineKeyboard()
        .text(
          `🔁 No to NIK (OSINT) (${featureStatus(bot, "notonik")})${user.license ? "" : " (7 Limit)"}`,
          "NOTONIK_CMD",
        )
        .row()
        .text(
          `📱 IMEI Check (OSINT) (${featureStatus(bot, "imei")})${user.license ? "" : " (5 Limit)"}`,
          "CEKIMEI_CMD",
        )
        .row()
        .text(
          `🆔 NIKKPU (OSINT) (${featureStatus(bot, "nikkpu")})${user.license ? "" : " (3 Limit)"}`,
          "NIKKPU_CMD",
        )
        .row()
        .text(
          `🗳️ KPU (OSINT) (${featureStatus(bot, "kpu")})${user.license ? "" : " (3 Limit)"}`,
          "KPU_CMD",
        )
        .row()
        .text(
          `👨‍👩‍👧‍👦 NKKKPU (OSINT) (${featureStatus(bot, "nkkkpu")})${user.license ? "" : " (3 Limit)"}`,
          "NKKKPU_CMD",
        )
        .row()
        .text(
          `🚗 TNKB (Single) (OSINT) (${featureStatus(bot, "tnkb_single")})${user.license ? "" : " (1 Limit)"}`,
          "TNKB_CMD",
        )
        .row()
        .text(
          `💳 Ewallet (OSINT) (${featureStatus(bot, "ewallet")})${user.license ? "" : " (1 Limit)"}`,
          "EWALLET_CMD",
        )
        .row()
        .text(
          `💰 Finance (OSINT) (${featureStatus(bot, "finance")})${user.license ? "" : " (1 Limit)"}`,
          "FINANCE_CMD",
        )
        .row()
        .text(
          `🧾 Cek SKK (OSINT) (${featureStatus(bot, "cekskk")})${user.license ? "" : " (5 Limit)"}`,
          "CEKSKK_CMD",
        )
        .row()
        .text(
          `💳 Cek PaySignal (OSINT) (${featureStatus(bot, "cekpaysignal")})${user.license ? "" : " (5 Limit)"}`,
          "CEKPAYSIGNAL_CMD",
        )
        .row()
        .text(
          `🪪 Dukcapil 2023 (OSINT) (${featureStatus(bot, "dukcapil")})${user.license ? "" : " (5 Limit)"}`,
          "DUKCAPIL_CMD",
        )
        .row()
        .text(
          `🆔 NIK (CSINT) (${featureStatus(bot, "nik")})${user.license ? "" : " (15 Limit)"}`,
          "NIK_CMD",
        )
        .row()
        .text(
          `🧑‍🏫 Data Guru (CSINT) (${featureStatus(bot, "guru")})${user.license ? "" : " (10 Limit)"}`,
          "GURU_CMD",
        )
        .row()
        .text(
          `🧑‍🎓 Mahasiswa (CSINT) (${featureStatus(bot, "mahasiswa")})${user.license ? "" : " (5 Limit)"}`,
          "MHSW_CMD",
        )
        .row()
        .text(
          `💉 Data Vaksin (CSINT) (${featureStatus(bot, "vaksin")})${user.license ? "" : " (10 Limit)"}`,
          "VAKSIN_CMD",
        )
        .row()
        .text(
          `🚗 TNKB (Multi) (CSINT) (${featureStatus(bot, "tnkb_multi")})${user.license ? "" : " (15 Limit)"}`,
          "TNKBv2_CMD",
        )
        .row()
        .text(
          `📱 CP Telkomsel (CSINT) (${featureStatus(bot, "hlr")})${user.license ? "" : " (30 Limit)"}`,
          "CPTELKOM_CMD",
        )
        .row()
        .text(
          `🔁 NIK To Phone (CSINT) (${featureStatus(bot, "niktophone")})${user.license ? "" : " (25 Limit)"}`,
          "NIKTOPHONE_CMD",
        )
        .row()
        .text(
          `📡 Kominfo (CSINT) (${featureStatus(bot, "kominfo")})${user.license ? "" : " (10 Limit)"}`,
          "KOMINFO_CMD",
        )
        .row()
        .text("⬅️ Back To Menu", "BACK_CMD"),
    });
  });

  bot.callbackQuery("BACK_CMD", async (ctx) => {
    await ctx.answerCallbackQuery();

    const user = await bot.db.getUser(ctx.from.id);
    const t = i18n(user.lang || "en");

    return ctx.editMessageText(t.welcome(ctx.from.first_name), {
      parse_mode: "Markdown",
      reply_markup: mainMenuKeyboard(!!bot.cloneId),
    });
  });
};
