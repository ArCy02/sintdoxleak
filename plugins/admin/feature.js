const fs = require("fs");
const path = require("path");

const settingsPath = path.join(__dirname, "../../data/settings.json");

module.exports = (bot) => {
  bot.command("feature", async (ctx) => {
    const adminId = ctx.from.id;
    const db = bot.db;

    const admin = await db.getUser(adminId);
    if (!admin?.admin) {
      return ctx.reply("You are not an admin.");
    }

    const text = ctx.message.text.trim();
    const args = text.split(" ");
    const featureArg = args[1];
    const statusArg = args[2];

    if (!featureArg || !featureArg.startsWith("--") || !statusArg) {
      return ctx.reply(
        "Invalid format!\nUse:\n" +
          "/feature --<feature> --true\n" +
          "or\n" +
          "/feature --<feature> --false",
      );
    }

    const featureName = featureArg.replace("--", "");
    const newStatus =
      statusArg === "--true" ? true : statusArg === "--false" ? false : null;

    if (newStatus === null) {
      return ctx.reply("Invalid status!\nUse --true or --false only.");
    }

    let settings;
    try {
      settings = JSON.parse(fs.readFileSync(settingsPath, "utf8"));
    } catch (err) {
      return ctx.reply("Error reading settings.json.");
    }

    if (!settings.features || !settings.features.hasOwnProperty(featureName)) {
      return ctx.reply(`Feature *${featureName}* not found in settings.json.`, {
        parse_mode: "Markdown",
      });
    }

    settings.features[featureName] = newStatus;

    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));

    ctx.reply(
      `✅ Feature *${featureName}* is now **${
        newStatus ? "ENABLED" : "DISABLED"
      }**.`,
      { parse_mode: "Markdown" },
    );
  });
};
