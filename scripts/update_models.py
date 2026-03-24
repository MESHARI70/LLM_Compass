#!/usr/bin/env python3
"""
LLM Compass - Model Database Updater

This script fetches the latest local LLM data from HuggingFace and Ollama APIs,
filters and merges the results, and saves to data/models.json.

Usage:
    python scripts/update_models.py

Requirements:
    pip install requests

The script is designed to run standalone and can be executed manually or via
a scheduled GitHub Actions workflow (.github/workflows/update-models.yml).
"""

import json
import os
import re
import requests
from datetime import datetime
from pathlib import Path

SCRIPT_DIR = Path(__file__).parent
DATA_DIR = SCRIPT_DIR.parent / "data"
MODELS_FILE = DATA_DIR / "models.json"

HF_API_URL = "https://huggingface.co/api/models"
OLLAMA_LIBRARY_URL = "https://ollama.com/api/tags"

POPULAR_LLM_KEYWORDS = [
    "llama", "mistral", "qwen", "gemma", "phi", "falcon", "vicuna",
    "wizard", "dolphin", "orca", "solar", "deepseek", "yi", "nous",
    "openchat", "neural", "tinyllama", "stablelm", "codellama",
]

SIZE_PATTERNS = [
    (r"(\d+(?:\.\d+)?)[Bb]", 1),
    (r"(\d+(?:\.\d+)?)B\b", 1),
    (r"(\d+(?:\.\d+)?)b\b", 1),
    (r"-(\d+(?:\.\d+)?)[Mm]", 0.001),
]

INTEREST_KEYWORDS = {
    "coding": ["code", "coder", "coding", "programm", "instruct", "wizard"],
    "arabic": ["arabic", "ar-", "multilingual"],
    "translation": ["translate", "translation", "multilingual", "nllb"],
    "chat": ["chat", "instruct", "conversational", "dialog"],
    "education": ["instruct", "orca", "educational", "teacher"],
    "file_analysis": ["document", "rag", "context", "long"],
    "speed": ["tiny", "small", "mini", "lite", "nano"],
    "accuracy": ["large", "70b", "34b", "72b", "pro", "ultra"],
}


def extract_size(name: str) -> float | None:
    for pattern, multiplier in SIZE_PATTERNS:
        m = re.search(pattern, name, re.IGNORECASE)
        if m:
            val = float(m.group(1)) * multiplier
            if 0.1 <= val <= 200:
                return val
    return None


def estimate_ram(size_b: float) -> int:
    return max(4, int(size_b * 1.5) + 2)


def estimate_vram(size_b: float) -> int:
    if size_b <= 3:
        return 2
    if size_b <= 7:
        return 5
    if size_b <= 13:
        return 8
    if size_b <= 34:
        return 20
    return int(size_b * 0.7)


def detect_strengths(name: str, tags: list[str]) -> list[str]:
    name_lower = name.lower()
    all_text = name_lower + " " + " ".join(tags).lower()
    strengths = []
    for strength, keywords in INTEREST_KEYWORDS.items():
        if any(kw in all_text for kw in keywords):
            strengths.append(strength)
    return strengths or ["chat"]


def detect_languages(name: str, tags: list[str]) -> list[str]:
    all_text = (name + " " + " ".join(tags)).lower()
    langs = ["EN"]
    if any(kw in all_text for kw in ["arabic", "ar-", "multilingual"]):
        langs.append("AR")
    if any(kw in all_text for kw in ["chinese", "zh", "qwen", "yi-"]):
        langs.append("ZH")
    if any(kw in all_text for kw in ["french", "fr-", "multilingual"]):
        langs.append("FR")
    if any(kw in all_text for kw in ["german", "de-", "multilingual"]):
        langs.append("DE")
    return langs


