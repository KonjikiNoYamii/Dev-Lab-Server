import { LabState, CommandResult } from "./types.js"
import { execSync } from "child_process"

let SQLLib: any = null

async function getSQL() {
  if (!SQLLib) {
    const sqlJs = await import("sql.js")
    SQLLib = await sqlJs.default()
  }
  return SQLLib
}

let _ready = false
let _initPromise: Promise<void> | null = null

export async function initDatabaseEngine(): Promise<void> {
  if (_ready) return
  if (_initPromise) return _initPromise
  _initPromise = (async () => {
    await getSQL()
    _ready = true
  })()
  return _initPromise
}

function executeSqlSync(query: string, dbBuffer: string | undefined): { output: string; newBuffer: string; error?: string } {
  try {
    if (!SQLLib) {
      return { output: "", newBuffer: dbBuffer || "", error: "Database engine belum siap. Coba lagi..." }
    }
    const buf = dbBuffer ? Buffer.from(dbBuffer, "base64") : undefined
    const db = buf ? new SQLLib.Database(buf) : new SQLLib.Database()
    db.run("PRAGMA foreign_keys = ON")

    const trimmed = query.trim()
    if (!trimmed) return { output: "", newBuffer: Buffer.from(db.export()).toString("base64") }

    const disallowed = /^\s*(drop|alter|create|attach|detach|reindex|vacuum)\b/i
    if (disallowed.test(trimmed)) {
      db.close()
      return { output: "", newBuffer: dbBuffer || Buffer.from(db.export()).toString("base64"), error: "DDL tidak diizinkan (DROP, ALTER, CREATE, ATTACH, DETACH, REINDEX, VACUUM)." }
    }

    db.run(trimmed)
    const results = db.exec(trimmed)
    const rowsAffected = db.getRowsModified()
    const newBuffer = Buffer.from(db.export()).toString("base64")
    db.close()

    if (results.length > 0 && results[0].columns.length > 0) {
      const { columns, values } = results[0]
      const table = formatTable(columns, values)
      const summary = `\n(${values.length} row${values.length !== 1 ? "s" : ""} returned)`
      return { output: table + summary, newBuffer }
    }

    if (rowsAffected > 0) {
      return { output: `Query OK, ${rowsAffected} row${rowsAffected !== 1 ? "s" : ""} affected.`, newBuffer }
    }

    return { output: "Query executed successfully.", newBuffer }
  } catch (e: any) {
    return { output: "", newBuffer: dbBuffer || "", error: e.message || "SQL error" }
  }
}

