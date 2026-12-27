<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require_once __DIR__ . '/config.php';

define('ADMIN_EMAILS', ['leandraribeiro.lr.lr@gmail.com', 'christianorgdo1@gmail.com']);

function isAdminEmail(string $email): bool {
    return in_array(strtolower(trim($email)), ADMIN_EMAILS, true);
}

function jsonResponse($data, int $status = 200): void {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function getPdo(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
        ensureSchema($pdo);
    }
    return $pdo;
}

function ensureSchema(PDO $pdo): void {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS users (
            id VARCHAR(64) PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255) NOT NULL UNIQUE,
            phone VARCHAR(64) DEFAULT '',
            password_hash VARCHAR(255) NOT NULL,
            role VARCHAR(20) NOT NULL DEFAULT 'user',
            created_at DATETIME NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS products (
            id VARCHAR(64) PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            price DECIMAL(10,2) NOT NULL DEFAULT 0,
            category VARCHAR(100) NOT NULL DEFAULT 'Geral',
            is_highlight TINYINT(1) NOT NULL DEFAULT 0,
            image_url TEXT,
            images JSON,
            description TEXT,
            stock INT NOT NULL DEFAULT 0,
            code INT DEFAULT NULL,
            details JSON,
            created_at DATETIME NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS carousel_slides (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            subtitle TEXT,
            image TEXT NOT NULL,
            button_text VARCHAR(100) DEFAULT 'Ver Mais',
            link VARCHAR(255) DEFAULT '',
            created_at DATETIME NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS feedbacks (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) DEFAULT 'Anônimo',
            email VARCHAR(255) DEFAULT '',
            message TEXT NOT NULL,
            rating INT NOT NULL DEFAULT 5,
            created_at DATETIME NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS access_logs (
            id INT AUTO_INCREMENT PRIMARY KEY,
            product_id VARCHAR(64) NOT NULL,
            product_name VARCHAR(255) NOT NULL,
            user_email VARCHAR(255) DEFAULT NULL,
            visited_at DATETIME NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS raw_materials (
            id VARCHAR(64) PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            photo_url TEXT,
            unit VARCHAR(50) DEFAULT 'unidade',
            unit_size DECIMAL(10,2) DEFAULT NULL,
            last_cost DECIMAL(10,2) NOT NULL DEFAULT 0,
            average_cost DECIMAL(10,2) NOT NULL DEFAULT 0,
            last_supplier VARCHAR(255) DEFAULT NULL,
            created_at DATETIME NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS product_materials (
            id VARCHAR(64) PRIMARY KEY,
            product_id VARCHAR(64) NOT NULL,
            material_id VARCHAR(64) NOT NULL,
            quantity_used DECIMAL(10,3) NOT NULL DEFAULT 1
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS purchases (
            id VARCHAR(64) PRIMARY KEY,
            material_id VARCHAR(64) NOT NULL,
            price DECIMAL(10,2) NOT NULL,
            quantity DECIMAL(10,3) NOT NULL,
            supplier VARCHAR(255) DEFAULT NULL,
            receipt_url TEXT DEFAULT NULL,
            notes TEXT,
            created_at DATETIME NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS cash_flow (
            id VARCHAR(64) PRIMARY KEY,
            type VARCHAR(20) NOT NULL,
            category VARCHAR(100) NOT NULL,
            description VARCHAR(255) NOT NULL,
            amount DECIMAL(10,2) NOT NULL,
            entry_date DATE NOT NULL,
            payment_method VARCHAR(50) DEFAULT 'Pix',
            receipt_url TEXT DEFAULT NULL,
            order_id VARCHAR(64) DEFAULT NULL,
            created_at DATETIME NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS orders (
            id VARCHAR(64) PRIMARY KEY,
            customer_name VARCHAR(255) NOT NULL,
            customer_phone VARCHAR(64) DEFAULT '',
            items_summary TEXT NOT NULL,
            total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
            paid_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
            status VARCHAR(40) NOT NULL DEFAULT 'orcamento',
            delivery_type VARCHAR(30) DEFAULT 'correios',
            tracking_code VARCHAR(100) DEFAULT '',
            due_date DATE DEFAULT NULL,
            notes TEXT,
            created_at DATETIME NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS shopping_reminders (
            id VARCHAR(64) PRIMARY KEY,
            item_name VARCHAR(255) NOT NULL,
            quantity_note VARCHAR(100) DEFAULT '',
            supplier_note VARCHAR(255) DEFAULT '',
            priority VARCHAR(20) DEFAULT 'normal',
            is_done TINYINT(1) NOT NULL DEFAULT 0,
            created_at DATETIME NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS oauth_clients (
            client_id VARCHAR(100) PRIMARY KEY,
            client_name VARCHAR(255) NOT NULL,
            redirect_uris JSON NOT NULL,
            client_secret_hash VARCHAR(255) DEFAULT NULL,
            token_endpoint_auth_method VARCHAR(50) DEFAULT 'none',
            created_at DATETIME NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS oauth_codes (
            code VARCHAR(128) PRIMARY KEY,
            client_id VARCHAR(100) NOT NULL,
            user_email VARCHAR(255) NOT NULL,
            redirect_uri TEXT NOT NULL,
            code_challenge VARCHAR(255) DEFAULT '',
            code_challenge_method VARCHAR(20) DEFAULT 'S256',
            scope VARCHAR(255) DEFAULT 'mcp:tools',
            resource VARCHAR(255) DEFAULT '',
            expires_at DATETIME NOT NULL,
            used TINYINT(1) NOT NULL DEFAULT 0
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS oauth_tokens (
            token_hash VARCHAR(128) PRIMARY KEY,
            refresh_token_hash VARCHAR(128) DEFAULT NULL,
            client_id VARCHAR(100) NOT NULL,
            user_email VARCHAR(255) NOT NULL,
            scope VARCHAR(255) DEFAULT 'mcp:tools',
            resource VARCHAR(255) DEFAULT '',
            expires_at DATETIME NOT NULL,
            created_at DATETIME NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ");

    // Safe migrations for existing purchases table
    try { $pdo->exec("ALTER TABLE purchases ADD COLUMN receipt_url TEXT DEFAULT NULL"); } catch (Throwable $e) {}
    try { $pdo->exec("ALTER TABLE purchases ADD COLUMN notes TEXT"); } catch (Throwable $e) {}
}

function base64UrlEncode(string $data): string {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64UrlDecode(string $data): string {
    return base64_decode(strtr($data, '-_', '+/'));
}

function createToken(array $payload): string {
    $header = base64UrlEncode(json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
    $payload['exp'] = time() + 60 * 60 * 24 * 30; // 30 days
    $body = base64UrlEncode(json_encode($payload));
    $sig = base64UrlEncode(hash_hmac('sha256', "$header.$body", JWT_SECRET, true));
    return "$header.$body.$sig";
}

function getAuthUser(): ?array {
    $authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (!$authHeader && function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        foreach ($headers as $k => $v) {
            if (strtolower($k) === 'authorization') {
                $authHeader = $v;
                break;
            }
        }
    }
    if (!preg_match('/Bearer\s+(.+)/i', $authHeader, $m)) {
        return null;
    }
    $parts = explode('.', trim($m[1]));
    if (count($parts) !== 3) return null;
    [$header, $body, $sig] = $parts;
    $expected = base64UrlEncode(hash_hmac('sha256', "$header.$body", JWT_SECRET, true));
    if (!hash_equals($expected, $sig)) return null;
    $data = json_decode(base64UrlDecode($body), true);
    if (!$data || ($data['exp'] ?? 0) < time()) return null;
    return $data;
}

function requireAdmin(): array {
    $user = getAuthUser();
    if (!$user || ($user['role'] ?? '') !== 'admin') {
        jsonResponse(['error' => 'Acesso restrito à administradora.'], 403);
    }
    return $user;
}

function getJsonBody(): array {
    $raw = file_get_contents('php://input');
    $decoded = json_decode($raw ?: '{}', true);
    return is_array($decoded) ? $decoded : [];
}

function uuidV4(): string {
    $data = random_bytes(16);
    $data[6] = chr((ord($data[6]) & 0x0f) | 0x40);
    $data[8] = chr((ord($data[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
}

function mapProductRow(array $row): array {
    $row['price'] = (float)$row['price'];
    $row['is_highlight'] = (bool)$row['is_highlight'];
    $row['stock'] = (int)$row['stock'];
    $row['code'] = $row['code'] !== null ? (int)$row['code'] : null;
    $row['images'] = $row['images'] ? json_decode($row['images'], true) : [];
    $row['details'] = $row['details'] ? json_decode($row['details'], true) : [];
    return $row;
}

$route = trim($_GET['route'] ?? '', '/');
$method = $_SERVER['REQUEST_METHOD'];
$parts = $route === '' ? [] : explode('/', $route);
$resource = $parts[0] ?? '';
$id = $parts[1] ?? null;

try {
    $pdo = getPdo();

    // HEALTH
    if ($resource === '' || $resource === 'health') {
        jsonResponse(['ok' => true, 'service' => 'Atelie Leandra API']);
    }

    // ONE-TIME IMPORT FROM SUPABASE SNAPSHOT
    if ($resource === 'import-supabase' && $method === 'GET') {
        $expected = hash_hmac('sha256', 'import-supabase', JWT_SECRET);
        if (!hash_equals($expected, $_GET['token'] ?? '')) {
            jsonResponse(['error' => 'Unauthorized'], 403);
        }
        $file = __DIR__ . '/import_supabase.json';
        if (!file_exists($file)) {
            jsonResponse(['error' => 'Import file not found'], 404);
        }
        $payload = json_decode(file_get_contents($file), true) ?: [];
        $products = $payload['products'] ?? [];
        $slides = $payload['slides'] ?? [];

        $pdo->exec('DELETE FROM products');
        $pdo->exec('DELETE FROM carousel_slides');

        $pStmt = $pdo->prepare('INSERT INTO products (id, name, price, category, is_highlight, image_url, images, description, stock, code, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
        foreach ($products as $p) {
            $pStmt->execute([
                $p['id'] ?? uuidV4(),
                $p['name'] ?? '',
                (float)($p['price'] ?? 0),
                $p['category'] ?: 'Linha Baby',
                !empty($p['is_highlight']) ? 1 : 0,
                $p['image_url'] ?? '',
                json_encode($p['images'] ?? []),
                $p['description'] ?? '',
                isset($p['stock']) ? (int)$p['stock'] : 0,
                isset($p['code']) ? (int)$p['code'] : null,
                json_encode($p['details'] ?? new stdClass()),
                isset($p['created_at']) ? date('Y-m-d H:i:s', strtotime($p['created_at'])) : date('Y-m-d H:i:s'),
            ]);
        }

        $sStmt = $pdo->prepare('INSERT INTO carousel_slides (title, subtitle, image, button_text, link, created_at) VALUES (?, ?, ?, ?, ?, ?)');
        foreach ($slides as $s) {
            $sStmt->execute([
                $s['title'] ?? '',
                $s['subtitle'] ?? '',
                $s['image'] ?? '',
                $s['button_text'] ?? 'Ver Mais',
                $s['link'] ?? '',
                isset($s['created_at']) ? date('Y-m-d H:i:s', strtotime($s['created_at'])) : date('Y-m-d H:i:s'),
            ]);
        }

        jsonResponse(['ok' => true, 'products' => count($products), 'slides' => count($slides)]);
    }

    // AUTH
    if ($resource === 'auth') {
        $action = $parts[1] ?? '';

        if ($action === 'signup' && $method === 'POST') {
            $b = getJsonBody();
            $email = strtolower(trim($b['email'] ?? ''));
            $password = $b['password'] ?? '';
            $name = trim($b['name'] ?? '');
            $phone = trim($b['phone'] ?? '');

            if (!$email || strlen($password) < 6 || !$name) {
                jsonResponse(['error' => 'Preencha nome, e-mail e senha (mínimo 6 caracteres).'], 400);
            }

            $stmt = $pdo->prepare('SELECT id FROM users WHERE email = ?');
            $stmt->execute([$email]);
            if ($stmt->fetch()) {
                jsonResponse(['error' => 'Este e-mail já está cadastrado.'], 409);
            }

            $uid = uuidV4();
            $role = isAdminEmail($email) ? 'admin' : 'user';
            $hash = password_hash($password, PASSWORD_DEFAULT);

            $ins = $pdo->prepare('INSERT INTO users (id, name, email, phone, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
            $ins->execute([$uid, $name, $email, $phone, $hash, $role, date('Y-m-d H:i:s')]);

            $userObj = ['id' => $uid, 'email' => $email, 'name' => $name, 'role' => $role];
            jsonResponse(['user' => $userObj, 'token' => createToken($userObj)], 201);
        }

        if ($action === 'login' && $method === 'POST') {
            $b = getJsonBody();
            $email = strtolower(trim($b['email'] ?? ''));
            $password = $b['password'] ?? '';

            $stmt = $pdo->prepare('SELECT * FROM users WHERE email = ?');
            $stmt->execute([$email]);
            $u = $stmt->fetch();

            if (!$u || !password_verify($password, $u['password_hash'])) {
                jsonResponse(['error' => 'E-mail ou senha inválidos.'], 401);
            }

            $role = isAdminEmail($email) ? 'admin' : ($u['role'] ?: 'user');
            $userObj = ['id' => $u['id'], 'email' => $u['email'], 'name' => $u['name'], 'role' => $role];
            jsonResponse(['user' => $userObj, 'token' => createToken($userObj)]);
        }

        if ($action === 'me' && $method === 'GET') {
            $user = getAuthUser();
            if (!$user) jsonResponse(['user' => null]);
            jsonResponse(['user' => [
                'id' => $user['id'],
                'email' => $user['email'],
                'name' => $user['name'],
                'role' => $user['role'],
            ]]);
        }

        if ($action === 'firebase' && $method === 'POST') {
            $b = getJsonBody();
            $idToken = trim($b['idToken'] ?? '');
            if (!$idToken) {
                jsonResponse(['error' => 'Token do Firebase não enviado.'], 400);
            }

            $apiKey = defined('FIREBASE_API_KEY') ? FIREBASE_API_KEY : '';
            if (!$apiKey) {
                jsonResponse(['error' => 'FIREBASE_API_KEY não configurada no servidor.'], 500);
            }

            $ch = curl_init('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' . urlencode($apiKey));
            curl_setopt_array($ch, [
                CURLOPT_POST => true,
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
                CURLOPT_POSTFIELDS => json_encode(['idToken' => $idToken]),
                CURLOPT_TIMEOUT => 10,
            ]);
            $resp = curl_exec($ch);
            $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            curl_close($ch);

            $lookup = json_decode($resp ?: '{}', true);
            $fbUser = $lookup['users'][0] ?? null;
            if ($httpCode !== 200 || !$fbUser || empty($fbUser['email'])) {
                jsonResponse(['error' => 'Não foi possível validar o login com o Google/Firebase.'], 401);
            }

            $email = strtolower(trim($fbUser['email']));
            $name = trim($fbUser['displayName'] ?? ($b['name'] ?? 'Usuário'));
            $role = isAdminEmail($email) ? 'admin' : 'user';

            $stmt = $pdo->prepare('SELECT * FROM users WHERE email = ?');
            $stmt->execute([$email]);
            $existing = $stmt->fetch();

            if ($existing) {
                $uid = $existing['id'];
                if ($existing['role'] !== $role) {
                    $pdo->prepare('UPDATE users SET role = ? WHERE id = ?')->execute([$role, $uid]);
                }
                $name = $existing['name'] ?: $name;
            } else {
                $uid = uuidV4();
                $hash = password_hash(bin2hex(random_bytes(16)), PASSWORD_DEFAULT);
                $ins = $pdo->prepare('INSERT INTO users (id, name, email, phone, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
                $ins->execute([$uid, $name, $email, '', $hash, $role, date('Y-m-d H:i:s')]);
            }

            $userObj = ['id' => $uid, 'email' => $email, 'name' => $name, 'role' => $role];
            jsonResponse(['user' => $userObj, 'token' => createToken($userObj)]);
        }
    }

    // PRODUCTS
    if ($resource === 'products') {
        if ($method === 'GET') {
            if ($id) {
                $stmt = $pdo->prepare('SELECT * FROM products WHERE id = ?');
                $stmt->execute([$id]);
                $row = $stmt->fetch();
                if (!$row) jsonResponse(['error' => 'Produto não encontrado'], 404);
                jsonResponse(mapProductRow($row));
            }
            $highlight = isset($_GET['highlight']) && $_GET['highlight'] === '1';
            $sql = $highlight
                ? 'SELECT * FROM products WHERE is_highlight = 1 ORDER BY created_at DESC'
                : 'SELECT * FROM products ORDER BY created_at DESC';
            $rows = $pdo->query($sql)->fetchAll();
            jsonResponse(array_map('mapProductRow', $rows));
        }

        if ($method === 'POST' || $method === 'PUT') {
            requireAdmin();
            $b = getJsonBody();
            $pid = $id ?: ($b['id'] ?? uuidV4());

            $stmt = $pdo->prepare('SELECT id, created_at, code FROM products WHERE id = ?');
            $stmt->execute([$pid]);
            $existing = $stmt->fetch();

            $code = isset($b['code']) && $b['code'] !== '' ? (int)$b['code'] : ($existing['code'] ?? null);
            if (!$code) {
                $maxCode = (int)$pdo->query('SELECT COALESCE(MAX(code), 100) FROM products')->fetchColumn();
                $code = max(101, $maxCode + 1);
            }

            $imagesJson = json_encode($b['images'] ?? []);
            $detailsJson = json_encode($b['details'] ?? new stdClass());
            $createdAt = $existing['created_at'] ?? date('Y-m-d H:i:s');

            if ($existing) {
                $upd = $pdo->prepare('UPDATE products SET name=?, price=?, category=?, is_highlight=?, image_url=?, images=?, description=?, stock=?, code=?, details=? WHERE id=?');
                $upd->execute([
                    $b['name'] ?? '',
                    (float)($b['price'] ?? 0),
                    $b['category'] ?? 'Geral',
                    !empty($b['is_highlight']) ? 1 : 0,
                    $b['image_url'] ?? '',
                    $imagesJson,
                    $b['description'] ?? '',
                    (int)($b['stock'] ?? 0),
                    $code,
                    $detailsJson,
                    $pid,
                ]);
            } else {
                $ins = $pdo->prepare('INSERT INTO products (id, name, price, category, is_highlight, image_url, images, description, stock, code, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
                $ins->execute([
                    $pid,
                    $b['name'] ?? '',
                    (float)($b['price'] ?? 0),
                    $b['category'] ?? 'Geral',
                    !empty($b['is_highlight']) ? 1 : 0,
                    $b['image_url'] ?? '',
                    $imagesJson,
                    $b['description'] ?? '',
                    (int)($b['stock'] ?? 0),
                    $code,
                    $detailsJson,
                    $createdAt,
                ]);
            }

            $stmt = $pdo->prepare('SELECT * FROM products WHERE id = ?');
            $stmt->execute([$pid]);
            jsonResponse(mapProductRow($stmt->fetch()));
        }

        if ($method === 'DELETE' && $id) {
            requireAdmin();
            $pdo->prepare('DELETE FROM products WHERE id = ?')->execute([$id]);
            jsonResponse(['ok' => true]);
        }
    }

    // CAROUSEL SLIDES
    if ($resource === 'slides') {
        if ($method === 'GET') {
            $rows = $pdo->query('SELECT * FROM carousel_slides ORDER BY id ASC')->fetchAll();
            jsonResponse($rows);
        }
        if ($method === 'POST') {
            requireAdmin();
            $b = getJsonBody();
            $ins = $pdo->prepare('INSERT INTO carousel_slides (title, subtitle, image, button_text, link, created_at) VALUES (?, ?, ?, ?, ?, ?)');
            $ins->execute([
                $b['title'] ?? '',
                $b['subtitle'] ?? '',
                $b['image'] ?? '',
                $b['button_text'] ?? 'Ver Mais',
                $b['link'] ?? '',
                date('Y-m-d H:i:s'),
            ]);
            jsonResponse(['id' => $pdo->lastInsertId()], 201);
        }
        if ($method === 'PUT' && $id) {
            requireAdmin();
            $b = getJsonBody();
            $fields = [];
            $vals = [];
            foreach (['title', 'subtitle', 'image', 'button_text', 'link'] as $k) {
                if (array_key_exists($k, $b)) {
                    $fields[] = "$k = ?";
                    $vals[] = $b[$k];
                }
            }
            if ($fields) {
                $vals[] = $id;
                $pdo->prepare('UPDATE carousel_slides SET ' . implode(', ', $fields) . ' WHERE id = ?')->execute($vals);
            }
            jsonResponse(['ok' => true]);
        }
        if ($method === 'DELETE' && $id) {
            requireAdmin();
            $pdo->prepare('DELETE FROM carousel_slides WHERE id = ?')->execute([$id]);
            jsonResponse(['ok' => true]);
        }
    }

    // USERS (ADMIN)
    if ($resource === 'users' && $method === 'GET') {
        requireAdmin();
        $rows = $pdo->query('SELECT id, name, email, phone, role, created_at FROM users ORDER BY created_at DESC')->fetchAll();
        jsonResponse($rows);
    }

    // FEEDBACKS
    if ($resource === 'feedbacks') {
        if ($method === 'GET') {
            requireAdmin();
            $rows = $pdo->query('SELECT * FROM feedbacks ORDER BY created_at DESC LIMIT 20')->fetchAll();
            jsonResponse($rows);
        }
        if ($method === 'POST') {
            $b = getJsonBody();
            $ins = $pdo->prepare('INSERT INTO feedbacks (name, email, message, rating, created_at) VALUES (?, ?, ?, ?, ?)');
            $ins->execute([
                $b['name'] ?? 'Anônimo',
                $b['email'] ?? '',
                $b['message'] ?? '',
                (int)($b['rating'] ?? 5),
                date('Y-m-d H:i:s'),
            ]);
            jsonResponse(['ok' => true], 201);
        }
    }

    // ACCESS LOGS
    if ($resource === 'logs') {
        if ($method === 'GET') {
            requireAdmin();
            $rows = $pdo->query('SELECT * FROM access_logs ORDER BY visited_at DESC LIMIT 50')->fetchAll();
            jsonResponse($rows);
        }
        if ($method === 'POST') {
            $b = getJsonBody();
            $user = getAuthUser();
            $ins = $pdo->prepare('INSERT INTO access_logs (product_id, product_name, user_email, visited_at) VALUES (?, ?, ?, ?)');
            $ins->execute([
                $b['product_id'] ?? '',
                $b['product_name'] ?? '',
                $user['email'] ?? ($b['user_email'] ?? null),
                date('Y-m-d H:i:s'),
            ]);
            jsonResponse(['ok' => true], 201);
        }
    }

    // RAW MATERIALS
    if ($resource === 'materials') {
        requireAdmin();
        if ($method === 'GET') {
            $rows = $pdo->query('SELECT * FROM raw_materials ORDER BY name ASC')->fetchAll();
            foreach ($rows as &$r) {
                $r['unit_size'] = $r['unit_size'] !== null ? (float)$r['unit_size'] : null;
                $r['last_cost'] = (float)$r['last_cost'];
                $r['average_cost'] = (float)$r['average_cost'];
            }
            jsonResponse($rows);
        }
        if ($method === 'POST') {
            $b = getJsonBody();
            $mid = uuidV4();
            $ins = $pdo->prepare('INSERT INTO raw_materials (id, name, photo_url, unit, unit_size, last_cost, average_cost, last_supplier, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
            $ins->execute([
                $mid,
                $b['name'] ?? '',
                $b['photo_url'] ?? null,
                $b['unit'] ?? 'unidade',
                isset($b['unit_size']) && $b['unit_size'] !== '' ? (float)$b['unit_size'] : null,
                (float)($b['last_cost'] ?? 0),
                (float)($b['average_cost'] ?? ($b['last_cost'] ?? 0)),
                $b['last_supplier'] ?? null,
                date('Y-m-d H:i:s'),
            ]);
            jsonResponse(['id' => $mid], 201);
        }
        if ($method === 'PUT' && $id) {
            $b = getJsonBody();
            $upd = $pdo->prepare('UPDATE raw_materials SET last_cost = ?, last_supplier = ? WHERE id = ?');
            $upd->execute([
                (float)($b['last_cost'] ?? 0),
                $b['last_supplier'] ?? null,
                $id,
            ]);
            jsonResponse(['ok' => true]);
        }
    }

    // PURCHASES
    if ($resource === 'purchases') {
        requireAdmin();
        if ($method === 'GET') {
            $rows = $pdo->query('
                SELECT p.*, rm.name AS material_name, rm.unit AS material_unit
                FROM purchases p
                LEFT JOIN raw_materials rm ON rm.id = p.material_id
                ORDER BY p.created_at DESC
                LIMIT 100
            ')->fetchAll();
            foreach ($rows as &$r) {
                $r['price'] = (float)$r['price'];
                $r['quantity'] = (float)$r['quantity'];
            }
            jsonResponse($rows);
        }
        if ($method === 'POST') {
            $b = getJsonBody();
            $pid = uuidV4();
            $price = (float)($b['price'] ?? 0);
            $supplier = $b['supplier'] ?? null;
            $receiptUrl = $b['receipt_url'] ?? null;
            $notes = $b['notes'] ?? null;
            $ins = $pdo->prepare('INSERT INTO purchases (id, material_id, price, quantity, supplier, receipt_url, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
            $ins->execute([
                $pid,
                $b['material_id'] ?? '',
                $price,
                (float)($b['quantity'] ?? 1),
                $supplier,
                $receiptUrl,
                $notes,
                date('Y-m-d H:i:s'),
            ]);
            if (!empty($b['add_to_cash_flow']) && $price > 0) {
                $cfId = uuidV4();
                $matName = trim($b['material_name'] ?? 'Insumo');
                $desc = "Compra: $matName" . ($supplier ? " ($supplier)" : '');
                $pdo->prepare('INSERT INTO cash_flow (id, type, category, description, amount, entry_date, payment_method, receipt_url, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
                    ->execute([$cfId, 'saida', 'Compra de Material', $desc, $price, date('Y-m-d'), $b['payment_method'] ?? 'Pix', $receiptUrl, date('Y-m-d H:i:s')]);
            }
            jsonResponse(['id' => $pid], 201);
        }
        if ($method === 'DELETE' && $id) {
            $pdo->prepare('DELETE FROM purchases WHERE id = ?')->execute([$id]);
            jsonResponse(['ok' => true]);
        }
    }

    // CASH FLOW (FLUXO DE CAIXA)
    if ($resource === 'cash-flow') {
        requireAdmin();
        if ($method === 'GET') {
            $rows = $pdo->query('SELECT * FROM cash_flow ORDER BY entry_date DESC, created_at DESC LIMIT 300')->fetchAll();
            foreach ($rows as &$r) {
                $r['amount'] = (float)$r['amount'];
            }
            jsonResponse($rows);
        }
        if ($method === 'POST') {
            $b = getJsonBody();
            $cid = uuidV4();
            $type = ($b['type'] ?? 'entrada') === 'saida' ? 'saida' : 'entrada';
            $ins = $pdo->prepare('INSERT INTO cash_flow (id, type, category, description, amount, entry_date, payment_method, receipt_url, order_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            $ins->execute([
                $cid,
                $type,
                $b['category'] ?? ($type === 'entrada' ? 'Venda / Encomenda' : 'Compra de Material'),
                trim($b['description'] ?? ''),
                (float)($b['amount'] ?? 0),
                !empty($b['entry_date']) ? $b['entry_date'] : date('Y-m-d'),
                $b['payment_method'] ?? 'Pix',
                $b['receipt_url'] ?? null,
                $b['order_id'] ?? null,
                date('Y-m-d H:i:s'),
            ]);
            jsonResponse(['id' => $cid], 201);
        }
        if ($method === 'PUT' && $id) {
            $b = getJsonBody();
            $type = ($b['type'] ?? 'entrada') === 'saida' ? 'saida' : 'entrada';
            $upd = $pdo->prepare('UPDATE cash_flow SET type=?, category=?, description=?, amount=?, entry_date=?, payment_method=?, receipt_url=? WHERE id=?');
            $upd->execute([
                $type,
                $b['category'] ?? 'Outros',
                trim($b['description'] ?? ''),
                (float)($b['amount'] ?? 0),
                !empty($b['entry_date']) ? $b['entry_date'] : date('Y-m-d'),
                $b['payment_method'] ?? 'Pix',
                $b['receipt_url'] ?? null,
                $id,
            ]);
            jsonResponse(['ok' => true]);
        }
        if ($method === 'DELETE' && $id) {
            $pdo->prepare('DELETE FROM cash_flow WHERE id = ?')->execute([$id]);
            jsonResponse(['ok' => true]);
        }
    }

    // ORDERS (PEDIDOS E ENCOMENDAS)
    if ($resource === 'orders') {
        requireAdmin();
        if ($method === 'GET') {
            $rows = $pdo->query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 200')->fetchAll();
            foreach ($rows as &$r) {
                $r['total_amount'] = (float)$r['total_amount'];
                $r['paid_amount'] = (float)$r['paid_amount'];
            }
            jsonResponse($rows);
        }
        if ($method === 'POST') {
            $b = getJsonBody();
            $oid = uuidV4();
            $ins = $pdo->prepare('INSERT INTO orders (id, customer_name, customer_phone, items_summary, total_amount, paid_amount, status, delivery_type, tracking_code, due_date, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            $ins->execute([
                $oid,
                trim($b['customer_name'] ?? ''),
                trim($b['customer_phone'] ?? ''),
                trim($b['items_summary'] ?? ''),
                (float)($b['total_amount'] ?? 0),
                (float)($b['paid_amount'] ?? 0),
                $b['status'] ?? 'orcamento',
                $b['delivery_type'] ?? 'correios',
                trim($b['tracking_code'] ?? ''),
                !empty($b['due_date']) ? $b['due_date'] : null,
                $b['notes'] ?? '',
                date('Y-m-d H:i:s'),
            ]);
            jsonResponse(['id' => $oid], 201);
        }
        if ($method === 'PUT' && $id) {
            $b = getJsonBody();
            $upd = $pdo->prepare('UPDATE orders SET customer_name=?, customer_phone=?, items_summary=?, total_amount=?, paid_amount=?, status=?, delivery_type=?, tracking_code=?, due_date=?, notes=? WHERE id=?');
            $upd->execute([
                trim($b['customer_name'] ?? ''),
                trim($b['customer_phone'] ?? ''),
                trim($b['items_summary'] ?? ''),
                (float)($b['total_amount'] ?? 0),
                (float)($b['paid_amount'] ?? 0),
                $b['status'] ?? 'orcamento',
                $b['delivery_type'] ?? 'correios',
                trim($b['tracking_code'] ?? ''),
                !empty($b['due_date']) ? $b['due_date'] : null,
                $b['notes'] ?? '',
                $id,
            ]);
            jsonResponse(['ok' => true]);
        }
        if ($method === 'DELETE' && $id) {
            $pdo->prepare('DELETE FROM orders WHERE id = ?')->execute([$id]);
            jsonResponse(['ok' => true]);
        }
    }

    // SHOPPING REMINDERS (LEMBRETES DE COMPRA)
    if ($resource === 'reminders') {
        requireAdmin();
        if ($method === 'GET') {
            $rows = $pdo->query('SELECT * FROM shopping_reminders ORDER BY is_done ASC, FIELD(priority, "urgente", "normal"), created_at DESC')->fetchAll();
            foreach ($rows as &$r) {
                $r['is_done'] = (bool)$r['is_done'];
            }
            jsonResponse($rows);
        }
        if ($method === 'POST') {
            $b = getJsonBody();
            $rid = uuidV4();
            $ins = $pdo->prepare('INSERT INTO shopping_reminders (id, item_name, quantity_note, supplier_note, priority, is_done, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
            $ins->execute([
                $rid,
                trim($b['item_name'] ?? ''),
                trim($b['quantity_note'] ?? ''),
                trim($b['supplier_note'] ?? ''),
                ($b['priority'] ?? 'normal') === 'urgente' ? 'urgente' : 'normal',
                !empty($b['is_done']) ? 1 : 0,
                date('Y-m-d H:i:s'),
            ]);
            jsonResponse(['id' => $rid], 201);
        }
        if ($method === 'PUT' && $id) {
            $b = getJsonBody();
            $upd = $pdo->prepare('UPDATE shopping_reminders SET item_name=?, quantity_note=?, supplier_note=?, priority=?, is_done=? WHERE id=?');
            $upd->execute([
                trim($b['item_name'] ?? ''),
                trim($b['quantity_note'] ?? ''),
                trim($b['supplier_note'] ?? ''),
                ($b['priority'] ?? 'normal') === 'urgente' ? 'urgente' : 'normal',
                !empty($b['is_done']) ? 1 : 0,
                $id,
            ]);
            jsonResponse(['ok' => true]);
        }
        if ($method === 'DELETE' && $id) {
            $pdo->prepare('DELETE FROM shopping_reminders WHERE id = ?')->execute([$id]);
            jsonResponse(['ok' => true]);
        }
    }

    // GOOGLE DRIVE CATALOG (PUBLIC SHARED FOLDER VIA EMBEDDED VIEW + SNAPSHOT FALLBACK)
    if ($resource === 'drive-catalog' && $method === 'GET') {
        requireAdmin();
        $folderId = trim($_GET['folder_id'] ?? (defined('DRIVE_FOLDER_ID') ? DRIVE_FOLDER_ID : '1jHiyBUpXEFPclJkXGX3B58-9v0kuQaN9'));
        $files = [];

        if ($folderId) {
            $ch = curl_init('https://drive.google.com/embeddedfolderview?id=' . urlencode($folderId));
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_FOLLOWLOCATION => true,
                CURLOPT_TIMEOUT => 10,
                CURLOPT_USERAGENT => 'Mozilla/5.0',
            ]);
            $html = curl_exec($ch);
            $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            curl_close($ch);

            if ($httpCode === 200 && is_string($html)) {
                if (preg_match_all('/id="entry-([^"]+)"[^>]*>.*?class="flip-entry-title">([^<]+)</s', $html, $matches, PREG_SET_ORDER)) {
                    foreach ($matches as $m) {
                        $fid = trim($m[1]);
                        $fname = html_entity_decode(trim($m[2]), ENT_QUOTES | ENT_HTML5, 'UTF-8');
                        if (preg_match('/\.(jpe?g|png|webp|gif)$/i', $fname)) {
                            $files[] = [
                                'id' => $fid,
                                'name' => $fname,
                                'url' => 'https://lh3.googleusercontent.com/d/' . $fid,
                                'thumbnail' => 'https://lh3.googleusercontent.com/d/' . $fid . '=w400',
                            ];
                        }
                    }
                }
            }
        }

        if (empty($files)) {
            $snapshotFile = __DIR__ . '/drive_catalog.json';
            if (file_exists($snapshotFile)) {
                $decoded = json_decode(file_get_contents($snapshotFile), true);
                if (is_array($decoded)) {
                    $files = $decoded;
                }
            }
        }

        jsonResponse(['files' => $files, 'folder_id' => $folderId, 'configured' => true]);
    }

    // PRODUCT MATERIALS (RECIPES)
    if ($resource === 'product-materials') {
        requireAdmin();
        if ($method === 'GET') {
            $productId = $_GET['product_id'] ?? '';
            $stmt = $pdo->prepare('
                SELECT pm.id, pm.product_id, pm.material_id, pm.quantity_used,
                       rm.name AS m_name, rm.unit AS m_unit, rm.unit_size AS m_unit_size, rm.last_cost AS m_last_cost
                FROM product_materials pm
                JOIN raw_materials rm ON rm.id = pm.material_id
                WHERE pm.product_id = ?
            ');
            $stmt->execute([$productId]);
            $rows = $stmt->fetchAll();
            $mapped = array_map(function ($r) {
                return [
                    'id' => $r['id'],
                    'material_id' => $r['material_id'],
                    'quantity_used' => (float)$r['quantity_used'],
                    'raw_materials' => [
                        'id' => $r['material_id'],
                        'name' => $r['m_name'],
                        'unit' => $r['m_unit'],
                        'unit_size' => (float)($r['m_unit_size'] ?? 1),
                        'last_cost' => (float)$r['m_last_cost'],
                    ],
                ];
            }, $rows);
            jsonResponse($mapped);
        }
        if ($method === 'POST') {
            $b = getJsonBody();
            $pmid = uuidV4();
            $ins = $pdo->prepare('INSERT INTO product_materials (id, product_id, material_id, quantity_used) VALUES (?, ?, ?, ?)');
            $ins->execute([
                $pmid,
                $b['product_id'] ?? '',
                $b['material_id'] ?? '',
                (float)($b['quantity_used'] ?? 1),
            ]);
            jsonResponse(['id' => $pmid], 201);
        }
        if ($method === 'DELETE' && $id) {
            $pdo->prepare('DELETE FROM product_materials WHERE id = ?')->execute([$id]);
            jsonResponse(['ok' => true]);
        }
    }

    // UPLOAD IMAGE
    if ($resource === 'upload' && $method === 'POST') {
        requireAdmin();
        if (!isset($_FILES['file'])) {
            jsonResponse(['error' => 'Nenhum arquivo recebido pelo servidor.'], 400);
        }
        if ($_FILES['file']['error'] !== UPLOAD_ERR_OK) {
            $errCode = $_FILES['file']['error'];
            $msg = $errCode === UPLOAD_ERR_INI_SIZE || $errCode === UPLOAD_ERR_FORM_SIZE
                ? 'Imagem muito grande para o limite do servidor.'
                : "Erro no envio do arquivo (código $errCode).";
            jsonResponse(['error' => $msg], 400);
        }
        $uploadDir = dirname(__DIR__) . '/uploads';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }
        $ext = strtolower(pathinfo($_FILES['file']['name'], PATHINFO_EXTENSION));
        if (!in_array($ext, ['jpg', 'jpeg', 'png', 'webp', 'gif', 'pdf'], true)) {
            $ext = 'webp';
        }
        $prefix = $ext === 'pdf' ? 'doc_' : 'img_';
        $filename = uniqid($prefix, true) . '.' . $ext;
        $target = $uploadDir . '/' . $filename;
        if (!move_uploaded_file($_FILES['file']['tmp_name'], $target)) {
            jsonResponse(['error' => 'Falha ao salvar imagem no servidor.'], 500);
        }
        jsonResponse(['url' => '/uploads/' . $filename]);
    }

    // OAUTH 2.1 DISCOVERY METADATA (RFC 9728 & RFC 8414)
    $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    $host = $_SERVER['HTTP_HOST'] ?? 'atelie.painelshop.top';
    $baseUrl = "$scheme://$host";
    $mcpResourceUrl = "$baseUrl/api/mcp";

    if ($resource === '.well-known' && $method === 'GET') {
        $wkPath = implode('/', array_slice($parts, 1));
        if ($wkPath === 'oauth-protected-resource' || $wkPath === 'oauth-protected-resource/api/mcp') {
            jsonResponse([
                'resource' => $mcpResourceUrl,
                'authorization_servers' => [$baseUrl],
                'scopes_supported' => ['mcp:tools'],
                'bearer_methods_supported' => ['header'],
            ]);
        }
        if ($wkPath === 'oauth-authorization-server' || $wkPath === 'openid-configuration') {
            jsonResponse([
                'issuer' => $baseUrl,
                'authorization_endpoint' => "$baseUrl/api/oauth/authorize",
                'token_endpoint' => "$baseUrl/api/oauth/token",
                'registration_endpoint' => "$baseUrl/api/oauth/register",
                'scopes_supported' => ['mcp:tools'],
                'response_types_supported' => ['code'],
                'response_modes_supported' => ['query'],
                'grant_types_supported' => ['authorization_code', 'refresh_token'],
                'token_endpoint_auth_methods_supported' => ['none', 'client_secret_post', 'client_secret_basic'],
                'code_challenge_methods_supported' => ['S256'],
            ]);
        }
        jsonResponse(['error' => 'Metadata not found'], 404);
    }

    // OAUTH 2.1 ENDPOINTS (REGISTER / AUTHORIZE / TOKEN)
    if ($resource === 'oauth') {
        $oauthAction = $parts[1] ?? '';

        // RFC 7591 Dynamic Client Registration
        if ($oauthAction === 'register' && $method === 'POST') {
            $b = getJsonBody();
            $redirectUris = $b['redirect_uris'] ?? [];
            if (!is_array($redirectUris) || empty($redirectUris)) {
                jsonResponse(['error' => 'invalid_redirect_uri', 'error_description' => 'redirect_uris is required'], 400);
            }
            $clientName = trim($b['client_name'] ?? 'MCP Remote Client');
            $authMethod = $b['token_endpoint_auth_method'] ?? 'none';
            $clientId = 'mcp_cli_' . bin2hex(random_bytes(12));
            $clientSecret = null;
            $secretHash = null;
            if ($authMethod !== 'none') {
                $clientSecret = 'mcp_sec_' . bin2hex(random_bytes(24));
                $secretHash = password_hash($clientSecret, PASSWORD_DEFAULT);
            }

            $ins = $pdo->prepare('INSERT INTO oauth_clients (client_id, client_name, redirect_uris, client_secret_hash, token_endpoint_auth_method, created_at) VALUES (?, ?, ?, ?, ?, ?)');
            $ins->execute([
                $clientId,
                $clientName,
                json_encode(array_values($redirectUris)),
                $secretHash,
                $authMethod,
                date('Y-m-d H:i:s'),
            ]);

            $resp = [
                'client_id' => $clientId,
                'client_name' => $clientName,
                'redirect_uris' => array_values($redirectUris),
                'grant_types' => ['authorization_code', 'refresh_token'],
                'response_types' => ['code'],
                'token_endpoint_auth_method' => $authMethod,
            ];
            if ($clientSecret !== null) {
                $resp['client_secret'] = $clientSecret;
                $resp['client_secret_expires_at'] = 0;
            }
            jsonResponse($resp, 201);
        }

        // Authorization Endpoint (GET Consent Page / POST Authorize)
        if ($oauthAction === 'authorize') {
            $req = $method === 'POST' ? array_merge($_GET, $_POST, getJsonBody()) : $_GET;
            $clientId = trim($req['client_id'] ?? '');
            $redirectUri = trim($req['redirect_uri'] ?? '');
            $responseType = trim($req['response_type'] ?? 'code');
            $state = (string)($req['state'] ?? '');
            $codeChallenge = trim($req['code_challenge'] ?? '');
            $codeChallengeMethod = trim($req['code_challenge_method'] ?? 'S256');
            $scope = trim($req['scope'] ?? 'mcp:tools');
            $resourceParam = trim($req['resource'] ?? $mcpResourceUrl);

            if ($responseType !== 'code' || !$clientId || !$redirectUri) {
                jsonResponse(['error' => 'invalid_request', 'error_description' => 'Missing required OAuth parameters'], 400);
            }

            $cStmt = $pdo->prepare('SELECT * FROM oauth_clients WHERE client_id = ?');
            $cStmt->execute([$clientId]);
            $clientRow = $cStmt->fetch();
            $clientName = 'Aplicativo Externo';
            if ($clientRow) {
                $clientName = $clientRow['client_name'];
                $allowedUris = json_decode($clientRow['redirect_uris'], true) ?: [];
                if (!in_array($redirectUri, $allowedUris, true)) {
                    jsonResponse(['error' => 'invalid_request', 'error_description' => 'redirect_uri mismatch'], 400);
                }
            }

            if ($method === 'POST') {
                $email = '';
                $idToken = trim($req['idToken'] ?? '');
                $loginEmail = strtolower(trim($req['email'] ?? ''));
                $loginPass = (string)($req['password'] ?? '');

                if ($idToken !== '') {
                    $apiKey = defined('FIREBASE_API_KEY') ? FIREBASE_API_KEY : '';
                    $ch = curl_init('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' . urlencode($apiKey));
                    curl_setopt_array($ch, [
                        CURLOPT_POST => true,
                        CURLOPT_RETURNTRANSFER => true,
                        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
                        CURLOPT_POSTFIELDS => json_encode(['idToken' => $idToken]),
                        CURLOPT_TIMEOUT => 10,
                    ]);
                    $fbResp = curl_exec($ch);
                    $fbCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
                    curl_close($ch);
                    $fbData = json_decode($fbResp ?: '{}', true);
                    $fbUser = $fbData['users'][0] ?? null;
                    if ($fbCode === 200 && $fbUser && !empty($fbUser['email'])) {
                        $email = strtolower(trim($fbUser['email']));
                    }
                } elseif ($loginEmail !== '' && $loginPass !== '') {
                    $uStmt = $pdo->prepare('SELECT * FROM users WHERE email = ?');
                    $uStmt->execute([$loginEmail]);
                    $uRow = $uStmt->fetch();
                    if ($uRow && password_verify($loginPass, $uRow['password_hash'])) {
                        $email = strtolower(trim($uRow['email']));
                    }
                }

                if (!$email || !isAdminEmail($email)) {
                    jsonResponse(['error' => 'Acesso negado. Use uma conta administradora do Ateliê.'], 403);
                }

                if (!$clientRow) {
                    $pdo->prepare('INSERT INTO oauth_clients (client_id, client_name, redirect_uris, token_endpoint_auth_method, created_at) VALUES (?, ?, ?, ?, ?)')
                        ->execute([$clientId, $clientName, json_encode([$redirectUri]), 'none', date('Y-m-d H:i:s')]);
                }

                $authCode = bin2hex(random_bytes(24));
                $expiresAt = date('Y-m-d H:i:s', time() + 300);
                $pdo->prepare('INSERT INTO oauth_codes (code, client_id, user_email, redirect_uri, code_challenge, code_challenge_method, scope, resource, expires_at, used) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)')
                    ->execute([$authCode, $clientId, $email, $redirectUri, $codeChallenge, $codeChallengeMethod, $scope, $resourceParam, $expiresAt]);

                $sep = strpos($redirectUri, '?') === false ? '?' : '&';
                $targetUrl = $redirectUri . $sep . http_build_query([
                    'code' => $authCode,
                    'state' => $state,
                ]);
                jsonResponse(['redirect_to' => $targetUrl]);
            }

            // Render official HTML consent screen
            header('Content-Type: text/html; charset=utf-8');
            $fbApiKey = defined('FIREBASE_API_KEY') ? FIREBASE_API_KEY : '';
            $safeClient = htmlspecialchars($clientName, ENT_QUOTES, 'UTF-8');
            $safeRedirect = htmlspecialchars($redirectUri, ENT_QUOTES, 'UTF-8');
            $safeScope = htmlspecialchars($scope, ENT_QUOTES, 'UTF-8');
            $jsParams = json_encode([
                'client_id' => $clientId,
                'redirect_uri' => $redirectUri,
                'response_type' => $responseType,
                'state' => $state,
                'code_challenge' => $codeChallenge,
                'code_challenge_method' => $codeChallengeMethod,
                'scope' => $scope,
                'resource' => $resourceParam,
            ]);
            echo <<<HTML
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Autorizar Conexão MCP - Ateliê Leandra Ribeiro</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #f8f5f0; color: #2c1e16; margin: 0; padding: 20px; display: flex; min-height: 100vh; align-items: center; justify-content: center; }
    .card { background: #fff; border: 1px solid #e5dccf; border-radius: 16px; max-width: 420px; width: 100%; padding: 28px; box-shadow: 0 12px 32px rgba(44,30,22,.08); }
    h1 { font-size: 20px; margin: 0 0 8px; }
    p { font-size: 14px; color: #5c493e; line-height: 1.5; }
    .badge { display: inline-block; background: #fef3c7; color: #92400e; font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; margin-bottom: 12px; }
    .btn { width: 100%; padding: 12px 16px; border: 0; border-radius: 10px; font-weight: 700; font-size: 14px; cursor: pointer; margin-top: 10px; }
    .btn-google { background: #fff; color: #2c1e16; border: 1px solid #d6cbbd; }
    .btn-primary { background: #4a3525; color: #facc15; }
    input { width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #d6cbbd; border-radius: 8px; margin-top: 8px; font-size: 14px; }
    .err { color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; padding: 10px; border-radius: 8px; font-size: 13px; margin-top: 12px; display: none; }
    .divider { text-align: center; font-size: 12px; color: #8c7a6b; margin: 16px 0 8px; }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">Ateliê Leandra Ribeiro • MCP</span>
    <h1>Autorizar acesso para {$safeClient}</h1>
    <p>O aplicativo <strong>{$safeClient}</strong> solicita permissão (<code>{$safeScope}</code>) para gerenciar Fluxo de Caixa, Pedidos, Lembretes e Produtos.</p>
    <p style="font-size:12px;color:#8c7a6b;">Retorno: {$safeRedirect}</p>

    <button id="googleBtn" class="btn btn-google" type="button">Entrar com Google e Autorizar</button>

    <div class="divider">ou entre com e-mail e senha de administradora</div>
    <form id="loginForm">
      <input type="email" id="email" placeholder="E-mail de administradora" required />
      <input type="password" id="password" placeholder="Senha" required />
      <button class="btn btn-primary" type="submit">Autorizar Conexão</button>
    </form>
    <div id="errBox" class="err"></div>
  </div>

  <script type="module">
    import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
    import { getAuth, GoogleAuthProvider, signInWithPopup } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';

    const oauthParams = {$jsParams};
    const errBox = document.getElementById('errBox');
    const showError = (msg) => { errBox.textContent = msg; errBox.style.display = 'block'; };

    const app = initializeApp({
      apiKey: "{$fbApiKey}",
      authDomain: "atelie-leandra-ribeiro.firebaseapp.com",
      projectId: "atelie-leandra-ribeiro"
    });
    const auth = getAuth(app);

    async function submitAuthorize(extra) {
      errBox.style.display = 'none';
      const res = await fetch('/api/oauth/authorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...oauthParams, ...extra })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Falha ao autorizar.');
      if (data.redirect_to) window.location.href = data.redirect_to;
    }

    document.getElementById('googleBtn').addEventListener('click', async () => {
      try {
        const result = await signInWithPopup(auth, new GoogleAuthProvider());
        const idToken = await result.user.getIdToken();
        await submitAuthorize({ idToken });
      } catch (e) {
        showError(e.message || 'Erro ao autenticar com Google.');
      }
    });

    document.getElementById('loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await submitAuthorize({
          email: document.getElementById('email').value,
          password: document.getElementById('password').value
        });
      } catch (err) {
        showError(err.message || 'E-mail ou senha inválidos.');
      }
    });
  </script>
</body>
</html>
HTML;
            exit;
        }

        // Token Endpoint (authorization_code + PKCE S256 & refresh_token)
        if ($oauthAction === 'token' && $method === 'POST') {
            $rawBody = file_get_contents('php://input') ?: '';
            $body = $_POST;
            if (empty($body)) {
                $json = json_decode($rawBody, true);
                if (is_array($json)) {
                    $body = $json;
                } else {
                    parse_str($rawBody, $body);
                }
            }

            $authHdr = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
            if (preg_match('/Basic\s+(.+)/i', $authHdr, $bm)) {
                $decodedBasic = base64_decode($bm[1]);
                if ($decodedBasic && strpos($decodedBasic, ':') !== false) {
                    [$bId, $bSec] = explode(':', $decodedBasic, 2);
                    if (empty($body['client_id'])) $body['client_id'] = urldecode($bId);
                    if (empty($body['client_secret'])) $body['client_secret'] = urldecode($bSec);
                }
            }

            $grantType = trim($body['grant_type'] ?? '');
            $clientId = trim($body['client_id'] ?? '');
            $clientSecret = (string)($body['client_secret'] ?? '');

            if ($clientId) {
                $cStmt = $pdo->prepare('SELECT * FROM oauth_clients WHERE client_id = ?');
                $cStmt->execute([$clientId]);
                $clientRow = $cStmt->fetch();
                if ($clientRow && !empty($clientRow['client_secret_hash'])) {
                    if (!$clientSecret || !password_verify($clientSecret, $clientRow['client_secret_hash'])) {
                        jsonResponse(['error' => 'invalid_client', 'error_description' => 'Invalid client credentials'], 401);
                    }
                }
            }

            if ($grantType === 'authorization_code') {
                $code = trim($body['code'] ?? '');
                $redirectUri = trim($body['redirect_uri'] ?? '');
                $codeVerifier = trim($body['code_verifier'] ?? '');

                $stmt = $pdo->prepare('SELECT * FROM oauth_codes WHERE code = ?');
                $stmt->execute([$code]);
                $row = $stmt->fetch();

                if (!$row || (int)$row['used'] === 1 || strtotime($row['expires_at']) < time()) {
                    jsonResponse(['error' => 'invalid_grant', 'error_description' => 'Authorization code invalid or expired'], 400);
                }
                if ($clientId && $row['client_id'] !== $clientId) {
                    jsonResponse(['error' => 'invalid_grant', 'error_description' => 'client_id mismatch'], 400);
                }
                if ($redirectUri && $row['redirect_uri'] !== $redirectUri) {
                    jsonResponse(['error' => 'invalid_grant', 'error_description' => 'redirect_uri mismatch'], 400);
                }
                if (!empty($row['code_challenge'])) {
                    if (!$codeVerifier) {
                        jsonResponse(['error' => 'invalid_grant', 'error_description' => 'code_verifier is required'], 400);
                    }
                    $computed = base64UrlEncode(hash('sha256', $codeVerifier, true));
                    if (!hash_equals($row['code_challenge'], $computed)) {
                        jsonResponse(['error' => 'invalid_grant', 'error_description' => 'PKCE verification failed'], 400);
                    }
                }

                $pdo->prepare('UPDATE oauth_codes SET used = 1 WHERE code = ?')->execute([$code]);

                $accessToken = 'mcp_at_' . bin2hex(random_bytes(32));
                $refreshToken = 'mcp_rt_' . bin2hex(random_bytes(32));
                $ttl = 60 * 60 * 24 * 30;
                $expDate = date('Y-m-d H:i:s', time() + $ttl);

                $pdo->prepare('INSERT INTO oauth_tokens (token_hash, refresh_token_hash, client_id, user_email, scope, resource, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
                    ->execute([
                        hash('sha256', $accessToken),
                        hash('sha256', $refreshToken),
                        $row['client_id'],
                        $row['user_email'],
                        $row['scope'],
                        $row['resource'] ?: $mcpResourceUrl,
                        $expDate,
                        date('Y-m-d H:i:s'),
                    ]);

                jsonResponse([
                    'access_token' => $accessToken,
                    'token_type' => 'Bearer',
                    'expires_in' => $ttl,
                    'refresh_token' => $refreshToken,
                    'scope' => $row['scope'] ?: 'mcp:tools',
                ]);
            }

            if ($grantType === 'refresh_token') {
                $rt = trim($body['refresh_token'] ?? '');
                $rHash = hash('sha256', $rt);
                $stmt = $pdo->prepare('SELECT * FROM oauth_tokens WHERE refresh_token_hash = ?');
                $stmt->execute([$rHash]);
                $old = $stmt->fetch();
                if (!$old) {
                    jsonResponse(['error' => 'invalid_grant', 'error_description' => 'Invalid refresh_token'], 400);
                }

                $accessToken = 'mcp_at_' . bin2hex(random_bytes(32));
                $newRefresh = 'mcp_rt_' . bin2hex(random_bytes(32));
                $ttl = 60 * 60 * 24 * 30;
                $expDate = date('Y-m-d H:i:s', time() + $ttl);

                $pdo->prepare('DELETE FROM oauth_tokens WHERE token_hash = ?')->execute([$old['token_hash']]);
                $pdo->prepare('INSERT INTO oauth_tokens (token_hash, refresh_token_hash, client_id, user_email, scope, resource, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
                    ->execute([
                        hash('sha256', $accessToken),
                        hash('sha256', $newRefresh),
                        $old['client_id'],
                        $old['user_email'],
                        $old['scope'],
                        $old['resource'],
                        $expDate,
                        date('Y-m-d H:i:s'),
                    ]);

                jsonResponse([
                    'access_token' => $accessToken,
                    'token_type' => 'Bearer',
                    'expires_in' => $ttl,
                    'refresh_token' => $newRefresh,
                    'scope' => $old['scope'] ?: 'mcp:tools',
                ]);
            }

            jsonResponse(['error' => 'unsupported_grant_type'], 400);
        }

        jsonResponse(['error' => 'OAuth route not found'], 404);
    }

    // MCP INFO (ADMIN ONLY - FOR ZAPIER / AGENT CONNECTION)
    if ($resource === 'mcp-info' && $method === 'GET') {
        requireAdmin();
        $mcpKey = defined('MCP_API_KEY') ? MCP_API_KEY : hash_hmac('sha256', 'zapier-mcp-key-v1', JWT_SECRET);
        jsonResponse([
            'url' => $mcpResourceUrl,
            'token' => $mcpKey,
            'auth_header' => "Authorization: Bearer $mcpKey",
            'oauth_discovery' => "$baseUrl/.well-known/oauth-protected-resource",
        ]);
    }

    // MCP STREAMABLE HTTP SERVER (JSON-RPC 2.0 FOR ZAPIER, ZAPIA & AI AGENTS)
    if ($resource === 'mcp') {
        header('Access-Control-Allow-Headers: Content-Type, Authorization, X-API-Key, Mcp-Session-Id');
        $expectedKey = defined('MCP_API_KEY') ? MCP_API_KEY : hash_hmac('sha256', 'zapier-mcp-key-v1', JWT_SECRET);
        $authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
        $providedKey = '';
        if (preg_match('/Bearer\s+(.+)/i', $authHeader, $m)) {
            $providedKey = trim($m[1]);
        } elseif (!empty($_SERVER['HTTP_X_API_KEY'])) {
            $providedKey = trim($_SERVER['HTTP_X_API_KEY']);
        } elseif (!empty($_GET['key'])) {
            $providedKey = trim($_GET['key']);
        }

        $isAuthorized = false;
        if ($providedKey !== '') {
            if (hash_equals($expectedKey, $providedKey)) {
                $isAuthorized = true;
            } else {
                $tStmt = $pdo->prepare('SELECT * FROM oauth_tokens WHERE token_hash = ? AND expires_at > ?');
                $tStmt->execute([hash('sha256', $providedKey), date('Y-m-d H:i:s')]);
                if ($tStmt->fetch()) {
                    $isAuthorized = true;
                }
            }
        }

        if (!$isAuthorized) {
            header('WWW-Authenticate: Bearer resource_metadata="' . $baseUrl . '/.well-known/oauth-protected-resource", scope="mcp:tools"');
            jsonResponse([
                'jsonrpc' => '2.0',
                'id' => null,
                'error' => ['code' => -32001, 'message' => 'Unauthorized: invalid or missing MCP Bearer token'],
            ], 401);
        }

        if ($method === 'GET') {
            jsonResponse(['ok' => true, 'protocol' => 'mcp', 'server' => 'atelie-leandra-mcp', 'version' => '1.0.0']);
        }

        $rpc = getJsonBody();
        $rpcId = $rpc['id'] ?? null;
        $rpcMethod = $rpc['method'] ?? '';
        $params = $rpc['params'] ?? [];

        if ($rpcMethod === 'notifications/initialized') {
            http_response_code(202);
            exit;
        }

        if ($rpcMethod === 'ping') {
            jsonResponse(['jsonrpc' => '2.0', 'id' => $rpcId, 'result' => new stdClass()]);
        }

        if ($rpcMethod === 'initialize') {
            jsonResponse([
                'jsonrpc' => '2.0',
                'id' => $rpcId,
                'result' => [
                    'protocolVersion' => '2024-11-05',
                    'capabilities' => ['tools' => ['listChanged' => false]],
                    'serverInfo' => ['name' => 'atelie-leandra-mcp', 'version' => '1.0.0'],
                ],
            ]);
        }

        $tools = [
            [
                'name' => 'get_cash_flow_summary',
                'description' => 'Retorna o resumo do Fluxo de Caixa (entradas, saídas, saldo) e os últimos lançamentos.',
                'inputSchema' => [
                    'type' => 'object',
                    'properties' => [
                        'month' => ['type' => 'string', 'description' => 'Filtro opcional de mês no formato YYYY-MM'],
                    ],
                ],
            ],
            [
                'name' => 'add_cash_flow_entry',
                'description' => 'Registra uma nova entrada ou saída no Fluxo de Caixa do ateliê.',
                'inputSchema' => [
                    'type' => 'object',
                    'required' => ['type', 'description', 'amount'],
                    'properties' => [
                        'type' => ['type' => 'string', 'enum' => ['entrada', 'saida']],
                        'description' => ['type' => 'string'],
                        'amount' => ['type' => 'number'],
                        'category' => ['type' => 'string'],
                        'payment_method' => ['type' => 'string'],
                        'entry_date' => ['type' => 'string', 'description' => 'YYYY-MM-DD'],
                    ],
                ],
            ],
            [
                'name' => 'list_orders',
                'description' => 'Lista pedidos e encomendas do ateliê (opcionalmente filtrados por status).',
                'inputSchema' => [
                    'type' => 'object',
                    'properties' => [
                        'status' => ['type' => 'string', 'enum' => ['orcamento', 'producao', 'pronto', 'enviado', 'entregue', 'cancelado']],
                    ],
                ],
            ],
            [
                'name' => 'create_order',
                'description' => 'Cria um novo pedido ou encomenda para cliente.',
                'inputSchema' => [
                    'type' => 'object',
                    'required' => ['customer_name', 'items_summary', 'total_amount'],
                    'properties' => [
                        'customer_name' => ['type' => 'string'],
                        'customer_phone' => ['type' => 'string'],
                        'items_summary' => ['type' => 'string'],
                        'total_amount' => ['type' => 'number'],
                        'paid_amount' => ['type' => 'number'],
                        'status' => ['type' => 'string'],
                        'delivery_type' => ['type' => 'string'],
                        'tracking_code' => ['type' => 'string'],
                        'due_date' => ['type' => 'string'],
                    ],
                ],
            ],
            [
                'name' => 'update_order_status',
                'description' => 'Atualiza o status, código de rastreio dos Correios ou valor pago de um pedido.',
                'inputSchema' => [
                    'type' => 'object',
                    'required' => ['order_id'],
                    'properties' => [
                        'order_id' => ['type' => 'string'],
                        'status' => ['type' => 'string'],
                        'tracking_code' => ['type' => 'string'],
                        'paid_amount' => ['type' => 'number'],
                    ],
                ],
            ],
            [
                'name' => 'list_reminders',
                'description' => 'Lista os lembretes de compra de insumos do ateliê.',
                'inputSchema' => [
                    'type' => 'object',
                    'properties' => [
                        'include_done' => ['type' => 'boolean'],
                    ],
                ],
            ],
            [
                'name' => 'add_reminder',
                'description' => 'Anota um lembrete rápido de material que precisa comprar.',
                'inputSchema' => [
                    'type' => 'object',
                    'required' => ['item_name'],
                    'properties' => [
                        'item_name' => ['type' => 'string'],
                        'quantity_note' => ['type' => 'string'],
                        'priority' => ['type' => 'string', 'enum' => ['normal', 'urgente']],
                    ],
                ],
            ],
            [
                'name' => 'list_products',
                'description' => 'Lista os produtos do catálogo do ateliê.',
                'inputSchema' => [
                    'type' => 'object',
                    'properties' => [
                        'highlight_only' => ['type' => 'boolean'],
                    ],
                ],
            ],
            [
                'name' => 'create_or_update_product',
                'description' => 'Cria ou atualiza um produto do catálogo (preço, estoque, descrição, destaque).',
                'inputSchema' => [
                    'type' => 'object',
                    'required' => ['name', 'price'],
                    'properties' => [
                        'id' => ['type' => 'string'],
                        'name' => ['type' => 'string'],
                        'price' => ['type' => 'number'],
                        'category' => ['type' => 'string'],
                        'stock' => ['type' => 'integer'],
                        'description' => ['type' => 'string'],
                        'is_highlight' => ['type' => 'boolean'],
                    ],
                ],
            ],
        ];

        if ($rpcMethod === 'tools/list') {
            jsonResponse(['jsonrpc' => '2.0', 'id' => $rpcId, 'result' => ['tools' => $tools]]);
        }

        if ($rpcMethod === 'tools/call') {
            $toolName = $params['name'] ?? '';
            $args = $params['arguments'] ?? [];
            $out = null;

            if ($toolName === 'get_cash_flow_summary') {
                $month = trim($args['month'] ?? '');
                if ($month !== '') {
                    $stmt = $pdo->prepare('SELECT * FROM cash_flow WHERE entry_date LIKE ? ORDER BY entry_date DESC, created_at DESC LIMIT 100');
                    $stmt->execute([$month . '%']);
                    $rows = $stmt->fetchAll();
                } else {
                    $rows = $pdo->query('SELECT * FROM cash_flow ORDER BY entry_date DESC, created_at DESC LIMIT 100')->fetchAll();
                }
                $entradas = 0.0;
                $saidas = 0.0;
                foreach ($rows as $r) {
                    if ($r['type'] === 'entrada') $entradas += (float)$r['amount'];
                    else $saidas += (float)$r['amount'];
                }
                $out = [
                    'month' => $month ?: 'todos',
                    'entradas' => round($entradas, 2),
                    'saidas' => round($saidas, 2),
                    'saldo' => round($entradas - $saidas, 2),
                    'recent_entries' => array_slice($rows, 0, 15),
                ];
            } elseif ($toolName === 'add_cash_flow_entry') {
                $cid = uuidV4();
                $type = ($args['type'] ?? 'entrada') === 'saida' ? 'saida' : 'entrada';
                $pdo->prepare('INSERT INTO cash_flow (id, type, category, description, amount, entry_date, payment_method, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
                    ->execute([
                        $cid,
                        $type,
                        $args['category'] ?? ($type === 'entrada' ? 'Venda / Encomenda' : 'Compra de Material'),
                        trim($args['description'] ?? ''),
                        (float)($args['amount'] ?? 0),
                        !empty($args['entry_date']) ? $args['entry_date'] : date('Y-m-d'),
                        $args['payment_method'] ?? 'Pix',
                        date('Y-m-d H:i:s'),
                    ]);
                $out = ['ok' => true, 'id' => $cid];
            } elseif ($toolName === 'list_orders') {
                $status = trim($args['status'] ?? '');
                if ($status !== '') {
                    $stmt = $pdo->prepare('SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC LIMIT 50');
                    $stmt->execute([$status]);
                    $out = $stmt->fetchAll();
                } else {
                    $out = $pdo->query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 50')->fetchAll();
                }
            } elseif ($toolName === 'create_order') {
                $oid = uuidV4();
                $pdo->prepare('INSERT INTO orders (id, customer_name, customer_phone, items_summary, total_amount, paid_amount, status, delivery_type, tracking_code, due_date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
                    ->execute([
                        $oid,
                        trim($args['customer_name'] ?? ''),
                        trim($args['customer_phone'] ?? ''),
                        trim($args['items_summary'] ?? ''),
                        (float)($args['total_amount'] ?? 0),
                        (float)($args['paid_amount'] ?? 0),
                        $args['status'] ?? 'orcamento',
                        $args['delivery_type'] ?? 'correios',
                        trim($args['tracking_code'] ?? ''),
                        !empty($args['due_date']) ? $args['due_date'] : null,
                        date('Y-m-d H:i:s'),
                    ]);
                $out = ['ok' => true, 'id' => $oid];
            } elseif ($toolName === 'update_order_status') {
                $oid = $args['order_id'] ?? '';
                $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
                $stmt->execute([$oid]);
                $ord = $stmt->fetch();
                if (!$ord) {
                    jsonResponse(['jsonrpc' => '2.0', 'id' => $rpcId, 'result' => ['isError' => true, 'content' => [['type' => 'text', 'text' => 'Pedido não encontrado.']]]]);
                }
                $pdo->prepare('UPDATE orders SET status=?, tracking_code=?, paid_amount=? WHERE id=?')
                    ->execute([
                        $args['status'] ?? $ord['status'],
                        array_key_exists('tracking_code', $args) ? trim((string)$args['tracking_code']) : $ord['tracking_code'],
                        array_key_exists('paid_amount', $args) ? (float)$args['paid_amount'] : (float)$ord['paid_amount'],
                        $oid,
                    ]);
                $out = ['ok' => true, 'id' => $oid];
            } elseif ($toolName === 'list_reminders') {
                $includeDone = !empty($args['include_done']);
                $sql = $includeDone
                    ? 'SELECT * FROM shopping_reminders ORDER BY is_done ASC, created_at DESC'
                    : 'SELECT * FROM shopping_reminders WHERE is_done = 0 ORDER BY FIELD(priority, "urgente", "normal"), created_at DESC';
                $out = $pdo->query($sql)->fetchAll();
            } elseif ($toolName === 'add_reminder') {
                $rid = uuidV4();
                $pdo->prepare('INSERT INTO shopping_reminders (id, item_name, quantity_note, priority, is_done, created_at) VALUES (?, ?, ?, ?, 0, ?)')
                    ->execute([
                        $rid,
                        trim($args['item_name'] ?? ''),
                        trim($args['quantity_note'] ?? ''),
                        ($args['priority'] ?? 'normal') === 'urgente' ? 'urgente' : 'normal',
                        date('Y-m-d H:i:s'),
                    ]);
                $out = ['ok' => true, 'id' => $rid];
            } elseif ($toolName === 'list_products') {
                $sql = !empty($args['highlight_only'])
                    ? 'SELECT id, code, name, price, category, stock, is_highlight FROM products WHERE is_highlight = 1 ORDER BY created_at DESC'
                    : 'SELECT id, code, name, price, category, stock, is_highlight FROM products ORDER BY created_at DESC';
                $out = $pdo->query($sql)->fetchAll();
            } elseif ($toolName === 'create_or_update_product') {
                $pid = $args['id'] ?? uuidV4();
                $stmt = $pdo->prepare('SELECT id FROM products WHERE id = ?');
                $stmt->execute([$pid]);
                if ($stmt->fetch()) {
                    $pdo->prepare('UPDATE products SET name=?, price=?, category=?, stock=?, description=?, is_highlight=? WHERE id=?')
                        ->execute([
                            $args['name'],
                            (float)$args['price'],
                            $args['category'] ?? 'Geral',
                            (int)($args['stock'] ?? 0),
                            $args['description'] ?? '',
                            !empty($args['is_highlight']) ? 1 : 0,
                            $pid,
                        ]);
                } else {
                    $maxCode = (int)$pdo->query('SELECT COALESCE(MAX(code), 100) FROM products')->fetchColumn();
                    $pdo->prepare('INSERT INTO products (id, name, price, category, is_highlight, image_url, images, description, stock, code, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
                        ->execute([
                            $pid,
                            $args['name'],
                            (float)$args['price'],
                            $args['category'] ?? 'Geral',
                            !empty($args['is_highlight']) ? 1 : 0,
                            '',
                            '[]',
                            $args['description'] ?? '',
                            (int)($args['stock'] ?? 0),
                            max(101, $maxCode + 1),
                            '{}',
                            date('Y-m-d H:i:s'),
                        ]);
                }
                $out = ['ok' => true, 'id' => $pid];
            } else {
                jsonResponse(['jsonrpc' => '2.0', 'id' => $rpcId, 'error' => ['code' => -32601, 'message' => "Ferramenta desconhecida: $toolName"]], 404);
            }

            jsonResponse([
                'jsonrpc' => '2.0',
                'id' => $rpcId,
                'result' => [
                    'content' => [['type' => 'text', 'text' => json_encode($out, JSON_UNESCAPED_UNICODE)]],
                ],
            ]);
        }

        jsonResponse(['jsonrpc' => '2.0', 'id' => $rpcId, 'error' => ['code' => -32601, 'message' => "Método não suportado: $rpcMethod"]], 404);
    }

    jsonResponse(['error' => 'Rota não encontrada'], 404);
} catch (Throwable $e) {
    jsonResponse(['error' => $e->getMessage()], 500);
}
