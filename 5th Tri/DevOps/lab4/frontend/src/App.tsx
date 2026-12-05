import { useCallback, useEffect, useRef, useState } from "react";

type FileItem = {
  name: string;
  originalName: string;
  size: number;
  uploadedAt: string;
};

type Info = {
  hostname: string;
  uptimeSeconds: number;
  uploadDir: string;
  fileCount: number;
};

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

export default function App() {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [info, setInfo] = useState<Info | null>(null);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const [f, i] = await Promise.all([
        fetch("/api/files").then((r) => r.json()),
        fetch("/api/info").then((r) => r.json()),
      ]);
      setFiles(f);
      setInfo(i);
      setError("");
    } catch {
      setError("Cannot reach the backend. Is the backend container running?");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const upload = async (file: File) => {
    setUploading(true);
    setError("");
    const body = new FormData();
    body.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Upload failed");
      }
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const remove = async (name: string) => {
    await fetch(`/api/files/${encodeURIComponent(name)}`, { method: "DELETE" });
    load();
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-bold">Vault</h1>
      <p className="mt-1 text-slate-600">
        Upload a file. It is saved on a Docker volume and survives container restarts.
      </p>

      {/* Upload area */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files[0];
          if (f) upload(f);
        }}
        className={`mt-6 flex flex-col items-center rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
          dragging ? "border-teal bg-teal/10" : "border-slate-300 bg-white"
        }`}
      >
        <p className="font-medium">
          {uploading ? "Uploading..." : "Drop a file here, or choose one"}
        </p>
        <p className="mt-1 text-sm text-slate-500">Up to 10 MB</p>
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
        />
        <button
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="mt-4 rounded-md bg-teal px-4 py-2 font-medium text-white hover:bg-teal-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal disabled:opacity-50"
        >
          Choose file
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {/* File list */}
      <h2 className="mt-8 text-lg font-semibold">Stored files ({files.length})</h2>
      {files.length === 0 ? (
        <p className="mt-2 text-slate-500">Nothing stored yet. Upload a file to get started.</p>
      ) : (
        <ul className="mt-2 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
          {files.map((f) => (
            <li key={f.name} className="flex items-center gap-3 p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{f.originalName}</p>
                <p className="text-sm text-slate-500">
                  {formatSize(f.size)} - {new Date(f.uploadedAt).toLocaleString()}
                </p>
              </div>
              <a
                href={`/api/files/${encodeURIComponent(f.name)}`}
                className="text-sm font-medium text-teal hover:underline"
              >
                Download
              </a>
              <button
                onClick={() => remove(f.name)}
                className="text-sm font-medium text-red-600 hover:underline"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Backend info: proves the request crossed containers */}
      {info && (
        <p className="mt-8 rounded-md bg-slate-100 p-3 font-mono text-xs text-slate-600">
          Served by backend container <b>{info.hostname}</b> - up {info.uptimeSeconds}s - storage at{" "}
          {info.uploadDir}
        </p>
      )}
    </main>
  );
}
