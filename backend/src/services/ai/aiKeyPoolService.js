"use strict";

const crypto = require("crypto");
const db = require("../../models/index");
const logger = require("../../utils/logger");

const KEY_STATUS = {
  ACTIVE: "ACTIVE",
  COOLDOWN: "COOLDOWN",
  EXHAUSTED: "EXHAUSTED",
  INVALID: "INVALID",
  DISABLED: "DISABLED",
};

const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const FALLBACK_MODELS = [
  DEFAULT_MODEL,
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-2.5-flash-lite",
  "gemini-2.5-flash",
].filter((v, i, arr) => v && arr.indexOf(v) === i);

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const RPM_COOLDOWN_MS = 65 * 1000;
const DAILY_COOLDOWN_MS = 6 * 60 * 60 * 1000;
const TRANSIENT_COOLDOWN_MS = 20 * 1000;

function deriveEncKey() {
  const secret =
    process.env.AI_KEY_ENC_SECRET ||
    process.env.JWT_SECRET ||
    "lifecare-fallback-enc-secret-change-in-prod";
  return crypto.scryptSync(String(secret), "lifecare-ai-key-pool-v1", 32);
}

function encryptSecret(plain) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", deriveEncKey(), iv);
  const enc = Buffer.concat([cipher.update(String(plain), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64")}:${tag.toString("base64")}:${enc.toString("base64")}`;
}

function decryptSecret(payload) {
  const parts = String(payload || "").split(":");
  if (parts.length !== 3) throw new Error("Invalid encrypted key format");
  const iv = Buffer.from(parts[0], "base64");
  const tag = Buffer.from(parts[1], "base64");
  const enc = Buffer.from(parts[2], "base64");
  const decipher = crypto.createDecipheriv("aes-256-gcm", deriveEncKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
}

function maskKey(raw) {
  const s = String(raw || "").trim();
  if (s.length <= 10) return `${s.slice(0, 3)}***${s.slice(-2)}`;
  return `${s.slice(0, 6)}...${s.slice(-4)}`;
}

function classifyProviderError(statusCode, rawMessage = "") {
  const msg = String(rawMessage || "").toLowerCase();
  const code = Number(statusCode) || 0;

  if (
    code === 401 ||
    code === 403 ||
    msg.includes("api_key_invalid") ||
    msg.includes("api key not valid") ||
    msg.includes("api key expired") ||
    msg.includes("permission_denied") ||
    msg.includes("invalid api key")
  ) {
    return {
      nextStatus: KEY_STATUS.INVALID,
      cooldownMs: 0,
      rotate: true,
      reason: "API key không hợp lệ hoặc đã hết hạn",
    };
  }

  if (
    code === 429 ||
    msg.includes("resource_exhausted") ||
    msg.includes("quota") ||
    msg.includes("rate limit") ||
    msg.includes("too many requests")
  ) {
    const isDaily =
      msg.includes("per day") ||
      msg.includes("daily") ||
      msg.includes("exceeded your current quota") ||
      msg.includes("billing");
    return {
      nextStatus: isDaily ? KEY_STATUS.EXHAUSTED : KEY_STATUS.COOLDOWN,
      cooldownMs: isDaily ? DAILY_COOLDOWN_MS : RPM_COOLDOWN_MS,
      rotate: true,
      reason: isDaily
        ? "Hết hạn mức trong ngày (tự xoay sang key khác)"
        : "Chạm giới hạn tần suất 429 (tạm nghỉ 65s, tự xoay key)",
    };
  }

  if (code >= 500 || code === 408 || msg.includes("timeout") || msg.includes("fetch failed")) {
    return {
      nextStatus: KEY_STATUS.COOLDOWN,
      cooldownMs: TRANSIENT_COOLDOWN_MS,
      rotate: true,
      reason: `Lỗi tạm thời từ nhà cung cấp (${code || "network"})`,
    };
  }

  return {
    nextStatus: KEY_STATUS.ACTIVE,
    cooldownMs: 0,
    rotate: false,
    reason: rawMessage || `Lỗi HTTP ${code}`,
  };
}

function sanitizeKeyRow(row) {
  const plain = typeof row.get === "function" ? row.get({ plain: true }) : row;
  const now = Date.now();
  let effectiveStatus = plain.status;
  if (
    (plain.status === KEY_STATUS.COOLDOWN || plain.status === KEY_STATUS.EXHAUSTED) &&
    plain.cooldownUntil &&
    new Date(plain.cooldownUntil).getTime() <= now
  ) {
    effectiveStatus = KEY_STATUS.ACTIVE;
  }
  return {
    id: Number(plain.id),
    provider: plain.provider,
    label: plain.label,
    keyMasked: plain.keyMasked,
    modelName: plain.modelName,
    priority: Number(plain.priority),
    status: effectiveStatus,
    cooldownUntil: effectiveStatus === KEY_STATUS.ACTIVE ? null : plain.cooldownUntil,
    requestCount: Number(plain.requestCount || 0),
    successCount: Number(plain.successCount || 0),
    errorCount: Number(plain.errorCount || 0),
    lastUsedAt: plain.lastUsedAt,
    lastError: plain.lastError,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
}

async function listKeys({ provider } = {}) {
  const where = provider ? { provider: String(provider).toUpperCase() } : {};
  const rows = await db.AiApiKey.findAll({
    where,
    order: [
      ["priority", "ASC"],
      ["id", "ASC"],
    ],
  });
  const items = rows.map(sanitizeKeyRow);
  const summary = {
    total: items.length,
    active: items.filter((k) => k.status === KEY_STATUS.ACTIVE).length,
    cooldown: items.filter((k) => k.status === KEY_STATUS.COOLDOWN).length,
    exhausted: items.filter((k) => k.status === KEY_STATUS.EXHAUSTED).length,
    invalid: items.filter((k) => k.status === KEY_STATUS.INVALID).length,
    disabled: items.filter((k) => k.status === KEY_STATUS.DISABLED).length,
    envFallbackConfigured: Boolean((process.env.GEMINI_API_KEY || "").trim()),
  };
  return { items, summary };
}

async function createKey({
  label,
  apiKey,
  provider = "GEMINI",
  modelName = DEFAULT_MODEL,
  priority = 100,
  createdBy = null,
}) {
  const raw = String(apiKey || "").trim();
  if (raw.length < 10) {
    const err = new Error("API key không hợp lệ (quá ngắn)");
    err.statusCode = 400;
    throw err;
  }
  const cleanLabel = String(label || "").trim() || `Gemini Key ${maskKey(raw)}`;
  const row = await db.AiApiKey.create({
    provider: String(provider || "GEMINI").toUpperCase(),
    label: cleanLabel.slice(0, 120),
    keyEncrypted: encryptSecret(raw),
    keyMasked: maskKey(raw),
    modelName: String(modelName || DEFAULT_MODEL).trim().slice(0, 80),
    priority: Number.isFinite(Number(priority)) ? Number(priority) : 100,
    status: KEY_STATUS.ACTIVE,
    createdBy,
  });
  return sanitizeKeyRow(row);
}

async function bulkCreateKeys({
  keys = [],
  provider = "GEMINI",
  modelName = DEFAULT_MODEL,
  createdBy = null,
}) {
  if (!Array.isArray(keys) || keys.length === 0) {
    const err = new Error("Danh sách API key trống");
    err.statusCode = 400;
    throw err;
  }
  const created = [];
  for (let i = 0; i < keys.length; i += 1) {
    const entry = typeof keys[i] === "string" ? { apiKey: keys[i] } : keys[i] || {};
    const raw = String(entry.apiKey || "").trim();
    if (raw.length < 10) continue;
    const item = await createKey({
      label: entry.label || `Key #${i + 1} (${maskKey(raw)})`,
      apiKey: raw,
      provider,
      modelName: entry.modelName || modelName,
      priority: entry.priority !== undefined ? entry.priority : 100 + i * 10,
      createdBy,
    });
    created.push(item);
  }
  return created;
}

async function updateKey(id, patch = {}) {
  const row = await db.AiApiKey.findByPk(id);
  if (!row) {
    const err = new Error("Không tìm thấy API key");
    err.statusCode = 404;
    throw err;
  }
  const updates = {};
  if (patch.label !== undefined) updates.label = String(patch.label).trim().slice(0, 120);
  if (patch.modelName !== undefined) updates.modelName = String(patch.modelName).trim().slice(0, 80);
  if (patch.priority !== undefined && Number.isFinite(Number(patch.priority))) {
    updates.priority = Number(patch.priority);
  }
  if (patch.status && Object.values(KEY_STATUS).includes(patch.status)) {
    updates.status = patch.status;
    if (patch.status === KEY_STATUS.ACTIVE) {
      updates.cooldownUntil = null;
      updates.lastError = null;
    }
  }
  if (patch.apiKey && String(patch.apiKey).trim().length >= 10) {
    const raw = String(patch.apiKey).trim();
    updates.keyEncrypted = encryptSecret(raw);
    updates.keyMasked = maskKey(raw);
    updates.status = KEY_STATUS.ACTIVE;
    updates.cooldownUntil = null;
    updates.lastError = null;
  }
  await db.AiApiKey.update(updates, { where: { id } });
  const updated = await db.AiApiKey.findByPk(id);
  return sanitizeKeyRow(updated);
}

async function deleteKey(id) {
  const count = await db.AiApiKey.destroy({ where: { id } });
  if (!count) {
    const err = new Error("Không tìm thấy API key");
    err.statusCode = 404;
    throw err;
  }
  return { deleted: true, id: Number(id) };
}

async function resetKey(id) {
  return updateKey(id, { status: KEY_STATUS.ACTIVE });
}

/**
 * Lấy danh sách ứng viên key theo thứ tự ưu tiên + least-recently-used.
 * Tự hồi phục các key COOLDOWN/EXHAUSTED đã hết thời gian chờ.
 */
async function acquireCandidateKeys(provider = "GEMINI") {
  const candidates = [];
  const now = new Date();
  try {
    const rows = await db.AiApiKey.findAll({
      where: { provider: String(provider).toUpperCase() },
      order: [
        ["priority", "ASC"],
        ["lastUsedAt", "ASC"],
        ["id", "ASC"],
      ],
    });

    for (const row of rows) {
      if (row.status === KEY_STATUS.DISABLED || row.status === KEY_STATUS.INVALID) {
        continue;
      }
      if (
        (row.status === KEY_STATUS.COOLDOWN || row.status === KEY_STATUS.EXHAUSTED) &&
        row.cooldownUntil &&
        new Date(row.cooldownUntil).getTime() > now.getTime()
      ) {
        continue;
      }
      try {
        const plain = decryptSecret(row.keyEncrypted);
        if (plain) {
          candidates.push({
            id: Number(row.id),
            label: row.label,
            apiKey: plain,
            modelName: row.modelName || DEFAULT_MODEL,
            source: "db",
          });
        }
      } catch (decErr) {
        logger.error(`[AiKeyPool] Lỗi giải mã key #${row.id}: ${decErr.message}`);
      }
    }
  } catch (dbErr) {
    logger.warn(`[AiKeyPool] Không thể đọc bảng ai_api_keys: ${dbErr.message}`);
  }

  const envKey = (process.env.GEMINI_API_KEY || "").trim();
  if (envKey && !candidates.some((c) => c.apiKey === envKey)) {
    candidates.push({
      id: null,
      label: "ENV Fallback Key",
      apiKey: envKey,
      modelName: DEFAULT_MODEL,
      source: "env",
    });
  }

  return candidates;
}

async function recordSuccess(keyId) {
  if (!keyId) return;
  try {
    const row = await db.AiApiKey.findByPk(keyId);
    if (!row) return;
    await db.AiApiKey.update(
      {
        status: KEY_STATUS.ACTIVE,
        cooldownUntil: null,
        lastError: null,
        lastUsedAt: new Date(),
        requestCount: Number(row.requestCount || 0) + 1,
        successCount: Number(row.successCount || 0) + 1,
      },
      { where: { id: keyId } }
    );
  } catch (e) {
    logger.warn(`[AiKeyPool] recordSuccess error: ${e.message}`);
  }
}

async function recordFailure(keyId, statusCode, errorMessage) {
  const verdict = classifyProviderError(statusCode, errorMessage);
  if (!keyId) return verdict;
  try {
    const row = await db.AiApiKey.findByPk(keyId);
    if (!row) return verdict;
    const cooldownUntil = verdict.cooldownMs ? new Date(Date.now() + verdict.cooldownMs) : null;
    await db.AiApiKey.update(
      {
        status: verdict.nextStatus,
        cooldownUntil,
        lastUsedAt: new Date(),
        lastError: String(errorMessage || verdict.reason).slice(0, 490),
        requestCount: Number(row.requestCount || 0) + 1,
        errorCount: Number(row.errorCount || 0) + 1,
      },
      { where: { id: keyId } }
    );
  } catch (e) {
    logger.warn(`[AiKeyPool] recordFailure error: ${e.message}`);
  }
  return verdict;
}

async function invokeGeminiRest({
  apiKey,
  modelName,
  contents,
  systemInstruction,
  generationConfig,
  fetchImpl = global.fetch,
  timeoutMs = 25000,
}) {
  const url = `${GEMINI_BASE}/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const body = {
    contents,
    generationConfig: {
      temperature: 0.35,
      topP: 0.85,
      maxOutputTokens: 2048,
      ...(generationConfig || {}),
    },
    safetySettings: [
      { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_ONLY_HIGH" },
      { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_ONLY_HIGH" },
      { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_ONLY_HIGH" },
      { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_ONLY_HIGH" },
    ],
  };
  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const textBody = await res.text();
    let json = null;
    try {
      json = JSON.parse(textBody);
    } catch (_) {
      json = null;
    }
    if (!res.ok) {
      const errMsg =
        (json && json.error && json.error.message) ||
        textBody.slice(0, 260) ||
        `HTTP ${res.status}`;
      const err = new Error(errMsg);
      err.statusCode = res.status;
      throw err;
    }
    const candidate = json && Array.isArray(json.candidates) ? json.candidates[0] : null;
    const parts = candidate && candidate.content && Array.isArray(candidate.content.parts)
      ? candidate.content.parts
      : [];
    const outputText = parts.map((p) => p.text || "").join("").trim();
    if (!outputText) {
      const err = new Error("Empty response from Gemini");
      err.statusCode = 502;
      throw err;
    }
    return outputText;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Gọi Gemini với tự động xoay vòng toàn bộ pool token + fallback model.
 * Nếu key hiện tại 429 / hết hạn / lỗi mạng -> đánh dấu cooldown/invalid và xoay ngay sang key kế tiếp.
 */
async function callGeminiWithRotation({
  contents,
  systemInstruction,
  generationConfig,
  fetchImpl = global.fetch,
  candidatesOverride = null,
  recordHooks = null,
}) {
  const candidates = candidatesOverride || (await acquireCandidateKeys("GEMINI"));
  if (!candidates.length) {
    return {
      ok: false,
      reason: "NO_ACTIVE_KEYS",
      attempts: [],
    };
  }

  const onSuccess = (recordHooks && recordHooks.recordSuccess) || recordSuccess;
  const onFailure = (recordHooks && recordHooks.recordFailure) || recordFailure;
  const attempts = [];

  for (const cand of candidates) {
    const modelsToTry = [cand.modelName, ...FALLBACK_MODELS].filter(
      (m, idx, arr) => m && arr.indexOf(m) === idx
    );

    let keyFailedPermanentlyOrQuota = false;
    for (const modelName of modelsToTry) {
      try {
        const text = await invokeGeminiRest({
          apiKey: cand.apiKey,
          modelName,
          contents,
          systemInstruction,
          generationConfig,
          fetchImpl,
        });
        await onSuccess(cand.id);
        return {
          ok: true,
          text,
          modelUsed: modelName,
          keyId: cand.id,
          keyLabel: cand.label,
          rotatedCount: attempts.length,
        };
      } catch (err) {
        const statusCode = err.statusCode || (err.name === "AbortError" ? 408 : 500);
        const msg = err.message || String(err);
        attempts.push({
          keyId: cand.id,
          label: cand.label,
          modelName,
          statusCode,
          error: msg.slice(0, 180),
        });

        // Nếu model không tồn tại hoặc đã ngừng hỗ trợ (404 / no longer available), thử model fallback mới hơn trên cùng key
        const lowerMsg = msg.toLowerCase();
        if (
          statusCode === 404 ||
          lowerMsg.includes("not found") ||
          lowerMsg.includes("no longer available") ||
          lowerMsg.includes("deprecated")
        ) {
          continue;
        }

        const verdict = await onFailure(cand.id, statusCode, msg);
        logger.warn(
          `[AiKeyPool] Key "${cand.label}" (${modelName}) lỗi ${statusCode} -> ${verdict.nextStatus}: ${msg.slice(0, 140)}`
        );
        if (verdict.rotate) {
          keyFailedPermanentlyOrQuota = true;
          break; // xoay sang key tiếp theo trong pool ngay lập tức
        }
        break;
      }
    }

    if (!keyFailedPermanentlyOrQuota) {
      continue;
    }
  }

  return {
    ok: false,
    reason: "ALL_KEYS_EXHAUSTED",
    attempts,
  };
}

async function testKey(id, fetchImpl = global.fetch) {
  const row = await db.AiApiKey.findByPk(id);
  if (!row) {
    const err = new Error("Không tìm thấy API key");
    err.statusCode = 404;
    throw err;
  }
  const apiKey = decryptSecret(row.keyEncrypted);
  const modelsToTry = [row.modelName, ...FALLBACK_MODELS].filter(
    (m, i, arr) => m && arr.indexOf(m) === i
  );
  const started = Date.now();
  let lastErr = null;

  for (const modelName of modelsToTry) {
    try {
      await invokeGeminiRest({
        apiKey,
        modelName,
        contents: [{ role: "user", parts: [{ text: "Reply OK" }] }],
        generationConfig: { maxOutputTokens: 8, temperature: 0 },
        fetchImpl,
        timeoutMs: 12000,
      });
      if (modelName !== row.modelName) {
        await db.AiApiKey.update({ modelName }, { where: { id: row.id } });
      }
      await recordSuccess(row.id);
      const updated = await db.AiApiKey.findByPk(id);
      return {
        ok: true,
        modelUsed: modelName,
        latencyMs: Date.now() - started,
        key: sanitizeKeyRow(updated),
      };
    } catch (err) {
      lastErr = err;
      const lowerMsg = String(err.message || "").toLowerCase();
      if (
        err.statusCode === 404 ||
        lowerMsg.includes("not found") ||
        lowerMsg.includes("no longer available") ||
        lowerMsg.includes("deprecated")
      ) {
        continue;
      }
      break;
    }
  }

  const statusCode = (lastErr && lastErr.statusCode) || 500;
  const errMsg = (lastErr && lastErr.message) || "Không thể kết nối Gemini API";
  const verdict = await recordFailure(row.id, statusCode, errMsg);
  const updated = await db.AiApiKey.findByPk(id);
  return {
    ok: false,
    latencyMs: Date.now() - started,
    statusCode,
    error: errMsg,
    verdict,
    key: sanitizeKeyRow(updated),
  };
}

module.exports = {
  KEY_STATUS,
  DEFAULT_MODEL,
  FALLBACK_MODELS,
  encryptSecret,
  decryptSecret,
  maskKey,
  classifyProviderError,
  listKeys,
  createKey,
  bulkCreateKeys,
  updateKey,
  deleteKey,
  resetKey,
  acquireCandidateKeys,
  recordSuccess,
  recordFailure,
  callGeminiWithRotation,
  testKey,
};
