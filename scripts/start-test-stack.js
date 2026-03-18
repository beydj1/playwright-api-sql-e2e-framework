const express = require('express');
const { Client } = require('pg');

const PORT = Number(process.env.APP_PORT || 3000);
const DATABASE_URL =
  process.env.DATABASE_URL ||
  'postgresql://postgres:postgres@127.0.0.1:5432/playwright_ci';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function connectWithRetry(maxRetries = 20, delayMs = 1500) {
  let lastError;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const client = new Client({ connectionString: DATABASE_URL });
    try {
      await client.connect();
      return client;
    } catch (error) {
      lastError = error;
      console.warn(
        `[test-stack] DB connection attempt ${attempt}/${maxRetries} failed. Retrying...`
      );
      await sleep(delayMs);
    }
  }

  throw new Error(
    `[test-stack] Could not connect to Postgres after retries: ${lastError?.message}`
  );
}

async function migrateAndSeed(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const { rows } = await client.query('SELECT COUNT(*)::INT AS count FROM users;');
  if (rows[0].count === 0) {
    await client.query(
      `INSERT INTO users (name) VALUES ($1), ($2), ($3);`,
      ['Ada Lovelace', 'Grace Hopper', 'Alan Turing']
    );
    console.log('[test-stack] Seeded users table.');
  }
}

async function startServer() {
  const db = await connectWithRetry();
  await migrateAndSeed(db);

  const app = express();

  app.get('/health', async (_req, res) => {
    try {
      await db.query('SELECT 1;');
      res.status(200).json({ ok: true });
    } catch (error) {
      res.status(500).json({ ok: false, error: error.message });
    }
  });

  app.get('/api/users', async (_req, res) => {
    const { rows } = await db.query(
      'SELECT id, name, created_at FROM users ORDER BY id ASC;'
    );
    res.json(rows);
  });

  app.get('/', (_req, res) => {
    res.type('html').send(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>Playwright API + SQL Integration Placeholder</title>
        </head>
        <body>
          <main>
            <h1 data-testid="title">Integration Placeholder App</h1>
            <p>This page simulates a UI that depends on API + SQL data.</p>
            <button id="load-users">Load users</button>
            <ul id="user-list"></ul>
          </main>

          <script>
            const button = document.getElementById('load-users');
            const list = document.getElementById('user-list');

            button.addEventListener('click', async () => {
              const response = await fetch('/api/users');
              const users = await response.json();
              list.innerHTML = users
                .map((user) => '<li data-testid="user-item">' + user.id + ': ' + user.name + '</li>')
                .join('');
            });
          </script>
        </body>
      </html>
    `);
  });

  const server = app.listen(PORT, () => {
    console.log(`[test-stack] App listening on http://127.0.0.1:${PORT}`);
  });

  const gracefulShutdown = async () => {
    console.log('[test-stack] Shutting down...');
    server.close(async () => {
      await db.end();
      process.exit(0);
    });
  };

  process.on('SIGINT', gracefulShutdown);
  process.on('SIGTERM', gracefulShutdown);
}

startServer().catch((error) => {
  console.error(error);
  process.exit(1);
});
