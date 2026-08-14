// Property Scanner — lead capture endpoint.
// Receives founding-member and agent signups and emails the team via Resend.
// Runs as a Vercel Node serverless function (native fetch, no dependencies).

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function esc(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ---------- Email template ----------
// The brand is a property radar: a new lead is a "signal" the scanner picked up,
// so the notification reads as a scanner contact report rather than a stock form dump.
function buildEmail({ audience, rows, submittedAt }) {
  const isAgent = audience === "agent";
  const kicker = isAgent ? "Agent / agency registration" : "Founding member signup";

  const readout = rows
    .map(
      ({ label, value }) => `
      <tr>
        <td style="padding:14px 24px;border-bottom:1px solid rgba(255,255,255,0.07);vertical-align:top;">
          <div style="font:600 11px/1.4 'SFMono-Regular',ui-monospace,Menlo,Consolas,monospace;letter-spacing:0.14em;text-transform:uppercase;color:#8f8a80;">${esc(
            label
          )}</div>
        </td>
        <td style="padding:14px 24px;border-bottom:1px solid rgba(255,255,255,0.07);vertical-align:top;text-align:right;">
          <div style="font:500 15px/1.5 -apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#f3f0e9;word-break:break-word;">${
            value
          }</div>
        </td>
      </tr>`
    )
    .join("");

  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"></head>
<body style="margin:0;padding:0;background:#0a0a0a;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#0a0a0a;">New ${esc(
    kicker.toLowerCase()
  )} — Property Scanner picked up a signal.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#141414;border:1px solid rgba(255,255,255,0.08);border-radius:16px;overflow:hidden;">

        <!-- Header -->
        <tr><td style="padding:28px 24px 22px;border-bottom:1px solid rgba(255,255,255,0.08);">
          <div style="font:600 12px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;letter-spacing:0.16em;text-transform:uppercase;color:#f3f0e9;">
            Property&nbsp;Scanner
          </div>
        </td></tr>

        <!-- Signal banner -->
        <tr><td style="padding:30px 24px 8px;">
          <div style="font:600 11px/1 'SFMono-Regular',ui-monospace,Menlo,Consolas,monospace;letter-spacing:0.2em;text-transform:uppercase;color:#f4a903;">
            <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#f4a903;box-shadow:0 0 0 4px rgba(244,169,3,0.18);vertical-align:middle;margin-right:9px;"></span>Signal detected
          </div>
          <h1 style="margin:16px 0 0;font:600 24px/1.25 -apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#f3f0e9;">
            ${esc(kicker)}
          </h1>
          <p style="margin:8px 0 0;font:400 14px/1.6 -apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#b3aea3;">
            A new contact came through the landing page. Details below.
          </p>
        </td></tr>

        <!-- Readout -->
        <tr><td style="padding:22px 0 6px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid rgba(255,255,255,0.07);">
            ${readout}
          </table>
        </td></tr>

        <!-- Footer -->
        <tr><td style="padding:22px 24px 28px;">
          <div style="font:400 12px/1.6 'SFMono-Regular',ui-monospace,Menlo,Consolas,monospace;letter-spacing:0.04em;color:#6f6a61;">
            Logged ${esc(submittedAt)} · Reply to this email to reach them directly.
          </div>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { RESEND_API_KEY, FROM_EMAIL, TO_EMAIL } = process.env;
  if (!RESEND_API_KEY || !FROM_EMAIL || !TO_EMAIL) {
    return res.status(500).json({ error: "Email service is not configured." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: "Invalid request." });
    }
  }
  body = body || {};

  const audience = body.audience === "agent" ? "agent" : "mover";
  const email = String(body.email || "").trim();
  const name = String(body.name || "").trim();
  const company = String(body.company || "").trim();
  const area = String(body.area || "").trim();

  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ error: "A valid email address is required." });
  }
  if (audience === "agent" && (!name || !company)) {
    return res.status(400).json({ error: "Name and agency are required." });
  }

  const submittedAt = new Date().toLocaleString("en-GB", {
    timeZone: "Europe/London",
    dateStyle: "medium",
    timeStyle: "short",
  });

  const rows =
    audience === "agent"
      ? [
          { label: "Name", value: esc(name) },
          { label: "Agency", value: esc(company) },
          {
            label: "Work email",
            value: `<a href="mailto:${esc(email)}" style="color:#f4a903;text-decoration:none;">${esc(email)}</a>`,
          },
        ]
      : [
          {
            label: "Email",
            value: `<a href="mailto:${esc(email)}" style="color:#f4a903;text-decoration:none;">${esc(email)}</a>`,
          },
          { label: "Looking in", value: area ? esc(area) : "<span style='color:#6f6a61;'>Not specified</span>" },
        ];

  const subject =
    audience === "agent"
      ? `New agent registration — ${name}, ${company}`
      : `New founding member — ${email}`;

  try {
    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `Property Scanner <${FROM_EMAIL}>`,
        to: [TO_EMAIL],
        reply_to: email,
        subject,
        html: buildEmail({ audience, rows, submittedAt }),
      }),
    });

    if (!resp.ok) {
      const detail = await resp.text().catch(() => "");
      console.error("Resend error:", resp.status, detail);
      return res.status(502).json({ error: "Could not send your details. Please try again." });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("Subscribe handler error:", err);
    return res.status(500).json({ error: "Something went wrong. Please try again." });
  }
}
