#!/usr/bin/env node
/**
 * Multi-site LLM leaderboard snapshot updater (zero external dependencies, Node 22+).
 *
 * Fault-tolerant design:
 *  - Each upstream site runs in an isolated try/catch with timeout.
 *  - If any site fails or fails sanity checks (too few rows / invalid scores),
 *    its previous snapshot is preserved untouched.
 *  - Maps upstream model names back to local catalog IDs so clicking an open-weight
 *    model opens its VRAM & deployment page directly.
 *
 * Environment variables (all optional):
 *  - ARTIFICIAL_ANALYSIS_API_KEY : Free developer API key from artificialanalysis.ai
 *  - GITHUB_TOKEN                : Optional GitHub token to raise GitHub API rate limits
 *  - HF_TOKEN                    : Optional HuggingFace token when running with --hf
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SNAPSHOT_PATH = path.join(ROOT, "packages/models/src/leaderboards-snapshot.json");
const MODELS_INDEX_PATH = path.join(ROOT, "packages/models/src/index.ts");
const HF_STATS_PATH = path.join(ROOT, "packages/models/src/hf-stats.json");

const TODAY = new Date().toISOString().slice(0, 10);
const TIMEOUT_MS = 20_000;

const OPEN_WEIGHT_PATTERNS = [
  /\bdeepseek\b/i,
  /\bqwen\b/i,
  /\bglm[-\s]?[45]\b/i,
  /\bkimi\b/i,
  /\bgemma\b/i,
  /\bllama\b/i,
  /\bmistral\b/i,
  /\bdevstral\b/i,
  /\bminimax\b/i,
  /\bhunyuan\b/i,
  /\bphi[-\s]?4\b/i,
  /\bnemotron\b/i,
  /\bgpt-oss\b/i,
  /\bgranite\b/i,
  /\bolmo\b/i,
  /\blongcat\b/i,
  /\bmimo\b/i,
  /\bminicpm\b/i,
];

function isLikelyOpenWeight(name, vendor = "") {
  const hay = `${name} ${vendor}`;
  if (/\b(claude|gpt-[456]|o1|o3|o4|gemini|grok|doubao|nova)\b/i.test(name) && !/gpt-oss/i.test(name)) {
    return false;
  }
  return OPEN_WEIGHT_PATTERNS.some((re) => re.test(hay));
}

function normalizeKey(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

async function loadCatalogIndex() {
  const src = await fs.readFile(MODELS_INDEX_PATH, "utf8");
  const catalog = [];
  const regex = /id:\s*"([^"]+)"[\s\S]{0,220}?name:\s*"([^"]+)"/g;
  let match;
  while ((match = regex.exec(src)) !== null) {
    catalog.push({
      id: match[1],
      name: match[2],
      normId: normalizeKey(match[1]),
      normName: normalizeKey(match[2]),
    });
  }
  return catalog;
}

const EXPLICIT_ALIASES = {
  deepseekr1: "deepseek-r1",
  deepseekv32: "deepseek-v3.2",
  deepseekv4pro: "deepseek-v4-pro",
  deepseekv41flash: "deepseek-v4.1-flash",
  kimik26: "kimi-k2.6",
  kimik3: "kimi-k3",
  kimik31pro: "kimi-k3.1-pro",
  glm45air: "glm-4.5-air",
  glm5: "glm-5",
  glm52: "glm-5.2",
  glm53: "glm-5.3",
  glm54: "glm-5.4",
  minimaxm3: "minimax-m3",
  qwen332b: "qwen3-32b",
  qwen3235ba22b: "qwen3-235b-a22b",
  qwen3827b: "qwen3.8-27b",
  qwen3824ta95b: "qwen3.8-2.4t-a95b",
  qwen435ba3b: "qwen4-35b-a3b",
  gemma431b: "gemma4-31b-it",
  gemma426ba4b: "gemma4-26b-a4b-it",
  llama3370b: "llama3.3-70b",
  devstralsmall224b: "devstral-small-2-24b",
  mistral5flash: "mistral-5-flash-preview",
  mistrallarge4: "mistral-large-4",
  gptoss120b: "gpt-oss-120b",
  gptoss20b: "gpt-oss-20b",
};

const SORTED_EXPLICIT_ALIASES = Object.entries(EXPLICIT_ALIASES).sort(
  ([a], [b]) => b.length - a.length,
);

function matchLocalModelId(rawName, catalog) {
  const norm = normalizeKey(rawName);
  if (!norm) return undefined;

  for (const [alias, id] of SORTED_EXPLICIT_ALIASES) {
    if (norm.includes(alias)) return id;
  }

  let best = null;
  let bestScore = 0;
  for (const item of catalog) {
    if (norm === item.normId || norm === item.normName) return item.id;
    if (item.normId.length >= 6 && norm.includes(item.normId) && item.normId.length > bestScore) {
      best = item.id;
      bestScore = item.normId.length;
    } else if (
      item.normName.length >= 6 &&
      norm.includes(item.normName) &&
      item.normName.length > bestScore
    ) {
      best = item.id;
      bestScore = item.normName.length;
    }
  }
  return best ?? undefined;
}

async function fetchJson(url, headers = {}) {
  const res = await fetch(url, {
    headers: { "user-agent": "local-ai-vram-updater/1.0", ...headers },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function fetchText(url, headers = {}) {
  const res = await fetch(url, {
    headers: { "user-agent": "local-ai-vram-updater/1.0", ...headers },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

function ghHeaders() {
  const h = { accept: "application/vnd.github+json" };
  if (process.env.GITHUB_TOKEN) h.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
}

/** 1. SWE-bench Verified (official SWE-bench/swe-bench.github.io repo JSON) */
async function fetchSweBenchVerified(catalog) {
  const url = "https://raw.githubusercontent.com/SWE-bench/swe-bench.github.io/master/data/leaderboards.json";
  const data = await fetchJson(url);
  const verified = data?.leaderboards?.find((b) => /^verified$/i.test(b.name));
  if (!verified || !Array.isArray(verified.results)) {
    throw new Error("SWE-bench Verified section missing");
  }

  // Deduplicate by model_display keeping highest verified resolved %
  const bestByModel = new Map();
  let latestDate = "";

  for (const r of verified.results) {
    const score = Number(r.resolved);
    if (!Number.isFinite(score) || score <= 0 || score > 100) continue;
    const displayName = (r.model_display || r.name || "").trim();
    if (!displayName || /^(multiple|unknown|various)$/i.test(displayName)) continue;
    if (typeof r.date === "string" && r.date > latestDate) latestDate = r.date;

    // Order-insensitive dedup key so "Claude 4.5 Opus" and "Claude Opus 4.5" collapse into one row
    const key = displayName
      .toLowerCase()
      .split(/[^a-z0-9.]+/)
      .filter(Boolean)
      .sort()
      .join("-");
    const prev = bestByModel.get(key);
    if (!prev || score > prev.score) {
      const openWeight = Boolean(r.os_model) || isLikelyOpenWeight(displayName, r.model_org);
      const modelId = openWeight ? matchLocalModelId(displayName, catalog) : undefined;
      bestByModel.set(key, {
        name: displayName,
        vendor: r.model_org || r.agent_org || "Unknown",
        score: Math.round(score * 10) / 10,
        openWeight,
        ...(modelId ? { modelId } : {}),
        ...(r.agent ? { note: r.agent } : {}),
      });
    }
  }

  const entries = [...bestByModel.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, 15);

  if (entries.length < 5) throw new Error(`Sanity check failed: only ${entries.length} SWE-bench rows`);

  const minScore = Math.min(...entries.map((e) => e.score));
  const maxScore = Math.max(...entries.map((e) => e.score));

  return {
    updatedAt: latestDate || TODAY,
    footnote: "自动同步 SWE-bench 官方仓库 Verified 榜单，按各模型最高通过率去重排名。",
    minAxis: Math.max(0, Math.floor((minScore - 8) / 5) * 5),
    maxAxis: Math.min(100, Math.ceil((maxScore + 4) / 5) * 5),
    entries,
  };
}

