import json
import networkx as nx
from networkx.algorithms import community
from sqlalchemy.orm import Session
from app.models.models import Entity, Relationship

def build_networkx_graph(db: Session):
    """
    Constructs a NetworkX MultiGraph from database entity and relationship models.
    """
    G = nx.Graph()

    entities = db.query(Entity).all()
    relationships = db.query(Relationship).all()

    for e in entities:
        meta = json.loads(e.metadata_json) if e.metadata_json else {}
        G.add_node(
            e.id,
            name=e.name,
            type=e.type,
            metadata=meta
        )

    for r in relationships:
        if G.has_node(r.source_entity_id) and G.has_node(r.target_entity_id):
            G.add_edge(
                r.source_entity_id,
                r.target_entity_id,
                rel_id=r.id,
                relationship_type=r.relationship_type,
                weight=r.weight
            )

    return G

def get_graph_payload(db: Session):
    """
    Formats node-link graph payload for 2D force-directed graph rendering.
    """
    G = build_networkx_graph(db)

    degrees = dict(G.degree())
    betweenness = nx.betweenness_centrality(G)
    
    try:
        pagerank = nx.pagerank(G, weight='weight')
    except Exception:
        pagerank = {node: 1.0 / max(1, len(G)) for node in G.nodes()}

    nodes = []
    for node_id, attrs in G.nodes(data=True):
        nodes.append({
            "id": node_id,
            "name": attrs.get("name", node_id),
            "type": attrs.get("type", "person"),
            "degree": degrees.get(node_id, 0),
            "pagerank": round(float(pagerank.get(node_id, 0.0)), 4),
            "betweenness": round(float(betweenness.get(node_id, 0.0)), 4),
            "metadata": attrs.get("metadata", {})
        })

    links = []
    for u, v, attrs in G.edges(data=True):
        links.append({
            "source": u,
            "target": v,
            "relationship_type": attrs.get("relationship_type", "associate"),
            "weight": attrs.get("weight", 1.0)
        })

    return {
        "summary": {
            "total_nodes": len(nodes),
            "total_links": len(links)
        },
        "nodes": nodes,
        "links": links
    }

def expand_entity_neighborhood(db: Session, entity_id: str, max_hops: int = 2):
    """
    Expand-on-click: Returns ego-network neighborhood around an entity up to N hops.
    """
    G = build_networkx_graph(db)
    if not G.has_node(entity_id):
        return {"expanded_nodes": [], "expanded_links": []}

    subgraph_nodes = nx.single_source_shortest_path_length(G, entity_id, cutoff=max_hops)
    subgraph = G.subgraph(subgraph_nodes.keys())

    nodes = []
    for nid, attrs in subgraph.nodes(data=True):
        nodes.append({
            "id": nid,
            "name": attrs.get("name", nid),
            "type": attrs.get("type", "person"),
            "degree": G.degree(nid),
            "distance_hops": subgraph_nodes[nid]
        })

    links = []
    for u, v, attrs in subgraph.edges(data=True):
        links.append({
            "source": u,
            "target": v,
            "relationship_type": attrs.get("relationship_type", "link"),
            "weight": attrs.get("weight", 1.0)
        })

    return {
        "root_entity_id": entity_id,
        "max_hops": max_hops,
        "nodes": nodes,
        "links": links
    }

def find_shortest_path(db: Session, source_id: str, target_id: str):
    """
    Calculates shortest path chain between source and target entities using NetworkX.
    """
    G = build_networkx_graph(db)

    if not G.has_node(source_id) or not G.has_node(target_id):
        return {"found": False, "message": "Source or target entity not found in network"}

    try:
        path_node_ids = nx.shortest_path(G, source=source_id, target=target_id)
        
        path_nodes = []
        for nid in path_node_ids:
            attrs = G.nodes[nid]
            path_nodes.append({
                "id": nid,
                "name": attrs.get("name", nid),
                "type": attrs.get("type", "person")
            })

        path_edges = []
        for i in range(len(path_node_ids) - 1):
            u, v = path_node_ids[i], path_node_ids[i+1]
            edge_data = G.get_edge_data(u, v) or {}
            path_edges.append({
                "source": u,
                "target": v,
                "relationship_type": edge_data.get("relationship_type", "link")
            })

        return {
            "found": True,
            "path_length": len(path_node_ids) - 1,
            "nodes": path_nodes,
            "edges": path_edges
        }
    except nx.NetworkXNoPath:
        return {"found": False, "message": f"No connected path exists between {source_id} and {target_id}"}

