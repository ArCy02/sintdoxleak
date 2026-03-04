const { InlineKeyboard, Composer } = require("grammy");

const userInput = {};
const lastPress = {};
const DEBOUNCE_MS = 120;

const keypadMarkup = new InlineKeyboard()
  .text("1", "keypad:num:1")
  .text("2", "keypad:num:2")
  .text("3", "keypad:num:3")
  .row()
  .text("4", "keypad:num:4")
  .text("5", "keypad:num:5")
  .text("6", "keypad:num:6")
  .row()
  .text("7", "keypad:num:7")
  .text("8", "keypad:num:8")
  .text("9", "keypad:num:9")
  .row()
  .text("DEL", "keypad:del")
  .text("0", "keypad:num:0")
  .text("ENTER", "keypad:enter");

function buildDisplay(text) {
  return [
    "🧮 *Test Input Tombol*\n",
    "━━━━━━━━━━━━━━━━━━━━━━",
    `\`${text || "-"}\``,
    "━━━━━━━━━━━━━━━━━━━━━━",
  ].join("\n");
}

module.exports = (bot) => {
  const keypadComposer = new Composer();

  bot.command("a", async (ctx) => {
    const userId = ctx.from.id;
    userInput[userId] = "";

    await ctx.reply(buildDisplay("-"), {
      parse_mode: "Markdown",
      reply_markup: keypadMarkup,
    });
  });

  keypadComposer.on("callback_query:data", async (ctx, next) => {
    const data = ctx.callbackQuery.data;
    if (!data.startsWith("keypad:")) return next();

    const userId = ctx.from.id;
    const now = Date.now();

    if (lastPress[userId] && now - lastPress[userId] < DEBOUNCE_MS) {
      await ctx.answerCallbackQuery();
      return;
    }
    lastPress[userId] = now;

    if (!(userId in userInput)) {
      await ctx.answerCallbackQuery();
      return;
    }

    if (data.startsWith("keypad:num:")) {
      if (userInput[userId].length < 20) {
        userInput[userId] += data.split(":")[2];
      }
    }

    if (data === "keypad:del") {
      userInput[userId] = userInput[userId].slice(0, -1);
    }

    if (data === "keypad:enter") {
      const finalText = userInput[userId] || "-";
      delete userInput[userId];

      await ctx.editMessageText(
        [
          "✅ *Input Diterima*\n",
          "━━━━━━━━━━━━━━━━━━━━━━",
          `\`${finalText}\``,
          "━━━━━━━━━━━━━━━━━━━━━━",
        ].join("\n"),
        { parse_mode: "Markdown" },
      );

      await ctx.answerCallbackQuery("Tersimpan");
      return;
    }

    await ctx.editMessageText(buildDisplay(userInput[userId]), {
      parse_mode: "Markdown",
      reply_markup: keypadMarkup,
    });

    await ctx.answerCallbackQuery();
  });

  bot.use(keypadComposer);
};
