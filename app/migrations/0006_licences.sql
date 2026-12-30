-- Licence papers of a vendor. An admin looks at them before approving. Only admins can open the photos.
CREATE TABLE vendor_docs (vendor_id TEXT NOT NULL REFERENCES vendors(id), kind TEXT NOT NULL CHECK (kind IN ('fssai','municipal')), number TEXT NOT NULL, photo BLOB NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (vendor_id, kind));
