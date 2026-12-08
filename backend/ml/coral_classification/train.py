"""Train CNN (MobileNetV3-Small) for Coral Reef Classification on NOAA-ESD-CORAL-Bleaching."""

from pathlib import Path
import json
import time
import random
import numpy as np
from PIL import Image
import torch
import torch.nn as nn
from torch.utils.data import Dataset, DataLoader
from torchvision import models, transforms
from sklearn.model_selection import StratifiedShuffleSplit
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score, f1_score


IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]
IMG_SIZE = 224


class CoralPathDataset(Dataset):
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


def discover_coral_dataset(dataset_dir: Path):
    """Dynamically discover class names from train/ and create stratified train/val + held-out test."""
    train_dir = dataset_dir / "train"
    test_dir = dataset_dir / "test"

    class_names = sorted([d.name for d in train_dir.iterdir() if d.is_dir()])
    if not class_names:
        raise ValueError(f"No class folders found in {train_dir}")
    class_to_idx = {cls: i for i, cls in enumerate(class_names)}

    all_train_samples = []
    for cls in class_names:
        for p in sorted((train_dir / cls).glob("*")):
            if p.suffix.lower() in {".jpg", ".jpeg", ".png"}:
                all_train_samples.append((p, class_to_idx[cls]))

    labels = [lbl for _, lbl in all_train_samples]
    splitter = StratifiedShuffleSplit(n_splits=1, test_size=0.15, random_state=42)
    tr_idx, va_idx = next(splitter.split(all_train_samples, labels))

    train_samples = [all_train_samples[i] for i in tr_idx]
    val_samples = [all_train_samples[i] for i in va_idx]

    test_samples = []
    for cls in class_names:
        cdir = test_dir / cls
        if cdir.exists():
            for p in sorted(cdir.glob("*")):
                if p.suffix.lower() in {".jpg", ".jpeg", ".png"}:
                    test_samples.append((p, class_to_idx[cls]))

    return class_names, train_samples, val_samples, test_samples


def build_model(num_classes: int) -> nn.Module:
    model = models.mobilenet_v3_small(weights=models.MobileNet_V3_Small_Weights.DEFAULT)
    in_features = model.classifier[3].in_features
    model.classifier[3] = nn.Linear(in_features, num_classes)
    return model


def train_coral_classifier(
    dataset_dir: Path = Path("d:/ocean/datasets/coral_bleaching"),
    output_dir: Path = Path("d:/ocean/backend/trained_models/coral_classification"),
    epochs: int = 5,
    batch_size: int = 64,
    lr: float = 3e-4,
) -> dict:
    torch.manual_seed(42)
    np.random.seed(42)
    random.seed(42)

    output_dir.mkdir(parents=True, exist_ok=True)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

    class_names, train_samples, val_samples, test_samples = discover_coral_dataset(dataset_dir)
    print(f"Classes: {class_names} | train={len(train_samples)}, val={len(val_samples)}, test={len(test_samples)}")

    train_tf = transforms.Compose([
        transforms.Resize((IMG_SIZE, IMG_SIZE)),
        transforms.RandomHorizontalFlip(),
        transforms.RandomVerticalFlip(),
        transforms.RandomRotation(15),
        transforms.ColorJitter(brightness=0.15, contrast=0.15),
        transforms.ToTensor(),
        transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
    ])
    eval_tf = transforms.Compose([
        transforms.Resize((IMG_SIZE, IMG_SIZE)),
        transforms.ToTensor(),
        transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
    ])

    train_loader = DataLoader(CoralPathDataset(train_samples, train_tf), batch_size=batch_size, shuffle=True, num_workers=0)
    val_loader = DataLoader(CoralPathDataset(val_samples, eval_tf), batch_size=batch_size, shuffle=False, num_workers=0)
    test_loader = DataLoader(CoralPathDataset(test_samples, eval_tf), batch_size=batch_size, shuffle=False, num_workers=0)

    model = build_model(len(class_names)).to(device)
    criterion = nn.CrossEntropyLoss()
    optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=1e-4)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=epochs)

    history = []
    best_val_acc = -1.0
    best_weights_path = output_dir / "coral_classifier.pt"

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

        tr_acc = tr_correct / tr_total
        va_acc = va_correct / va_total
        epoch_rec = {
            "epoch": epoch,
            "train_loss": round(tr_loss / tr_total, 4),
            "train_acc": round(tr_acc, 4),
            "val_loss": round(va_loss / va_total, 4),
            "val_acc": round(va_acc, 4),
            "duration_sec": round(time.time() - t0, 1),
        }
        history.append(epoch_rec)
        print(f"Epoch {epoch}/{epochs}: {epoch_rec}")

        if va_acc > best_val_acc:
            best_val_acc = va_acc
            torch.save(model.state_dict(), best_weights_path)

    # Evaluate best checkpoint on held-out test set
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
        "model_version": "mobilenetv3-coral-v1.0",
        "architecture": "MobileNetV3-Small",
        "dataset": "NOAA-ESD-CORAL-Bleaching v1",
        "class_names": class_names,
        "img_size": IMG_SIZE,
        "mean": IMAGENET_MEAN,
        "std": IMAGENET_STD,
        "splits": {
            "train": len(train_samples),
            "val": len(val_samples),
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
    print(f"Test Accuracy: {test_acc:.4f}, Weighted F1: {test_f1:.4f}")
    return metadata


if __name__ == "__main__":
    train_coral_classifier()
