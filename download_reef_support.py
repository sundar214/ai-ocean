
from pathlib import Path
from datasets import load_dataset

# Hugging Face dataset
DATASET_ID = "reefsupport/marine-data"

# Main download directory
BASE_DIR = Path("datasets/reef_support")

# Create download directory
BASE_DIR.mkdir(parents=True, exist_ok=True)


def download_configuration(config_name):

    print("\n" + "=" * 60)
    print(f"Downloading configuration: {config_name}")
    print("=" * 60)

    try:
        # Download all available splits
        dataset = load_dataset(
            DATASET_ID,
            name=config_name
        )

        # Save the complete configuration locally
        output_path = BASE_DIR / config_name

        dataset.save_to_disk(str(output_path))

        print(f"\n{config_name} downloaded successfully!")
        print(f"Saved at: {output_path}")

        # Display split information
        for split_name, split_data in dataset.items():
            print(
                f"{split_name}: {len(split_data)} records"
            )

        return True

    except Exception as error:
        print(f"\nError downloading {config_name}:")
        print(error)
        return False


def main():

    print("REEF SUPPORT MARINE DATA DOWNLOADER")
    print("Dataset:", DATASET_ID)

    # Download image configuration
    images_status = download_configuration("images")

    # Download bleaching configuration
    bleaching_status = download_configuration("bleaching")

    print("\n" + "=" * 60)
    print("DOWNLOAD SUMMARY")
    print("=" * 60)

    print("Images configuration:", 
          "SUCCESS" if images_status else "FAILED")

    print("Bleaching configuration:", 
          "SUCCESS" if bleaching_status else "FAILED")

    print("\nDataset location:", BASE_DIR.resolve())

    if images_status and bleaching_status:
        print("\nBoth configurations downloaded successfully!")
    else:
        print("\nOne or more downloads failed.")
        print("You can rerun this script to retry.")


if __name__ == "__main__":
    main()
