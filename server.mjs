import express from "express";
import cors from "cors";
import pg from "pg";
import { createServer as createViteServer } from "vite";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";

const { Pool } = pg;
const app = express();
const port = Number(process.env.PORT || 5000);
const root = path.dirname(fileURLToPath(import.meta.url));
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const sessions = new Map();

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, expected] = String(stored || "").split(":");
  if (!salt || !expected) return false;
  const actual = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(actual, "hex"), Buffer.from(expected, "hex"));
}

function setSession(res, userId) {
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, userId);
  res.setHeader("Set-Cookie", `nysapp_session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800`);
}

function sessionUserId(req) {
  const cookie = req.headers.cookie || "";
  const token = cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith("nysapp_session="))?.split("=")[1];
  return token ? sessions.get(token) : null;
}

function requireAuth(req, res, next) {
  const userId = sessionUserId(req);
  if (!userId) return res.status(401).json({ error: "Giriş yapmanız gerekiyor." });
  req.userId = userId;
  next();
}

async function setupDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS nysapp_users (
      id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      handle TEXT NOT NULL UNIQUE,
      email TEXT UNIQUE,
      password_hash TEXT,
      role TEXT NOT NULL DEFAULT 'user',
      bio TEXT DEFAULT '',
      avatar_url TEXT DEFAULT '',
      is_verified BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS nysapp_posts (
      id BIGSERIAL PRIMARY KEY,
      content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 1000),
      author_id TEXT NOT NULL REFERENCES nysapp_users(id),
      media JSONB NOT NULL DEFAULT '[]'::jsonb,
      likes_count INTEGER NOT NULL DEFAULT 0,
      replies_count INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS nysapp_likes (
      post_id BIGINT NOT NULL REFERENCES nysapp_posts(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES nysapp_users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (post_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS nysapp_comments (
      id BIGSERIAL PRIMARY KEY,
      post_id BIGINT NOT NULL REFERENCES nysapp_posts(id) ON DELETE CASCADE,
      author_id TEXT NOT NULL REFERENCES nysapp_users(id),
      content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 500),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS nysapp_follows (
      follower_id TEXT NOT NULL REFERENCES nysapp_users(id) ON DELETE CASCADE,
      following_id TEXT NOT NULL REFERENCES nysapp_users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (follower_id, following_id)
    );
  `);
  await pool.query(`ALTER TABLE nysapp_users ADD COLUMN IF NOT EXISTS email TEXT`);
  await pool.query(`ALTER TABLE nysapp_users ADD COLUMN IF NOT EXISTS password_hash TEXT`);
  await pool.query(`ALTER TABLE nysapp_users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user'`);

  await pool.query(
    `INSERT INTO nysapp_users (id, display_name, handle, email, password_hash, role, bio, avatar_url, is_verified)
     VALUES
       ('demo-deniz', 'Deniz Kaya', 'denizkaya', 'deniz@nysapp.local', $1, 'user', 'Üret, paylaş, keşfet.', 'https://i.pravatar.cc/160?img=12', true),
       ('admin-nysapp', 'Nysapp Yönetici', 'admin', 'admin@admin.com', $2, 'admin', 'Nysapp yönetim hesabı.', 'https://i.pravatar.cc/160?img=68', true),
       ('selin-aydin', 'Selin Aydın', 'selinaydin', 'selin@nysapp.local', NULL, 'user', 'Tasarım ve günlük keşifler.', 'https://i.pravatar.cc/160?img=32', true),
       ('arda-demir', 'Arda Demir', 'ardademir', 'arda@nysapp.local', NULL, 'user', 'Doğa, kahve ve iyi fikirler.', 'https://i.pravatar.cc/160?img=47', false),
       ('melis-yilmaz', 'Melis Yılmaz', 'melisy', 'melis@nysapp.local', NULL, 'user', 'Görsel hikâyeler.', 'https://i.pravatar.cc/160?img=5', false),
       ('emre-can', 'Emre Can', 'emrecan', 'emre@nysapp.local', NULL, 'user', 'Yeni şeyler öğreniyorum.', 'https://i.pravatar.cc/160?img=14', false)
     ON CONFLICT (id) DO NOTHING`,
    [hashPassword("demo"), hashPassword("admin")],
  );
  await pool.query(`UPDATE nysapp_users SET email = 'admin@admin.com', password_hash = $1, role = 'admin' WHERE id = 'admin-nysapp'`, [hashPassword("admin")]);
  await pool.query(`UPDATE nysapp_users SET email = 'deniz@nysapp.local', password_hash = $1 WHERE id = 'demo-deniz' AND password_hash IS NULL`, [hashPassword("demo")]);

  const { rows } = await pool.query(`SELECT count(*)::int AS count FROM nysapp_posts`);
  if (rows[0].count === 0) {
    await pool.query(
      `INSERT INTO nysapp_posts (content, author_id) VALUES
       ('Bugün üretmek için güzel bir gün. Küçük adımlar, büyük değişimler yaratıyor.', 'selin-aydin'),
       ('Hafta sonu rotası belli: biraz doğa, biraz kahve. Başka önerisi olan?', 'arda-demir')`,
    );
  }
}

function userSelect(alias = "u") {
  return `json_build_object(
    'id', ${alias}.id,
    'name', ${alias}.display_name,
    'username', ${alias}.handle,
    'email', ${alias}.email,
    'avatarUrl', ${alias}.avatar_url,
    'bio', ${alias}.bio,
    'verified', ${alias}.is_verified,
    'role', ${alias}.role
  )`;
}

app.post("/api/auth/login", async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  const { rows } = await pool.query(`SELECT id, display_name AS name, handle AS username, email, avatar_url AS "avatarUrl", bio, role FROM nysapp_users WHERE lower(email) = $1`, [email]);
  const user = rows[0];
  const stored = user ? await pool.query(`SELECT password_hash FROM nysapp_users WHERE id = $1`, [user.id]) : null;
  if (!user || !verifyPassword(password, stored?.rows[0]?.password_hash)) {
    return res.status(401).json({ error: "E-posta veya şifre hatalı." });
  }
  setSession(res, user.id);
  res.json(user);
});

app.post("/api/auth/register", async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  const displayName = String(req.body?.displayName || "").trim();
  const handle = String(req.body?.handle || email.split("@")[0]).trim().toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 30);
  if (!email.includes("@") || password.length < 6 || !displayName || !handle) return res.status(400).json({ error: "Ad, geçerli e-posta ve en az 6 karakterli şifre gerekli." });
  try {
    const { rows } = await pool.query(
      `INSERT INTO nysapp_users (id, display_name, handle, email, password_hash, role, avatar_url)
       VALUES ($1, $2, $3, $4, $5, 'user', $6)
       RETURNING id, display_name AS name, handle AS username, email, avatar_url AS "avatarUrl", bio, role`,
      [`user-${crypto.randomUUID()}`, displayName, handle, email, hashPassword(password), `https://i.pravatar.cc/160?u=${encodeURIComponent(email)}`],
    );
    setSession(res, rows[0].id);
    res.status(201).json(rows[0]);
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ error: "Bu e-posta veya kullanıcı adı zaten kullanılıyor." });
    res.status(500).json({ error: "Kayıt oluşturulamadı." });
  }
});