def fetch_huggingface_models() -> list[dict]:
    """Fetch popular text generation models from HuggingFace."""
    print(f"[{datetime.now()}] Fetching HuggingFace models...")
    models = []
    try:
        params = {
            "pipeline_tag": "text-generation",
            "sort": "downloads",
            "direction": -1,
            "limit": 100,
            "full": False,
        }
        r = requests.get(HF_API_URL, params=params, timeout=30)
        r.raise_for_status()
        raw = r.json()
        for m in raw:
            model_id = m.get("id", "")
            name_lower = model_id.lower()
            if not any(kw in name_lower for kw in POPULAR_LLM_KEYWORDS):
                continue
            if any(skip in name_lower for skip in ["gguf", "gptq", "awq", "quantiz"]):
                continue
            tags = m.get("tags", [])
            parts = model_id.split("/")
            short_name = parts[-1] if len(parts) > 1 else model_id
            size = extract_size(short_name)
            if size is None:
                continue
            if size > 70:
                continue
            models.append({
                "name": short_name.replace("-", " ").replace("_", " "),
                "ollama_name": short_name.lower().replace("_", "-"),
                "size_b": size,
                "ram_required": estimate_ram(size),
                "vram_required": estimate_vram(size),
                "languages": detect_languages(short_name, tags),
                "strengths": detect_strengths(short_name, tags),
                "source": parts[0] if len(parts) > 1 else "unknown",
                "huggingface_url": f"https://huggingface.co/{model_id}",
                "scores": {},
            })
        print(f"[{datetime.now()}] Fetched {len(models)} models from HuggingFace")
    except Exception as e:
        print(f"[{datetime.now()}] HuggingFace fetch failed: {e}")
    return models


def fetch_ollama_models() -> list[dict]:
    """Fetch models from Ollama library."""
    print(f"[{datetime.now()}] Fetching Ollama models...")
    models = []
    try:
        r = requests.get(OLLAMA_LIBRARY_URL, timeout=30)
        r.raise_for_status()
        raw = r.json()
        for m in raw.get("models", []):
            name = m.get("name", "")
            size_bytes = m.get("size", 0)
            size_b = size_bytes / (1024 ** 3) if size_bytes else None
            if size_b is None:
                size_b = extract_size(name)
            if size_b is None or size_b > 70:
                continue
            models.append({
                "name": name.replace("-", " ").replace(":", " "),
                "ollama_name": name,
                "size_b": round(size_b, 1),
                "ram_required": estimate_ram(size_b),
                "vram_required": estimate_vram(size_b),
                "languages": ["EN"],
                "strengths": detect_strengths(name, []),
                "source": "ollama",
                "huggingface_url": f"https://huggingface.co/models?search={name.split(':')[0]}",
                "scores": {},
            })
        print(f"[{datetime.now()}] Fetched {len(models)} models from Ollama")
    except Exception as e:
        print(f"[{datetime.now()}] Ollama fetch failed: {e}")
    return models


def merge_models(hf_models: list[dict], ollama_models: list[dict]) -> list[dict]:
    """Merge and deduplicate models, preferring existing data."""
    merged: dict[str, dict] = {}

    for m in ollama_models:
        key = m["ollama_name"].split(":")[0].lower()
        merged[key] = m

    for m in hf_models:
        key = m["name"].lower().replace(" ", "-")
        if key not in merged:
            merged[key] = m

    result = list(merged.values())
    result.sort(key=lambda x: x["size_b"])
    return result


def update_database():
    print(f"[{datetime.now()}] Starting model database update...")

    DATA_DIR.mkdir(parents=True, exist_ok=True)

    existing = []
    if MODELS_FILE.exists():
        try:
            with open(MODELS_FILE) as f:
                existing = json.load(f)
            print(f"[{datetime.now()}] Loaded {len(existing)} existing models")
        except Exception as e:
            print(f"[{datetime.now()}] Could not load existing models: {e}")

    hf_models = fetch_huggingface_models()
    ollama_models = fetch_ollama_models()

    new_models = merge_models(hf_models, ollama_models)

    existing_map = {m["ollama_name"]: m for m in existing if "ollama_name" in m}
    for m in new_models:
        ollama_key = m.get("ollama_name", "")
        if ollama_key in existing_map:
            existing_entry = existing_map[ollama_key]
            m["scores"] = existing_entry.get("scores", m["scores"])
            m["huggingface_url"] = existing_entry.get("huggingface_url", m["huggingface_url"])

    if not new_models:
        print(f"[{datetime.now()}] No models fetched; keeping existing database unchanged.")
        return

    with open(MODELS_FILE, "w") as f:
        json.dump(new_models, f, indent=2)

    print(f"[{datetime.now()}] Updated database with {len(new_models)} models → {MODELS_FILE}")


if __name__ == "__main__":
    update_database()
