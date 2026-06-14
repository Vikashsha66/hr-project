PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_title TEXT NOT NULL,
  department TEXT NOT NULL,
  required_skills TEXT NOT NULL,
  preferred_skills TEXT DEFAULT '',
  min_experience REAL NOT NULL DEFAULT 0,
  education TEXT DEFAULT '',
  location TEXT DEFAULT '',
  job_description TEXT NOT NULL,
  shortlist_score INTEGER NOT NULL DEFAULT 70 CHECK(shortlist_score BETWEEN 0 AND 100),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS candidates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  email TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  education TEXT DEFAULT '',
  experience REAL NOT NULL DEFAULT 0,
  skills TEXT DEFAULT '',
  resume_file TEXT NOT NULL,
  resume_text TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS resume_scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id INTEGER NOT NULL,
  candidate_id INTEGER NOT NULL UNIQUE,
  required_skill_score REAL NOT NULL DEFAULT 0,
  preferred_skill_score REAL NOT NULL DEFAULT 0,
  experience_score REAL NOT NULL DEFAULT 0,
  education_score REAL NOT NULL DEFAULT 0,
  keyword_score REAL NOT NULL DEFAULT 0,
  final_score REAL NOT NULL DEFAULT 0,
  matched_skills TEXT DEFAULT '',
  missing_skills TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Review',
  remarks TEXT DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_candidates_job ON candidates(job_id);
CREATE INDEX IF NOT EXISTS idx_scores_status ON resume_scores(status);
CREATE INDEX IF NOT EXISTS idx_scores_final ON resume_scores(final_score DESC);
