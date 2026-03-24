import { Router, type IRouter } from "express";
import { readFileSync } from "fs";
import { join } from "path";
import { openai } from "@workspace/integrations-openai-ai-server";
import { AnalyzeHardwareBody } from "@workspace/api-zod";

declare const __BUILD_DATA_DIR__: string | undefined;
const DATA_DIR = process.env.DATA_DIR ?? (typeof __BUILD_DATA_DIR__ !== "undefined" ? __BUILD_DATA_DIR__ : join(process.cwd(), "../../data"));

const router: IRouter = Router();

interface ModelRecord {
  name: string;
  ollama_name: string;
  size_b: number;
  ram_required: number;
  vram_required: number;
  languages: string[];
  strengths: string[];
  huggingface_url: string;
  scores: {
    coding?: number;
    chat?: number;
    accuracy?: number;
    reasoning?: number;
    translation?: number;
    speed?: number;
  };
}

interface HardwareInput {
  device_type: "laptop" | "desktop";
  cpu: string;
  cpu_brand: string;
  gpu: string;
  gpu_brand: string;
  ram_gb: number;
  vram_gb: number;
}

interface AiRecommendation {
  name: string;
  score: number;
  key_strengths: string[];
  explanation: string;
  hardware_warning: string | null;
  tier?: "fast" | "powerful";
}

function loadModels(): ModelRecord[] {
  try {
    const content = readFileSync(join(DATA_DIR, "models.json"), "utf-8");
    return JSON.parse(content) as ModelRecord[];
  } catch {
    return [];
  }
}

function isCompatible(model: ModelRecord, hardware: HardwareInput): boolean {
  const ramOk = model.ram_required <= hardware.ram_gb;
  // Always enforce VRAM constraint: models with vram_required=0 can run CPU-only.
  // For GPU users, model must fit within available VRAM.
  // For CPU-only (vram_gb=0), only models with vram_required=0 are compatible.
  const vramOk = model.vram_required <= hardware.vram_gb;
  return ramOk && vramOk;
}

function filterModels(models: ModelRecord[], hardware: HardwareInput): ModelRecord[] {
  const compatible = models.filter((m) => isCompatible(m, hardware));

  if (compatible.length >= 3) {
    return compatible
      .sort((a, b) => (b.scores?.accuracy ?? 0) - (a.scores?.accuracy ?? 0))
      .slice(0, 25);
  }

  // Fallback: enforce the same hardware constraints, sort by smallest footprint first
  const strictFallback = models
    .filter((m) => isCompatible(m, hardware))
    .sort((a, b) => a.ram_required - b.ram_required);

  return [...compatible, ...strictFallback]
    .filter((m, i, arr) => arr.findIndex((x) => x.name === m.name) === i)
    .slice(0, 10);
}

function estimatePerformance(model: ModelRecord, hardware: HardwareInput): "Fast" | "Medium" | "Slow" {
  const vram = hardware.vram_gb;
  const ram = hardware.ram_gb;

  if (model.size_b <= 3 || (vram > 0 && vram >= model.vram_required * 1.5)) return "Fast";
  if (model.size_b <= 8 && (vram >= model.vram_required || ram >= model.ram_required * 1.5)) return "Fast";
  if (model.size_b <= 13) return "Medium";
  if (model.size_b <= 30 && ram >= model.ram_required) return "Medium";
  return "Slow";
}

function buildFallbackRecommendation(
  model: ModelRecord,
  hardware: HardwareInput,
  score: number
) {
  const warning = hardware.vram_gb === 0 && model.vram_required === 0
    ? "This model will run on CPU only (no discrete GPU detected). Expect slower inference."
    : null;

  return {
    name: model.name,
    score,
    key_strengths: model.strengths.slice(0, 4),
    explanation: `${model.name} is a capable model that fits your hardware constraints. It runs via Ollama and supports your use-case requirements.`,
    requirements: {
      ram_gb: model.ram_required,
      vram_gb: model.vram_required,
    },
    performance_estimate: estimatePerformance(model, hardware),
    ollama_command: `ollama run ${model.ollama_name}`,
    huggingface_url:
      model.huggingface_url ||
      `https://huggingface.co/models?search=${encodeURIComponent(model.name)}`,
    hardware_warning: warning,
  };
}

