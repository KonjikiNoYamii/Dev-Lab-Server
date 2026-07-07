import initSqlJs, { Database as SqliteDb } from "sql.js"

let SQL: Awaited<ReturnType<typeof initSqlJs>> | null = null

async function getSQL() {
  if (!SQL) SQL = await initSqlJs()
  return SQL
}

const SEED_SQL = `
CREATE TABLE categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

INSERT INTO categories (name, slug, description) VALUES
  ('Elektronik', 'elektronik', 'Barang elektronik dan gadget'),
  ('Pakaian', 'pakaian', 'Pakaian pria dan wanita'),
  ('Makanan', 'makanan', 'Makanan dan minuman'),
  ('Buku', 'buku', 'Buku dan alat tulis'),
  ('Olahraga', 'olahraga', 'Perlengkapan olahraga');

CREATE TABLE products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category_id INTEGER NOT NULL,
  price REAL NOT NULL,
  stock INTEGER NOT NULL DEFAULT 0,
  rating REAL DEFAULT 0,
  description TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

INSERT INTO products (name, category_id, price, stock, rating, description) VALUES
  ('Laptop Pro 15"', 1, 15999000, 12, 4.7, 'Laptop dengan prosesor terbaru dan RAM 16GB'),
  ('Smartphone X', 1, 8999000, 25, 4.5, 'Smartphone 5G dengan kamera 108MP'),
  ('Headphone Wireless', 1, 2499000, 40, 4.3, 'Headphone noise-cancelling premium'),
  ('Kaos Polos Premium', 2, 149000, 100, 4.1, 'Kaos katun organik ukuran S-XXL'),
  ('Jaket Hoodie', 2, 399000, 30, 4.4, 'Jaket hoodie bahan fleece tebal'),
  ('Sepatu Running Air', 2, 599000, 20, 4.6, 'Sepatu lari dengan teknologi air cushion'),
  ('Kopi Arabika Premium', 3, 85000, 200, 4.8, 'Kopi arabika asli Gayo Aceh 250gr'),
  ('Cokelat Belgia', 3, 125000, 75, 4.5, 'Cokelat import Belgia 500gr'),
  ('Buku SQL untuk Pemula', 4, 120000, 50, 4.2, 'Panduan lengkap SQL dari dasar hingga mahir'),
  ('Novel Fiksi Ilmiah', 4, 95000, 35, 4.0, 'Novel best-seller internasional'),
  ('Bola Basket', 5, 250000, 15, 4.3, 'Bola basket ukuran standar FIBA'),
  ('Matras Yoga', 5, 180000, 25, 4.0, 'Matras yoga anti-slip tebal 6mm');

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'customer',
  city TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

INSERT INTO users (name, email, role, city) VALUES
  ('Andi Pratama', 'andi@email.com', 'customer', 'Jakarta'),
  ('Budi Santoso', 'budi@email.com', 'customer', 'Bandung'),
  ('Citra Dewi', 'citra@email.com', 'admin', 'Surabaya'),
  ('Dian Kurniawan', 'dian@email.com', 'customer', 'Yogyakarta'),
  ('Eko Wahyudi', 'eko@email.com', 'customer', 'Jakarta'),
  ('Fitri Handayani', 'fitri@email.com', 'admin', 'Bandung'),
  ('Gilang Ramadan', 'gilang@email.com', 'customer', 'Semarang'),
  ('Hana Pratiwi', 'hana@email.com', 'customer', 'Medan');

CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  total REAL NOT NULL,
  notes TEXT,
  ordered_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

INSERT INTO orders (user_id, status, total, notes, ordered_at) VALUES
  (1, 'delivered', 2499000, 'Kirim sebelum jam 5 sore', '2025-12-01 10:00:00'),
  (1, 'delivered', 15999000, '', '2025-12-05 14:30:00'),
  (2, 'shipped', 85000, 'Bungkus kado', '2025-12-10 09:15:00'),
  (3, 'delivered', 599000, '', '2025-12-08 16:45:00'),
  (4, 'pending', 120000, '', '2025-12-15 11:20:00'),
  (4, 'delivered', 399000, '', '2025-11-20 08:00:00'),
  (5, 'shipped', 8999000, 'COD', '2025-12-12 13:00:00'),
  (6, 'delivered', 125000, '', '2025-12-03 10:30:00'),
  (7, 'pending', 250000, '', '2025-12-16 15:45:00'),
  (7, 'processing', 149000, 'Ukuran L', '2025-12-14 09:00:00'),
  (8, 'delivered', 180000, '', '2025-11-25 14:00:00');

CREATE TABLE order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  price REAL NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

INSERT INTO order_items (order_id, product_id, quantity, price) VALUES
  (1, 3, 1, 2499000),
  (2, 1, 1, 15999000),
  (3, 7, 1, 85000),
  (4, 6, 1, 599000),
  (5, 9, 1, 120000),
  (6, 5, 1, 399000),
  (7, 2, 1, 8999000),
  (8, 8, 1, 125000),
  (9, 11, 1, 250000),
  (10, 4, 1, 149000),
  (11, 12, 1, 180000);

CREATE TABLE employees (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  department TEXT NOT NULL,
  position TEXT NOT NULL,
  salary REAL NOT NULL,
  hire_date TEXT NOT NULL,
  manager_id INTEGER,
  FOREIGN KEY (manager_id) REFERENCES employees(id)
);

INSERT INTO employees (name, department, position, salary, hire_date, manager_id) VALUES
  ('Bambang Supomo', 'Manajemen', 'CEO', 50000000, '2020-01-01', NULL),
  ('Rina Marlina', 'Teknologi', 'CTO', 35000000, '2020-02-01', 1),
  ('Agus Hermawan', 'Keuangan', 'CFO', 35000000, '2020-03-01', 1),
  ('Sari Dewanti', 'Teknologi', 'Senior Developer', 20000000, '2021-01-15', 2),
  ('Rudi Hartono', 'Teknologi', 'Developer', 12000000, '2022-06-01', 4),
  ('Mega Putri', 'Teknologi', 'Junior Developer', 8000000, '2023-09-01', 4),
  ('Tono Wibowo', 'Keuangan', 'Akuntan', 10000000, '2021-04-01', 3),
  ('Dewi Lestari', 'Keuangan', 'Staff Keuangan', 7000000, '2022-11-01', 7),
  ('Arief Setiawan', 'Penjualan', 'Manager Penjualan', 15000000, '2021-07-01', 1),
  ('Cahyo Nugroho', 'Penjualan', 'Staff Penjualan', 6000000, '2023-01-01', 9);
`

