const low = require("lowdb");
const FileSync = require("lowdb/adapters/FileSync");
const path = require("path");

const file = path.join(__dirname, "../data/db.json");
const adapter = new FileSync(file);
const db = low(adapter);

db.defaults({
  users: {},
  history: {},
}).write();

function getUser(userId) {
  return db.get("users").get(String(userId)).value() || null;
}

function setUser(userId, data) {
  return db
    .get("users")
    .set(String(userId), {
      ...(getUser(userId) || {}),
      ...data,
    })
    .write();
}

function getAllUsers() {
  return db.get("users").value() || {};
}

function addLimit(userId, amount = 1) {
  const user = getUser(userId) || {};
  const currentLimit = user.limit || 0;
  const newLimit = currentLimit + amount;

  return setUser(userId, { limit: newLimit });
}

function minusLimit(userId, amount = 1) {
  const user = getUser(userId) || {};
  const currentLimit = user.limit || 0;
  const newLimit = Math.max(currentLimit - amount, 0);

  return setUser(userId, { limit: newLimit });
}

function giveLicense(userId, days) {
  const now = Date.now();
  const expireAt = now + days * 24 * 60 * 60 * 1000;

  return setUser(userId, {
    license: true,
    license_expired: expireAt,
  });
}

function addHistory(userId, payload) {
  const uid = String(userId);
  const current = db.get("history").get(uid).value() || [];

  db.get("history")
    .set(
      uid,
      [
        {
          ...payload,
          timestamp: Date.now(),
        },
        ...current,
      ].slice(0, 50),
    )
    .write();
}

function getHistory(userId, limit = 5) {
  const uid = String(userId);
  return (db.get("history").get(uid).value() || []).slice(0, limit);
}

function updateUser(userId, data) {
  const user = getUser(userId);
  if (!user) return null;

  return setUser(userId, {
    ...user,
    ...data,
  });
}

module.exports = {
  getUser,
  setUser,
  getAllUsers,
  minusLimit,
  addLimit,
  addHistory,
  getHistory,
  giveLicense,
  updateUser,
};
