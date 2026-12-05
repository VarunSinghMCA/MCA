import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import multer from "multer";
import fs from "fs";
import path from "path";
import os from "os";

const PORT = Number(process.env.PORT) || 4000;
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");
const MAX_SIZE = 10 * 1024 * 1024; // 10 MB

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const safe = path.basename(file.originalname).replace(/[^\w.\-]+/g, "_");
    cb(null, `${Date.now()}-${safe}`);
  },
});
const upload = multer({ storage, limits: { fileSize: MAX_SIZE } });

const app = express();
app.use(cors());

// Resolve a stored filename to a safe absolute path (blocks ../ tricks)
const resolveFile = (name: string): string | null => {
  if (path.basename(name) !== name) return null;
  const full = path.join(UPLOAD_DIR, name);
  return fs.existsSync(full) ? full : null;
};

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Shows which container served the request (handy for the networking demo)
app.get("/api/info", (_req, res) => {
  res.json({
    hostname: os.hostname(),
    uptimeSeconds: Math.round(process.uptime()),
    uploadDir: UPLOAD_DIR,
    fileCount: fs.readdirSync(UPLOAD_DIR).length,
  });
});

app.get("/api/files", (_req, res) => {
  const files = fs
    .readdirSync(UPLOAD_DIR)
    .map((name) => {
      const stat = fs.statSync(path.join(UPLOAD_DIR, name));
      return {
        name,
        originalName: name.replace(/^\d+-/, ""),
        size: stat.size,
        uploadedAt: stat.mtime.toISOString(),
      };
    })
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  res.json(files);
});

app.post("/api/upload", upload.single("file"), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "No file received (field name must be 'file')" });
    return;
  }
  res.status(201).json({ name: req.file.filename, size: req.file.size });
});

app.get("/api/files/:name", (req, res) => {
  const full = resolveFile(req.params.name);
  if (!full) {
    res.status(404).json({ error: "File not found" });
    return;
  }
  res.download(full, req.params.name.replace(/^\d+-/, ""));
});

app.delete("/api/files/:name", (req, res) => {
  const full = resolveFile(req.params.name);
  if (!full) {
    res.status(404).json({ error: "File not found" });
    return;
  }
  fs.unlinkSync(full);
  res.json({ deleted: req.params.name });
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    res.status(400).json({ error: err.message });
    return;
  }
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`Backend listening on :${PORT}, storing files in ${UPLOAD_DIR}`);
});
