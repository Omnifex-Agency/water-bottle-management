-- Money is whole paise. Dates are India dates (YYYY-MM-DD). Times are UTC milliseconds.
CREATE TABLE users (id TEXT PRIMARY KEY, phone TEXT NOT NULL UNIQUE, name TEXT NOT NULL, pin_hash TEXT NOT NULL, pin_salt TEXT NOT NULL,
  fails INTEGER NOT NULL DEFAULT 0, locked_until INTEGER NOT NULL DEFAULT 0, reset_hash TEXT, created INTEGER NOT NULL);
CREATE TABLE sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), expires INTEGER NOT NULL);
CREATE TABLE vendors (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL UNIQUE REFERENCES users(id), name TEXT NOT NULL, city TEXT NOT NULL, phone TEXT NOT NULL,
  size INTEGER NOT NULL DEFAULT 0, code TEXT NOT NULL UNIQUE, status TEXT NOT NULL DEFAULT 'Applied', reason TEXT, settings TEXT NOT NULL DEFAULT '{}',
  jars_full INTEGER NOT NULL DEFAULT 0, jars_empty INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, active_from INTEGER);
CREATE TABLE terms (id INTEGER PRIMARY KEY, vendor_id TEXT NOT NULL REFERENCES vendors(id), key TEXT NOT NULL, value INTEGER NOT NULL, from_date TEXT NOT NULL);
CREATE INDEX terms_v ON terms(vendor_id, key, from_date);
CREATE TABLE settings_log (id INTEGER PRIMARY KEY, vendor_id TEXT NOT NULL REFERENCES vendors(id), key TEXT NOT NULL, old TEXT, new TEXT, from_date TEXT, user_id TEXT, at INTEGER NOT NULL);
CREATE TABLE riders (id TEXT PRIMARY KEY, vendor_id TEXT NOT NULL REFERENCES vendors(id), user_id TEXT REFERENCES users(id), name TEXT NOT NULL, phone TEXT NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 16, active INTEGER NOT NULL DEFAULT 1, invite_hash TEXT, invite_fails INTEGER NOT NULL DEFAULT 0, UNIQUE(vendor_id, phone));
CREATE TABLE customers (id TEXT PRIMARY KEY, vendor_id TEXT NOT NULL REFERENCES vendors(id), user_id TEXT REFERENCES users(id), name TEXT NOT NULL, phone TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '', landmark TEXT NOT NULL DEFAULT '', floor INTEGER NOT NULL DEFAULT 0, lift INTEGER NOT NULL DEFAULT 0, leave_ok INTEGER NOT NULL DEFAULT 1,
  rider_id TEXT REFERENCES riders(id), own_price INTEGER, pay_when TEXT, qty INTEGER NOT NULL DEFAULT 0, days INTEGER NOT NULL DEFAULT 0, slot TEXT NOT NULL DEFAULT '',
  plan TEXT NOT NULL DEFAULT 'None', plan_reason TEXT, start_date TEXT, end_date TEXT, pause_from TEXT, pause_to TEXT, opening_jars INTEGER NOT NULL DEFAULT 0,
  deposit_due INTEGER NOT NULL DEFAULT 0, invite_hash TEXT, invite_fails INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL);
CREATE INDEX customers_v ON customers(vendor_id);
CREATE INDEX customers_u ON customers(user_id);
CREATE TABLE plan_log (id INTEGER PRIMARY KEY, vendor_id TEXT NOT NULL, customer_id TEXT NOT NULL, status TEXT NOT NULL, date TEXT NOT NULL);
CREATE TABLE orders (id TEXT PRIMARY KEY, vendor_id TEXT NOT NULL REFERENCES vendors(id), customer_id TEXT NOT NULL REFERENCES customers(id), event TEXT NOT NULL, date TEXT NOT NULL, time TEXT NOT NULL,
  place TEXT NOT NULL, contact TEXT NOT NULL, contact_phone TEXT NOT NULL, qty INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'Requested', reason TEXT,
  price INTEGER, deposit INTEGER, lost_charge INTEGER, advance_pct INTEGER, balance_when TEXT, pickup_date TEXT, trips INTEGER, quote_until INTEGER, refund TEXT,
  short_reason TEXT, accepted INTEGER, lost INTEGER NOT NULL DEFAULT 0, cancel_due INTEGER, created INTEGER NOT NULL);
CREATE INDEX orders_v ON orders(vendor_id, status);
CREATE TABLE runs (id TEXT PRIMARY KEY, vendor_id TEXT NOT NULL REFERENCES vendors(id), rider_id TEXT NOT NULL REFERENCES riders(id), date TEXT NOT NULL, loaded INTEGER NOT NULL DEFAULT 0,
  confirmed INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'Loading', back_full INTEGER, back_empty INTEGER, back_broken INTEGER, back_other INTEGER, missing INTEGER,
  cash_due INTEGER, cash_got INTEGER, note TEXT, closed INTEGER, UNIQUE(rider_id, date));
