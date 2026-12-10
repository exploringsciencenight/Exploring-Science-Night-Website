const crypto = require("crypto");
const { getDb } = require("./_lib/db");

const MAX_ATTACHMENT_BYTES = 2 * 1024 * 1024;

function value(body, key) {
  return String(body[key] || "").trim();
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const body = req.body || {};
    if (value(body, "_gotcha")) return res.status(200).json({ ok: true });

    const name = value(body, "Name:");
    const email = value(body, "Email:");
    const phone = value(body, "Phone Number:");
    const organization = value(body, "Organization:");
    const organizationTypeSelection = value(body, "Organization Type:");
    const organizationTypeOther = value(body, "Specific Organization Type:");
    const reasonSelection = value(body, "Reason For Contacting:");
    const reasonOther = value(body, "Specific Reason for Contacting:");
    const organizationType = organizationTypeSelection === "Other" ? organizationTypeOther : organizationTypeSelection;
    const reason = reasonSelection === "Other. See Below" ? reasonOther : reasonSelection;
    const message = value(body, "Message:");
    const attachment = body.attachment && typeof body.attachment === "object" ? body.attachment : null;

    if (!name || !email || !organization || !reason || !message) {
      return res.status(400).json({ error: "Please complete all required fields." });
    }

    if (organizationTypeSelection === "Other" && !organizationTypeOther) {
      return res.status(400).json({ error: "Please specify your organization type." });
    }

    if (reasonSelection === "Other. See Below" && !reasonOther) {
      return res.status(400).json({ error: "Please specify your reason for contacting us." });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Please provide a valid email address." });
    }

    let attachmentName = null;
    let attachmentType = null;
    let attachmentSize = null;
    let attachmentData = null;

    if (attachment) {
      attachmentName = String(attachment.name || "").trim().slice(0, 180);
      attachmentType = String(attachment.type || "application/octet-stream").trim().slice(0, 120);
      attachmentData = String(attachment.data || "");
      const decodedAttachment = Buffer.from(attachmentData, "base64");
      attachmentSize = Number(attachment.size);

      if (!attachmentName || !attachmentData || !Number.isFinite(attachmentSize) || attachmentSize < 1 || attachmentSize > MAX_ATTACHMENT_BYTES || decodedAttachment.length !== attachmentSize) {
        return res.status(400).json({ error: "The attachment is invalid or larger than 2 MB." });
      }
    }

    const id = crypto.randomUUID();
    const submittedAt = new Date().toISOString();
    await getDb().execute({
      sql: `INSERT INTO messages
        (id, name, email, phone, organization, organization_type, reason, message, submitted_at,
         attachment_name, attachment_type, attachment_size, attachment_data)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [id, name, email, phone, organization, organizationType, reason, message, submittedAt,
        attachmentName, attachmentType, attachmentSize, attachmentData]
    });

    return res.status(201).json({ ok: true, id });
  } catch (error) {
    console.error("Contact message insert failed:", error);
    return res.status(500).json({ error: "The message could not be saved." });
  }
};