app.post("/api/auth/logout", (req, res) => {
  const cookie = req.headers.cookie || "";
  const token = cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith("nysapp_session="))?.split("=")[1];
  if (token) sessions.delete(token);
  res.setHeader("Set-Cookie", "nysapp_session=; HttpOnly; Path=/; Max-Age=0");
  res.json({ ok: true });
});

app.get("/api/health", (_req, res) => res.json({ ok: true, app: "Nysapp" }));

app.use("/api", requireAuth);

app.get("/api/me", async (req, res) => {
  const { rows } = await pool.query(`SELECT id, display_name AS name, handle AS username, email, avatar_url AS "avatarUrl", bio, role FROM nysapp_users WHERE id = $1`, [req.userId]);
  res.json(rows[0]);
});

app.patch("/api/me", async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const name = String(req.body?.displayName || "").trim();
  const handle = String(req.body?.handle || "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 30);
  const bio = String(req.body?.bio || "").trim().slice(0, 240);
  if (!email.includes("@") || !name || !handle) return res.status(400).json({ error: "Ad, kullanıcı adı ve geçerli e-posta gerekli." });
  try {
    const { rows } = await pool.query(
      `UPDATE nysapp_users SET display_name = $1, handle = $2, email = $3, bio = $4 WHERE id = $5
       RETURNING id, display_name AS name, handle AS username, email, avatar_url AS "avatarUrl", bio, role`,
      [name, handle, email, bio, req.userId],
    );
    res.json(rows[0]);
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ error: "Bu e-posta veya kullanıcı adı zaten kullanılıyor." });
    res.status(500).json({ error: "Profil güncellenemedi." });
  }
});

app.get("/api/posts", async (req, res) => {
  const search = String(req.query.q || "").trim();
  const params = [req.userId];
  let searchSql = "";
  if (search) {
    params.push(`%${search}%`);
    searchSql = `AND (p.content ILIKE $2 OR u.display_name ILIKE $2 OR u.handle ILIKE $2)`;
  }
  const { rows } = await pool.query(
    `SELECT p.id, p.content AS body, p.media, p.created_at AS "createdAt",
      ${userSelect("u")} AS author, p.likes_count AS "likeCount",
      p.replies_count AS "commentCount",
      EXISTS (SELECT 1 FROM nysapp_likes l WHERE l.post_id = p.id AND l.user_id = $1) AS liked
     FROM nysapp_posts p JOIN nysapp_users u ON u.id = p.author_id
     WHERE true ${searchSql} ORDER BY p.created_at DESC LIMIT 100`,
    params,
  );
  res.json(rows);
});

