"""Train YOLOv8 on TrashCAN 1.0 (material_version) for underwater object detection."""

from pathlib import Path
import json
import os
import shutil
import yaml
import torch
from ultralytics import YOLO


def convert_trashcan_coco_to_yolo(
    trashcan_dir: Path = Path("d:/ocean/datasets/dataset/material_version"),
    yolo_dir: Path = Path("d:/ocean/backend/datasets/trashcan_yolo"),
) -> tuple[Path, list[str]]:
    """Convert TrashCAN COCO JSON annotations to YOLO format using NTFS hardlinks."""
    yaml_path = yolo_dir / "data.yaml"
    if yaml_path.exists():
        with open(yaml_path, encoding="utf-8") as f:
            cfg = yaml.safe_load(f)
        return yaml_path, [cfg["names"][i] for i in sorted(cfg["names"].keys())]

    yolo_dir.mkdir(parents=True, exist_ok=True)
    class_names: list[str] = []

    for split in ["train", "val"]:
        json_path = trashcan_dir / f"instances_{split}_trashcan.json"
        img_src_dir = trashcan_dir / split
        img_dst_dir = yolo_dir / "images" / split
        lbl_dst_dir = yolo_dir / "labels" / split
        img_dst_dir.mkdir(parents=True, exist_ok=True)
        lbl_dst_dir.mkdir(parents=True, exist_ok=True)

        with open(json_path, encoding="utf-8") as f:
            coco = json.load(f)

        cats = sorted(coco["categories"], key=lambda c: c["id"])
        cat_id_to_yolo = {c["id"]: idx for idx, c in enumerate(cats)}
        if not class_names:
            class_names = [c["name"] for c in cats]

        images_by_id = {img["id"]: img for img in coco["images"]}
        anns_by_img: dict[int, list[dict]] = {img_id: [] for img_id in images_by_id}
        for ann in coco["annotations"]:
            if ann.get("iscrowd", 0) == 1:
                continue
            anns_by_img.setdefault(ann["image_id"], []).append(ann)

        for img_id, img_info in images_by_id.items():
            fname = img_info["file_name"]
            w = float(img_info["width"])
            h = float(img_info["height"])
            src = img_src_dir / fname
            if not src.exists():
                continue

            dst = img_dst_dir / fname
            if not dst.exists():
                try:
                    os.link(src, dst)
                except OSError:
                    shutil.copy2(src, dst)

            lbl_file = lbl_dst_dir / f"{Path(fname).stem}.txt"
            lines = []
            for ann in anns_by_img.get(img_id, []):
                bx, by, bw, bh = ann["bbox"]
                if bw <= 0 or bh <= 0 or w <= 0 or h <= 0:
                    continue
                xc = max(0.0, min(1.0, (bx + bw / 2.0) / w))
                yc = max(0.0, min(1.0, (by + bh / 2.0) / h))
                wn = max(0.0, min(1.0, bw / w))
                hn = max(0.0, min(1.0, bh / h))
                cls_idx = cat_id_to_yolo[ann["category_id"]]
                lines.append(f"{cls_idx} {xc:.6f} {yc:.6f} {wn:.6f} {hn:.6f}")
            lbl_file.write_text("\n".join(lines), encoding="utf-8")

        print(f"Converted TrashCAN {split}: {len(images_by_id)} images")

    data_cfg = {
        "path": str(yolo_dir.resolve()),
        "train": "images/train",
        "val": "images/val",
        "names": {i: name for i, name in enumerate(class_names)},
    }
    with open(yaml_path, "w", encoding="utf-8") as f:
        yaml.safe_dump(data_cfg, f, sort_keys=False)

    return yaml_path, class_names


def train_yolov8_detector(
    trashcan_dir: Path = Path("d:/ocean/datasets/dataset/material_version"),
    output_dir: Path = Path("d:/ocean/backend/trained_models/object_detection"),
    epochs: int = 8,
    imgsz: int = 416,
    batch: int = 16,
    fraction: float = 0.25,
) -> dict:
    output_dir.mkdir(parents=True, exist_ok=True)
    yaml_path, class_names = convert_trashcan_coco_to_yolo(trashcan_dir=trashcan_dir)

    device = 0 if torch.cuda.is_available() else "cpu"
    model = YOLO("yolov8n.pt")
    results = model.train(
        data=str(yaml_path),
        epochs=epochs,
        imgsz=imgsz,
        batch=batch,
        fraction=fraction,
        device=device,
        project=str(output_dir / "runs"),
        name="trashcan_yolov8n",
        exist_ok=True,
        workers=0,
        verbose=True,
    )

    best_pt_src = Path(results.save_dir) / "weights" / "best.pt"
    if not best_pt_src.exists():
        best_pt_src = Path(results.save_dir) / "weights" / "last.pt"
    best_pt_dst = output_dir / "best.pt"
    shutil.copy2(best_pt_src, best_pt_dst)

    val_metrics = model.val(data=str(yaml_path), imgsz=imgsz, device=device, workers=0)
    metadata = {
        "model_version": "yolov8n-trashcan-v1.0",
        "architecture": "YOLOv8n",
        "dataset": "TrashCAN 1.0 (material_version)",
        "class_names": class_names,
        "num_classes": len(class_names),
        "imgsz": imgsz,
        "epochs": epochs,
        "train_fraction": fraction,
        "metrics": {
            "map50": round(float(val_metrics.box.map50), 4),
            "map50_95": round(float(val_metrics.box.map), 4),
            "precision": round(float(val_metrics.box.mp), 4),
            "recall": round(float(val_metrics.box.mr), 4),
        },
        "weights_file": "best.pt",
    }
    with open(output_dir / "metadata.json", "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    print("YOLOv8 training complete:", metadata["metrics"])
    return metadata


if __name__ == "__main__":
    train_yolov8_detector()
