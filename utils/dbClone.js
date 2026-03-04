const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");

function getCloneDb(cloneId) {
  const dir = path.resolve(__dirname, "../data/clones");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const dbPath = path.join(dir, `${cloneId}.sqlite`);
  const db = new Database(dbPath);

  db.prepare(
    `
    CREATE TABLE IF NOT EXISTS users (
      user_id TEXT PRIMARY KEY,
      first_name TEXT,
      phone TEXT,
      verified INTEGER DEFAULT 0,
      license INTEGER DEFAULT 0,
      user_limit INTEGER DEFAULT 0,
      lang TEXT,
      admin INTEGER DEFAULT 0
    )
  `,
  ).run();

  db.prepare(
    `
    CREATE TABLE IF NOT EXISTS history (
      user_id TEXT,
      payload TEXT,
      timestamp INTEGER
    )
  `,
  ).run();

  return {
    getUser(userId) {
      const row = db
        .prepare("SELECT * FROM users WHERE user_id = ?")
        .get(String(userId));

      if (!row) return null;

      return {
        ...row,
        verified: !!row.verified,
        license: !!row.license,
        admin: !!row.admin,
        limit: row.user_limit,
      };
    },

    setUser(userId, data) {
      const current = this.getUser(userId) || {};
      const merged = { ...current, ...data };

      db.prepare(
        `
        INSERT OR REPLACE INTO users (
          user_id,
          first_name,
          phone,
          verified,
          license,
          user_limit,
          lang,
          admin
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      ).run(
        String(userId),
        merged.first_name ?? null,
        merged.phone ?? null,
        merged.verified ? 1 : 0,
        merged.license ? 1 : 0,
        merged.user_limit ?? merged.limit ?? 0,
        merged.lang ?? "en",
        merged.admin ? 1 : 0,
      );

      return merged;
    },

    minusLimit(userId, amount = 1) {
      const user = this.getUser(userId) || {};
      const newLimit = Math.max((user.limit || 0) - amount, 0);
      return this.setUser(userId, { user_limit: newLimit });
    },

    addHistory(userId, payload) {
      db.prepare(
        `
        INSERT INTO history (user_id, payload, timestamp)
        VALUES (?, ?, ?)
      `,
      ).run(String(userId), JSON.stringify(payload), Date.now());
    },

    getHistory(userId, limit = 5) {
      return db
        .prepare(
          `
          SELECT * FROM history
          WHERE user_id = ?
          ORDER BY timestamp DESC
          LIMIT ?
        `,
        )
        .all(String(userId), limit)
        .map((row) => ({
          ...JSON.parse(row.payload),
          timestamp: row.timestamp,
        }));
    },
  };
}

module.exports = { getCloneDb };
