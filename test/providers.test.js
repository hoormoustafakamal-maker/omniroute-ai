import test from "node:test";
import assert from "node:assert/strict";
import { loadProviders, resolveProvider } from "../src/providers.js";

test("loads configured providers", () => {
  const providers = loadProviders({
    OMNIROUTE_PROVIDERS: "openai, local",
    OMNIROUTE_OPENAI_URL: "https://api.openai.com/v1/",
    OMNIROUTE_OPENAI_API_KEY: "test-key",
    OMNIROUTE_OPENAI_MODELS: "gpt-4o-mini",
    OMNIROUTE_LOCAL_URL: "http://localhost:11434/v1",
    OMNIROUTE_LOCAL_API_KEY: "local-key"
  });

  assert.equal(providers.length, 2);
  assert.equal(providers[0].baseUrl, "https://api.openai.com/v1");
  assert.deepEqual(providers[0].models, ["gpt-4o-mini"]);
});

test("resolves provider by model", () => {
  const providers = [
    { name: "openai", models: ["gpt-4o-mini"] },
    { name: "local", models: [] }
  ];

  assert.equal(resolveProvider(providers, "gpt-4o-mini").name, "openai");
  assert.equal(resolveProvider(providers, "llama3", "local").name, "local");
});

test("falls back to provider supporting the model", () => {
  const providers = [
    { name: "openai", models: ["gpt-4o-mini"] },
    { name: "local", models: [] }
  ];

  assert.equal(resolveProvider(providers, "llama3").name, "local");
});