function parseSimpleCsv(csvText) {
  const lines = csvText.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((s) => s.trim());
  return lines.slice(1).map((line) => {
    const cols = line.split(",");
    const row = {};
    headers.forEach((h, i) => {
      row[h] = (cols[i] ?? "").trim();
    });
    return row;
  });
}

function prettyLiveBenchName(raw) {
  return raw
    .replace(/-\d{4}-\d{2}-\d{2}/g, "")
    .replace(/-\d{8}/g, "")
    .replace(/-thinking(-auto|-64k)?/gi, " (Thinking)")
    .replace(/-(xhigh|high|medium|low)-effort/gi, (_, e) => ` (${e})`)
    .replace(/(\d)-(\d)/g, "$1.$2")
    .replace(/-/g, " ")
    .replace(/\b([a-z])/g, (m) => m.toUpperCase())
    .replace(/\bGpt\b/g, "GPT")
    .replace(/\bGlm\b/g, "GLM")
    .replace(/\bDeepseek\b/g, "DeepSeek")
    .replace(/\bQwen(\d)/g, "Qwen$1")
    .trim();
}

function inferVendorFromModel(raw) {
  const s = raw.toLowerCase();
  if (s.includes("claude")) return "Anthropic";
  if (s.includes("gpt") || /^o[134]\b/.test(s)) return "OpenAI";
  if (s.includes("gemini") || s.includes("gemma")) return "Google";
  if (s.includes("deepseek")) return "DeepSeek";
  if (s.includes("qwen")) return "Alibaba";
  if (s.includes("glm")) return "Z.ai";
  if (s.includes("kimi")) return "Moonshot";
  if (s.includes("llama")) return "Meta";
  if (s.includes("mistral") || s.includes("devstral")) return "Mistral AI";
  if (s.includes("grok")) return "xAI";
  if (s.includes("minimax")) return "MiniMax";
  return "Other";
}

