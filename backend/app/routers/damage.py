"""Router for Module 3: Coral Reef Damage Detection (CNN)."""

from datetime import datetime, timezone
import uuid
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy import desc, func
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models.db_models import ActivityLog, CoralDamageHistory
from backend.app.schemas.api_schemas import CoralDamageResponse, PaginatedResponse
from backend.app.services.model_registry import model_registry
from backend.app.utils.file_validation import validate_and_save_temp_image

router = APIRouter(prefix="/api/damage", tags=["Coral Damage Detection"])


@router.post("/predict", response_model=CoralDamageResponse)
async def predict_coral_damage(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    if model_registry.coral_damage is None:
        raise HTTPException(
            status_code=503,
            detail="Coral reef damage CNN model is not loaded.",
        )

    temp_path, img_meta = await validate_and_save_temp_image(file)
    pred_id = str(uuid.uuid4())
    try:
        result = model_registry.coral_damage.predict(temp_path)
    finally:
        temp_path.unlink(missing_ok=True)

    record = CoralDamageHistory(
        id=pred_id,
        original_filename=img_meta["filename"],
        predicted_category=result["predicted_category"],
        confidence=result["confidence"],
        probabilities=result["probabilities"],
        processing_duration_ms=result["processing_time_ms"],
        model_version=result["model_version"],
        input_metadata=img_meta,
    )
    db.add(record)
    db.add(
        ActivityLog(
            module_name="coral_damage",
            prediction_id=pred_id,
            summary=f"Damage analysis for {img_meta['filename']}: {result['predicted_category']} ({result['confidence']*100:.1f}%)",
            status="success",
            processing_duration_ms=result["processing_time_ms"],
        )
    )
    db.commit()

    return CoralDamageResponse(
        prediction_id=pred_id,
        original_filename=img_meta["filename"],
        predicted_category=result["predicted_category"],
        confidence=result["confidence"],
        probabilities=result["probabilities"],
        task_type=result["task_type"],
        limitation_note=result["limitation_note"],
        processing_time_ms=result["processing_time_ms"],
        model_version=result["model_version"],
        image_metadata=img_meta,
        created_at=datetime.now(timezone.utc),
    )


@router.get("/history", response_model=PaginatedResponse)
def get_damage_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=100),
    db: Session = Depends(get_db),
):
    total = db.query(func.count(CoralDamageHistory.id)).scalar() or 0
    rows = (
        db.query(CoralDamageHistory)
        .order_by(desc(CoralDamageHistory.created_at))
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    items = [
        {
            "id": r.id,
            "original_filename": r.original_filename,
            "predicted_category": r.predicted_category,
            "confidence": r.confidence,
            "probabilities": r.probabilities,
            "processing_duration_ms": r.processing_duration_ms,
            "model_version": r.model_version,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]
    return PaginatedResponse(items=items, total=total, page=page, page_size=page_size)
