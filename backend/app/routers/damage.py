"""Coral condition assessment endpoint used by Coral Reef Analysis."""

from datetime import datetime, timezone
import uuid
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models.db_models import ActivityLog, CoralDamageHistory
from backend.app.schemas.api_schemas import CoralDamageResponse
from backend.app.services.model_registry import model_registry
from backend.app.utils.file_validation import validate_and_save_temp_image

router = APIRouter(prefix="/api/damage", tags=["Coral Reef Analysis"])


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
