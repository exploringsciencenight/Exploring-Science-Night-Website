const { getDb } = require("../../_lib/db");
const { requireAuth } = require("../../_lib/auth");

module.exports = async function handler(req, res) {
  if (!requireAuth(req, res)) return;
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

  try {
    const result = await getDb().execute({
      sql: "SELECT attachment_name, attachment_type, attachment_size, attachment_data FROM messages WHERE id = ?",
      args: [req.query.id]
    });
    const row = result.rows[0];
    if (!row || !row.attachment_data) return res.status(404).json({ error: "Attachment not found." });

    const filename = String(row.attachment_name || "download").replace(/[\r\n"\\]/g, "_");
    const encodedFilename = encodeURIComponent(filename);
    res.setHeader("Content-Type", row.attachment_type || "application/octet-stream");
    res.setHeader("Content-Length", String(row.attachment_size || Buffer.byteLength(row.attachment_data, "base64")));
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"; filename*=UTF-8''${encodedFilename}`);
    res.setHeader("X-Content-Type-Options", "nosniff");
    return res.status(200).send(Buffer.from(row.attachment_data, "base64"));
  } catch (error) {
    console.error("Attachment download failed:", error);
    return res.status(500).json({ error: "The attachment could not be downloaded." });
  }
};
