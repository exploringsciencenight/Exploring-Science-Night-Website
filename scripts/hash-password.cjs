const crypto = require("crypto");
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
      const salt = crypto.randomBytes(16).toString("hex");
      const hash = crypto.scryptSync(password, salt, 64).toString("hex");
      console.log(`\n\nCopy this value into Vercel as ESN_ADMIN_PASSWORD_HASH:\n\n${salt}:${hash}\n`);
      return;
    }
    if (character === "\u007f") {
      password = password.slice(0, -1);
      continue;
    }
    password += character;
  }
});
