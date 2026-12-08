"""Water quality dataset preprocessing for GLODAPv2.2023 Indian Ocean data."""

from pathlib import Path
import json
import pandas as pd

FEATURES = [
    "G2temperature",
    "G2salinity",
    "G2depth",
    "G2latitude",
    "G2longitude",
]

TARGETS = [
    "G2oxygen",
    "G2nitrate",
    "G2phosphate",
    "G2phtsinsitutp",
]

TARGET_METADATA = {
    "G2oxygen": {"name": "Dissolved Oxygen", "unit": "µmol/kg", "short": "oxygen"},
    "G2nitrate": {"name": "Nitrate", "unit": "µmol/kg", "short": "nitrate"},
    "G2phosphate": {"name": "Phosphate", "unit": "µmol/kg", "short": "phosphate"},
    "G2phtsinsitutp": {"name": "pH (in situ, total scale)", "unit": "pH units", "short": "ph"},
}

QC_MAPPING = {
    "G2salinity": "G2salinityf",
    "G2oxygen": "G2oxygenf",
    "G2nitrate": "G2nitratef",
    "G2phosphate": "G2phosphatef",
    "G2phtsinsitutp": "G2phtsinsitutpf",
}


def preprocess_glodap(
    raw_csv_path: Path,
    output_csv_path: Path | None = None,
) -> pd.DataFrame:
    """Load GLODAPv2.2023 Indian Ocean CSV, apply QC flags, and preserve G2cruise."""
    df = pd.read_csv(raw_csv_path, low_memory=False)
    df.replace([-9999, -999], pd.NA, inplace=True)

    selected_columns = ["G2cruise"] + FEATURES + TARGETS
    required_columns = selected_columns + list(QC_MAPPING.values())
    missing = [c for c in required_columns if c not in df.columns]
    if missing:
        raise ValueError(f"Missing required GLODAP columns: {missing}")

    clean_df = df[required_columns].copy()

    # Respect GLODAP primary QC flags: flag == 2 indicates acceptable measurement
    for measurement, flag_col in QC_MAPPING.items():
        clean_df[flag_col] = pd.to_numeric(clean_df[flag_col], errors="coerce")
        clean_df.loc[clean_df[flag_col] != 2, measurement] = pd.NA

    for col in selected_columns:
        clean_df[col] = pd.to_numeric(clean_df[col], errors="coerce")

    clean_df = clean_df[selected_columns].dropna(subset=["G2cruise"])
    clean_df["G2cruise"] = clean_df["G2cruise"].astype(int)

    if output_csv_path is not None:
        output_csv_path.parent.mkdir(parents=True, exist_ok=True)
        clean_df.to_csv(output_csv_path, index=False)

    return clean_df


def compute_feature_bounds(df: pd.DataFrame) -> dict:
    """Compute distribution statistics for input features to validate inference inputs."""
    bounds = {}
    for feat in FEATURES:
        s = df[feat].dropna()
        bounds[feat] = {
            "min": float(s.min()),
            "max": float(s.max()),
            "p01": float(s.quantile(0.01)),
            "p99": float(s.quantile(0.99)),
            "mean": float(s.mean()),
            "std": float(s.std()),
        }
    return bounds


if __name__ == "__main__":
    raw_path = Path("d:/ocean/datasets/water_quality/GLODAPv2.2023_Indian_Ocean.csv")
    out_path = Path("d:/ocean/datasets/water_quality/cleaned_water_quality_cruise.csv")
    cleaned = preprocess_glodap(raw_path, out_path)
    print(f"Saved {len(cleaned)} rows to {out_path}")
    print("Unique cruises:", cleaned["G2cruise"].nunique())
    for t in TARGETS:
        n = len(cleaned[FEATURES + [t]].dropna())
        print(f"  {t}: {n} valid rows")
