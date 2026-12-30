-- People who may use the admin site. They are apart from the app users: an app PIN never opens the admin site.
CREATE TABLE admins (id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL UNIQUE, pass_hash TEXT, pass_salt TEXT, code_hash TEXT, code_until INTEGER NOT NULL DEFAULT 0,
  fails INTEGER NOT NULL DEFAULT 0, locked_until INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL);
CREATE TABLE admin_sessions (token_hash TEXT PRIMARY KEY, admin_id TEXT NOT NULL REFERENCES admins(id), expires INTEGER NOT NULL);
-- What each admin did. Never the codes.
CREATE TABLE admin_log (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, by_name TEXT NOT NULL, action TEXT NOT NULL, who TEXT NOT NULL, note TEXT);
