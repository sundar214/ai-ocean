"""Service for serving GLODAPv2.2023 Indian Ocean sampling locations and measurements."""

from pathlib import Path
import pandas as pd
from backend.app.config import settings


class OceanDataService:
    def __init__(self):
        self._df: pd.DataFrame | None = None
        self._locations: list[dict] | None = None

    def _load(self):
        if self._df is not None:
            return
        cruise_csv = settings.DATASETS_DIR / "water_quality" / "cleaned_water_quality_cruise.csv"
        fallback_csv = settings.DATASETS_DIR / "water_quality" / "cleaned_water_quality.csv"
        csv_path = cruise_csv if cruise_csv.exists() else fallback_csv
        if not csv_path.exists():
            self._df = pd.DataFrame()
            self._locations = []
            return

        df = pd.read_csv(csv_path)
        self._df = df

        # Group by rounded (latitude, longitude) to build distinct sampling stations
        grp_df = df.copy()
        grp_df["lat_r"] = grp_df["G2latitude"].round(2)
        grp_df["lon_r"] = grp_df["G2longitude"].round(2)
        agg = (
            grp_df.groupby(["lat_r", "lon_r"], as_index=False)
            .agg(
                sample_count=("G2depth", "count"),
                avg_temperature=("G2temperature", "mean"),
                avg_salinity=("G2salinity", "mean"),
                max_depth=("G2depth", "max"),
                avg_oxygen=("G2oxygen", "mean"),
                avg_nitrate=("G2nitrate", "mean"),
                avg_phosphate=("G2phosphate", "mean"),
                avg_ph=("G2phtsinsitutp", "mean"),
            )
            .sort_values("sample_count", ascending=False)
        )

        locations = []
        for idx, row in agg.head(500).iterrows():
            locations.append({
                "station_id": f"GLODAP-{idx}",
                "latitude": float(row["lat_r"]),
                "longitude": float(row["lon_r"]),
                "sample_count": int(row["sample_count"]),
                "avg_temperature": None if pd.isna(row["avg_temperature"]) else round(float(row["avg_temperature"]), 3),
                "avg_salinity": None if pd.isna(row["avg_salinity"]) else round(float(row["avg_salinity"]), 3),
                "max_depth": None if pd.isna(row["max_depth"]) else round(float(row["max_depth"]), 1),
                "avg_oxygen": None if pd.isna(row["avg_oxygen"]) else round(float(row["avg_oxygen"]), 2),
                "avg_nitrate": None if pd.isna(row["avg_nitrate"]) else round(float(row["avg_nitrate"]), 2),
                "avg_phosphate": None if pd.isna(row["avg_phosphate"]) else round(float(row["avg_phosphate"]), 3),
                "avg_ph": None if pd.isna(row["avg_ph"]) else round(float(row["avg_ph"]), 3),
            })
        self._locations = locations

    def get_locations(self, limit: int = 300) -> list[dict]:
        self._load()
        return (self._locations or [])[:limit]

    def get_measurements(
        self,
        latitude: float | None = None,
        longitude: float | None = None,
        radius_deg: float = 0.5,
        limit: int = 100,
    ) -> list[dict]:
        self._load()
        if self._df is None or self._df.empty:
            return []
        sub = self._df
        if latitude is not None and longitude is not None:
            sub = sub[
                (sub["G2latitude"].between(latitude - radius_deg, latitude + radius_deg))
                & (sub["G2longitude"].between(longitude - radius_deg, longitude + radius_deg))
            ]
        sub = sub.head(limit)
        records = []
        for _, r in sub.iterrows():
            records.append({
                "cruise": int(r["G2cruise"]) if "G2cruise" in r and not pd.isna(r["G2cruise"]) else None,
                "latitude": float(r["G2latitude"]),
                "longitude": float(r["G2longitude"]),
                "depth": None if pd.isna(r["G2depth"]) else float(r["G2depth"]),
                "temperature": None if pd.isna(r["G2temperature"]) else float(r["G2temperature"]),
                "salinity": None if pd.isna(r["G2salinity"]) else float(r["G2salinity"]),
                "oxygen": None if pd.isna(r["G2oxygen"]) else float(r["G2oxygen"]),
                "nitrate": None if pd.isna(r["G2nitrate"]) else float(r["G2nitrate"]),
                "phosphate": None if pd.isna(r["G2phosphate"]) else float(r["G2phosphate"]),
                "ph": None if pd.isna(r["G2phtsinsitutp"]) else float(r["G2phtsinsitutp"]),
            })
        return records


ocean_service = OceanDataService()
