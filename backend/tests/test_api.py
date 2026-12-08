"""Pytest suite for AI Ocean Intelligence FastAPI backend."""

from pathlib import Path
import io
from fastapi.testclient import TestClient
from PIL import Image

from backend.app.main import app


def _make_test_image_bytes(fmt="JPEG") -> bytes:
    img = Image.new("RGB", (224, 224), color=(20, 110, 160))
    buf = io.BytesIO()
    img.save(buf, format=fmt)
    return buf.getvalue()


def test_health_and_models_status():
    with TestClient(app) as client:
        r = client.get("/api/health")
        assert r.status_code == 200
        data = r.json()
        assert "database_connected" in data
        assert "models_loaded" in data

        ms = client.get("/api/models/status")
        assert ms.status_code == 200
        assert "water_quality" in ms.json()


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

        # Metrics endpoint
        r_met = client.get("/api/water-quality/metrics")
        assert r_met.status_code == 200
        assert "metrics" in r_met.json()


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


def test_ocean_and_dashboard_endpoints():
    with TestClient(app) as client:
        r_loc = client.get("/api/ocean/locations?limit=10")
        assert r_loc.status_code == 200
        assert len(r_loc.json()["locations"]) > 0

        r_meas = client.get("/api/ocean/measurements?limit=5")
        assert r_meas.status_code == 200
        assert len(r_meas.json()["measurements"]) > 0

        r_ov = client.get("/api/dashboard/overview")
        assert r_ov.status_code == 200
        assert "total_water_quality" in r_ov.json()

        r_an = client.get("/api/dashboard/analytics")
        assert r_an.status_code == 200


def test_vision_endpoints_if_loaded():
    with TestClient(app) as client:
        status = client.get("/api/models/status").json()
        img_bytes = _make_test_image_bytes("JPEG")

        if status["coral_classification"]["loaded"]:
            r = client.post(
                "/api/coral/classify",
                files={"file": ("sample.jpg", img_bytes, "image/jpeg")},
            )
            assert r.status_code == 200
            assert "predicted_class" in r.json()

        if status["coral_damage"]["loaded"]:
            r = client.post(
                "/api/damage/predict",
                files={"file": ("sample.jpg", img_bytes, "image/jpeg")},
            )
            assert r.status_code == 200
            assert "predicted_category" in r.json()

        if status["object_detection"]["loaded"]:
            r = client.post(
                "/api/detection/predict",
                files={"file": ("sample.jpg", img_bytes, "image/jpeg")},
            )
            assert r.status_code == 200
            assert "detection_count" in r.json()
