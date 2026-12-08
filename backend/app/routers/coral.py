"""Router for Module 2: Coral Reef Classification (CNN)."""

from datetime import datetime, timezone
import uuid
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy import desc, func
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models.db_models import ActivityLog, CoralClassificationHistory
from backend.app.schemas.api_schemas import CoralClassifyResponse, PaginatedResponse
from backend.app.services.model_registry import model_registry
from backend.app.utils.file_validation import validate_and_save_temp_image

router = APIRouter(prefix="/api/coral", tags=["Coral Classification"])


@router.post("/classify", response_model=CoralClassifyResponse)
async def classify_coral(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    if model_registry.coral_classifier is None:
        raise HTTPException(
            status_code=503,
            detail="Coral reef classification CNN model is not loaded.",
        )

    temp_path, img_meta = await validate_and_save_temp_image(file)
    pred_id = str(uuid.uuid4())
    try:
        result = model_registry.coral_classifier.predict(temp_path)
    finally:
        temp_path.unlink(missing_ok=True)

    record = CoralClassificationHistory(
        id=pred_id,
        original_filename=img_meta["filename"],
        predicted_class=result["predicted_class"],
        confidence=result["confidence"],
        probabilities=result["probabilities"],
        processing_duration_ms=result["processing_time_ms"],
        model_version=result["model_version"],
        input_metadata=img_meta,
    )
    db.add(record)
    db.add(
        ActivityLog(
            module_name="coral_classification",
            prediction_id=pred_id,
            summary=f"Classified {img_meta['filename']} as {result['predicted_class']} ({result['confidence']*100:.1f}%)",
            status="success",
            processing_duration_ms=result["processing_time_ms"],
        )
    )
    db.commit()

    return CoralClassifyResponse(
        prediction_id=pred_id,
        original_filename=img_meta["filename"],
        predicted_class=result["predicted_class"],
        confidence=result["confidence"],
        probabilities=result["probabilities"],
        processing_time_ms=result["processing_time_ms"],
        model_version=result["model_version"],
        image_metadata=img_meta,
        created_at=datetime.now(timezone.utc),
    )


@router.get("/history", response_model=PaginatedResponse)
def get_coral_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=100),
    db: Session = Depends(get_db),
):
    total = db.query(func.count(CoralClassificationHistory.id)).scalar() or 0
    rows = (
        db.query(CoralClassificationHistory)
        .order_by(desc(CoralClassificationHistory.created_at))
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    items = [
        {
            "id": r.id,
            "original_filename": r.original_filename,
            "predicted_class": r.predicted_class,
            "confidence": r.confidence,
            "probabilities": r.probabilities,
            "processing_duration_ms": r.processing_duration_ms,
            "model_version": r.model_version,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]
    return PaginatedResponse(items=items, total=total, page=page, page_size=page_size)
