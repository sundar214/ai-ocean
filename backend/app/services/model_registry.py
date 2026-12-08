"""Singleton model registry loaded once during FastAPI application startup."""

import logging
from pathlib import Path
from backend.app.config import settings
from backend.ml.object_detection.predict import UnderwaterObjectDetector
from backend.ml.coral_classification.predict import CoralClassifier
from backend.ml.coral_damage.predict import CoralDamagePredictor
from backend.ml.water_quality.predict import WaterQualityPredictor

logger = logging.getLogger("ai_ocean.models")


class ModelRegistry:
    def __init__(self):
        self.object_detector: UnderwaterObjectDetector | None = None
        self.coral_classifier: CoralClassifier | None = None
        self.coral_damage: CoralDamagePredictor | None = None
        self.water_quality: WaterQualityPredictor | None = None
        self.errors: dict[str, str] = {}

    def load_all(self, models_dir: Path | None = None):
        base = models_dir or settings.MODELS_DIR
        self.errors.clear()

        loaders = [
            ("object_detection", UnderwaterObjectDetector, base / "object_detection", "object_detector"),
            ("coral_classification", CoralClassifier, base / "coral_classification", "coral_classifier"),
            ("coral_damage", CoralDamagePredictor, base / "coral_damage", "coral_damage"),
            ("water_quality", WaterQualityPredictor, base / "water_quality", "water_quality"),
        ]
        for key, cls, path, attr in loaders:
            try:
                instance = cls(path)
                setattr(self, attr, instance)
                logger.info("Loaded model [%s] from %s", key, path)
            except Exception as exc:
                setattr(self, attr, None)
                self.errors[key] = str(exc)
                logger.warning("Failed to load model [%s]: %s", key, exc)

    def status(self) -> dict:
        return {
            "object_detection": {
                "loaded": self.object_detector is not None,
                "metadata": self.object_detector.metadata if self.object_detector else None,
                "error": self.errors.get("object_detection"),
            },
            "coral_classification": {
                "loaded": self.coral_classifier is not None,
                "metadata": self.coral_classifier.metadata if self.coral_classifier else None,
                "error": self.errors.get("coral_classification"),
            },
            "coral_damage": {
                "loaded": self.coral_damage is not None,
                "metadata": self.coral_damage.metadata if self.coral_damage else None,
                "error": self.errors.get("coral_damage"),
            },
            "water_quality": {
                "loaded": self.water_quality is not None,
                "metadata": self.water_quality.metadata if self.water_quality else None,
                "error": self.errors.get("water_quality"),
            },
        }


model_registry = ModelRegistry()
