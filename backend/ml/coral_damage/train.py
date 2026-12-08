"""Train CNN (MobileNetV3-Small) for Coral Reef Damage Detection on reef_support/bleaching."""

from pathlib import Path
import json
import time
import random
from collections import Counter
import numpy as np
from PIL import Image
import torch
import torch.nn as nn
from torch.utils.data import Dataset, DataLoader
from torchvision import models, transforms
from datasets import load_from_disk
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score, f1_score


IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]
IMG_SIZE = 224


def _normalize_label(row: dict) -> str:
    cond = row.get("canonical_condition")
    if cond in ("HEALTHY", "BLEACHED", "UNHEALTHY"):
        return cond
    return "NON_CORAL"


def prepare_reef_support_cache(
    reef_dir: Path = Path("d:/ocean/datasets/reef_support"),
    cache_dir: Path = Path("d:/ocean/backend/datasets/reef_support_damage_224"),
    max_per_class_train: int = 2500,
) -> tuple[list[str], dict[str, list[tuple[Path, int]]]]:
    """Join reef_support/bleaching with reef_support/images by image_sha256 and cache 224x224 JPEGs."""
    manifest_path = cache_dir / "manifest.json"
    if manifest_path.exists():
        with open(manifest_path, encoding="utf-8") as f:
            manifest = json.load(f)
        class_names = manifest["class_names"]
        splits = {
            sp: [(Path(p), int(lbl)) for p, lbl in items]
            for sp, items in manifest["splits"].items()
        }
        return class_names, splits

    cache_dir.mkdir(parents=True, exist_ok=True)
    bl_ds = load_from_disk(str(reef_dir / "bleaching"))
    im_ds = load_from_disk(str(reef_dir / "images"))

    # Dynamically discover classes from train split
    raw_labels = sorted({_normalize_label(r) for r in bl_ds["train"]})
    class_names = raw_labels
    class_to_idx = {c: i for i, c in enumerate(class_names)}

    splits_out: dict[str, list[tuple[Path, int]]] = {}
    rng = random.Random(42)

    for split in ["train", "validation", "test"]:
        bl_split = bl_ds[split]
        im_split = im_ds[split]

        # Build sha256 -> index map without decoding images
        im_shas = im_split["image_sha256"]
        sha_to_idx = {sha: idx for idx, sha in enumerate(im_shas)}

        # Deduplicate by image_sha256 and group by label
        by_label: dict[str, list[tuple[str, int]]] = {c: [] for c in class_names}
        seen_shas = set()
        for row in bl_split:
            sha = row["image_sha256"]
            if sha in seen_shas or sha not in sha_to_idx:
                continue
            seen_shas.add(sha)
            lbl = _normalize_label(row)
            by_label[lbl].append((sha, sha_to_idx[sha]))

        if split == "train" and max_per_class_train > 0:
            for lbl in by_label:
                if len(by_label[lbl]) > max_per_class_train:
                    rng.shuffle(by_label[lbl])
                    by_label[lbl] = by_label[lbl][:max_per_class_train]

        split_items = []
        split_dir = cache_dir / split
        for lbl, pairs in by_label.items():
            lbl_dir = split_dir / lbl
            lbl_dir.mkdir(parents=True, exist_ok=True)
            cls_idx = class_to_idx[lbl]
            for sha, im_idx in pairs:
                out_img = lbl_dir / f"{sha[:20]}.jpg"
                if not out_img.exists():
                    pil_img = im_split[im_idx]["image"].convert("RGB")
                    pil_img = pil_img.resize((IMG_SIZE, IMG_SIZE), Image.Resampling.BILINEAR)
                    pil_img.save(out_img, format="JPEG", quality=90)
                split_items.append((out_img, cls_idx))

        splits_out[split] = split_items
        print(f"Prepared reef_support [{split}]: {len(split_items)} images")

    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(
            {
                "class_names": class_names,
                "splits": {
                    sp: [[str(p), lbl] for p, lbl in items]
                    for sp, items in splits_out.items()
                },
            },
            f,
            indent=2,
        )
    return class_names, splits_out


class CachedImageDataset(Dataset):
    def __init__(self, samples: list[tuple[Path, int]], transform=None):
        self.samples = samples
        self.transform = transform

    def __len__(self):
        return len(self.samples)

    def __getitem__(self, idx):
        path, label = self.samples[idx]
        img = Image.open(path).convert("RGB")
        if self.transform:
            img = self.transform(img)
        return img, label


