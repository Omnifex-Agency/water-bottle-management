-- Dues follow-up, a proper money book, and notifications.
ALTER TABLE customers ADD COLUMN reminded_at INTEGER;
ALTER TABLE customers ADD COLUMN promise TEXT;
ALTER TABLE costs ADD COLUMN type TEXT NOT NULL DEFAULT 'other';
ALTER TABLE costs ADD COLUMN method TEXT NOT NULL DEFAULT 'cash';
ALTER TABLE costs ADD COLUMN supplier_id TEXT;
ALTER TABLE costs ADD COLUMN rider_id TEXT;
ALTER TABLE costs ADD COLUMN repeat_id INTEGER;
ALTER TABLE costs ADD COLUMN cancelled INTEGER NOT NULL DEFAULT 0;
CREATE TABLE suppliers (id TEXT PRIMARY KEY, vendor_id TEXT NOT NULL REFERENCES vendors(id), name TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '');
CREATE INDEX suppliers_v ON suppliers(vendor_id);
CREATE TABLE repeats (id INTEGER PRIMARY KEY, vendor_id TEXT NOT NULL REFERENCES vendors(id), type TEXT NOT NULL, note TEXT NOT NULL, amount INTEGER NOT NULL, method TEXT NOT NULL, supplier_id TEXT, rider_id TEXT, dom INTEGER NOT NULL, last TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1);
CREATE INDEX repeats_v ON repeats(vendor_id);
-- Money that moves but is not a sale and not a cost. cash and bank hold the change, plus or minus.
CREATE TABLE moves (id INTEGER PRIMARY KEY, vendor_id TEXT NOT NULL REFERENCES vendors(id), date TEXT NOT NULL, kind TEXT NOT NULL, amount INTEGER NOT NULL, cash INTEGER NOT NULL DEFAULT 0, bank INTEGER NOT NULL DEFAULT 0, supplier_id TEXT, rider_id TEXT, note TEXT NOT NULL DEFAULT '', cancelled INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL);
CREATE INDEX moves_v ON moves(vendor_id, date);
CREATE INDEX runs_v ON runs(vendor_id, closed);
CREATE TABLE notices (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL REFERENCES users(id), app TEXT NOT NULL, page TEXT NOT NULL, en TEXT NOT NULL, hi TEXT NOT NULL, at INTEGER NOT NULL, seen INTEGER NOT NULL DEFAULT 0, pushed INTEGER NOT NULL DEFAULT 0);
CREATE INDEX notices_u ON notices(user_id, id);
CREATE INDEX notices_wait ON notices(id) WHERE pushed=0;
CREATE INDEX notices_at ON notices(at);
-- One row for each phone that said yes to alerts. last_id is the last notice shown on that phone.
CREATE TABLE push_subs (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), endpoint TEXT NOT NULL, lang TEXT NOT NULL DEFAULT 'en', last_id INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL);
CREATE INDEX push_subs_u ON push_subs(user_id);
-- The daily job works on one small part at a time. job says where it stopped, job_day is the last finished day.
ALTER TABLE vendors ADD COLUMN job TEXT NOT NULL DEFAULT '{}';
ALTER TABLE vendors ADD COLUMN job_day TEXT NOT NULL DEFAULT '';
ALTER TABLE vendors ADD COLUMN auto_month TEXT;
