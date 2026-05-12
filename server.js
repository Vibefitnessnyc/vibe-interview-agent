const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASS = process.env.ADMIN_PASS || "vibefitness2026";
const DB_FILE = path.join(__dirname, "interviews.json");

function readDB() {
  try {
    if (fs.existsSync(DB_FILE)) {
      return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
    }
  } catch (e) { console.error("DB read error:", e.message); }
  return { nextId: 1, interviews: [] };
}

function writeDB(data) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  } catch (e) { console.error("DB write error:", e.message); }
}

if (!fs.existsSync(DB_FILE)) writeDB({ nextId: 1, interviews: [] });

app.use(express.json({ limit: "5mb" }));

app.post("/api/interviews", (req, res) => {
  const { first_name, last_name, role, location, lang, open_locations, open_positions, transcript, duration_secs } = req.body;
  if (!transcript) return res.status(400).json({ error: "Missing transcript" });

  const db = readDB();
  const interview = {
    id: db.nextId,
    first_name: first_name || "",
    last_name: last_name || "",
    role: role || "",
    location: location || "",
    lang: lang || "en",
    open_locations: open_locations || [],
    open_positions: open_positions || [],
    transcript: transcript || [],
    duration_secs: duration_secs || 0,
    status: "new",
    notes: "",
    created_at: new Date().toISOString()
  };
  db.interviews.unshift(interview);
  db.nextId++;
  writeDB(db);
  res.json({ id: interview.id, message: "Interview saved" });
});

app.get("/api/interviews", (req, res) => {
  if (req.headers["x-admin-pass"] !== ADMIN_PASS) return res.status(401).json({ error: "Unauthorized" });
  const db = readDB();
  const list = db.interviews.map(iv => ({
    id: iv.id, first_name: iv.first_name, last_name: iv.last_name,
    role: iv.role, location: iv.location, lang: iv.lang,
    open_locations: iv.open_locations, open_positions: iv.open_positions,
    duration_secs: iv.duration_secs, status: iv.status, notes: iv.notes,
    created_at: iv.created_at
  }));
  res.json(list);
});

app.get("/api/interviews/:id", (req, res) => {
  if (req.headers["x-admin-pass"] !== ADMIN_PASS) return res.status(401).json({ error: "Unauthorized" });
  const db = readDB();
  const iv = db.interviews.find(i => i.id === parseInt(req.params.id));
  if (!iv) return res.status(404).json({ error: "Not found" });
  res.json(iv);
});

app.patch("/api/interviews/:id", (req, res) => {
  if (req.headers["x-admin-pass"] !== ADMIN_PASS) return res.status(401).json({ error: "Unauthorized" });
  const db = readDB();
  const iv = db.interviews.find(i => i.id === parseInt(req.params.id));
  if (!iv) return res.status(404).json({ error: "Not found" });
  if (req.body.status) iv.status = req.body.status;
  if (req.body.notes !== undefined) iv.notes = req.body.notes;
  writeDB(db);
  res.json({ ok: true });
});

app.delete("/api/interviews/:id", (req, res) => {
  if (req.headers["x-admin-pass"] !== ADMIN_PASS) return res.status(401).json({ error: "Unauthorized" });
  const db = readDB();
  db.interviews = db.interviews.filter(i => i.id !== parseInt(req.params.id));
  writeDB(db);
  res.json({ ok: true });
});

app.get("/admin", (req, res) => {
  res.sendFile(path.join(__dirname, "admin.html"));
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "interview.html"));
});

app.listen(PORT, () => {
  console.log("Vibe Fitness Interview Agent running on port " + PORT);
});
