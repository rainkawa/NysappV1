import express from "express";
import cors from "cors";
import pg from "pg";
import { createServer as createViteServer } from "vite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const { Pool } = pg;
const app = express();
const port = Number(process.env.PORT || 5000);
const root = path.dirname(fileURLToPath(import.meta.url));
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const currentUserId = "demo-deniz";

async function setupDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS nysapp_users (
      id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      handle TEXT NOT NULL UNIQUE,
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

  await pool.query(
    `INSERT INTO nysapp_users (id, display_name, handle, bio, avatar_url, is_verified)
     VALUES
       ('demo-deniz', 'Deniz Kaya', 'denizkaya', 'Üret, paylaş, keşfet.', 'https://i.pravatar.cc/160?img=12', true),
       ('selin-aydin', 'Selin Aydın', 'selinaydin', 'Tasarım ve günlük keşifler.', 'https://i.pravatar.cc/160?img=32', true),
       ('arda-demir', 'Arda Demir', 'ardademir', 'Doğa, kahve ve iyi fikirler.', 'https://i.pravatar.cc/160?img=47', false),
       ('melis-yilmaz', 'Melis Yılmaz', 'melisy', 'Görsel hikâyeler.', 'https://i.pravatar.cc/160?img=5', false),
       ('emre-can', 'Emre Can', 'emrecan', 'Yeni şeyler öğreniyorum.', 'https://i.pravatar.cc/160?img=14', false)
     ON CONFLICT (id) DO NOTHING`,
  );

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
    'avatarUrl', ${alias}.avatar_url,
    'bio', ${alias}.bio,
    'verified', ${alias}.is_verified
  )`;
}

app.get("/api/health", (_req, res) => res.json({ ok: true, app: "Nysapp" }));

app.get("/api/me", async (_req, res) => {
  const { rows } = await pool.query(`SELECT id, display_name AS name, handle AS username, avatar_url AS "avatarUrl", bio FROM nysapp_users WHERE id = $1`, [currentUserId]);
  res.json(rows[0]);
});

app.get("/api/posts", async (req, res) => {
  const search = String(req.query.q || "").trim();
  const params = [currentUserId];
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
    [body, currentUserId],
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
    const existing = await client.query(`SELECT 1 FROM nysapp_likes WHERE post_id = $1 AND user_id = $2`, [id, currentUserId]);
    const liked = existing.rowCount === 0;
    if (liked) await client.query(`INSERT INTO nysapp_likes (post_id, user_id) VALUES ($1, $2)`, [id, currentUserId]);
    else await client.query(`DELETE FROM nysapp_likes WHERE post_id = $1 AND user_id = $2`, [id, currentUserId]);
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
    [Number(req.params.id), currentUserId, body],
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
    [currentUserId],
  );
  res.json(rows);
});

app.post("/api/users/:id/follow", async (req, res) => {
  const target = String(req.params.id);
  const existing = await pool.query(`SELECT 1 FROM nysapp_follows WHERE follower_id = $1 AND following_id = $2`, [currentUserId, target]);
  const following = existing.rowCount === 0;
  if (following) await pool.query(`INSERT INTO nysapp_follows (follower_id, following_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [currentUserId, target]);
  else await pool.query(`DELETE FROM nysapp_follows WHERE follower_id = $1 AND following_id = $2`, [currentUserId, target]);
  res.json({ following });
});

await setupDatabase();
const vite = await createViteServer({ configFile: path.join(root, "vite.config.js"), server: { middlewareMode: true }, appType: "spa" });
app.use(vite.middlewares);
app.listen(port, "0.0.0.0", () => console.error(`Nysapp running on port ${port}`));