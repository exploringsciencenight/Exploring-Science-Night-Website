const fs = require("fs");
const crypto = require("crypto");

const envPath = ".env.local";
const env = fs.readFileSync(envPath, "utf8");
const line = env.split(/\r?\n/).find(item => item.startsWith("ESN_ADMIN_PASSWORD_HASH="));
const stored = line ? line.slice("ESN_ADMIN_PASSWORD_HASH=".length).replace(/^['"]|['"]$/g, "") : "";
const [salt, expected] = stored.split(":");

if (!salt || !expected) {
  console.error("ESN_ADMIN_PASSWORD_HASH is missing or malformed in .env.local.");
  process.exit(1);
}

process.stdout.write("Admin password: ");
process.stdin.setRawMode(true);
process.stdin.resume();
process.stdin.setEncoding("utf8");

let password = "";
process.stdin.on("data", chunk => {
  for (const character of chunk) {
    if (character === "\u0003") process.exit(1);
    if (character === "\r" || character === "\n") {
      process.stdin.setRawMode(false);
      process.stdin.pause();
      const actual = crypto.scryptSync(password, salt, 64).toString("hex");
      console.log(actual === expected ? "\nPassword hash matches." : "\nPassword hash does not match.");
      process.exit(actual === expected ? 0 : 1);
    }
    if (character === "\u007f") password = password.slice(0, -1);
    else password += character;
  }
});
