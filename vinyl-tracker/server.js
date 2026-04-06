const express = require("express");
const fs = require("fs");
const path = require("path");

const DATA_FILE = path.join(__dirname, "data.json");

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

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// GET /api/vinyls — liste tous les vinyles
app.get("/api/vinyls", (req, res) => {
  const data = loadData();
  res.json(data.vinyls);
});

// POST /api/vinyls — ajouter un vinyle
app.post("/api/vinyls", (req, res) => {
  const { name, email } = req.body;
  if (!name) return res.status(400).json({ error: "name requis" });

  const data = loadData();
  const vinyl = {
    id: Date.now(),
    name,
    email: email || null,
    added: new Date().toISOString(),
    lastCheck: null,
    lastSummary: null,
    found: false,
    releaseDate: null,
    source: null,
  };
  data.vinyls.push(vinyl);
  saveData(data);
  console.log(`[API] Vinyle ajouté : "${name}"`);
  res.status(201).json(vinyl);
});

// DELETE /api/vinyls/:id — supprimer un vinyle
app.delete("/api/vinyls/:id", (req, res) => {
  const data = loadData();
  const before = data.vinyls.length;
  data.vinyls = data.vinyls.filter((v) => v.id !== parseInt(req.params.id));
  if (data.vinyls.length === before)
    return res.status(404).json({ error: "non trouvé" });
  saveData(data);
  res.json({ ok: true });
});

// GET /api/status — santé du service
app.get("/api/status", (req, res) => {
  const data = loadData();
  res.json({
    ok: true,
    total: data.vinyls.length,
    active: data.vinyls.filter((v) => !v.found).length,
    found: data.vinyls.filter((v) => v.found).length,
    checkIntervalHours: parseInt(process.env.CHECK_INTERVAL_HOURS || "24"),
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`[WEB] Interface disponible sur http://localhost:${PORT}`);
});
