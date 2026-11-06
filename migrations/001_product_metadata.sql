-- Apply once to an existing D1 database created from the original schema.
ALTER TABLE products ADD COLUMN platform TEXT NOT NULL DEFAULT 'MT5';
ALTER TABLE products ADD COLUMN version TEXT NOT NULL DEFAULT '1.0.0';
ALTER TABLE products ADD COLUMN images_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE products ADD COLUMN ea_file_url TEXT;
ALTER TABLE products ADD COLUMN pricing_json TEXT NOT NULL DEFAULT '{}';
ALTER TABLE products ADD COLUMN is_free INTEGER NOT NULL DEFAULT 0;
