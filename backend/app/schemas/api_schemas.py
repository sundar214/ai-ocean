"""Pydantic request and response schemas for AI Ocean Intelligence API."""

from datetime import datetime
from typing import Any
from pydantic import BaseModel, Field


class DetectionBox(BaseModel):
    class_id: int
    class_name: str
    confidence: float
    bbox: list[float]


class DetectionPredictResponse(BaseModel):
    prediction_id: str
    original_filename: str
    detection_count: int
    detected_classes: list[str]
    detections: list[DetectionBox]
    annotated_image_url: str
    original_image_url: str
    processing_time_ms: float
    model_version: str
    image_metadata: dict[str, Any]
    created_at: datetime


class CoralClassifyResponse(BaseModel):
    prediction_id: str
    original_filename: str
    predicted_class: str
    confidence: float
    probabilities: dict[str, float]
    processing_time_ms: float
    model_version: str
    image_metadata: dict[str, Any]
    created_at: datetime


class CoralDamageResponse(BaseModel):
    prediction_id: str
    original_filename: str
    predicted_category: str
    confidence: float
    probabilities: dict[str, float]
    task_type: str
    limitation_note: str
    processing_time_ms: float
    model_version: str
    image_metadata: dict[str, Any]
    created_at: datetime


class WaterQualityRequest(BaseModel):
    temperature: float = Field(..., ge=-5.0, le=45.0, description="Sea temperature in °C")
    salinity: float = Field(..., ge=0.0, le=50.0, description="Practical salinity (PSS-78)")
    depth: float = Field(..., ge=0.0, le=11000.0, description="Depth in meters")
    latitude: float = Field(..., ge=-90.0, le=90.0, description="Latitude in decimal degrees")
    longitude: float = Field(..., ge=-180.0, le=180.0, description="Longitude in decimal degrees")


class TargetPrediction(BaseModel):
    target: str
    name: str
    unit: str
    predicted_value: float
    ensemble_std: float
    interval_95_low: float
    interval_95_high: float


class WaterQualityResponse(BaseModel):
    prediction_id: str
    inputs: WaterQualityRequest
    predictions: dict[str, TargetPrediction]
    in_training_distribution: bool
    distribution_warnings: list[str]
    scientific_note: str
    processing_time_ms: float
    model_version: str
    created_at: datetime


class PaginatedResponse(BaseModel):
    items: list[dict[str, Any]]
    total: int
    page: int
    page_size: int
