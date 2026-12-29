# Regras Permanentes — Ateliê Leandra Ribeiro

## Contexto e Regras de Negócio (Cartonagem e Encadernação)
- **Sem baixa automática de insumos:** Materiais líquidos ou variáveis (cola, tinta, papelão, fita) não devem ter desconto automático por receita/peça. O controle é feito por:
  1. **Compras e Notas Fiscais** (`/admin/insumos`): histórico de preços, fornecedores e comprovantes (com opção de lançar saída automática no Fluxo de Caixa).
  2. **Lembretes de Compra** (`/admin/lista-compras`): anotações rápidas do que está acabando no ateliê + envio para WhatsApp.
  3. **Fluxo de Caixa** (`/admin/financeiro`): entradas, saídas, saldo do mês e comprovantes.
  4. **Pedidos e Encomendas** (`/admin/pedidos`): status, código de rastreio dos Correios, mensagens prontas de WhatsApp (cobrança/Pix, pedido pronto, rastreio) e lançamento direto no caixa.
- **Contas Administradoras:** `leandraribeiro.lr.lr@gmail.com` e `christianorgdo1@gmail.com` (login via e-mail/senha ou Google via Firebase Auth).

## Padrões de Interface e Celular (Mobile-First)
- **Identidade Visual:** Manter a paleta `wood` / `gold` do Tailwind (`client/tailwind.config.js`).
- **Navegação estilo App no Admin:** Manter a barra inferior fixa (`client/src/components/AdminMobileNav.tsx`) nas rotas `/admin/*`, com `pb-24 md:pb-6` no container principal para não encobrir botões no celular.
- **Botão Flutuante do WhatsApp:** Deve permanecer oculto dentro das rotas `/admin/*` (`client/src/components/WhatsAppButton.tsx`).
- **Imagens e Comprovantes:** Sempre enviar arquivos via `/api/upload` (`uploadImage` em `client/src/lib/api.ts`) ou vincular pelo seletor do Google Drive (`DrivePickerModal.tsx`). Nunca gravar `base64` gigante no banco de dados.

## Arquitetura, Segurança e Deploy na Hostinger
- **Produção:** `https://atelie.painelshop.top` (PHP 8.3 + MySQL na Hostinger + frontend React/Vite).
- **Segredos:** Nunca commitar nem exibir `server-php/api/config.php`, tokens, senhas ou chaves de banco.
- **Regra Crítica de Deploy (`hosting_deploy`):** Como `hosting_deploy` substitui o diretório do site, o pacote `.zip` de publicação **sempre** deve reunir:
  - `client/dist/*` na raiz
  - `server-php/.htaccess`
  - `server-php/api/index.php`
  - `server-php/api/config.php`
  - `server-php/api/drive_catalog.json`
  - `server-php/uploads/*`
- **Apache / OAuth 2.1 / MCP:** Manter em `server-php/.htaccess` o repasse do cabeçalho `Authorization` (`E=HTTP_AUTHORIZATION`) e o roteamento de `^\.well-known/(.*)$` antes do fallback SPA (`index.html`), garantindo a descoberta OAuth 2.1 (RFC 9728 / RFC 8414 / RFC 7591) para `/api/mcp`.
