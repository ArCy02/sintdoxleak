const fs = require("fs");
const path = require("path");

const FILE = path.join(__dirname, "../data/clones.json");

function loadClones() {
  if (!fs.existsSync(FILE)) return [];
  return JSON.parse(fs.readFileSync(FILE, "utf8"));
}

function saveClones(data) {
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
}

function getClone(userId) {
  return loadClones().find((c) => c.userId === userId);
}

function addClone(data) {
  const clones = loadClones().filter((c) => c.userId !== data.userId);
  clones.push(data);
  saveClones(clones);
}

function removeClone(userId) {
  const clones = loadClones().filter((c) => c.userId !== userId);
  saveClones(clones);
}

module.exports = {
  loadClones,
  getClone,
  addClone,
  removeClone,
};
