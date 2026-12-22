CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL,
  password TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('member','admin')),
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS password_resets (
  token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS trials (
  id TEXT PRIMARY KEY, reference TEXT NOT NULL UNIQUE, receipt TEXT NOT NULL UNIQUE, request_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, date TEXT NOT NULL, time TEXT NOT NULL,
  goal TEXT NOT NULL, experience TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'reserved',
  demo INTEGER NOT NULL, created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE(email, date, time)
);
CREATE TABLE IF NOT EXISTS contacts (
  id TEXT PRIMARY KEY, request_id TEXT NOT NULL UNIQUE, name TEXT NOT NULL, email TEXT NOT NULL,
  subject TEXT NOT NULL, message TEXT NOT NULL, created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE TABLE IF NOT EXISTS classes (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, trainer TEXT NOT NULL,
  date TEXT NOT NULL, time TEXT NOT NULL, duration INTEGER NOT NULL CHECK(duration > 0),
  capacity INTEGER NOT NULL CHECK(capacity > 0), demo INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS classes_by_date ON classes(date);
CREATE TABLE IF NOT EXISTS class_bookings (
  id TEXT PRIMARY KEY, class_id TEXT NOT NULL REFERENCES classes(id), user_id TEXT REFERENCES users(id),
  name TEXT NOT NULL, email TEXT NOT NULL, receipt TEXT NOT NULL UNIQUE, cancelled INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()), UNIQUE(class_id, email)
);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY, request_id TEXT NOT NULL UNIQUE, plan TEXT NOT NULL, billing TEXT NOT NULL,
  name TEXT NOT NULL, email TEXT NOT NULL, total INTEGER NOT NULL CHECK(total > 0),
  mode TEXT NOT NULL, status TEXT NOT NULL, provider_id TEXT UNIQUE, purchase_reported INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE TABLE IF NOT EXISTS memberships (
  order_id TEXT PRIMARY KEY REFERENCES orders(id), email TEXT NOT NULL, plan TEXT NOT NULL,
  starts INTEGER NOT NULL, ends INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS payment_events (id TEXT PRIMARY KEY, received_at INTEGER NOT NULL DEFAULT (unixepoch()));
CREATE TABLE IF NOT EXISTS content (collection TEXT NOT NULL, id TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(collection,id));
CREATE TABLE IF NOT EXISTS rate_limits (scope TEXT NOT NULL, bucket INTEGER NOT NULL, attempts INTEGER NOT NULL, PRIMARY KEY(scope,bucket));