def compute_communities_and_rings(db: Session):
    """
    Community Detection (Louvain / Greedy Modularity) to detect physical criminal gangs
    and cyber/financial fraud rings (mule UPI accounts, device IPs).
    """
    G = build_networkx_graph(db)
    if len(G) == 0:
        return {"communities": []}

    betweenness = nx.betweenness_centrality(G)
    pagerank = nx.pagerank(G, weight='weight') if len(G) > 0 else {}

    # Run Greedy Modularity Community Detection
    try:
        communities_generator = community.greedy_modularity_communities(G)
        raw_communities = list(communities_generator)
    except Exception:
        raw_communities = [set(G.nodes())]

    detected_communities = []
    for idx, comm_nodes in enumerate(raw_communities):
        if len(comm_nodes) < 2:
            continue

        comm_graph = G.subgraph(comm_nodes)
        
        # Classify community type: Cyber Fraud Ring vs Physical Gang
        node_types = [G.nodes[n].get("type") for n in comm_nodes]
        account_ip_count = sum(1 for t in node_types if t in ["account", "device_ip"])
        
        comm_type = "Cyber Financial Fraud Ring" if account_ip_count >= 2 else "Physical Criminal Syndicate"

        # Identify Gang Leader (Highest PageRank in community)
        leader_node_id = max(comm_nodes, key=lambda n: pagerank.get(n, 0.0))
        leader_attrs = G.nodes[leader_node_id]

        # Identify Middleman / Broker (Highest Betweenness in community)
        middleman_node_id = max(comm_nodes, key=lambda n: betweenness.get(n, 0.0))
        middleman_attrs = G.nodes[middleman_node_id]

        member_details = []
        for nid in comm_nodes:
            attrs = G.nodes[nid]
            member_details.append({
                "id": nid,
                "name": attrs.get("name", nid),
                "type": attrs.get("type", "person"),
                "pagerank": round(float(pagerank.get(nid, 0.0)), 4),
                "betweenness": round(float(betweenness.get(nid, 0.0)), 4),
                "is_leader": nid == leader_node_id,
                "is_middleman": nid == middleman_node_id
            })

        detected_communities.append({
            "community_id": f"RING-{100 + idx + 1}",
            "community_type": comm_type,
            "member_count": len(comm_nodes),
            "leader": {
                "id": leader_node_id,
                "name": leader_attrs.get("name", leader_node_id),
                "type": leader_attrs.get("type", "person"),
                "pagerank_score": round(float(pagerank.get(leader_node_id, 0.0)), 4)
            },
            "middleman_broker": {
                "id": middleman_node_id,
                "name": middleman_attrs.get("name", middleman_node_id),
                "betweenness_score": round(float(betweenness.get(middleman_node_id, 0.0)), 4)
            },
            "members": member_details
        })

    detected_communities.sort(key=lambda x: x['member_count'], reverse=True)
    return {"community_count": len(detected_communities), "communities": detected_communities}

def detect_transaction_velocity_anomalies(db: Session):
    """
    Detects financial transaction velocity spikes across mule accounts and UPI IDs.
    """
    relationships = db.query(Relationship).filter(Relationship.relationship_type == "transacts-with").all()
    
    anomalies = []
    for r in relationships:
        if r.weight >= 4.0:
            source_ent = db.query(Entity).filter(Entity.id == r.source_entity_id).first()
            target_ent = db.query(Entity).filter(Entity.id == r.target_entity_id).first()
            
            anomalies.append({
                "relationship_id": r.id,
                "source": {
                    "id": r.source_entity_id,
                    "name": source_ent.name if source_ent else r.source_entity_id,
                    "type": source_ent.type if source_ent else "account"
                },
                "target": {
                    "id": r.target_entity_id,
                    "name": target_ent.name if target_ent else r.target_entity_id,
                    "type": target_ent.type if target_ent else "account"
                },
                "transaction_velocity_weight": r.weight,
                "anomaly_flag": "Rapid Multi-Stage Mule Transfer",
                "risk_score": round(min(99, r.weight * 12.5), 1),
                "recommendation": "Freeze target UPI account and issue cyber freeze alert"
            })

    anomalies.sort(key=lambda x: x['risk_score'], reverse=True)
    return anomalies
def compute_centrality_rankings(db: Session):
    """
    Computes PageRank and Betweenness Centrality rankings.
    """
    G = build_networkx_graph(db)

    if len(G) == 0:
        return []

    pagerank = nx.pagerank(G, weight="weight")
    betweenness = nx.betweenness_centrality(G)

    rankings = []

    for node_id, attrs in G.nodes(data=True):
        rankings.append({
            "id": node_id,
            "name": attrs.get("name", node_id),
            "type": attrs.get("type", "person"),
            "pagerank": round(float(pagerank.get(node_id, 0.0)), 4),
            "betweenness": round(float(betweenness.get(node_id, 0.0)), 4)
        })

    rankings.sort(key=lambda x: x["pagerank"], reverse=True)

    return rankings