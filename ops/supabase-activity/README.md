# Verificação do Supabase

Um Worker da Cloudflare consulta a tabela `inventory_activity_check` a cada seis horas, em UTC. A tabela contém apenas um indicador booleano, com leitura anônima e sem acesso ao inventário.

O Worker usa os bindings `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY`. O cron configurado na Cloudflare é `0 */6 * * *`. O Supabase considera a atividade ao avaliar pausas no plano gratuito, mas não garante disponibilidade contínua.

Para testar o código localmente, execute `node --test ops/supabase-activity/worker.test.mjs` na raiz do projeto.

A configuração de publicação está em `wrangler.jsonc`. A chave publicável é cadastrada no binding secreto `SUPABASE_PUBLISHABLE_KEY` da Cloudflare. Os registros de execução ficam nos logs do Worker.
