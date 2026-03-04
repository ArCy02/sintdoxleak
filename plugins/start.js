const { mainMenuKeyboard } = require("../utils/keyboard");
const i18n = require("../utils/i18n");
const purgeChat = require("../utils/purge");
const isMember = require("../utils/checkMember");
const sendWelcome = require("../handlers/sendWelcome");

module.exports = (bot) => {
  bot.command("start", async (ctx) => {
    const CHANNEL_ID = "@ocsintcomss";
    const db = bot.db;

    const joined = await isMember(ctx, CHANNEL_ID);
    let user = await db.getUser(ctx.from.id);

    if (!joined) {
      const msg = await ctx.reply(
        `👋 Hello ${ctx.from.first_name}.

You are not yet a member of our community.

To use this bot, please join the official group first.
The system will automatically detect your membership after you join.`,
        {
          parse_mode: "Markdown",
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: "➡️ Join Official Group",
                  url: "https://t.me/ocsintcomss",
                },
              ],
            ],
          },
        },
      );

      if (!user) {
        await db.setUser(ctx.from.id, {
          user_id: ctx.from.id,
          first_name: ctx.from.first_name,
          verified: false,
          license: false,
          license_expired: null,
          pending_join: true,
          join_msg_id: msg.message_id,
          limit: 30,
          lang: "en",
        });
      } else {
        await db.updateUser(ctx.from.id, {
          pending_join: true,
          join_msg_id: msg.message_id,
        });
      }

      return;
    }

    if (!user) {
      await db.setUser(ctx.from.id, {
        user_id: ctx.from.id,
        first_name: ctx.from.first_name,
        verified: true,
        license: true,
        license_expired: null,
        limit: 30,
        lang: "en",
      });
    } else if (!user.verified) {
      await db.updateUser(ctx.from.id, {
        verified: true,
        pending_join: false,
      });
    }

    return sendWelcome(ctx, bot);
  });
};
