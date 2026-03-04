const { InlineKeyboard, Keyboard } = require("grammy");

const mainMenuKeyboard = (isClone = false) => {
  const keyboard = new InlineKeyboard()
    .text("📚 Commands", "menu_command")
    .row()
    .url("📢 Groups", "https://t.me/ocsintcomss")
    .url("🔑 License", "https://t.me/FireFart001");

  return keyboard;
};

module.exports = {
  mainMenuKeyboard,
};
