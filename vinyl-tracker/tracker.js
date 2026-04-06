const Anthropic = require("@anthropic-ai/sdk");
const nodemailer = require("nodemailer");
const fs = require("fs");
const path = require("path");

const DATA_FILE = path.join(__dirname, "data.json");

// ─── Chargement / sauvegarde des données ────────────────────────────────────

function loadData() {
  if (!fs.existsSync(DATA_FILE)) return { vinyls: [] };
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    return { vinyls: [] };
  }
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// ─── Mailer ──────────────────────────────────────────────────────────────────

function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || "587"),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

async function sendNotification(vinyl, result) {
  if (!process.env.SMTP_HOST || !vinyl.email) return;

  const transporter = createTransporter();
  const dateInfo = result.release_date ? `\n📅 Date : ${result.release_date}` : "";
  const sourceInfo = result.source ? `\n🔗 Source : ${result.source}` : "";

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: vinyl.email,
    subject: `🎵 Vinyl Tracker — "${vinyl.name}" est disponible !`,
    text: `Bonne nouvelle !\n\nLe vinyle que tu surveilles vient d'être annoncé :\n\n🎶 ${vinyl.name}\n\n${result.summary}${dateInfo}${sourceInfo}\n\n— Vinyl Tracker`,
    html: `
      <div style="font-family:sans-serif;max-width:500px;margin:auto;">
        <h2 style="color:#1a1a1a;">🎵 Bonne nouvelle !</h2>
        <p>Le vinyle que tu surveilles vient d'être annoncé :</p>
        <div style="background:#f5f5f5;border-radius:8px;padding:16px;margin:16px 0;">
          <strong style="font-size:16px;">${vinyl.name}</strong>
          <p style="margin-top:8px;color:#444;">${result.summary}</p>
          ${result.release_date ? `<p>📅 <strong>Date :</strong> ${result.release_date}</p>` : ""}
          ${result.source ? `<p>🔗 <a href="${result.source}">Voir la source</a></p>` : ""}
        </div>
        <p style="color:#888;font-size:12px;">— Vinyl Tracker</p>
      </div>
    `,
  });

  console.log(`[MAIL] Notification envoyée à ${vinyl.email} pour "${vinyl.name}"`);
}

// ─── Recherche via Claude ────────────────────────────────────────────────────

async function checkVinyl(vinyl) {
  const client = new Anthropic();

  console.log(`[CHECK] Recherche de "${vinyl.name}"…`);

  const prompt = `Tu es un assistant spécialisé dans les sorties de vinyles.
Recherche sur internet si le vinyle suivant a une date de repressage annoncée, est disponible en précommande, ou vient d'être remis en vente.
Vinyle : "${vinyl.name}"

Réponds UNIQUEMENT en JSON avec ce format exact, sans balises markdown :
{"found": true/false, "summary": "résumé en 1-2 phrases", "release_date": "date si connue ou null", "source": "url ou null"}

Si tu ne trouves aucune annonce de repressage récente, found doit être false.`;

  try {
    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 400,
      tools: [{ type: "web_search_20250305", name: "web_search" }],
      messages: [{ role: "user", content: prompt }],
    });

    const text = response.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");

    const clean = text.replace(/```json|```/g, "").trim();
    const result = JSON.parse(clean);

    console.log(
      `[RESULT] "${vinyl.name}" → found=${result.found} | ${result.summary}`
    );
    return result;
  } catch (e) {
    console.error(`[ERROR] Impossible de vérifier "${vinyl.name}" :`, e.message);
    return null;
  }
}

// ─── Boucle principale ───────────────────────────────────────────────────────

async function runChecks() {
  const data = loadData();
  const active = data.vinyls.filter((v) => !v.found);

  if (!active.length) {
    console.log("[INFO] Aucun vinyle à surveiller.");
    return;
  }

  console.log(`[INFO] ${active.length} vinyle(s) à vérifier…`);

  for (const vinyl of active) {
    const result = await checkVinyl(vinyl);

    if (!result) continue;

    vinyl.lastCheck = new Date().toISOString();
    vinyl.lastSummary = result.summary;

    if (result.found) {
      vinyl.found = true;
      vinyl.releaseDate = result.release_date;
      vinyl.source = result.source;
      console.log(`[FOUND] "${vinyl.name}" — envoi de la notification…`);
      await sendNotification(vinyl, result);
    }
  }

  saveData(data);
}

// ─── Démarrage ───────────────────────────────────────────────────────────────

const INTERVAL_HOURS = parseInt(process.env.CHECK_INTERVAL_HOURS || "24");
const INTERVAL_MS = INTERVAL_HOURS * 60 * 60 * 1000;

console.log(`[START] Vinyl Tracker démarré. Vérification toutes les ${INTERVAL_HOURS}h.`);

runChecks();
setInterval(runChecks, INTERVAL_MS);
