-- Apply once to an existing D1 database.
ALTER TABLE products ADD COLUMN categories_json TEXT NOT NULL DEFAULT '[]';
