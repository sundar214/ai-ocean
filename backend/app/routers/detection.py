"""Router for Module 1: Underwater Object Detection (YOLOv8)."""

from datetime import datetime, timezone
from pathlib import Path
import uuid
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import desc, func
from sqlalchemy.orm import Session

from backend.app.config import settings
from backend.app.database import get_db
from backend.app.models.db_models import ActivityLog, UnderwaterDetectionHistory
from backend.app.schemas.api_schemas import DetectionPredictResponse, PaginatedResponse
from backend.app.services.model_registry import model_registry
from backend.app.utils.file_validation import validate_and_save_temp_image

router = APIRouter(prefix="/api/detection", tags=["Underwater Detection"])


@router.post("/predict", response_model=DetectionPredictResponse)
async def predict_underwater_objects(
    file: UploadFile = File(...),
    conf: float = Query(0.25, ge=0.05, le=0.95),
    db: Session = Depends(get_db),
):
    if model_registry.object_detector is None:
        raise HTTPException(
            status_code=503,
            detail="YOLOv8 underwater object detection model is not loaded.",
        )

    temp_path, img_meta = await validate_and_save_temp_image(file)
    pred_id = str(uuid.uuid4())
    annotated_filename = f"annotated_{temp_path.stem}.jpg"
    annotated_path = settings.UPLOADS_DIR / annotated_filename

    result = model_registry.object_detector.predict(
        image_path=temp_path,
        annotated_output_path=annotated_path,
        conf_threshold=conf,
    )

    detections = result["detections"]
    avg_conf = (
        round(sum(d["confidence"] for d in detections) / len(detections), 4)
        if detections
        else None
    )

    record = UnderwaterDetectionHistory(
        id=pred_id,
        original_filename=img_meta["filename"],
        detection_count=result["detection_count"],
        detected_classes=result["detected_classes"],
        detections=detections,
        avg_confidence=avg_conf,
        processing_duration_ms=result["processing_time_ms"],
        model_version=result["model_version"],
        input_metadata=img_meta,
    )
    db.add(record)
    db.add(
        ActivityLog(
            module_name="underwater_detection",
            prediction_id=pred_id,
            summary=f"Detected {result['detection_count']} object(s) in {img_meta['filename']}",
            status="success",
            processing_duration_ms=result["processing_time_ms"],
        )
    )
    db.commit()

    return DetectionPredictResponse(
        prediction_id=pred_id,
        original_filename=img_meta["filename"],
        detection_count=result["detection_count"],
        detected_classes=result["detected_classes"],
        detections=detections,
        annotated_image_url=f"/api/detection/files/{annotated_filename}",
        original_image_url=f"/api/detection/files/{temp_path.name}",
        processing_time_ms=result["processing_time_ms"],
        model_version=result["model_version"],
        image_metadata=img_meta,
        created_at=datetime.now(timezone.utc),
    )


@router.get("/files/{filename}")
def get_detection_image(filename: str):
    safe_name = Path(filename).name
    target = settings.UPLOADS_DIR / safe_name
    if not target.exists() or not target.is_file():
        raise HTTPException(status_code=404, detail="Image file expired or not found.")
    return FileResponse(target)


@router.get("/history", response_model=PaginatedResponse)
def get_detection_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=100),
    db: Session = Depends(get_db),
):
    total = db.query(func.count(UnderwaterDetectionHistory.id)).scalar() or 0
    rows = (
        db.query(UnderwaterDetectionHistory)
        .order_by(desc(UnderwaterDetectionHistory.created_at))
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    items = [
        {
            "id": r.id,
            "original_filename": r.original_filename,
            "detection_count": r.detection_count,
            "detected_classes": r.detected_classes,
            "detections": r.detections,
            "avg_confidence": r.avg_confidence,
            "processing_duration_ms": r.processing_duration_ms,
            "model_version": r.model_version,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]
    return PaginatedResponse(items=items, total=total, page=page, page_size=page_size)
