"""SQLAlchemy ORM models for AI Ocean Intelligence."""

from datetime import datetime
from sqlalchemy import (
    Integer,
    String,
    Float,
    Boolean,
    DateTime,
    JSON,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column
from backend.app.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    username: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    email: Mapped[str] = mapped_column(String(128), unique=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(128), nullable=False)
    role: Mapped[str] = mapped_column(String(32), default="researcher", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())


class UnderwaterDetectionHistory(Base):
    __tablename__ = "underwater_detection_history"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    prediction_type: Mapped[str] = mapped_column(String(32), default="underwater_detection")
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    detection_count: Mapped[int] = mapped_column(Integer, default=0)
    detected_classes: Mapped[list] = mapped_column(JSON, nullable=False)
    detections: Mapped[list] = mapped_column(JSON, nullable=False)
    avg_confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    processing_duration_ms: Mapped[float] = mapped_column(Float, nullable=False)
    model_version: Mapped[str] = mapped_column(String(64), nullable=False)
    input_metadata: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())


class CoralClassificationHistory(Base):
    __tablename__ = "coral_classification_history"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    prediction_type: Mapped[str] = mapped_column(String(32), default="coral_classification")
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    predicted_class: Mapped[str] = mapped_column(String(64), nullable=False)
    confidence: Mapped[float] = mapped_column(Float, nullable=False)
    probabilities: Mapped[dict] = mapped_column(JSON, nullable=False)
    processing_duration_ms: Mapped[float] = mapped_column(Float, nullable=False)
    model_version: Mapped[str] = mapped_column(String(64), nullable=False)
    input_metadata: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())


class CoralDamageHistory(Base):
    __tablename__ = "coral_damage_history"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    prediction_type: Mapped[str] = mapped_column(String(32), default="coral_damage")
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    predicted_category: Mapped[str] = mapped_column(String(64), nullable=False)
    confidence: Mapped[float] = mapped_column(Float, nullable=False)
    probabilities: Mapped[dict] = mapped_column(JSON, nullable=False)
    processing_duration_ms: Mapped[float] = mapped_column(Float, nullable=False)
    model_version: Mapped[str] = mapped_column(String(64), nullable=False)
    input_metadata: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())


class WaterQualityPrediction(Base):
    __tablename__ = "water_quality_predictions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    prediction_type: Mapped[str] = mapped_column(String(32), default="water_quality")
    temperature: Mapped[float] = mapped_column(Float, nullable=False)
    salinity: Mapped[float] = mapped_column(Float, nullable=False)
    depth: Mapped[float] = mapped_column(Float, nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    predicted_oxygen: Mapped[float] = mapped_column(Float, nullable=False)
    predicted_nitrate: Mapped[float] = mapped_column(Float, nullable=False)
    predicted_phosphate: Mapped[float] = mapped_column(Float, nullable=False)
    predicted_ph: Mapped[float] = mapped_column(Float, nullable=False)
    in_training_distribution: Mapped[bool] = mapped_column(Boolean, default=True)
    warnings: Mapped[list | None] = mapped_column(JSON, nullable=True)
    predictions_detail: Mapped[dict] = mapped_column(JSON, nullable=False)
    processing_duration_ms: Mapped[float] = mapped_column(Float, nullable=False)
    model_version: Mapped[str] = mapped_column(String(64), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())


class ModelMetric(Base):
    __tablename__ = "model_metrics"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    module_name: Mapped[str] = mapped_column(String(64), nullable=False)
    model_version: Mapped[str] = mapped_column(String(64), nullable=False)
    metrics_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    module_name: Mapped[str] = mapped_column(String(64), nullable=False)
    prediction_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    summary: Mapped[str] = mapped_column(String(255), nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="success")
    processing_duration_ms: Mapped[float | None] = mapped_column(Float, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
