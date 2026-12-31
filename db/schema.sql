-- Daily totals only. There is no column for anything about a visitor.
CREATE TABLE IF NOT EXISTS totals (
  day TEXT NOT NULL,
  site TEXT NOT NULL,
  event TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (day, site, event)
) WITHOUT ROWID;
