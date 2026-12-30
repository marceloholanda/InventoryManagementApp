# Inventário BNB

Aplicação de estoque em português com React, Vite e Supabase. A paisagem aparece na tela de entrada. O painel usa fundo sólido. A página inicial exige autenticação por e-mail e senha. A conta autenticada vê apenas os próprios dados.

## Operação

- Consulte o saldo no painel e nos filtros de estoque. O limite mínimo é configurado por produto.
- Use **Entrada** para receber unidades ou cadastrar um produto com a primeira nota fiscal. **Saída** exige um item ativo com saldo disponível.
- Em **Histórico**, abra os detalhes para registrar observações, corrigir a quantidade ou estornar um lançamento com justificativa. Os lançamentos originais permanecem na base.
- Em **Estoque**, use a edição para arquivar um produto. O filtro **Arquivado** permite reativá-lo.
- O gráfico mensal conta lançamentos por data da movimentação. O relatório soma os valores com sinal, inclusive estornos. A visão geral considera o estoque ativo.
- Em **Minha conta**, é possível atualizar os dados, alterar a senha e sair. **Alterar senha** também fica na tela de entrada e em `/#alterar-senha`. Informe a senha atual e confirme a nova para entrar com ela.

## Desenvolvimento

Use Node.js 22 e execute `npm ci`. Copie `.env.example` para `.env.local` e informe apenas a URL e a chave publicável do projeto em `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`. Inicie com `npm run dev`.

As verificações locais são `npm run typecheck`, `npm test` e `npm run build`. Para o teste de interface, instale o Chromium com `npx playwright install chromium` e execute `npm run test:e2e`.

## Dados e publicação

As migrações em `supabase/migrations` definem o modelo de estoque. As tabelas usam RLS por proprietário. As operações que modificam saldos são funções transacionais no banco. A API pública delega as gravações a funções privadas que conferem a identidade de quem está conectado. As sessões antigas de autenticação não são necessárias para a migração.

A Cloudflare Pages acompanha o ramo `main`, executa `npm run build` e serve `dist`. As versões de prévia e produção usam variáveis configuradas no serviço. O repositório não contém os dados operacionais, as credenciais da operadora ou os backups.

## Atividade automática

O Worker em `ops/supabase-activity` consulta uma tabela exclusiva do Supabase a cada seis horas. Consulte o README dessa pasta para detalhes.