/** 2. LiveBench (official LiveBench/livebench.github.io latest CSV + categories JSON) */
async function fetchLiveBench(catalog) {
  const files = await fetchJson(
    "https://api.github.com/repos/LiveBench/livebench.github.io/contents/public",
    ghHeaders(),
  );
  const tables = files
    .filter((f) => /^table_\d{4}_\d{2}_\d{2}\.csv$/.test(f.name))
    .map((f) => f.name)
    .sort();
  const cats = files
    .filter((f) => /^categories_\d{4}_\d{2}_\d{2}\.json$/.test(f.name))
    .map((f) => f.name)
    .sort();

  const newestTable = tables.at(-1);
  const newestCats = cats.at(-1);
  if (!newestTable || !newestCats) throw new Error("No LiveBench table/categories files found");

  const [csvText, catMap] = await Promise.all([
    fetchText(`https://raw.githubusercontent.com/LiveBench/livebench.github.io/main/public/${newestTable}`),
    fetchJson(`https://raw.githubusercontent.com/LiveBench/livebench.github.io/main/public/${newestCats}`),
  ]);

  const rows = parseSimpleCsv(csvText);
  const scored = [];

  for (const row of rows) {
    const rawName = row.model;
    if (!rawName) continue;

    const catAverages = [];
    for (const taskCols of Object.values(catMap)) {
      if (!Array.isArray(taskCols)) continue;
      const vals = taskCols
        .map((col) => Number(row[col]))
        .filter((v) => Number.isFinite(v));
      if (vals.length > 0) {
        catAverages.push(vals.reduce((a, b) => a + b, 0) / vals.length);
      }
    }
    if (catAverages.length < 4) continue;

    const globalAvg = Math.round((catAverages.reduce((a, b) => a + b, 0) / catAverages.length) * 10) / 10;
    if (!Number.isFinite(globalAvg) || globalAvg <= 0 || globalAvg > 100) continue;

    const vendor = inferVendorFromModel(rawName);
    const openWeight = isLikelyOpenWeight(rawName, vendor);
    const modelId = openWeight ? matchLocalModelId(rawName, catalog) : undefined;

    scored.push({
      name: prettyLiveBenchName(rawName),
      vendor,
      score: globalAvg,
      openWeight,
      ...(modelId ? { modelId } : {}),
    });
  }

  // Keep top 15 overall (plus ensure top open-weight models appear if close)
  const sorted = scored.sort((a, b) => b.score - a.score);
  const top12 = sorted.slice(0, 12);
  const extraOpen = sorted
    .slice(12)
    .filter((x) => x.openWeight)
    .slice(0, 4);
  const entries = [...top12, ...extraOpen].sort((a, b) => b.score - a.score);

  if (entries.length < 5) throw new Error(`Sanity check failed: only ${entries.length} LiveBench rows`);

  const dateMatch = newestTable.match(/(\d{4})_(\d{2})_(\d{2})/);
  const updatedAt = dateMatch ? `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}` : TODAY;
  const minScore = Math.min(...entries.map((e) => e.score));
  const maxScore = Math.max(...entries.map((e) => e.score));

  return {
    updatedAt,
    footnote: `自动解析 LiveBench 官方仓库最新题库（${newestTable}），按 ${Object.keys(catMap).length} 大类均值计算综合分。`,
    minAxis: Math.max(0, Math.floor((minScore - 8) / 5) * 5),
    maxAxis: Math.min(100, Math.ceil((maxScore + 4) / 5) * 5),
    entries,
  };
}

