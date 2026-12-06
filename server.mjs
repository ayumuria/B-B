import http from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";
import Database from "better-sqlite3";

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "127.0.0.1";
const dbPath = process.env.DB_PATH || "./data/bbgames.sqlite";
const db = new Database(dbPath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

function d1Statement(sql, params = []) {
  return {
    sql, params,
    bind(...values) { return d1Statement(sql, values); },
    first() { return db.prepare(sql).get(...params) ?? null; },
    all() { return { results: db.prepare(sql).all(...params), success: true }; },
    run() {
      const info = db.prepare(sql).run(...params);
      return { success: true, meta: { changes: info.changes, last_row_id: Number(info.lastInsertRowid || 0) } };
    }
  };
}
const D1 = {
  prepare(sql) { return d1Statement(sql); },
  batch(statements) {
    const execute = db.transaction(() => statements.map(s => {
      const info = db.prepare(s.sql).run(...s.params);
      return { success: true, meta: { changes: info.changes, last_row_id: Number(info.lastInsertRowid || 0) } };
    }));
    return execute();
  }
};

const workerPath = path.resolve("dist/server/index.js");
const { default: worker } = await import(pathToFileURL(workerPath).href + "?v=" + Date.now());
const env = { DB: D1, OWNER_KEY_DIGEST: process.env.OWNER_KEY_DIGEST || "" };

const server = http.createServer(async (incoming, outgoing) => {
  try {
    if (incoming.url === "/healthz") {
      outgoing.writeHead(200, { "content-type": "text/plain; charset=utf-8" });
      outgoing.end("ok");
      return;
    }
    const chunks = [];
    for await (const chunk of incoming) chunks.push(chunk);
    const body = Buffer.concat(chunks);
    const method = incoming.method || "GET";
    const headers = new Headers();
    for (const [key, value] of Object.entries(incoming.headers)) {
      if (Array.isArray(value)) value.forEach(v => headers.append(key, v));
      else if (value !== undefined) headers.set(key, value);
    }
    const request = new Request(`http://${host}:${port}${incoming.url || "/"}`, {
      method, headers,
      ...(method === "GET" || method === "HEAD" ? {} : { body })
    });
    const response = await worker.fetch(request, env);
    outgoing.writeHead(response.status, Object.fromEntries(response.headers.entries()));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error("Request failed:", error?.stack || error);
    if (!outgoing.headersSent) outgoing.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
    outgoing.end("Internal Server Error");
  }
});

server.listen(port, host, () => console.log(`B&B GAME listening on http://${host}:${port}`));
for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => server.close(() => { db.close(); process.exit(0); }));
}
