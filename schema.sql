-- QuantX Forge Product Database Schema
-- Run this SQL in your Cloudflare D1 dashboard console

CREATE TABLE IF NOT EXISTS products (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    slug        TEXT NOT NULL UNIQUE,
    image_url   TEXT NOT NULL,
    summary     TEXT NOT NULL,
    blog_html   TEXT NOT NULL,
    platform    TEXT NOT NULL DEFAULT 'MT5',
    version     TEXT NOT NULL DEFAULT '1.0.0',
    images_json TEXT NOT NULL DEFAULT '[]',
    ea_file_url TEXT,
    pricing_json TEXT NOT NULL DEFAULT '{}',
    is_free     INTEGER NOT NULL DEFAULT 0,
    categories_json TEXT NOT NULL DEFAULT '[]',
    status      TEXT NOT NULL DEFAULT 'active',
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
