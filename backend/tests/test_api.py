"""Pytest suite for AI Ocean Intelligence FastAPI backend."""

import io
from fastapi.testclient import TestClient
from PIL import Image

from backend.app.main import app
from backend.app.services.model_registry import model_registry


def _make_test_image_bytes(fmt="JPEG") -> bytes:
    img = Image.new("RGB", (224, 224), color=(20, 110, 160))
    buf = io.BytesIO()
    img.save(buf, format=fmt)
    return buf.getvalue()


def test_removed_ui_endpoints_are_not_registered():
    with TestClient(app) as client:
        removed_endpoints = [
            "/api/health",
            "/api/models/status",
            "/api/ocean/locations",
            "/api/ocean/measurements",
            "/api/coral/history",
            "/api/damage/history",
            "/api/water-quality/metrics",
            "/api/dashboard/overview",
            "/api/dashboard/recent-activity",
            "/api/dashboard/analytics",
        ]
        for endpoint in removed_endpoints:
            response = client.get(endpoint)
            assert response.status_code == 404, endpoint


def test_water_quality_predict_and_validation():
    with TestClient(app) as client:
        # Valid prediction
        payload = {
            "temperature": 26.5,
            "salinity": 34.8,
            "depth": 25.0,
            "latitude": 10.5,
            "longitude": 72.5,
        }
        r = client.post("/api/water-quality/predict", json=payload)
        assert r.status_code == 200
        body = r.json()
        assert "predictions" in body
        for target in ["G2oxygen", "G2nitrate", "G2phosphate", "G2phtsinsitutp"]:
            assert target in body["predictions"]
            assert "predicted_value" in body["predictions"][target]

        # Invalid numerical input (temperature out of physical range)
        bad_payload = {**payload, "temperature": 999.0}
        r_bad = client.post("/api/water-quality/predict", json=bad_payload)
        assert r_bad.status_code == 422


def test_upload_validation_errors():
    with TestClient(app) as client:
        # Invalid extension
        r_ext = client.post(
            "/api/coral/classify",
            files={"file": ("bad.txt", b"hello world", "text/plain")},
        )
        assert r_ext.status_code == 400

        # Invalid image bytes with .jpg extension
        r_corrupt = client.post(
            "/api/coral/classify",
            files={"file": ("corrupt.jpg", b"not-an-image", "image/jpeg")},
        )
        assert r_corrupt.status_code == 400

        # Empty file
        r_empty = client.post(
            "/api/damage/predict",
            files={"file": ("empty.png", b"", "image/png")},
        )
        assert r_empty.status_code == 400


def test_vision_endpoints_if_loaded():
    with TestClient(app) as client:
        img_bytes = _make_test_image_bytes("JPEG")

        if model_registry.coral_classifier is not None:
            r = client.post(
                "/api/coral/classify",
                files={"file": ("sample.jpg", img_bytes, "image/jpeg")},
            )
            assert r.status_code == 200
            assert "predicted_class" in r.json()

        if model_registry.coral_damage is not None:
            r = client.post(
                "/api/damage/predict",
                files={"file": ("sample.jpg", img_bytes, "image/jpeg")},
            )
            assert r.status_code == 200
            assert "predicted_category" in r.json()

        if model_registry.object_detector is not None:
            r = client.post(
                "/api/detection/predict",
                files={"file": ("sample.jpg", img_bytes, "image/jpeg")},
            )
            assert r.status_code == 200
            assert "detection_count" in r.json()
