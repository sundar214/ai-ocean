"""Inference module for Coral Reef Damage Classification CNN."""

from pathlib import Path
import json
import time
from PIL import Image
import torch
import torch.nn.functional as F
from torchvision import models, transforms


class CoralDamagePredictor:
    """Loads trained MobileNetV3-Small coral damage classifier."""

    def __init__(self, models_dir: Path):
        self.models_dir = Path(models_dir)
        meta_path = self.models_dir / "metadata.json"
        weights_path = self.models_dir / "coral_damage_cnn.pt"
        if not meta_path.exists() or not weights_path.exists():
            raise FileNotFoundError(f"Coral damage artifacts missing in {self.models_dir}")

        with open(meta_path, encoding="utf-8") as f:
            self.metadata = json.load(f)

        self.class_names = self.metadata["class_names"]
        self.img_size = self.metadata["img_size"]
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

        model = models.mobilenet_v3_small(weights=None)
        in_features = model.classifier[3].in_features
        model.classifier[3] = torch.nn.Linear(in_features, len(self.class_names))
        model.load_state_dict(torch.load(weights_path, map_location=self.device, weights_only=True))
        model.to(self.device).eval()
        self.model = model

        self.transform = transforms.Compose([
            transforms.Resize((self.img_size, self.img_size)),
            transforms.ToTensor(),
            transforms.Normalize(self.metadata["mean"], self.metadata["std"]),
        ])

    def predict(self, image_path: Path) -> dict:
        t0 = time.perf_counter()
        img = Image.open(image_path).convert("RGB")
        tensor = self.transform(img).unsqueeze(0).to(self.device)
        with torch.no_grad():
            logits = self.model(tensor)
            probs = F.softmax(logits, dim=1)[0].cpu().tolist()

        best_idx = int(max(range(len(probs)), key=lambda i: probs[i]))
        prob_dist = {
            cls: round(float(p), 4) for cls, p in zip(self.class_names, probs)
        }
        return {
            "predicted_category": self.class_names[best_idx],
            "confidence": round(float(probs[best_idx]), 4),
            "probabilities": prob_dist,
            "task_type": self.metadata.get("task_type", "image_classification"),
            "limitation_note": self.metadata.get("limitation_note", ""),
            "processing_time_ms": round((time.perf_counter() - t0) * 1000, 2),
            "model_version": self.metadata["model_version"],
        }
