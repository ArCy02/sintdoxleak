const { Bot, session } = require("grammy");
const maintenance = require("../middlewares/maintenance");
const sendWelcome = require("../handlers/sendWelcome");
const settings = require("./settings");

const color = {
  reset: "\x1b[0m",
  gray: "\x1b[90m",
  green: "\x1b[32m",
  cyan: "\x1b[36m",
  yellow: "\x1b[33m",
};

function formatTime(date = new Date()) {
  const d = String(date.getDate()).padStart(2, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const y = date.getFullYear();
  const h = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");
  const s = String(date.getSeconds()).padStart(2, "0");
  return `${d}/${m}/${y} ${h}:${min}:${s}`;
}

module.exports = function createBot(token) {
  const bot = new Bot(token);
  bot.settings = settings;
  maintenance(bot);

  bot.use(
    session({
      initial: () => ({
        verified: false,
        license: false,
        lang: "en",
        msgIds: [],
      }),
    }),
  );

  bot.use(async (ctx, next) => {
    const time = `${color.gray}${formatTime()}${color.reset}`;

    const userId = ctx.from?.id || "unknown";
    const username = ctx.from?.username
      ? `@${ctx.from.username}`
      : ctx.from?.first_name || "unknown";

    let content = "-";
    let contentColor = color.green;

    if (ctx.message?.text) {
      content = ctx.message.text.slice(0, 60);
    } else if (ctx.callbackQuery) {
      content = ctx.callbackQuery.data;
      contentColor = color.cyan;
    }

    console.log(
      `[${time}] ${color.yellow}${username}${color.reset} (${userId}) : ${contentColor}${content}${color.reset}`,
    );

    await next();
  });

  bot.use(async (ctx, next) => {
    if (ctx.message?.message_id) {
      ctx.session.msgIds.push(ctx.message.message_id);
      if (ctx.session.msgIds.length > 50) {
        ctx.session.msgIds.shift();
      }
    }
    await next();
  });

  bot.use(async (ctx, next) => {
    if (!ctx.message?.new_chat_members) return next();
    if (ctx.chat?.username !== "ocsintcomss") return next();

    const db = bot.db;

    for (const member of ctx.message.new_chat_members) {
      if (member.is_bot) continue;

      const user = await db.getUser(member.id);
      if (!user?.pending_join) continue;

      await db.updateUser(member.id, {
        verified: true,
        pending_join: false,
      });

      if (user.join_msg_id) {
        try {
          await ctx.api.deleteMessage(member.id, user.join_msg_id);
        } catch {}
      }

      try {
        const fakeCtx = {
          from: { id: member.id, first_name: user.first_name },
          chat: { id: member.id },
          reply: (text, opts) => ctx.api.sendMessage(member.id, text, opts),
        };

        await sendWelcome(fakeCtx, bot);
      } catch {}
    }

    return next();
  });

  bot.use(async (ctx, next) => {
    const text = ctx.message?.text || "";

    const allowedInGroup =
      text.startsWith("/profile") || text.startsWith("/givelicense");

    if (ctx.chat?.type !== "private" && !allowedInGroup) {
      return;
    }

    await next();
  });

  bot.use(async (ctx, next) => {
    if (!ctx.from?.id) return next();

    const db = bot.db;
    const user = await db.getUser(ctx.from.id);

    if (user?.license && user?.license_expired) {
      const now = new Date();
      const expiredAt = new Date(user.license_expired);

      if (now >= expiredAt) {
        await db.updateUser(ctx.from.id, {
          license: false,
          license_expired: null,
        });

        try {
          await ctx.reply(
            "⚠️ Your license has expired. Please renew to continue using premium features.",
          );
        } catch {}
      }
    }

    await next();
  });

  return bot;
};
