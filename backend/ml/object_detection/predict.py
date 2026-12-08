"""Inference module for YOLOv8 underwater object detection."""

from pathlib import Path
import json
import time
import cv2
import torch
from ultralytics import YOLO


class UnderwaterObjectDetector:
    """Loads trained YOLOv8 marine weights and performs bounding-box detection."""

    def __init__(self, models_dir: Path):
        self.models_dir = Path(models_dir)
        weights_path = self.models_dir / "best.pt"
        meta_path = self.models_dir / "metadata.json"
        if not weights_path.exists():
            raise FileNotFoundError(f"YOLOv8 weights not found at {weights_path}")

        self.model = YOLO(str(weights_path))
        self.device = 0 if torch.cuda.is_available() else "cpu"
        self.metadata = {}
        if meta_path.exists():
            with open(meta_path, encoding="utf-8") as f:
                self.metadata = json.load(f)

    def predict(
        self,
        image_path: Path,
        annotated_output_path: Path,
        conf_threshold: float = 0.25,
    ) -> dict:
        t0 = time.perf_counter()
        results = self.model.predict(
            source=str(image_path),
            conf=conf_threshold,
            device=self.device,
            verbose=False,
        )
        res = results[0]
        detections = []
        names = res.names

        if res.boxes is not None and len(res.boxes) > 0:
            for box in res.boxes:
                cls_id = int(box.cls[0].item())
                conf = float(box.conf[0].item())
                x1, y1, x2, y2 = [round(float(v), 2) for v in box.xyxy[0].tolist()]
                detections.append({
                    "class_id": cls_id,
                    "class_name": names.get(cls_id, str(cls_id)),
                    "confidence": round(conf, 4),
                    "bbox": [x1, y1, x2, y2],
                })

        annotated_bgr = res.plot()
        annotated_output_path.parent.mkdir(parents=True, exist_ok=True)
        cv2.imwrite(str(annotated_output_path), annotated_bgr)

        return {
            "detections": detections,
            "detection_count": len(detections),
            "detected_classes": sorted({d["class_name"] for d in detections}),
            "processing_time_ms": round((time.perf_counter() - t0) * 1000, 2),
            "model_version": self.metadata.get("model_version", "yolov8n-trashcan-v1.0"),
        }