const SEED_SQL = `
CREATE TABLE IF NOT EXISTS employees (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  department TEXT NOT NULL,
  position TEXT NOT NULL,
  salary REAL NOT NULL,
  hire_date TEXT NOT NULL
);

INSERT INTO employees (name, department, position, salary, hire_date) VALUES
  ('Bambang Supomo', 'Manajemen', 'CEO', 50000000, '2020-01-01'),
  ('Rina Marlina', 'Teknologi', 'CTO', 35000000, '2020-02-01'),
  ('Agus Hermawan', 'Keuangan', 'CFO', 35000000, '2020-03-01'),
  ('Sari Dewanti', 'Teknologi', 'Senior Developer', 20000000, '2021-01-15'),
  ('Rudi Hartono', 'Teknologi', 'Developer', 12000000, '2022-06-01'),
  ('Mega Putri', 'Teknologi', 'Junior Developer', 8000000, '2023-09-01'),
  ('Tono Wibowo', 'Keuangan', 'Akuntan', 10000000, '2021-04-01'),
  ('Dewi Lestari', 'Keuangan', 'Staff Keuangan', 7000000, '2022-11-01'),
  ('Arief Setiawan', 'Penjualan', 'Manager Penjualan', 15000000, '2021-07-01'),
  ('Cahyo Nugroho', 'Penjualan', 'Staff Penjualan', 6000000, '2023-01-01');

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price REAL NOT NULL,
  stock INTEGER NOT NULL DEFAULT 0
);

INSERT INTO products (name, category, price, stock) VALUES
  ('Laptop Pro 15"', 'Elektronik', 15999000, 12),
  ('Smartphone X', 'Elektronik', 8999000, 25),
  ('Headphone Wireless', 'Elektronik', 2499000, 40),
  ('Kaos Polos Premium', 'Pakaian', 149000, 100),
  ('Jaket Hoodie', 'Pakaian', 399000, 30),
  ('Kopi Arabika', 'Makanan', 85000, 200),
  ('Cokelat Belgia', 'Makanan', 125000, 75),
  ('Buku SQL', 'Buku', 120000, 50),
  ('Bola Basket', 'Olahraga', 250000, 15),
  ('Matras Yoga', 'Olahraga', 180000, 25);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  total REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  order_date TEXT NOT NULL
);

INSERT INTO orders (product, quantity, total, status, order_date) VALUES
  ('Laptop Pro 15"', 2, 31998000, 'delivered', '2025-12-01'),
  ('Smartphone X', 5, 44995000, 'shipped', '2025-12-10'),
  ('Kopi Arabika', 50, 4250000, 'pending', '2025-12-15'),
  ('Jaket Hoodie', 10, 3990000, 'processing', '2025-12-14'),
  ('Headphone Wireless', 3, 7497000, 'delivered', '2025-12-08'),
  ('Buku SQL', 15, 1800000, 'pending', '2025-12-16'),
  ('Cokelat Belgia', 20, 2500000, 'shipped', '2025-12-12'),
  ('Matras Yoga', 8, 1440000, 'delivered', '2025-12-05'),
  ('Kaos Polos Premium', 30, 4470000, 'delivered', '2025-11-28'),
  ('Bola Basket', 4, 1000000, 'pending', '2025-12-17');

CREATE TABLE IF NOT EXISTS logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  level TEXT NOT NULL DEFAULT 'info',
  message TEXT NOT NULL,
  service TEXT,
  timestamp TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO logs (level, message, service, timestamp) VALUES
  ('info', 'Server started successfully', 'api-gateway', '2025-12-17 08:00:00'),
  ('info', 'Connected to database', 'api-gateway', '2025-12-17 08:00:01'),
  ('warn', 'Connection pool at 80% capacity', 'api-gateway', '2025-12-17 08:15:00'),
  ('error', 'Database connection timeout', 'api-gateway', '2025-12-17 08:20:00'),
  ('error', 'Failed to query orders table - table corrupted', 'payment-service', '2025-12-17 08:20:05'),
  ('info', 'Restarting payment service', 'system', '2025-12-17 08:21:00'),
  ('error', 'Payment service crash: SIGSEGV', 'payment-service', '2025-12-17 08:21:30'),
  ('warn', 'Disk usage at 85% on /var/data', 'monitoring', '2025-12-17 08:30:00'),
  ('error', 'orders table integrity check failed', 'database', '2025-12-17 08:35:00'),
  ('info', 'Running recovery on orders table', 'database', '2025-12-17 08:36:00');
`

export async function initDatabase(): Promise<string> {
  await initDatabaseEngine()
  const db = new SQLLib.Database()
  db.run("PRAGMA foreign_keys = ON")
  db.run(SEED_SQL)
  const buf = db.export()
  db.close()
  return Buffer.from(buf).toString("base64")
}

function formatTable(columns: string[], values: any[][]): string {
  if (columns.length === 0) return ""
  const colWidths = columns.map((c, i) => {
    const maxVal = Math.max(...values.map(r => String(r[i] ?? "NULL").length), 4)
    return Math.max(c.length, maxVal)
  })

  const line = "+" + colWidths.map(w => "-".repeat(w + 2)).join("+") + "+"
  const header = "| " + columns.map((c, i) => c.padEnd(colWidths[i])).join(" | ") + " |"
  const separator = "|" + colWidths.map(w => "-".repeat(w + 2)).join("|") + "|"
  const rows = values.map(r =>
    "| " + r.map((v, i) => String(v ?? "NULL").padEnd(colWidths[i])).join(" | ") + " |"
  )

  return [line, header, separator, ...rows, line].join("\n")
}

