import numpy as np
from sklearn.neighbors import KernelDensity
from sklearn.cluster import DBSCAN

def compute_kde_grid(crimes_data, bandwidth=0.015, grid_resolution=25):
    """
    Computes Kernel Density Estimation (KDE) over geographic coordinates.
    crimes_data: list of dicts with 'lat' and 'lng'
    Returns: list of grid cells with lat, lng, and normalized density score (0.0 to 1.0)
    """
    if not crimes_data or len(crimes_data) < 3:
        return []

    coords = np.array([[c['lat'], c['lng']] for c in crimes_data])

    min_lat, max_lat = coords[:, 0].min() - 0.01, coords[:, 0].max() + 0.01
    min_lng, max_lng = coords[:, 1].min() - 0.01, coords[:, 1].max() + 0.01

    lat_grid = np.linspace(min_lat, max_lat, grid_resolution)
    lng_grid = np.linspace(min_lng, max_lng, grid_resolution)
    mesh_lat, mesh_lng = np.meshgrid(lat_grid, lng_grid)
    grid_coords = np.vstack([mesh_lat.ravel(), mesh_lng.ravel()]).T

    # Fit Gaussian KDE
    kde = KernelDensity(bandwidth=bandwidth, kernel='gaussian')
    kde.fit(coords)

    # Compute log density and convert to probability density
    log_dens = kde.score_samples(grid_coords)
    dens = np.exp(log_dens)

    # Normalize density scores between 0 and 1
    max_dens = dens.max()
    norm_dens = dens / max_dens if max_dens > 0 else dens

    results = []
    for i, (lat, lng) in enumerate(grid_coords):
        score = float(norm_dens[i])
        # Only return grid cells with meaningful density
        if score > 0.05:
            results.append({
                "lat": round(float(lat), 5),
                "lng": round(float(lng), 5),
                "density": round(score, 3)
            })

    return results

def compute_dbscan_clusters(crimes_data, eps=0.025, min_samples=3):
    """
    Computes spatial DBSCAN clusters for crime points.
    eps: Neighborhood radius in degrees (~2.5km)
    min_samples: Minimum crimes to form a dense cluster
    Returns: list of cluster objects with centroid, radius, count, severity, and crime IDs
    """
    if not crimes_data or len(crimes_data) < min_samples:
        return []

    coords = np.array([[c['lat'], c['lng']] for c in crimes_data])

    # Run DBSCAN
    db = DBSCAN(eps=eps, min_samples=min_samples).fit(coords)
    labels = db.labels_

    unique_labels = set(labels)
    clusters = []

    for k in unique_labels:
        if k == -1:
            # Noise points
            continue

        class_member_mask = (labels == k)
        cluster_coords = coords[class_member_mask]
        cluster_crimes = [crimes_data[i] for i, is_member in enumerate(class_member_mask) if is_member]

        centroid_lat = float(cluster_coords[:, 0].mean())
        centroid_lng = float(cluster_coords[:, 1].mean())

        # Compute max distance from centroid as radius (min 500m)
        dists = np.sqrt(np.sum((cluster_coords - np.array([centroid_lat, centroid_lng]))**2, axis=1))
        radius = max(float(dists.max()), 0.008)

        # Count high severity crimes in cluster
        high_sev_count = sum(1 for c in cluster_crimes if c.get('severity') == 'high')
        
        if high_sev_count >= 2 or len(cluster_crimes) >= 8:
            risk_level = "CRITICAL"
        elif high_sev_count >= 1 or len(cluster_crimes) >= 5:
            risk_level = "HIGH"
        else:
            risk_level = "MODERATE"

        clusters.append({
            "cluster_id": int(k + 1),
            "centroid": {"lat": round(centroid_lat, 5), "lng": round(centroid_lng, 5)},
            "radius_deg": round(radius, 4),
            "radius_meters": int(radius * 111000),  # Rough conversion deg -> meters
            "crime_count": len(cluster_crimes),
            "high_severity_count": high_sev_count,
            "risk_level": risk_level,
            "district": cluster_crimes[0].get('district', 'Unknown'),
            "station": cluster_crimes[0].get('station', 'Unknown'),
            "sample_crime_ids": [c['id'] for c in cluster_crimes[:5]]
        })

    # Sort clusters by risk and crime count
    clusters.sort(key=lambda x: (x['risk_level'] == 'CRITICAL', x['crime_count']), reverse=True)
    return clusters
