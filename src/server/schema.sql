PRAGMA foreign_keys = ON;

PRAGMA journal_mode = WAL;

-- Example keys you’ll likely use:
-- nasRoot = "\\NAS\\Share\\GemRackAssets"
-- nasFolderPattern = "{yyyy}/{mm}/{name}__{id}.zip" (optional)
 -- -------------------------
-- Assets (core)
-- -------------------------

CREATE TABLE IF NOT EXISTS assets (id TEXT PRIMARY KEY, -- UUID
 name TEXT NOT NULL, -- "Cool Avatar Pack"
 type TEXT NOT NULL, -- "avatar" | "clothes" | ...
 zip_path TEXT NOT NULL, -- Store relative path from nasRoot
 avatar_base TEXT, -- If it has for a certain avatar base
 source_url TEXT, -- URL where I got it from
 -- thumb_path   TEXT,                          -- e.g. "thumbs/<id>.webp" <-- even needed? Could just be static
 created_at INTEGER NOT NULL);


CREATE INDEX IF NOT EXISTS idx_assets_type ON assets(type);


CREATE INDEX IF NOT EXISTS idx_assets_created_at ON assets(created_at);

-- (Optional) prevent duplicate entries if you choose to enforce it:
-- CREATE UNIQUE INDEX IF NOT EXISTS uq_assets_zip_sha256 ON assets(zip_sha256) WHERE zip_sha256 IS NOT NULL;
 -- -------------------------
-- Tags (normalized)
-- -------------------------

CREATE TABLE IF NOT EXISTS tags (id INTEGER PRIMARY KEY AUTOINCREMENT,
                                                        name TEXT NOT NULL UNIQUE -- stored lowercased (enforce in code)
);


CREATE TABLE IF NOT EXISTS asset_tags
        (asset_id TEXT NOT NULL,
                       tag_id INTEGER NOT NULL,
                                      PRIMARY KEY (asset_id,
                                                   tag_id),
         FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
         FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE);


CREATE INDEX IF NOT EXISTS idx_asset_tags_tag ON asset_tags(tag_id);