import test from "node:test";
import assert from "node:assert/strict";
import worker, { verificar } from "./worker.js";

const env = {
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "test-key",
};

test("consulta apenas a tabela de atividade", async () => {
  await verificar(env, async (url, options) => {
    assert.equal(url.pathname, "/rest/v1/inventory_activity_check");
    assert.equal(url.searchParams.get("select"), "id");
    assert.equal(url.searchParams.get("limit"), "1");
    assert.equal(options.headers.apikey, "test-key");
    return Response.json([{ id: true }]);
  });
});

test("propaga falhas HTTP e respostas inesperadas", async () => {
  await assert.rejects(
    verificar(env, async () => new Response(null, { status: 503 })),
  );
  await assert.rejects(verificar(env, async () => Response.json([])));
});

test("o handler agendado está disponível", () => {
  assert.equal(typeof worker.scheduled, "function");
});
