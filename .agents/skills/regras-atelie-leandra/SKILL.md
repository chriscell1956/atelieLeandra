---
name: regras-atelie-leandra
description: Guia prático de manutenção, API PHP, Catálogo Google Drive, MCP OAuth 2.1 e deploy seguro na Hostinger para o projeto Ateliê Leandra Ribeiro.
---

# Regras e Fluxo de Manutenção — Ateliê Leandra Ribeiro

Use esta skill sempre que for alterar telas administrativas, endpoints da API PHP, integração com Google Drive, ferramentas do servidor MCP ou publicar atualizações em `https://atelie.painelshop.top`.

## 1. Estrutura Principal do Projeto
- **Frontend (`client/`):** React + TypeScript + Vite + Tailwind (`wood`/`gold`).
  - Rotas em `client/src/App.tsx`.
  - Cliente HTTP e upload com compressão WebP em `client/src/lib/api.ts`.
  - Navegação mobile estilo aplicativo do Admin em `client/src/components/AdminMobileNav.tsx`.
  - Seletor de fotos do Google Drive em `client/src/components/DrivePickerModal.tsx`.
- **Backend (`server-php/`):** PHP 8.3 + MySQL PDO em `server-php/api/index.php`.
  - `ensureSchema(PDO $pdo)` cria/migra tabelas automaticamente (`users`, `products`, `carousel_slides`, `feedbacks`, `access_logs`, `raw_materials`, `product_materials`, `purchases`, `cash_flow`, `orders`, `shopping_reminders`, `oauth_clients`, `oauth_codes`, `oauth_tokens`).
  - Credenciais ficam apenas em `server-php/api/config.php` (gitignored).

## 2. Catálogo no Google Drive
- Pasta pública compartilhada: `1jHiyBUpXEFPclJkXGX3B58-9v0kuQaN9` (`Atelie Leandra - Catalogo de Fotos`).
- O endpoint `GET /api/drive-catalog` lê ao vivo via `embeddedfolderview` e usa `server-php/api/drive_catalog.json` como fallback.
- Se novas fotos forem enviadas em lote ao Drive via `gdrive`, atualize `server-php/api/drive_catalog.json` se desejar manter o fallback sincronizado.

## 3. Servidor MCP + OAuth 2.1 (`/api/mcp`)
- Endpoint MCP: `https://atelie.painelshop.top/api/mcp` (JSON-RPC 2.0 Streamable HTTP).
- Descoberta pública sem autenticação:
  - `/.well-known/oauth-protected-resource` (RFC 9728)
  - `/.well-known/oauth-authorization-server` e `/.well-known/openid-configuration` (RFC 8414)
  - `/api/oauth/register` (RFC 7591), `/api/oauth/authorize` (OAuth 2.1 + Firebase/Admin), `/api/oauth/token` (PKCE `S256` + `refresh_token`).
- Ao adicionar uma nova ferramenta MCP em `server-php/api/index.php`, adicione tanto no array `$tools` (`tools/list`) quanto no bloco `tools/call`.

## 4. Checklist de Build, Deploy Seguro e Validação
1. Compilar o frontend:
   ```powershell
   cd client; npm run build
   ```
2. Montar o pacote `.zip` completo em local temporário fora do Git (ex.: `_deploy_tmp.zip` na raiz, removendo logo após o deploy) contendo:
   - `client/dist/*` na raiz
   - `server-php/.htaccess`
   - `server-php/api/index.php`
   - `server-php/api/config.php`
   - `server-php/api/drive_catalog.json`
   - `server-php/uploads/*`
3. Publicar via `hostinger-hosting` (`hosting_deploy`, `type: "static"`, `domain: "atelie.painelshop.top"`).
4. Remover `_deploy_tmp.zip` após o deploy.
5. Validar após publicar:
   - `GET https://atelie.painelshop.top/api/health` → `200 OK`
   - `GET https://atelie.painelshop.top/.well-known/oauth-protected-resource` → `200 OK`
   - `POST https://atelie.painelshop.top/api/mcp` sem token → `401` com header `WWW-Authenticate`.
6. Commitar e enviar alterações de código para `origin/main` (sem incluir `config.php` ou arquivos temporários).
