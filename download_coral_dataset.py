from pathlib import Path
from huggingface_hub import snapshot_download

# Hugging Face dataset details
REPO_ID = "NMFS-OSI/NOAA-PIFSC-ESD-CORAL-Bleaching-Dataset"

# Destination folder on your computer
DOWNLOAD_DIR = Path("datasets/coral_bleaching")

def download_dataset():
    try:
        print("Starting NOAA Coral Bleaching dataset download...")
        print("This dataset is approximately 768 MB.")
        print("Please wait until the download is complete.\n")

        downloaded_path = snapshot_download(
            repo_id=REPO_ID,
            repo_type="dataset",
            local_dir=str(DOWNLOAD_DIR),
            max_workers=8
        )

        print("\nDataset downloaded successfully!")
        print(f"Saved location: {downloaded_path}")

        # Count downloaded image files
        image_extensions = {".jpg", ".jpeg", ".png", ".webp"}
        image_count = sum(
            1 for file in DOWNLOAD_DIR.rglob("*")
            if file.is_file() and file.suffix.lower() in image_extensions
        )

        print(f"Total image files found: {image_count}")

        # Display dataset folders
        print("\nDataset folder structure:")

        for split in ["train", "val", "test"]:
            split_path = DOWNLOAD_DIR / split

            if split_path.exists():
                print(f"\n{split}/")

                for class_folder in sorted(split_path.iterdir()):
                    if class_folder.is_dir():
                        count = sum(
                            1 for file in class_folder.iterdir()
                            if file.is_file()
                            and file.suffix.lower() in image_extensions
                        )
                        print(f"    {class_folder.name}: {count} images")

    except Exception as error:
        print("\nDownload failed.")
        print("Error:", error)
        print("\nCheck your internet connection and try again.")


if __name__ == "__main__":
    download_dataset()