interface SqlPlaygroundSession {
  db: SqliteDb
  createdAt: number
}

const sessions = new Map<string, SqlPlaygroundSession>()

const SESSION_TTL = 60 * 60 * 1000

setInterval(() => {
  const now = Date.now()
  for (const [id, s] of sessions) {
    if (now - s.createdAt > SESSION_TTL) {
      s.db.close()
      sessions.delete(id)
    }
  }
}, 5 * 60 * 1000)

export async function createSession(): Promise<string> {
  const sql = await getSQL()
  const db = new sql.Database()
  db.run("PRAGMA foreign_keys = ON")
  db.run(SEED_SQL)

  const id = crypto.randomUUID()
  sessions.set(id, { db, createdAt: Date.now() })
  return id
}

export function getSession(id: string): SqlPlaygroundSession | undefined {
  return sessions.get(id)
}

export function deleteSession(id: string) {
  const s = sessions.get(id)
  if (s) {
    s.db.close()
    sessions.delete(id)
  }
}

export interface SqlExecResult {
  columns: string[]
  values: any[][]
  affectedRows: number
  error?: string
}

export function executeQuery(sessionId: string, query: string): SqlExecResult {
  const session = sessions.get(sessionId)
  if (!session) return { columns: [], values: [], affectedRows: 0, error: "Session tidak ditemukan. Buat session baru." }

  const trimmed = query.trim()
  if (!trimmed) return { columns: [], values: [], affectedRows: 0 }

  const disallowed = /^\s*(drop|alter|create|attach|detach|reindex|vacuum)\b/i
  if (disallowed.test(trimmed)) {
    return { columns: [], values: [], affectedRows: 0, error: "Perintah DDL tidak diizinkan (DROP, ALTER, CREATE, ATTACH, DETACH, REINDEX, VACUUM). Hanya SELECT, INSERT, UPDATE, DELETE." }
  }

  try {
    session.db.run(trimmed)
    const results = session.db.exec(trimmed)
    const rowsAffected = session.db.getRowsModified()

    if (results.length > 0) {
      const { columns, values } = results[0]
      return { columns, values, affectedRows: rowsAffected }
    }

    return { columns: [], values: [], affectedRows: rowsAffected }
  } catch (e: any) {
    return { columns: [], values: [], affectedRows: 0, error: e.message || "Error executing query" }
  }
}

export function getSchema(sessionId: string): { tables: string[]; schema: Record<string, { name: string; type: string; nullable: boolean; pk: boolean }[]> } {
  const session = sessions.get(sessionId)
  if (!session) return { tables: [], schema: {} }

  try {
    const tablesResult = session.db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
    const tables: string[] = tablesResult.length > 0 ? tablesResult[0].values.map(r => r[0] as string) : []

    const schema: Record<string, { name: string; type: string; nullable: boolean; pk: boolean }[]> = {}
    for (const table of tables) {
      const cols = session.db.exec(`PRAGMA table_info('${table}')`)
      if (cols.length > 0) {
        schema[table] = cols[0].values.map(r => ({
          name: r[1] as string,
          type: (r[2] as string) || "TEXT",
          nullable: r[3] === 0,
          pk: r[5] === 1,
        }))
      }
    }
    return { tables, schema }
  } catch {
    return { tables: [], schema: {} }
  }
}

export function resetSession(sessionId: string): boolean {
  const existing = sessions.get(sessionId)
  if (existing) existing.db.close()
  sessions.delete(sessionId)
  return true
}
