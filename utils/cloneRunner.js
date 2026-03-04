const { fork } = require("child_process");
const path = require("path");

const runningClones = new Map();

function startClone(userId, token) {
  if (runningClones.has(userId)) return;

  const child = fork(path.join(__dirname, "../cloneProcess.js"), [], {
    env: {
      BOT_TOKEN: token,
    },
  });

  child.on("exit", (code, signal) => {
    console.log(`[CLONE EXIT] user=${userId} code=${code} signal=${signal}`);
    runningClones.delete(userId);
  });

  runningClones.set(userId, child);
}

function stopClone(userId) {
  const child = runningClones.get(userId);
  if (child) {
    child.kill("SIGTERM");
    runningClones.delete(userId);
  }
}

function restartClone(userId, token) {
  stopClone(userId);

  setTimeout(() => {
    startClone(userId, token);
  }, 500);
}

module.exports = {
  startClone,
  stopClone,
  restartClone,
};
