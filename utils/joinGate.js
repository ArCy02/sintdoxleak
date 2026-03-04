const joinGateKeyboard = (channel) => ({
  reply_markup: {
    inline_keyboard: [
      [
        {
          text: "📢 Channels",
          url: `https://t.me/${channel.replace("@", "")}`,
        },
      ],
      [
        {
          text: "🔎 Check Membership",
          callback_data: "CHECK_JOIN",
        },
      ],
    ],
  },
});

module.exports = { joinGateKeyboard };
