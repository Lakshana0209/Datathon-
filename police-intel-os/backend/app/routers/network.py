from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from typing import Optional
from app.database import get_db
from app.models.models import Entity, Relationship
from app.graph.network_analysis import (
    get_graph_payload,
    expand_entity_neighborhood,
    find_shortest_path,
    compute_communities_and_rings,
    detect_transaction_velocity_anomalies,
    compute_centrality_rankings
)

router = APIRouter(prefix="/api/network", tags=["Criminal & Financial Network Intelligence"])

@router.get("/graph")
def get_entity_graph(db: Session = Depends(get_db)):
    """
    Returns full node-link graph payload for 2D force-directed visualization.
    """
    return get_graph_payload(db)

@router.get("/entity/{entity_id}/expand")
def expand_node_neighborhood(
    entity_id: str,
    max_hops: Optional[int] = Query(2, description="Hop expansion distance"),
    db: Session = Depends(get_db)
):
    """
    Expand-on-click: Dynamically expands 1-hop / 2-hop neighborhood of an entity node.
    """
    return expand_entity_neighborhood(db, entity_id, max_hops=max_hops)

@router.get("/path")
@router.get("/shortest-path")
def get_shortest_path(
    source_id: str = Query(..., description="Source Entity ID"),
    target_id: str = Query(..., description="Target Entity ID"),
    db: Session = Depends(get_db)
):
    """
    Computes shortest path link chain between two entities using NetworkX.
    """
    return find_shortest_path(db, source_id, target_id)

@router.get("/communities")
def get_discovered_communities(db: Session = Depends(get_db)):
    """
    Community Detection (Greedy Modularity) discovering gangs, cyber fraud rings, leaders, and middlemen.
    """
    return compute_communities_and_rings(db)

@router.get("/transaction-anomalies")
def get_financial_anomalies(db: Session = Depends(get_db)):
    """
    Detects financial transaction velocity spikes across mule accounts and UPI IDs.
    """
    return {
        "anomalies": detect_transaction_velocity_anomalies(db)
    }

@router.get("/centrality")
def get_centrality_metrics(db: Session = Depends(get_db)):
    """
    Computes PageRank and Betweenness Centrality rankings to identify key targets.
    """
    return {
        "rankings": compute_centrality_rankings(db)
    }

@router.get("/entity/{entity_id}")
def get_entity_details(entity_id: str, db: Session = Depends(get_db)):
    """
    Returns detailed entity information and direct 1-hop connections.
    """
    entity = db.query(Entity).filter(Entity.id == entity_id).first()
    if not entity:
        raise HTTPException(status_code=404, detail="Entity not found")

    # Fetch connected relationships
    rels = db.query(Relationship).filter(
        (Relationship.source_entity_id == entity_id) | (Relationship.target_entity_id == entity_id)
    ).all()

    connections = []
    for r in rels:
        other_id = r.target_entity_id if r.source_entity_id == entity_id else r.source_entity_id
        other_ent = db.query(Entity).filter(Entity.id == other_id).first()
        if other_ent:
            connections.append({
                "relationship_id": r.id,
                "relationship_type": r.relationship_type,
                "weight": r.weight,
                "connected_entity": {
                    "id": other_ent.id,
                    "name": other_ent.name,
                    "type": other_ent.type
                }
            })

    return {
        "id": entity.id,
        "name": entity.name,
        "type": entity.type,
        "metadata": entity.metadata_json,
        "connections_count": len(connections),
        "connections": connections
    }
