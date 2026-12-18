"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const aiKeyPool = require("../src/services/ai/aiKeyPoolService");
const copilot = require("../src/services/ai/lifecareCopilotService");
const { RULES } = require("../src/config/accessRules");

test("encryptSecret & decryptSecret mã hoá AES-256-GCM và giải mã khớp 100%", () => {
  const raw = "AIzaSyDemoSecretToken1234567890XYZ";
  const enc = aiKeyPool.encryptSecret(raw);
  assert.notEqual(enc, raw);
  assert.equal(enc.split(":").length, 3);
  assert.equal(aiKeyPool.decryptSecret(enc), raw);
  assert.equal(aiKeyPool.maskKey(raw), "AIzaSy...0XYZ");
});

test("classifyProviderError phân loại đúng 429 RPM, Daily Quota, 401/403 Invalid và 503", () => {
  const rpm = aiKeyPool.classifyProviderError(429, "Resource exhausted: rate limit exceeded");
  assert.equal(rpm.nextStatus, aiKeyPool.KEY_STATUS.COOLDOWN);
  assert.equal(rpm.rotate, true);
  assert.ok(rpm.cooldownMs >= 60000);

  const daily = aiKeyPool.classifyProviderError(429, "You exceeded your current quota per day");
  assert.equal(daily.nextStatus, aiKeyPool.KEY_STATUS.EXHAUSTED);
  assert.equal(daily.rotate, true);

  const invalid = aiKeyPool.classifyProviderError(403, "API_KEY_INVALID: key expired");
  assert.equal(invalid.nextStatus, aiKeyPool.KEY_STATUS.INVALID);
  assert.equal(invalid.rotate, true);

  const transient = aiKeyPool.classifyProviderError(503, "Service unavailable");
  assert.equal(transient.nextStatus, aiKeyPool.KEY_STATUS.COOLDOWN);
  assert.equal(transient.rotate, true);
});

test("callGeminiWithRotation tự động xoay sang key #3 khi key #1 dính 429 và key #2 dính 401 hết hạn", async () => {
  const failedRecords = [];
  const succeededIds = [];

  const mockFetch = async (url) => {
    if (url.includes("KEY_ONE_429")) {
      return {
        ok: false,
        status: 429,
        text: async () => JSON.stringify({ error: { message: "RESOURCE_EXHAUSTED: rate limit" } }),
      };
    }
    if (url.includes("KEY_TWO_401")) {
      return {
        ok: false,
        status: 401,
        text: async () => JSON.stringify({ error: { message: "API_KEY_INVALID" } }),
      };
    }
    if (url.includes("KEY_THREE_OK")) {
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            candidates: [{ content: { parts: [{ text: "Xin chào từ Life Care AI!" }] } }],
          }),
      };
    }
    throw new Error("Unexpected key");
  };

  const res = await aiKeyPool.callGeminiWithRotation({
    contents: [{ role: "user", parts: [{ text: "Xin chào" }] }],
    fetchImpl: mockFetch,
    candidatesOverride: [
      { id: 1, label: "Key #1", apiKey: "KEY_ONE_429", modelName: "gemini-2.5-flash" },
      { id: 2, label: "Key #2", apiKey: "KEY_TWO_401", modelName: "gemini-2.5-flash" },
      { id: 3, label: "Key #3", apiKey: "KEY_THREE_OK", modelName: "gemini-2.5-flash" },
    ],
    recordHooks: {
      recordSuccess: async (id) => succeededIds.push(id),
      recordFailure: async (id, status, msg) => {
        failedRecords.push({ id, status });
        return aiKeyPool.classifyProviderError(status, msg);
      },
    },
  });

  assert.equal(res.ok, true);
  assert.equal(res.text, "Xin chào từ Life Care AI!");
  assert.equal(res.keyId, 3);
  assert.equal(res.rotatedCount, 2);
  assert.deepEqual(succeededIds, [3]);
  assert.equal(failedRecords.length, 2);
  assert.equal(failedRecords[0].id, 1);
  assert.equal(failedRecords[1].id, 2);
});

test("callGeminiWithRotation trả ALL_KEYS_EXHAUSTED khi toàn bộ pool đều lỗi", async () => {
  const mockFetch = async () => ({
    ok: false,
    status: 429,
    text: async () => JSON.stringify({ error: { message: "RESOURCE_EXHAUSTED" } }),
  });

  const res = await aiKeyPool.callGeminiWithRotation({
    contents: [{ role: "user", parts: [{ text: "test" }] }],
    fetchImpl: mockFetch,
    candidatesOverride: [
      { id: 10, label: "Key A", apiKey: "KEY_A", modelName: "gemini-2.5-flash" },
      { id: 11, label: "Key B", apiKey: "KEY_B", modelName: "gemini-2.5-flash" },
    ],
    recordHooks: {
      recordSuccess: async () => {},
      recordFailure: async (id, status, msg) => aiKeyPool.classifyProviderError(status, msg),
    },
  });

  assert.equal(res.ok, false);
  assert.equal(res.reason, "ALL_KEYS_EXHAUSTED");
  assert.equal(res.attempts.length, 2);
});

test("detectRedFlag nhận diện tức thì dấu hiệu cấp cứu và bỏ qua LLM", async () => {
  assert.ok(copilot.detectRedFlag("Tôi bị đau thắt ngực dữ dội lan tay trái"));
  assert.ok(copilot.detectRedFlag("Bố tôi bị méo miệng nói ngọng đột ngột"));
  assert.equal(copilot.detectRedFlag("Tôi bị ho nhẹ 2 ngày"), null);

  const res = await copilot.chat({ message: "Tôi bị đau ngực dữ dội, khó thở dữ dội" });
  assert.equal(res.modelUsed, "safety-rule");
  assert.ok(res.cards && res.cards.emergency);
  assert.equal(res.cards.emergency.emergencyPhone, "115");
});

test("accessRules bảo vệ toàn bộ route /api/admin/ai-keys bằng settings:manage", () => {
  const adminKeyRules = RULES.filter(([, path]) => path.startsWith("/api/admin/ai-keys"));
  assert.equal(adminKeyRules.length, 7);
  for (const [, , access] of adminKeyRules) {
    assert.ok(Array.isArray(access) && access.includes("settings:manage"));
  }
});
