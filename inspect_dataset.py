
import pandas as pd

file_path = "datasets/water_quality/GLODAPv2.2023_Indian_Ocean.csv"

# Load dataset
df = pd.read_csv(file_path, low_memory=False)

# Display basic information
print("Dataset Shape:", df.shape)

print("\nColumn Names:")
print(df.columns.tolist())

print("\nFirst 5 Records:")
print(df.head())

print("\nMissing Values:")
print(df.isnull().sum())

print("\nData Types:")
print(df.dtypes)
