function featureStatus(bot, key) {
  const features = bot.settings.get("features") || {};
  return features[key] === false ? "Offline" : "Online";
}

module.exports = featureStatus;
