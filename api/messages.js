const { getDb } = require("./_lib/db");
const { requireAuth } = require("./_lib/auth");

module.exports = async function handler(req, res) {
  if (!requireAuth(req, res)) return;
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

  try {
    const result = await getDb().execute(`
      SELECT id, name, email, phone, organization, organization_type,
             reason, message, submitted_at, read_at,
             attachment_name, attachment_type, attachment_size
      FROM messages
      ORDER BY submitted_at DESC
    `);

    const messages = result.rows.map(row => ({
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      organization: row.organization,
      organizationType: row.organization_type,
      reason: row.reason,
      message: row.message,
      submittedAt: row.submitted_at,
      read: Boolean(row.read_at),
      attachment: row.attachment_name ? {
        name: row.attachment_name,
        type: row.attachment_type,
        size: row.attachment_size
      } : null
    }));

    return res.status(200).json({ messages });
  } catch (error) {
    console.error("Message query failed:", error);
    return res.status(500).json({ error: "Messages could not be loaded." });
  }
};
