"""Router for Unified Monitoring Dashboard Overview and Analytics."""

from collections import Counter
from fastapi import APIRouter, Depends, Query
from sqlalchemy import desc, func
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models.db_models import (
    ActivityLog,
    CoralClassificationHistory,
    CoralDamageHistory,
    UnderwaterDetectionHistory,
    WaterQualityPrediction,
)

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/overview")
def get_dashboard_overview(db: Session = Depends(get_db)):
    total_underwater_images = db.query(func.count(UnderwaterDetectionHistory.id)).scalar() or 0
    total_detected_objects = db.query(func.coalesce(func.sum(UnderwaterDetectionHistory.detection_count), 0)).scalar() or 0
    total_coral_classified = db.query(func.count(CoralClassificationHistory.id)).scalar() or 0
    total_coral_damage = db.query(func.count(CoralDamageHistory.id)).scalar() or 0
    total_water_quality = db.query(func.count(WaterQualityPrediction.id)).scalar() or 0

    return {
        "total_underwater_images": int(total_underwater_images),
        "total_detected_objects": int(total_detected_objects),
        "total_coral_classified": int(total_coral_classified),
        "total_coral_damage": int(total_coral_damage),
        "total_water_quality": int(total_water_quality),
    }


@router.get("/recent-activity")
def get_recent_activity(
    limit: int = Query(15, ge=1, le=50),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(ActivityLog)
        .order_by(desc(ActivityLog.created_at))
        .limit(limit)
        .all()
    )
    return {
        "items": [
            {
                "id": r.id,
                "module_name": r.module_name,
                "prediction_id": r.prediction_id,
                "summary": r.summary,
                "status": r.status,
                "processing_duration_ms": r.processing_duration_ms,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ]
    }


@router.get("/analytics")
def get_dashboard_analytics(db: Session = Depends(get_db)):
    det_rows = (
        db.query(UnderwaterDetectionHistory)
        .order_by(desc(UnderwaterDetectionHistory.created_at))
        .limit(200)
        .all()
    )
    obj_counts = Counter()
    confidences = []
    for row in det_rows:
        for detection in (row.detections or []):
            obj_counts[detection["class_name"]] += 1
            confidences.append(detection["confidence"])

    coral_rows = (
        db.query(CoralClassificationHistory)
        .order_by(desc(CoralClassificationHistory.created_at))
        .limit(200)
        .all()
    )
    coral_counts = Counter(row.predicted_class for row in coral_rows)

    damage_rows = (
        db.query(CoralDamageHistory)
        .order_by(desc(CoralDamageHistory.created_at))
        .limit(200)
        .all()
    )
    damage_counts = Counter(row.predicted_category for row in damage_rows)

    water_quality_rows = (
        db.query(WaterQualityPrediction)
        .order_by(desc(WaterQualityPrediction.created_at))
        .limit(20)
        .all()
    )
    water_quality_series = [
        {
            "id": row.id[:8],
            "oxygen": row.predicted_oxygen,
            "nitrate": row.predicted_nitrate,
            "phosphate": row.predicted_phosphate,
            "ph": row.predicted_ph,
            "depth": row.depth,
            "created_at": row.created_at.isoformat() if row.created_at else None,
        }
        for row in reversed(water_quality_rows)
    ]

    return {
        "underwater_object_distribution": [
            {"name": name, "count": count} for name, count in obj_counts.most_common(12)
        ],
        "coral_classification_distribution": [
            {"name": name, "count": count} for name, count in coral_counts.items()
        ],
        "coral_damage_distribution": [
            {"name": name, "count": count} for name, count in damage_counts.items()
        ],
        "water_quality_recent_series": water_quality_series,
        "avg_detection_confidence": (
            round(sum(confidences) / len(confidences), 4) if confidences else None
        ),
    }