router.post("/analyze", async (req, res) => {
  const parsed = AnalyzeHardwareBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", details: parsed.error.issues });
    return;
  }

  const { hardware, interests } = parsed.data;
  const allModels = loadModels();

  if (allModels.length === 0) {
    res.status(500).json({ error: "Model database not found" });
    return;
  }

  const candidates = filterModels(allModels, hardware);

  const interestMap: Record<string, string> = {
    coding: "Coding and programming tasks",
    chat: "Chat and general conversation",
    translation: "Translation between languages",
    arabic: "Arabic language support",
    english: "English language tasks",
    education: "Education and learning",
    file_analysis: "File and document analysis (PDFs)",
    speed: "Speed-optimized inference",
    accuracy: "High accuracy outputs",
  };

  const interestDescriptions = interests
    .map((i) => interestMap[i] ?? i)
    .join(", ");

  const modelsForPrompt = candidates.map((m) => ({
    name: m.name,
    ollama_name: m.ollama_name,
    size_b: m.size_b,
    ram_required: m.ram_required,
    vram_required: m.vram_required,
    languages: m.languages,
    strengths: m.strengths,
    huggingface_url: m.huggingface_url,
    scores: m.scores,
  }));

  const hardwareSummary = `${hardware.cpu} | ${hardware.gpu} | ${hardware.ram_gb}GB RAM${hardware.vram_gb > 0 ? ` | ${hardware.vram_gb}GB VRAM` : " | No discrete GPU"}`;

  const prompt = `You are an expert in local LLM selection and recommendation.

User device (${hardware.device_type}):
- CPU: ${hardware.cpu} (${hardware.cpu_brand})
- GPU: ${hardware.gpu} (${hardware.gpu_brand})
- RAM: ${hardware.ram_gb}GB
- VRAM: ${hardware.vram_gb}GB${hardware.vram_gb === 0 ? " (no discrete GPU — all models will use CPU-only inference via Ollama)" : ""}

User interests: ${interestDescriptions}

Available models (pre-filtered for hardware compatibility):
${JSON.stringify(modelsForPrompt, null, 2)}

Your task:
1. Select EXACTLY 6 models split into two tiers:
   - FAST tier (3 models): smaller/efficient models (up to 13B) that run smoothly on this hardware. Best for daily use.
   - POWERFUL tier (3 models): larger/more capable models (14B+). May run slower or need CPU offloading. Better quality.
   If there are not enough large models for POWERFUL, use the best fitting models from the available pool for both tiers.
2. For each model provide:
   - tier: "fast" or "powerful"
   - A compatibility score 0-100 (hardware fit + interest match)
   - 3-5 key strengths as short phrases
   - A 2-3 sentence explanation of WHY this model suits this user
   - A hardware_warning if needed: be specific (e.g. "Will use CPU offloading — expect 5-10 tok/sec", "Running on CPU only", "Close other apps — needs 32GB RAM"), or null
3. Be realistic about hardware limitations. CPU-only users will be slow on larger models.
4. Prioritize models that best match the user's stated interests

Return ONLY valid JSON in this exact format (no markdown):
{
  "recommendations": [
    {
      "tier": "fast",
      "name": "Model Name",
      "score": 85,
      "key_strengths": ["strength 1", "strength 2", "strength 3"],
      "explanation": "explanation text",
      "hardware_warning": null
    }
  ]
}`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 2048,
      messages: [
        {
          role: "system",
          content:
            "You are an expert at recommending local LLMs. Always return valid JSON only, no markdown. You must always return exactly 3 recommendations.",
        },
        { role: "user", content: prompt },
      ],
    });

    const responseText = completion.choices[0]?.message?.content ?? "{}";

    let aiResult: { recommendations?: AiRecommendation[] };
    try {
      const cleanJson = responseText
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();
      aiResult = JSON.parse(cleanJson) as { recommendations?: AiRecommendation[] };
    } catch {
      res.status(500).json({ error: "Failed to parse AI response" });
      return;
    }

    // Build lookup map ONLY from hardware-filtered candidates — never from allModels
    const candidateMap = new Map<string, ModelRecord>(candidates.map((m) => [m.name, m]));

    const aiRecs = (aiResult.recommendations ?? []).slice(0, 6);

    const mappedRecs = aiRecs
      .map((rec) => {
        // Strict: only accept this AI pick if the model is in the candidate pool
        const modelData = candidateMap.get(rec.name);
        if (!modelData) return null;

        return {
          tier: rec.tier ?? (modelData.size_b <= 13 ? "fast" : "powerful"),
          name: rec.name,
          score: Math.min(100, Math.max(0, rec.score ?? 0)),
          key_strengths: rec.key_strengths?.length
            ? rec.key_strengths
            : modelData.strengths.slice(0, 4),
          explanation: rec.explanation ?? "",
          requirements: {
            ram_gb: modelData.ram_required,
            vram_gb: modelData.vram_required,
          },
          performance_estimate: estimatePerformance(modelData, hardware),
          ollama_command: `ollama run ${modelData.ollama_name}`,
          huggingface_url:
            modelData.huggingface_url ||
            `https://huggingface.co/models?search=${encodeURIComponent(rec.name)}`,
          hardware_warning: rec.hardware_warning ?? null,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    // Deterministic fallback: fill remaining slots from candidates pool (sorted by total score)
    // maintaining strict hardware compatibility
    if (mappedRecs.length < 3) {
      const usedNames = new Set(mappedRecs.map((r) => r.name));
      const fallbackPool = candidates
        .filter((m) => !usedNames.has(m.name))
        .sort((a, b) => {
          const totalA = Object.values(a.scores ?? {}).reduce((s, v) => s + v, 0);
          const totalB = Object.values(b.scores ?? {}).reduce((s, v) => s + v, 0);
          return totalB - totalA;
        });
      let fallbackScore = 70;
      for (const m of fallbackPool) {
        if (mappedRecs.length >= 6) break;
        const fb = buildFallbackRecommendation(m, hardware, fallbackScore);
        mappedRecs.push({ tier: m.size_b <= 13 ? "fast" : "powerful", ...fb });
        fallbackScore = Math.max(50, fallbackScore - 10);
      }
    }

    // Final guarantee: if still < 3, server cannot satisfy (hardware too limited)
    if (mappedRecs.length < 3) {
      res.status(422).json({
        error: "Insufficient compatible models",
        message: `Only ${mappedRecs.length} model(s) are compatible with this hardware configuration.`,
      });
      return;
    }

    res.json({
      recommendations: mappedRecs.slice(0, 6),
      hardware_summary: hardwareSummary,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("AI analysis error:", err);
    res.status(500).json({ error: "AI analysis failed", message });
  }
});

export default router;
