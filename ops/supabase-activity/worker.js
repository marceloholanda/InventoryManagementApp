export async function verificar(env, fetcher = fetch) {
  const url = new URL("/rest/v1/inventory_activity_check", env.SUPABASE_URL);
  url.searchParams.set("select", "id");
  url.searchParams.set("limit", "1");
  const response = await fetcher(url, {
    headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY },
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Supabase HTTP " + response.status);
  const rows = await response.json();
  if (!Array.isArray(rows) || rows.length !== 1 || rows[0].id !== true)
    throw new Error("Resposta inesperada do Supabase");
}

export default {
  async scheduled(_event, env) {
    try {
      await verificar(env);
      console.log(JSON.stringify({ event: "supabase_activity", status: "ok" }));
    } catch (error) {
      console.error(
        JSON.stringify({ event: "supabase_activity", status: "error" }),
      );
      throw error;
    }
  },
};
