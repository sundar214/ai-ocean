-- AI Ocean Intelligence MySQL Schema
CREATE DATABASE IF NOT EXISTS ai_ocean_intelligence
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE ai_ocean_intelligence;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(64) NOT NULL UNIQUE,
  email VARCHAR(128) NOT NULL UNIQUE,
  full_name VARCHAR(128) NOT NULL,
  role VARCHAR(32) NOT NULL DEFAULT 'researcher',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS underwater_detection_history (
  id VARCHAR(36) PRIMARY KEY,
  prediction_type VARCHAR(32) NOT NULL DEFAULT 'underwater_detection',
  original_filename VARCHAR(255) NOT NULL,
  detection_count INT NOT NULL DEFAULT 0,
  detected_classes JSON NOT NULL,
  detections JSON NOT NULL,
  avg_confidence FLOAT NULL,
  processing_duration_ms FLOAT NOT NULL,
  model_version VARCHAR(64) NOT NULL,
  input_metadata JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_det_created (created_at)
);

CREATE TABLE IF NOT EXISTS coral_classification_history (
  id VARCHAR(36) PRIMARY KEY,
  prediction_type VARCHAR(32) NOT NULL DEFAULT 'coral_classification',
  original_filename VARCHAR(255) NOT NULL,
  predicted_class VARCHAR(64) NOT NULL,
  confidence FLOAT NOT NULL,
  probabilities JSON NOT NULL,
  processing_duration_ms FLOAT NOT NULL,
  model_version VARCHAR(64) NOT NULL,
  input_metadata JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_coral_created (created_at)
);

CREATE TABLE IF NOT EXISTS coral_damage_history (
  id VARCHAR(36) PRIMARY KEY,
  prediction_type VARCHAR(32) NOT NULL DEFAULT 'coral_damage',
  original_filename VARCHAR(255) NOT NULL,
  predicted_category VARCHAR(64) NOT NULL,
  confidence FLOAT NOT NULL,
  probabilities JSON NOT NULL,
  processing_duration_ms FLOAT NOT NULL,
  model_version VARCHAR(64) NOT NULL,
  input_metadata JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_damage_created (created_at)
);

CREATE TABLE IF NOT EXISTS water_quality_predictions (
  id VARCHAR(36) PRIMARY KEY,
  prediction_type VARCHAR(32) NOT NULL DEFAULT 'water_quality',
  temperature FLOAT NOT NULL,
  salinity FLOAT NOT NULL,
  depth FLOAT NOT NULL,
  latitude FLOAT NOT NULL,
  longitude FLOAT NOT NULL,
  predicted_oxygen FLOAT NOT NULL,
  predicted_nitrate FLOAT NOT NULL,
  predicted_phosphate FLOAT NOT NULL,
  predicted_ph FLOAT NOT NULL,
  in_training_distribution BOOLEAN NOT NULL DEFAULT TRUE,
  warnings JSON NULL,
  predictions_detail JSON NOT NULL,
  processing_duration_ms FLOAT NOT NULL,
  model_version VARCHAR(64) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_wq_created (created_at)
);

CREATE TABLE IF NOT EXISTS model_metrics (
  id INT AUTO_INCREMENT PRIMARY KEY,
  module_name VARCHAR(64) NOT NULL,
  model_version VARCHAR(64) NOT NULL,
  metrics_json JSON NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_module_version (module_name, model_version)
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  module_name VARCHAR(64) NOT NULL,
  prediction_id VARCHAR(36) NULL,
  summary VARCHAR(255) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'success',
  processing_duration_ms FLOAT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_act_created (created_at)
);

INSERT IGNORE INTO users (id, username, email, full_name, role)
VALUES (1, 'marine_scientist', 'scientist@ocean-ai.org', 'Dr. Marine Researcher', 'lead_scientist');
