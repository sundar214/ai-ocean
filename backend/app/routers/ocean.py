"""Router for Geographical Ocean Sampling Locations & Measurements (GLODAPv2.2023)."""

from fastapi import APIRouter, Query
from backend.app.services.ocean_service import ocean_service

router = APIRouter(prefix="/api/ocean", tags=["Ocean Geography"])


@router.get("/locations")
def get_ocean_locations(limit: int = Query(300, ge=1, le=500)):
    locations = ocean_service.get_locations(limit=limit)
    return {"locations": locations, "total": len(locations)}


@router.get("/measurements")
def get_ocean_measurements(
    latitude: float | None = Query(None, ge=-90.0, le=90.0),
    longitude: float | None = Query(None, ge=-180.0, le=180.0),
    radius_deg: float = Query(0.5, ge=0.05, le=5.0),
    limit: int = Query(100, ge=1, le=500),
):
    measurements = ocean_service.get_measurements(
        latitude=latitude,
        longitude=longitude,
        radius_deg=radius_deg,
        limit=limit,
    )
    return {"measurements": measurements, "total": len(measurements)}
