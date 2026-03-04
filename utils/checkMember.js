module.exports = async function isMember(ctx, channelId) {
  try {
    const member = await ctx.api.getChatMember(channelId, ctx.from.id);
    return ["member", "administrator", "creator"].includes(member.status);
  } catch {
    return false;
  }
};
