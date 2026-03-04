module.exports = async function purgeChat(ctx, except = []) {
  for (const id of ctx.session.msgIds) {
    if (except.includes(id)) continue;

    await ctx.api.deleteMessage(ctx.chat.id, id).catch(() => {});
  }

  ctx.session.msgIds = ctx.session.msgIds.filter((id) => except.includes(id));
};
