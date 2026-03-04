const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "../data/settings.json");

let cache = {};

function load() {
  if (fs.existsSync(file)) {
    cache = JSON.parse(fs.readFileSync(file, "utf8"));
  }
}

function save() {
  fs.writeFileSync(file, JSON.stringify(cache, null, 2));
}

load();

module.exports = {
  get(key) {
    return cache[key];
  },
  set(key, value) {
    cache[key] = value;
    save();
  },
  all() {
    return cache;
  },
};