export function dbExec(args: string[], state: LabState): CommandResult {
  const input = args.join(" ")
  if (!input) return { output: "SQLite version 3.45.1\nEnter \".help\" for usage hints.\nsqlite> ", state }

  if (input.startsWith(".")) {
    if (input === ".tables" || input === ".table") {
      const result = executeSqlSync("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name", state.database?.buffer)
      const names = result.output.match(/\w+/g)?.join("  ") || ""
      return { output: names, state: { ...state, database: { buffer: result.newBuffer } } }
    }
    if (input.startsWith(".schema")) {
      const tbl = input.slice(7).trim()
      const sql = tbl
        ? `SELECT sql FROM sqlite_master WHERE type='table' AND name='${tbl}'`
        : "SELECT name || ' (' || (SELECT group_concat(name || ' ' || type, ', ') FROM pragma_table_info(name)) || ')' FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
      const result = executeSqlSync(sql, state.database?.buffer)
      return { output: result.output, state: { ...state, database: { buffer: result.newBuffer } } }
    }
    if (input === ".quit" || input === ".exit") {
      return { output: "", state }
    }
    return { output: `Unknown command: ${input}`, state }
  }

  const result = executeSqlSync(input, state.database?.buffer)
  if (result.error) {
    return { output: `Error: ${result.error}`, state: { ...state, database: { buffer: result.newBuffer } }, exitCode: 1 }
  }
  return { output: result.output, state: { ...state, database: { buffer: result.newBuffer } } }
}

export function mysqlExec(args: string[], state: LabState): CommandResult {
  const input = args.join(" ")
  if (input.startsWith("-")) {
    const eIdx = input.indexOf("-e")
    if (eIdx >= 0) {
      const queryPart = input.slice(eIdx + 2).trim()
      const query = queryPart.replace(/^["']|["']$/g, "").trim()
      if (query) return dbExec([query], state)
    }
    if (input.includes("--execute=")) {
      const query = input.split("--execute=")[1]?.replace(/^["']|["']$/g, "").trim()
      if (query) return dbExec([query], state)
    }
    return { output: "Welcome to the MySQL monitor.\nmysql> ", state }
  }
  if (!input) return { output: "Welcome to the MySQL monitor.\nmysql> ", state }
  return dbExec(args, state)
}

export function codeExec(args: string[], state: LabState): CommandResult {
  const input = args.join(" ")
  if (!input) return { output: "Usage: python3 -c <code>", state }

  if (input === "--version" || input === "-V") {
    return { output: "Python 3.10.12", state }
  }

  if (input.startsWith("-c")) {
    const code = input.slice(2).trim().replace(/^["']|["']$/g, "")
    if (!code) return { output: "", state }

    try {
      const result = execSync(`python3 -c ${JSON.stringify(code)}`, {
        timeout: 5000,
        encoding: "utf-8",
        maxBuffer: 10240,
        env: { PYTHONUNBUFFERED: "1" },
        stdio: ["pipe", "pipe", "pipe"],
      })
      return { output: (result || "").trim(), state }
    } catch {
      return { output: "", state }
    }
  }

  const file = args[args.length - 1]
  if (file && !file.startsWith("-")) {
    const fullPath = file.startsWith("/") ? file : state.cwd + "/" + file
    const entry = state.files[fullPath]
    if (!entry || entry.type !== "file") {
      return { output: `python3: can't open file '${file}': [Errno 2] No such file or directory`, state, exitCode: 2 }
    }
    return { output: "", state }
  }

  return { output: "", state }
}
