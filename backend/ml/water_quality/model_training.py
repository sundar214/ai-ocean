"""Train four cruise-grouped RandomForestRegressor models for water quality prediction."""

from pathlib import Path
import json
import joblib
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import GroupShuffleSplit
from sklearn.metrics import mean_absolute_error, root_mean_squared_error, r2_score

from backend.ml.water_quality.preprocessing import (
    FEATURES,
    TARGETS,
    TARGET_METADATA,
    preprocess_glodap,
    compute_feature_bounds,
)


def train_water_quality_models(
    raw_csv_path: Path = Path("d:/ocean/datasets/water_quality/GLODAPv2.2023_Indian_Ocean.csv"),
    cleaned_cruise_csv: Path = Path("d:/ocean/datasets/water_quality/cleaned_water_quality_cruise.csv"),
    output_dir: Path = Path("d:/ocean/backend/trained_models/water_quality"),
    random_state: int = 42,
) -> dict:
    output_dir.mkdir(parents=True, exist_ok=True)
    charts_dir = output_dir / "charts"
    charts_dir.mkdir(parents=True, exist_ok=True)

    if cleaned_cruise_csv.exists():
        df = pd.read_csv(cleaned_cruise_csv)
    else:
        df = preprocess_glodap(raw_csv_path, cleaned_cruise_csv)

    feature_bounds = compute_feature_bounds(df)
    metrics_summary = {}

    for target in TARGETS:
        sub = df[["G2cruise"] + FEATURES + [target]].dropna().reset_index(drop=True)
        X = sub[FEATURES]
        y = sub[target]
        groups = sub["G2cruise"]

        splitter = GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=random_state)
        train_idx, test_idx = next(splitter.split(X, y, groups))

        X_train, X_test = X.iloc[train_idx], X.iloc[test_idx]
        y_train, y_test = y.iloc[train_idx], y.iloc[test_idx]
        train_cruises = int(groups.iloc[train_idx].nunique())
        test_cruises = int(groups.iloc[test_idx].nunique())

        model = RandomForestRegressor(
            n_estimators=120,
            max_depth=20,
            min_samples_leaf=3,
            n_jobs=-1,
            random_state=random_state,
        )
        model.fit(X_train, y_train)
        y_pred = model.predict(X_test)

        mae = float(mean_absolute_error(y_test, y_pred))
        rmse = float(root_mean_squared_error(y_test, y_pred))
        r2 = float(r2_score(y_test, y_pred))

        importances = {
            feat: float(imp) for feat, imp in zip(FEATURES, model.feature_importances_)
        }

        # Sample up to 500 points for frontend Actual vs Predicted interactive chart
        rng = np.random.default_rng(random_state)
        sample_n = min(500, len(y_test))
        sample_idx = rng.choice(len(y_test), size=sample_n, replace=False)
        scatter_points = [
            {"actual": float(y_test.iloc[i]), "predicted": float(y_pred[i])}
            for i in sample_idx
        ]

        # Save Matplotlib Actual vs Predicted & Feature Importance charts
        fig, ax = plt.subplots(figsize=(6, 5))
        ax.scatter(y_test.iloc[sample_idx], y_pred[sample_idx], alpha=0.45, s=14, color="#0284c7")
        lims = [min(float(y_test.min()), float(y_pred.min())), max(float(y_test.max()), float(y_pred.max()))]
        ax.plot(lims, lims, "r--", lw=1.5, label="Ideal 1:1")
        ax.set_xlabel(f"Actual {TARGET_METADATA[target]['name']} ({TARGET_METADATA[target]['unit']})")
        ax.set_ylabel(f"Predicted {TARGET_METADATA[target]['name']}")
        ax.set_title(f"{TARGET_METADATA[target]['name']} — Cruise-Grouped Test (R²={r2:.3f})")
        ax.legend()
        fig.tight_layout()
        fig.savefig(charts_dir / f"{target}_actual_vs_pred.png", dpi=130)
        plt.close(fig)

        model_path = output_dir / f"{target}_rf.joblib"
        joblib.dump(model, model_path, compress=3)

        metrics_summary[target] = {
            "target": target,
            "name": TARGET_METADATA[target]["name"],
            "unit": TARGET_METADATA[target]["unit"],
            "total_records": int(len(sub)),
            "train_records": int(len(X_train)),
            "test_records": int(len(X_test)),
            "train_cruises": train_cruises,
            "test_cruises": test_cruises,
            "mae": round(mae, 4),
            "rmse": round(rmse, 4),
            "r2": round(r2, 4),
            "feature_importance": importances,
            "actual_vs_predicted_sample": scatter_points,
            "model_file": model_path.name,
        }
        print(
            f"[{target}] train={len(X_train)} ({train_cruises} cruises), "
            f"test={len(X_test)} ({test_cruises} cruises) | "
            f"MAE={mae:.4f}, RMSE={rmse:.4f}, R2={r2:.4f}"
        )

    metadata = {
        "model_version": "rf-glodap-v1.0",
        "dataset": "GLODAPv2.2023_Indian_Ocean.csv",
        "split_strategy": "GroupShuffleSplit by G2cruise (80/20)",
        "features": FEATURES,
        "targets": TARGETS,
        "target_metadata": TARGET_METADATA,
        "feature_bounds": feature_bounds,
        "uncertainty_method": "Random Forest tree-ensemble standard deviation (95% interval = mean ± 1.96 * std across 120 trees)",
        "scientific_note": (
            "Predictions are statistical estimates from historical GLODAPv2.2023 Indian Ocean "
            "cruise observations, not direct live sensor readings."
        ),
    }

    with open(output_dir / "metadata.json", "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)
    with open(output_dir / "metrics.json", "w", encoding="utf-8") as f:
        json.dump(metrics_summary, f, indent=2)

    return {"metadata": metadata, "metrics": metrics_summary}


if __name__ == "__main__":
    train_water_quality_models()
