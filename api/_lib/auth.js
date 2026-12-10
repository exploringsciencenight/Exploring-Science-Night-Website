const crypto = require("crypto");
const { loadLocalEnv } = require("./env");

loadLocalEnv();

const COOKIE_NAME = "esn_session";
const SESSION_DAYS = 7;

function base64Url(value) {
  return Buffer.from(value).toString("base64url");
}

function sign(value) {
  return crypto
    .createHmac("sha256", process.env.ESN_SESSION_SECRET || "")
    .update(value)
    .digest("base64url");
}

function passwordMatches(password) {
  const stored = process.env.ESN_ADMIN_PASSWORD_HASH || "";
  const [salt, expected] = stored.split(":");
  if (!salt || !expected || !password) return false;

  try {
    const actual = crypto.scryptSync(password, salt, 64).toString("hex");
    const actualBuffer = Buffer.from(actual, "utf8");
    const expectedBuffer = Buffer.from(expected, "utf8");
    if (actualBuffer.length !== expectedBuffer.length) return false;
    return crypto.timingSafeEqual(actualBuffer, expectedBuffer);
  } catch {
    return false;
  }
}

function sessionCookie(req) {
  const forwardedProtocol = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim();
  const host = String(req.headers.host || "").split(":")[0];
  const secure = forwardedProtocol ? forwardedProtocol === "https" : !["localhost", "127.0.0.1", "::1"].includes(host);
  const payload = base64Url(JSON.stringify({ exp: Date.now() + SESSION_DAYS * 86400000 }));
  const value = `${payload}.${sign(payload)}`;
  return `${COOKIE_NAME}=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 86400}${secure ? "; Secure" : ""}`;
}

function clearSessionCookie(req) {
  const forwardedProtocol = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim();
  const host = String(req.headers.host || "").split(":")[0];
  const secure = forwardedProtocol ? forwardedProtocol === "https" : !["localhost", "127.0.0.1", "::1"].includes(host);
  return `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure ? "; Secure" : ""}`;
}

function isAuthenticated(req) {
  const cookieHeader = req.headers.cookie || "";
  const cookie = cookieHeader.split(";").map(item => item.trim()).find(item => item.startsWith(`${COOKIE_NAME}=`));
  if (!cookie || !process.env.ESN_SESSION_SECRET) return false;

  const value = cookie.slice(COOKIE_NAME.length + 1);
  const [payload, signature] = value.split(".");
  if (!payload || !signature || sign(payload) !== signature) return false;

  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString()).exp > Date.now();
  } catch {
    return false;
  }
}

function requireAuth(req, res) {
  if (isAuthenticated(req)) return true;
  res.status(401).json({ error: "Unauthorized" });
  return false;
}

module.exports = { clearSessionCookie, passwordMatches, requireAuth, sessionCookie };