/** 3. Artificial Analysis API v2 (optional — runs automatically when ARTIFICIAL_ANALYSIS_API_KEY is set) */
async function fetchArtificialAnalysis(catalog) {
  const apiKey = process.env.ARTIFICIAL_ANALYSIS_API_KEY;
  if (!apiKey) return null;

  const json = await fetchJson("https://artificialanalysis.ai/api/v2/data/llms/models", {
    "x-api-key": apiKey,
  });
  const list = Array.isArray(json?.data) ? json.data : [];
  const scored = [];

  for (const item of list) {
    const score = Number(item?.evaluations?.artificial_analysis_intelligence_index);
    if (!Number.isFinite(score) || score <= 0 || score > 100) continue;
    const name = String(item.name || item.slug || "").trim();
    const vendor = String(item?.model_creator?.name || "Unknown");
    const openWeight = isLikelyOpenWeight(name, vendor);
    const modelId = openWeight ? matchLocalModelId(`${item.slug || ""} ${name}`, catalog) : undefined;
    scored.push({
      name,
      vendor,
      score: Math.round(score * 10) / 10,
      openWeight,
      ...(modelId ? { modelId } : {}),
    });
  }

  const sorted = scored.sort((a, b) => b.score - a.score);
  const top10 = sorted.slice(0, 10);
  const extraOpen = sorted
    .slice(10)
    .filter((x) => x.openWeight)
    .slice(0, 6);
  const entries = [...top10, ...extraOpen].sort((a, b) => b.score - a.score);

  if (entries.length < 5) throw new Error(`Sanity check failed: only ${entries.length} AA API rows`);

  const maxScore = Math.max(...entries.map((e) => e.score));
  return {
    updatedAt: TODAY,
    footnote: "通过 Artificial Analysis 官方 Developer API v2 自动同步最新综合智力指数。",
    minAxis: 0,
    maxAxis: Math.min(100, Math.ceil((maxScore + 5) / 5) * 5),
    entries,
  };
}

/** 4. Optional HuggingFace downloads/likes refresher (enable with --hf) */
async function updateHuggingFaceStats() {
  const src = await fs.readFile(MODELS_INDEX_PATH, "utf8");
  const prev = JSON.parse(await fs.readFile(HF_STATS_PATH, "utf8"));
  const repoPairs = [];
  const regex = /id:\s*"([^"]+)"[\s\S]{0,600}?url:\s*"https:\/\/huggingface\.co\/([^/"]+\/[^/"]+)"/g;
  let m;
  while ((m = regex.exec(src)) !== null) {
    repoPairs.push({ id: m[1], repo: m[2] });
  }

  const headers = process.env.HF_TOKEN ? { authorization: `Bearer ${process.env.HF_TOKEN}` } : {};
  let updated = 0;

  // Small batches to be polite to HuggingFace API
  const BATCH = 6;
  for (let i = 0; i < repoPairs.length; i += BATCH) {
    const chunk = repoPairs.slice(i, i + BATCH);
    await Promise.all(
      chunk.map(async ({ id, repo }) => {
        try {
          const data = await fetchJson(`https://huggingface.co/api/models/${repo}`, headers);
          if (typeof data.downloads === "number" && typeof data.likes === "number") {
            prev[id] = { downloads: data.downloads, likes: data.likes };
            updated++;
          }
        } catch {
          // Keep previous stats on individual repo timeout/404
        }
      }),
    );
  }

  if (updated > 0) {
    await fs.writeFile(HF_STATS_PATH, `${JSON.stringify(prev, null, 2)}\n`, "utf8");
  }
  return { updated, total: repoPairs.length };
}

