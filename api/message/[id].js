const { getDb } = require("../_lib/db");
const { requireAuth } = require("../_lib/auth");

module.exports = async function handler(req, res) {
  if (!requireAuth(req, res)) return;
  if (req.method !== "PATCH") return res.status(405).json({ error: "Method not allowed" });

  const id = req.query.id;
  const read = Boolean(req.body && req.body.read);

  try {
    await getDb().execute({
      sql: "UPDATE messages SET read_at = ? WHERE id = ?",
      args: [read ? new Date().toISOString() : null, id]
    });
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error("Message status update failed:", error);
    return res.status(500).json({ error: "Read status could not be saved." });
  }
};
