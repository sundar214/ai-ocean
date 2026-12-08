"""Inference module for water quality Random Forest models."""

from pathlib import Path
import json
import joblib
import numpy as np
import pandas as pd


class WaterQualityPredictor:
    """Loads trained RandomForestRegressor models and predicts four ocean water-quality targets."""

    def __init__(self, models_dir: Path):
        self.models_dir = Path(models_dir)
        meta_path = self.models_dir / "metadata.json"
        metrics_path = self.models_dir / "metrics.json"
        if not meta_path.exists():
            raise FileNotFoundError(f"Water quality metadata not found at {meta_path}")

        with open(meta_path, encoding="utf-8") as f:
            self.metadata = json.load(f)
        self.metrics = {}
        if metrics_path.exists():
            with open(metrics_path, encoding="utf-8") as f:
                self.metrics = json.load(f)

        self.features = self.metadata["features"]
        self.targets = self.metadata["targets"]
        self.models = {}
        for target in self.targets:
            model_path = self.models_dir / f"{target}_rf.joblib"
            if not model_path.exists():
                raise FileNotFoundError(f"Missing model file: {model_path}")
            self.models[target] = joblib.load(model_path)

    def check_distribution(self, inputs: dict[str, float]) -> list[str]:
        """Return warnings if any input falls outside the 1st-99th percentile or min-max training range."""
        warnings = []
        bounds = self.metadata.get("feature_bounds", {})
        for feat, val in inputs.items():
            if feat not in bounds:
                continue
            b = bounds[feat]
            if val < b["min"] or val > b["max"]:
                warnings.append(
                    f"{feat}={val} is outside the training range [{b['min']:.2f}, {b['max']:.2f}]"
                )
            elif val < b["p01"] or val > b["p99"]:
                warnings.append(
                    f"{feat}={val} is near the tail of training distribution (1%-99%: [{b['p01']:.2f}, {b['p99']:.2f}])"
                )
        return warnings

    def predict(
        self,
        temperature: float,
        salinity: float,
        depth: float,
        latitude: float,
        longitude: float,
    ) -> dict:
        row = {
            "G2temperature": float(temperature),
            "G2salinity": float(salinity),
            "G2depth": float(depth),
            "G2latitude": float(latitude),
            "G2longitude": float(longitude),
        }
        X = pd.DataFrame([row], columns=self.features)
        warnings = self.check_distribution(row)

        predictions = {}
        for target in self.targets:
            model = self.models[target]
            tree_preds = np.array([tree.predict(X.values)[0] for tree in model.estimators_])
            mean_val = float(np.mean(tree_preds))
            std_val = float(np.std(tree_preds))
            meta = self.metadata["target_metadata"][target]
            predictions[target] = {
                "target": target,
                "name": meta["name"],
                "unit": meta["unit"],
                "predicted_value": round(mean_val, 4),
                "ensemble_std": round(std_val, 4),
                "interval_95_low": round(mean_val - 1.96 * std_val, 4),
                "interval_95_high": round(mean_val + 1.96 * std_val, 4),
            }

        return {
            "predictions": predictions,
            "distribution_warnings": warnings,
            "in_training_distribution": len(warnings) == 0,
            "model_version": self.metadata["model_version"],
            "scientific_note": self.metadata["scientific_note"],
        }
