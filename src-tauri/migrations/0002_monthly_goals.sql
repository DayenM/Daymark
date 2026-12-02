CREATE TABLE IF NOT EXISTS monthly_goals (
    id TEXT PRIMARY KEY,
    month TEXT NOT NULL CHECK(length(month) = 7),
    title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 120),
    done INTEGER NOT NULL DEFAULT 0 CHECK(done IN (0, 1)),
    target INTEGER CHECK(target IS NULL OR target BETWEEN 1 AND 999),
    progress INTEGER NOT NULL DEFAULT 0 CHECK(progress >= 0),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_monthly_goals_month ON monthly_goals(month, created_at);
