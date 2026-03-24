import { Router, type IRouter } from "express";
import { readFileSync } from "fs";
import { join } from "path";
import { SaveHardwareSessionBody } from "@workspace/api-zod";

declare const __BUILD_DATA_DIR__: string | undefined;
const DATA_DIR = process.env.DATA_DIR ?? (typeof __BUILD_DATA_DIR__ !== "undefined" ? __BUILD_DATA_DIR__ : join(process.cwd(), "../../data"));

const router: IRouter = Router();

interface HardwareEntry {
  device_type: "laptop" | "desktop";
  cpu: string;
  cpu_brand: string;
  gpu: string;
  gpu_brand: string;
  ram_gb: number;
  vram_gb: number;
}

const sessionStore = new Map<string, HardwareEntry | null>();

function getSessionKey(req: { headers: Record<string, string | string[] | undefined> }): string {
  const token = req.headers["x-session-token"];
  return Array.isArray(token) ? token[0] : (token ?? "default");
}

interface LaptopRecord {
  id: string;
  name: string;
  cpu: string;
  cpu_brand: string;
  gpu: string;
  gpu_brand: string;
  ram_gb: number;
  vram_gb: number;
  year: number;
}

function loadJson<T>(filename: string): T | null {
  try {
    const content = readFileSync(join(DATA_DIR, filename), "utf-8");
    return JSON.parse(content) as T;
  } catch {
    return null;
  }
}

router.get("/hardware/laptop-search", (req, res) => {
  const q = ((req.query.q as string) || "").toLowerCase().trim();
  if (!q || q.length < 2) {
    res.json([]);
    return;
  }

  const laptops = loadJson<LaptopRecord[]>("laptops.json");
  if (!laptops) {
    res.status(500).json({ error: "Laptop database not found" });
    return;
  }

  const matches = laptops.filter(
    (laptop) =>
      laptop.name.toLowerCase().includes(q) ||
      laptop.cpu.toLowerCase().includes(q) ||
      laptop.gpu.toLowerCase().includes(q)
  );

  res.json(matches.slice(0, 10));
});

interface CpuRecord {
  id: string;
  name: string;
  brand: string;
  cores: number;
  generation?: number;
  year?: number;
  is_desktop?: boolean;
}

interface GpuRecord {
  id: string;
  name: string;
  brand: string;
  vram_gb: number;
  year?: number;
}

router.get("/hardware/desktop-cpus", (_req, res) => {
  const data = loadJson<{ intel: CpuRecord[]; amd: CpuRecord[] }>("cpus.json");
  if (!data) {
    res.status(500).json({ error: "CPU database not found" });
    return;
  }
  // Return only processors flagged as desktop (is_desktop: true)
  res.json({
    intel: data.intel.filter((c) => c.is_desktop !== false),
    amd:   data.amd.filter((c)   => c.is_desktop !== false),
  });
});

router.get("/hardware/desktop-gpus", (_req, res) => {
  const data = loadJson<{ nvidia: GpuRecord[]; amd: GpuRecord[]; intel?: GpuRecord[] }>("gpus.json");
  if (!data) {
    res.status(500).json({ error: "GPU database not found" });
    return;
  }
  res.json(data);
});

router.get("/hardware/laptop-cpus", (_req, res) => {
  const data = loadJson<{ intel: CpuRecord[]; amd: CpuRecord[] }>("cpus.json");
  if (!data) {
    res.status(500).json({ error: "CPU database not found" });
    return;
  }
  // Return only processors flagged as mobile (is_desktop: false)
  res.json({
    intel: data.intel.filter((c) => c.is_desktop === false),
    amd:   data.amd.filter((c)   => c.is_desktop === false),
  });
});

router.get("/hardware/laptop-gpus", (_req, res) => {
  const data = loadJson<{ nvidia: GpuRecord[]; amd: GpuRecord[]; intel?: GpuRecord[] }>("gpus.json");
  if (!data) {
    res.status(500).json({ error: "GPU database not found" });
    return;
  }
  const isMobile = (name: string) =>
    /\b(Mobile|Laptop|Max-Q|MX\d|Radeon\s+\d{3}M|[0-9]M\b)/i.test(name) ||
    /\s(M|Max-Q)$/i.test(name) ||
    name.includes(" Mobile") ||
    name.includes(" Laptop") ||
    name.includes("MX") ||
    /GTX \d{3}M/i.test(name) ||
    /Quadro\s+(M|FX|NVS)/i.test(name);

  const mobileGpus = {
    nvidia: data.nvidia.filter((g) => isMobile(g.name)),
    amd: data.amd.filter((g) => isMobile(g.name)),
  };
  res.json(mobileGpus);
});

router.get("/hardware/session", (req, res) => {
  const key = getSessionKey(req);
  res.json({ hardware: sessionStore.get(key) ?? null });
});

router.put("/hardware/session", (req, res) => {
  const parsed = SaveHardwareSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid hardware specs", details: parsed.error.issues });
    return;
  }
  const key = getSessionKey(req);
  sessionStore.set(key, parsed.data);
  res.json({ hardware: parsed.data });
});

router.delete("/hardware/session", (req, res) => {
  const key = getSessionKey(req);
  sessionStore.set(key, null);
  res.json({ hardware: null });
});

export default router;