function buildRecentChanges(snapshot) {
  const changes = [];
  const swe = snapshot.boards.swebench;
  if (swe?.entries?.length) {
    const top = swe.entries[0];
    const topOpen = swe.entries.find((e) => e.openWeight);
    changes.push({
      site: "SWE-bench Verified",
      date: swe.updatedAt,
      headline: `${top.name} 领跑 (${top.score}%)`,
      detail: topOpen
        ? `开源代表 ${topOpen.name} 达 ${topOpen.score}%，已自动同步官方仓库最新验证记录。`
        : "已自动同步 SWE-bench 官方仓库 Verified 最新软件工程修复榜单。",
      sourceUrl: "https://www.swebench.com",
    });
  }

  const lb = snapshot.boards.livebench;
  if (lb?.entries?.length) {
    const top = lb.entries[0];
    const topOpen = lb.entries.find((e) => e.openWeight);
    changes.push({
      site: "LiveBench",
      date: lb.updatedAt,
      headline: `${top.name} 综合 ${top.score}%`,
      detail: topOpen
        ? `最新防污染题库中，开源权重 ${topOpen.name} 取得 ${topOpen.score}% 综合均分。`
        : "已自动同步 LiveBench 官方最新月度题库综合均分。",
      sourceUrl: "https://livebench.ai",
    });
  }

  const aa = snapshot.boards["aa-intelligence"];
  changes.push({
    site: "Artificial Analysis",
    date: aa?.updatedAt || TODAY,
    headline: aa?.entries?.length
      ? `${aa.entries[0].name} 综合指数 ${aa.entries[0].score}`
      : "Kimi K3.1 Pro / DeepSeek V4.1 领跑开源 v5",
    detail: "综合代码、数学与科学推理的 Intelligence Index，点击开源模型可直达显存测算。",
    sourceUrl: "https://artificialanalysis.ai/models/releases",
  });

  const lm = snapshot.boards.lmarena;
  if (lm?.entries?.length) {
    const top = lm.entries[0];
    const topOpen = lm.entries.find((e) => e.openWeight);
    changes.push({
      site: "LMArena (Chatbot Arena)",
      date: lm.updatedAt,
      headline: `${top.name} (${top.score} Elo)`,
      detail: topOpen
        ? `开源梯队 ${topOpen.name} 达 ${topOpen.score} Elo，紧追 1500+ 闭源旗舰梯队。`
        : "全球用户双盲投票统计的文本对话偏好天梯。",
      sourceUrl: "https://lmarena.ai",
    });
  }

  return changes;
}

async function main() {
  const withHf = process.argv.includes("--hf");
  const snapshot = JSON.parse(await fs.readFile(SNAPSHOT_PATH, "utf8"));
  const catalog = await loadCatalogIndex();

  console.log(`[update-leaderboards] Loaded ${catalog.length} local models from catalog.`);

  const tasks = [
    { key: "swebench", label: "SWE-bench Verified", fn: () => fetchSweBenchVerified(catalog) },
    { key: "livebench", label: "LiveBench", fn: () => fetchLiveBench(catalog) },
    { key: "aa-intelligence", label: "Artificial Analysis API", fn: () => fetchArtificialAnalysis(catalog) },
  ];

  let anyUpdated = false;
  for (const t of tasks) {
    try {
      const result = await t.fn();
      if (!result) {
        console.log(`  - [SKIP] ${t.label} (API key not configured; keeping existing snapshot)`);
        continue;
      }
      snapshot.boards[t.key] = { ...snapshot.boards[t.key], ...result };
      anyUpdated = true;
      console.log(`  - [OK]   ${t.label}: ${result.entries.length} entries (updatedAt=${result.updatedAt})`);
    } catch (err) {
      console.warn(`  - [KEEP] ${t.label} failed (${err.message}); preserved previous snapshot.`);
    }
  }

  if (anyUpdated) {
    snapshot.generatedAt = TODAY;
    snapshot.recentChanges = buildRecentChanges(snapshot);
    await fs.writeFile(SNAPSHOT_PATH, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
    console.log(`[update-leaderboards] Snapshot saved -> ${path.relative(ROOT, SNAPSHOT_PATH)}`);
  } else {
    console.log("[update-leaderboards] No leaderboard boards changed.");
  }

  if (withHf) {
    try {
      const hfRes = await updateHuggingFaceStats();
      console.log(`  - [OK]   HuggingFace stats: refreshed ${hfRes.updated}/${hfRes.total} models.`);
    } catch (err) {
      console.warn(`  - [KEEP] HuggingFace stats failed (${err.message}).`);
    }
  }
}

main().catch((err) => {
  console.error("[update-leaderboards] Fatal error:", err);
  process.exit(1);
});