def train_coral_damage_model(
    reef_dir: Path = Path("d:/ocean/datasets/reef_support"),
    output_dir: Path = Path("d:/ocean/backend/trained_models/coral_damage"),
    epochs: int = 5,
    batch_size: int = 64,
    lr: float = 3e-4,
) -> dict:
    torch.manual_seed(42)
    np.random.seed(42)
    random.seed(42)

    output_dir.mkdir(parents=True, exist_ok=True)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

    class_names, splits = prepare_reef_support_cache(reef_dir=reef_dir)
    train_samples = splits["train"]
    val_samples = splits["validation"]
    test_samples = splits["test"]

    # Class-weighted loss to handle class imbalance (e.g. UNHEALTHY / NON_CORAL)
    counts = Counter(lbl for _, lbl in train_samples)
    total = sum(counts.values())
    weights = torch.tensor(
        [total / (len(class_names) * max(1, counts[i])) for i in range(len(class_names))],
        dtype=torch.float32,
        device=device,
    )

    train_tf = transforms.Compose([
        transforms.RandomHorizontalFlip(),
        transforms.RandomVerticalFlip(),
        transforms.RandomRotation(15),
        transforms.ColorJitter(brightness=0.15, contrast=0.15),
        transforms.ToTensor(),
        transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
    ])
    eval_tf = transforms.Compose([
        transforms.ToTensor(),
        transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
    ])

    train_loader = DataLoader(CachedImageDataset(train_samples, train_tf), batch_size=batch_size, shuffle=True, num_workers=0)
    val_loader = DataLoader(CachedImageDataset(val_samples, eval_tf), batch_size=batch_size, shuffle=False, num_workers=0)
    test_loader = DataLoader(CachedImageDataset(test_samples, eval_tf), batch_size=batch_size, shuffle=False, num_workers=0)

    model = models.mobilenet_v3_small(weights=models.MobileNet_V3_Small_Weights.DEFAULT)
    in_features = model.classifier[3].in_features
    model.classifier[3] = nn.Linear(in_features, len(class_names))
    model = model.to(device)

    criterion = nn.CrossEntropyLoss(weight=weights)
    optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=1e-4)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=epochs)

    history = []
    best_val_acc = -1.0
    best_weights_path = output_dir / "coral_damage_cnn.pt"

    for epoch in range(1, epochs + 1):
        t0 = time.time()
        model.train()
        tr_loss, tr_correct, tr_total = 0.0, 0, 0
        for imgs, lbls in train_loader:
            imgs, lbls = imgs.to(device), lbls.to(device)
            optimizer.zero_grad()
            out = model(imgs)
            loss = criterion(out, lbls)
            loss.backward()
            optimizer.step()
            tr_loss += loss.item() * imgs.size(0)
            tr_correct += (out.argmax(1) == lbls).sum().item()
            tr_total += imgs.size(0)
        scheduler.step()

        model.eval()
        va_loss, va_correct, va_total = 0.0, 0, 0
        with torch.no_grad():
            for imgs, lbls in val_loader:
                imgs, lbls = imgs.to(device), lbls.to(device)
                out = model(imgs)
                loss = criterion(out, lbls)
                va_loss += loss.item() * imgs.size(0)
                va_correct += (out.argmax(1) == lbls).sum().item()
                va_total += imgs.size(0)

        va_acc = va_correct / va_total
        epoch_rec = {
            "epoch": epoch,
            "train_loss": round(tr_loss / tr_total, 4),
            "train_acc": round(tr_correct / tr_total, 4),
            "val_loss": round(va_loss / va_total, 4),
            "val_acc": round(va_acc, 4),
            "duration_sec": round(time.time() - t0, 1),
        }
        history.append(epoch_rec)
        print(f"Epoch {epoch}/{epochs}: {epoch_rec}")

        if va_acc > best_val_acc:
            best_val_acc = va_acc
            torch.save(model.state_dict(), best_weights_path)

    model.load_state_dict(torch.load(best_weights_path, map_location=device, weights_only=True))
    model.eval()
    all_preds, all_true = [], []
    with torch.no_grad():
        for imgs, lbls in test_loader:
            out = model(imgs.to(device))
            all_preds.extend(out.argmax(1).cpu().tolist())
            all_true.extend(lbls.tolist())

    test_acc = float(accuracy_score(all_true, all_preds))
    test_f1 = float(f1_score(all_true, all_preds, average="weighted"))
    cm = confusion_matrix(all_true, all_preds).tolist()
    report = classification_report(all_true, all_preds, target_names=class_names, output_dict=True)

    metadata = {
        "model_version": "mobilenetv3-damage-v1.0",
        "architecture": "MobileNetV3-Small (Image-Level Classification)",
        "dataset": "reef_support/bleaching + reef_support/images",
        "task_type": "image_classification",
        "limitation_note": (
            "The reef_support/bleaching dataset provides image-level condition annotations "
            "(evidence='image') without pixel segmentation masks or bounding boxes. "
            "This model performs image-level damage classification, not pixel-level localization."
        ),
        "class_names": class_names,
        "img_size": IMG_SIZE,
        "mean": IMAGENET_MEAN,
        "std": IMAGENET_STD,
        "splits": {
            "train": len(train_samples),
            "validation": len(val_samples),
            "test": len(test_samples),
        },
        "best_val_acc": round(best_val_acc, 4),
        "test_accuracy": round(test_acc, 4),
        "test_weighted_f1": round(test_f1, 4),
        "confusion_matrix": cm,
        "classification_report": report,
        "history": history,
    }
    with open(output_dir / "metadata.json", "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)
    print(f"Damage Test Accuracy: {test_acc:.4f}, Weighted F1: {test_f1:.4f}")
    return metadata


if __name__ == "__main__":
    train_coral_damage_model()
