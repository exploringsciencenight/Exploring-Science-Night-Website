const { passwordMatches, sessionCookie } = require("../_lib/auth");

module.exports = function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  if (!process.env.ESN_ADMIN_PASSWORD_HASH || !process.env.ESN_SESSION_SECRET) {
    console.error("Login configuration is incomplete.");
    return res.status(500).json({ error: "Login is not configured on this server." });
  }

  const password = body && body.password;
  if (!passwordMatches(password)) return res.status(401).json({ error: "Invalid credentials" });

  res.setHeader("Set-Cookie", sessionCookie(req));
  return res.status(200).json({ ok: true });
};
