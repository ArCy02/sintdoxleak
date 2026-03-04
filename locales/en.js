function welcome(name) {
  let capt = `👋 Hello *${name}*.\n\n`;

  capt += "Welcome to *w00w00 Security Platform*\n";
  capt += "Open-Source Intelligence & Reconnaissance Utility System\n\n";

  capt += "🔍 This platform provides structured OSINT, reconnaissance,\n";
  capt += "and security analysis tools for information gathering\n";
  capt += "and validation purposes.\n\n";

  capt += "🌍 Geographic Scope:\n";
  capt += "• Supported data sources are limited to *Indonesia only*.\n";
  capt += "• All lookups and validations are based on Indonesian data.\n\n";

  capt += "⚠️ System Notice:\n";
  capt += "• For authorized and lawful use only.\n";
  capt += "• No access to private or restricted systems.\n";
  capt += "• No warranty. Use at your own risk.\n\n";

  capt += "Please select a command from the menu below.";

  return capt;
}

module.exports = {
  welcome,
};
