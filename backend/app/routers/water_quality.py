"""Router for Module 4: Water Quality Prediction (Random Forest)."""

from datetime import datetime, timezone
import time
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import desc, func
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models.db_models import ActivityLog, WaterQualityPrediction
from backend.app.schemas.api_schemas import (
    PaginatedResponse,
    WaterQualityRequest,
    WaterQualityResponse,
)
from backend.app.services.model_registry import model_registry

router = APIRouter(prefix="/api/water-quality", tags=["Water Quality"])


@router.post("/predict", response_model=WaterQualityResponse)
def predict_water_quality(
    payload: WaterQualityRequest,
    db: Session = Depends(get_db),
):
    if model_registry.water_quality is None:
        raise HTTPException(
            status_code=503,
            detail="Water quality Random Forest models are not loaded.",
        )

    t0 = time.perf_counter()
    result = model_registry.water_quality.predict(
        temperature=payload.temperature,
        salinity=payload.salinity,
        depth=payload.depth,
        latitude=payload.latitude,
        longitude=payload.longitude,
    )
    elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
    pred_id = str(uuid.uuid4())
    preds = result["predictions"]

    record = WaterQualityPrediction(
        id=pred_id,
        temperature=payload.temperature,
        salinity=payload.salinity,
        depth=payload.depth,
        latitude=payload.latitude,
        longitude=payload.longitude,
        predicted_oxygen=preds["G2oxygen"]["predicted_value"],
        predicted_nitrate=preds["G2nitrate"]["predicted_value"],
        predicted_phosphate=preds["G2phosphate"]["predicted_value"],
        predicted_ph=preds["G2phtsinsitutp"]["predicted_value"],
        in_training_distribution=result["in_training_distribution"],
        warnings=result["distribution_warnings"],
        predictions_detail=preds,
        processing_duration_ms=elapsed_ms,
        model_version=result["model_version"],
    )
    db.add(record)
    db.add(
        ActivityLog(
            module_name="water_quality",
            prediction_id=pred_id,
            summary=(
                f"Water quality @ ({payload.latitude:.2f}, {payload.longitude:.2f}, {payload.depth:.0f}m): "
                f"O2={preds['G2oxygen']['predicted_value']:.1f}, pH={preds['G2phtsinsitutp']['predicted_value']:.3f}"
            ),
            status="success",
            processing_duration_ms=elapsed_ms,
        )
    )
    db.commit()

    return WaterQualityResponse(
        prediction_id=pred_id,
        inputs=payload,
        predictions=preds,
        in_training_distribution=result["in_training_distribution"],
        distribution_warnings=result["distribution_warnings"],
        scientific_note=result["scientific_note"],
        processing_time_ms=elapsed_ms,
        model_version=result["model_version"],
        created_at=datetime.now(timezone.utc),
    )


@router.get("/history", response_model=PaginatedResponse)
def get_water_quality_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=100),
    db: Session = Depends(get_db),
):
    total = db.query(func.count(WaterQualityPrediction.id)).scalar() or 0
    rows = (
        db.query(WaterQualityPrediction)
        .order_by(desc(WaterQualityPrediction.created_at))
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    items = [
        {
            "id": r.id,
            "temperature": r.temperature,
            "salinity": r.salinity,
            "depth": r.depth,
            "latitude": r.latitude,
            "longitude": r.longitude,
            "predicted_oxygen": r.predicted_oxygen,
            "predicted_nitrate": r.predicted_nitrate,
            "predicted_phosphate": r.predicted_phosphate,
            "predicted_ph": r.predicted_ph,
            "in_training_distribution": r.in_training_distribution,
            "warnings": r.warnings,
            "processing_duration_ms": r.processing_duration_ms,
            "model_version": r.model_version,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]
    return PaginatedResponse(items=items, total=total, page=page, page_size=page_size)


@router.get("/metrics")
def get_water_quality_metrics():
    if model_registry.water_quality is None:
        raise HTTPException(
            status_code=503,
            detail="Water quality Random Forest models are not loaded.",
        )
    return {
        "metadata": model_registry.water_quality.metadata,
        "metrics": model_registry.water_quality.metrics,
    }