CREATE TABLE deliveries (id TEXT PRIMARY KEY, vendor_id TEXT NOT NULL REFERENCES vendors(id), customer_id TEXT NOT NULL REFERENCES customers(id), order_id TEXT REFERENCES orders(id),
  kind TEXT NOT NULL, date TEXT NOT NULL, slot TEXT NOT NULL DEFAULT '', qty INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'Scheduled', custom INTEGER NOT NULL DEFAULT 0,
  rider_id TEXT REFERENCES riders(id), run_id TEXT REFERENCES runs(id), seq INTEGER NOT NULL DEFAULT 0, code TEXT, given INTEGER NOT NULL DEFAULT 0, taken INTEGER NOT NULL DEFAULT 0,
  broken INTEGER NOT NULL DEFAULT 0, other INTEGER NOT NULL DEFAULT 0, first_given INTEGER, first_taken INTEGER, price INTEGER, amount INTEGER NOT NULL DEFAULT 0, reason TEXT, flag TEXT,
  bill_id TEXT, moved_from TEXT, done_at INTEGER);
CREATE UNIQUE INDEX one_plan_a_day ON deliveries(customer_id, date) WHERE kind = 'plan';
CREATE INDEX deliveries_vd ON deliveries(vendor_id, date);
CREATE INDEX deliveries_c ON deliveries(customer_id, date);
CREATE INDEX deliveries_r ON deliveries(rider_id, date);
CREATE TABLE lost_jars (id INTEGER PRIMARY KEY, vendor_id TEXT NOT NULL, customer_id TEXT NOT NULL, order_id TEXT, n INTEGER NOT NULL, charge INTEGER NOT NULL, note TEXT, date TEXT NOT NULL);
CREATE TABLE stock_log (id INTEGER PRIMARY KEY, vendor_id TEXT NOT NULL, kind TEXT NOT NULL, jars_full INTEGER NOT NULL, jars_empty INTEGER NOT NULL, note TEXT, date TEXT NOT NULL);
CREATE TABLE charges (id INTEGER PRIMARY KEY, vendor_id TEXT NOT NULL, customer_id TEXT NOT NULL, kind TEXT NOT NULL, amount INTEGER NOT NULL, note TEXT, date TEXT NOT NULL, bill_id TEXT);
CREATE INDEX charges_c ON charges(customer_id);
CREATE TABLE bills (id TEXT PRIMARY KEY, vendor_id TEXT NOT NULL, customer_id TEXT NOT NULL REFERENCES customers(id), from_date TEXT NOT NULL, to_date TEXT NOT NULL, jars INTEGER NOT NULL,
  amount INTEGER NOT NULL, prepaid INTEGER NOT NULL DEFAULT 0, settled INTEGER NOT NULL DEFAULT 0, lines TEXT NOT NULL, due_date TEXT NOT NULL, created INTEGER NOT NULL);
CREATE INDEX bills_c ON bills(customer_id);
CREATE INDEX bills_v ON bills(vendor_id);
CREATE TABLE payments (id TEXT PRIMARY KEY, vendor_id TEXT NOT NULL, customer_id TEXT NOT NULL REFERENCES customers(id), order_id TEXT, delivery_id TEXT, run_id TEXT, rider_id TEXT, kind TEXT NOT NULL,
  method TEXT NOT NULL, amount INTEGER NOT NULL, status TEXT NOT NULL, ref TEXT, ack TEXT, note TEXT, date TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX payments_c ON payments(customer_id);
CREATE INDEX payments_v ON payments(vendor_id, date);
CREATE TABLE requests (id TEXT PRIMARY KEY, vendor_id TEXT NOT NULL, customer_id TEXT NOT NULL REFERENCES customers(id), kind TEXT NOT NULL, date TEXT NOT NULL, qty INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'Waiting', reason TEXT, at INTEGER NOT NULL);
CREATE TABLE disputes (id TEXT PRIMARY KEY, vendor_id TEXT NOT NULL, customer_id TEXT NOT NULL REFERENCES customers(id), delivery_id TEXT NOT NULL REFERENCES deliveries(id), given INTEGER NOT NULL, taken INTEGER NOT NULL, note TEXT, status TEXT NOT NULL DEFAULT 'Waiting', reason TEXT, at INTEGER NOT NULL);
CREATE TABLE costs (id INTEGER PRIMARY KEY, vendor_id TEXT NOT NULL, date TEXT NOT NULL, note TEXT NOT NULL, amount INTEGER NOT NULL);
CREATE TABLE entries (id TEXT PRIMARY KEY, rider_id TEXT NOT NULL, delivery_id TEXT NOT NULL, body TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE deletion_requests (id INTEGER PRIMARY KEY, phone TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL);
