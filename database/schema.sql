-- ─────────────────────────────────────────────────────────────
-- schema.sql — resume_ai database
-- Place at: database/schema.sql
--
-- This file runs AUTOMATICALLY when the MySQL Docker container
-- starts for the first time via docker-entrypoint-initdb.d/
--
-- Run order matters — tables with foreign keys must come AFTER
-- the tables they reference.
-- ─────────────────────────────────────────────────────────────

-- 1. Create and select the database
CREATE DATABASE IF NOT EXISTS resume_ai
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE resume_ai;

-- ─────────────────────────────────────────────────────────────
-- 2. USERS — base table, no foreign keys
--    All other tables reference this one
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  name          VARCHAR(120)  NOT NULL,
  email         VARCHAR(255)  NOT NULL,
  password_hash VARCHAR(255)  NOT NULL,
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login    DATETIME      NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────────────────────────
-- 3. RESUMES — depends on users
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS resumes (
  id                INT UNSIGNED       NOT NULL AUTO_INCREMENT,
  user_id           INT UNSIGNED       NOT NULL,
  original_filename VARCHAR(255)       NOT NULL,
  file_path         VARCHAR(512)       NOT NULL,
  file_type         ENUM('pdf','docx') NOT NULL,
  parsed_text       LONGTEXT           NULL,
  upload_time       DATETIME           NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_resumes_user (user_id),
  CONSTRAINT fk_resumes_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────────────────────────
-- 4. JOB DESCRIPTIONS — depends on users
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS job_descriptions (
  id              INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  user_id         INT UNSIGNED  NOT NULL,
  jd_text         LONGTEXT      NULL,
  jd_url          VARCHAR(2048) NULL,
  parsed_keywords JSON          NULL,     -- Array of extracted ATS keywords
  created_at      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_jd_user (user_id),
  CONSTRAINT fk_jd_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────────────────────────
-- 5. REBUILD JOBS — depends on users, resumes, job_descriptions
--    Must come AFTER all three tables above
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS rebuild_jobs (
  id                  INT UNSIGNED                          NOT NULL AUTO_INCREMENT,
  user_id             INT UNSIGNED                          NOT NULL,
  resume_id           INT UNSIGNED                          NOT NULL,
  jd_id               INT UNSIGNED                          NOT NULL,
  status              ENUM('processing','completed','failed') NOT NULL DEFAULT 'processing',

  -- AI output fields
  rebuilt_resume_text LONGTEXT         NULL,
  ats_score           TINYINT UNSIGNED NULL COMMENT 'ATS match score 0-100',
  error_message       TEXT             NULL,

  -- Timestamps
  created_at          DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at        DATETIME         NULL,

  PRIMARY KEY (id),
  KEY idx_jobs_user   (user_id),
  KEY idx_jobs_resume (resume_id),
  KEY idx_jobs_jd     (jd_id),
  KEY idx_jobs_status (status),

  CONSTRAINT fk_jobs_user
    FOREIGN KEY (user_id)   REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_jobs_resume
    FOREIGN KEY (resume_id) REFERENCES resumes(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_jobs_jd
    FOREIGN KEY (jd_id)     REFERENCES job_descriptions(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

-- Composite index for efficient user job history queries
CREATE INDEX idx_jobs_user_created
  ON rebuild_jobs (user_id, created_at DESC);

-- ─────────────────────────────────────────────────────────────
-- 6. VIEW — summary across all tables
--    Useful for dashboard queries without writing complex JOINs
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE VIEW v_user_job_summary AS
  SELECT
    rj.id                 AS job_id,
    rj.user_id,
    u.name                AS user_name,
    r.original_filename,
    r.file_type,
    jd.jd_url,
    rj.status,
    rj.ats_score,
    rj.created_at,
    rj.completed_at
  FROM rebuild_jobs    rj
  JOIN users           u  ON u.id   = rj.user_id
  JOIN resumes         r  ON r.id   = rj.resume_id
  JOIN job_descriptions jd ON jd.id = rj.jd_id;

-- ─────────────────────────────────────────────────────────────
-- Schema complete.
-- Tables:  users → resumes → job_descriptions → rebuild_jobs
-- View:    v_user_job_summary
-- ─────────────────────────────────────────────────────────────