app.post("/api/posts", async (req, res) => {
  const body = String(req.body?.body || "").trim();
  if (!body || body.length > 1000) return res.status(400).json({ error: "Gönderi 1-1000 karakter olmalı." });
  const { rows } = await pool.query(
    `INSERT INTO nysapp_posts (content, author_id) VALUES ($1, $2)
     RETURNING id, content AS body, created_at AS "createdAt"`,
    [body, req.userId],
  );
  const post = await pool.query(
    `SELECT p.id, p.content AS body, p.created_at AS "createdAt", ${userSelect("u")} AS author,
      p.likes_count AS "likeCount", p.replies_count AS "commentCount", false AS liked
     FROM nysapp_posts p JOIN nysapp_users u ON u.id = p.author_id WHERE p.id = $1`,
    [rows[0].id],
  );
  res.status(201).json(post.rows[0]);
});

app.post("/api/posts/:id/like", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Geçersiz gönderi." });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const existing = await client.query(`SELECT 1 FROM nysapp_likes WHERE post_id = $1 AND user_id = $2`, [id, req.userId]);
    const liked = existing.rowCount === 0;
    if (liked) await client.query(`INSERT INTO nysapp_likes (post_id, user_id) VALUES ($1, $2)`, [id, req.userId]);
    else await client.query(`DELETE FROM nysapp_likes WHERE post_id = $1 AND user_id = $2`, [id, req.userId]);
    const result = await client.query(`UPDATE nysapp_posts SET likes_count = (SELECT count(*) FROM nysapp_likes WHERE post_id = $1) WHERE id = $1 RETURNING likes_count`, [id]);
    await client.query("COMMIT");
    if (!result.rowCount) return res.status(404).json({ error: "Gönderi bulunamadı." });
    res.json({ liked, likeCount: result.rows[0].likes_count });
  } catch (error) {
    await client.query("ROLLBACK");
    res.status(500).json({ error: "Beğeni kaydedilemedi." });
  } finally {
    client.release();
  }
});

app.post("/api/posts/:id/repost", async (req, res) => {
  const { rows } = await pool.query(`SELECT content FROM nysapp_posts WHERE id = $1`, [Number(req.params.id)]);
  if (!rows[0]) return res.status(404).json({ error: "Gönderi bulunamadı." });
  const result = await pool.query(
    `INSERT INTO nysapp_posts (content, author_id) VALUES ($1, $2) RETURNING id`,
    [`↻ ${rows[0].content}`, req.userId],
  );
  res.status(201).json({ id: result.rows[0].id });
});

app.get("/api/posts/:id/comments", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT c.id, c.content AS body, c.created_at AS "createdAt", ${userSelect("u")} AS author
     FROM nysapp_comments c JOIN nysapp_users u ON u.id = c.author_id
     WHERE c.post_id = $1 ORDER BY c.created_at ASC`,
    [Number(req.params.id)],
  );
  res.json(rows);
});

app.post("/api/posts/:id/comments", async (req, res) => {
  const body = String(req.body?.body || "").trim();
  if (!body || body.length > 500) return res.status(400).json({ error: "Yorum 1-500 karakter olmalı." });
  const { rows } = await pool.query(
    `INSERT INTO nysapp_comments (post_id, author_id, content) VALUES ($1, $2, $3)
     RETURNING id, content AS body, created_at AS "createdAt"`,
    [Number(req.params.id), req.userId, body],
  );
  await pool.query(`UPDATE nysapp_posts SET replies_count = replies_count + 1 WHERE id = $1`, [Number(req.params.id)]);
  const comment = await pool.query(
    `SELECT c.id, c.content AS body, c.created_at AS "createdAt", ${userSelect("u")} AS author
     FROM nysapp_comments c JOIN nysapp_users u ON u.id = c.author_id WHERE c.id = $1`,
    [rows[0].id],
  );
  res.status(201).json(comment.rows[0]);
});

app.get("/api/suggestions", async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT u.id, u.display_name AS name, u.handle AS username, u.avatar_url AS "avatarUrl", u.bio,
      EXISTS (SELECT 1 FROM nysapp_follows f WHERE f.follower_id = $1 AND f.following_id = u.id) AS following
     FROM nysapp_users u WHERE u.id <> $1 ORDER BY u.created_at LIMIT 10`,
    [req.userId],
  );
  res.json(rows);
});

app.post("/api/users/:id/follow", async (req, res) => {
  const target = String(req.params.id);
  const existing = await pool.query(`SELECT 1 FROM nysapp_follows WHERE follower_id = $1 AND following_id = $2`, [req.userId, target]);
  const following = existing.rowCount === 0;
  if (following) await pool.query(`INSERT INTO nysapp_follows (follower_id, following_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [req.userId, target]);
  else await pool.query(`DELETE FROM nysapp_follows WHERE follower_id = $1 AND following_id = $2`, [req.userId, target]);
  res.json({ following });
});

await setupDatabase();
const vite = await createViteServer({ configFile: path.join(root, "vite.config.js"), server: { middlewareMode: true }, appType: "spa" });
app.use(vite.middlewares);
app.listen(port, "0.0.0.0", () => console.error(`Nysapp running on port ${port}`));