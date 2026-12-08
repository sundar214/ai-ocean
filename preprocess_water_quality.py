
import pandas as pd
from pathlib import Path

# File paths
BASE_DIR = Path("datasets/water_quality")

INPUT_FILE = BASE_DIR / "GLODAPv2.2023_Indian_Ocean.csv"
OUTPUT_FILE = BASE_DIR / "cleaned_water_quality.csv"

# Load original dataset
df = pd.read_csv(INPUT_FILE, low_memory=False)

print("Original dataset:", df.shape)

# 1. Replace missing-value markers
df.replace([-9999, -999], pd.NA, inplace=True)

# 2. Select required environmental measurements
selected_columns = [
    "G2temperature",
    "G2salinity",
    "G2depth",
    "G2latitude",
    "G2longitude",
    "G2oxygen",
    "G2nitrate",
    "G2phosphate",
    "G2phtsinsitutp"
]

# Corresponding primary quality-control flag columns
qc_mapping = {
    "G2salinity": "G2salinityf",
    "G2oxygen": "G2oxygenf",
    "G2nitrate": "G2nitratef",
    "G2phosphate": "G2phosphatef",
    "G2phtsinsitutp": "G2phtsinsitutpf"
}

# 3. Verify columns exist
required_columns = selected_columns + list(qc_mapping.values())

missing_columns = [
    col for col in required_columns if col not in df.columns
]

if missing_columns:
    raise ValueError(f"Missing columns: {missing_columns}")

# 4. Keep only the required columns
clean_df = df[selected_columns + list(qc_mapping.values())].copy()

# 5. Apply quality-control filtering
for measurement, flag_column in qc_mapping.items():

    clean_df[flag_column] = pd.to_numeric(
        clean_df[flag_column], errors="coerce"
    )

    clean_df.loc[
        clean_df[flag_column] != 2,
        measurement
    ] = pd.NA

# 6. Remove remaining invalid values
measurement_columns = selected_columns

for col in measurement_columns:
    clean_df[col] = pd.to_numeric(
        clean_df[col], errors="coerce"
    )

# Remove QC columns from final model dataset
clean_df = clean_df[selected_columns]

# 7. Save cleaned dataset
clean_df.to_csv(OUTPUT_FILE, index=False)

# 8. Display results
print("\nPreprocessing completed!")
print("Cleaned dataset shape:", clean_df.shape)

print("\nMissing values after QC:")
print(clean_df.isnull().sum())

# 9. Check available records for each prediction target
features = [
    "G2temperature",
    "G2salinity",
    "G2depth",
    "G2latitude",
    "G2longitude"
]

targets = [
    "G2oxygen",
    "G2nitrate",
    "G2phosphate",
    "G2phtsinsitutp"
]

print("\nAvailable training records per target:")

for target in targets:
    valid_rows = clean_df[features + [target]].dropna()
    print(f"{target}: {len(valid_rows)} records")

print("\nSaved file:", OUTPUT_FILE)
