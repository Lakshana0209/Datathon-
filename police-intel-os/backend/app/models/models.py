from sqlalchemy import Column, Integer, String, Float, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class Crime(Base):
    __tablename__ = "crimes"

    id = Column(String, primary_key=True, index=True)
    type = Column(String, nullable=False, index=True)  # e.g., Theft, Robbery, Assault, Cybercrime, Narcotics
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    district = Column(String, nullable=False, index=True)  # e.g., Bengaluru City, Mysuru, Mangaluru
    station = Column(String, nullable=False, index=True)   # e.g., Indiranagar, Koramangala, Whitefield
    beat = Column(String, nullable=False, default="Beat 01", index=True) # Beat 01, Beat 02, Beat 03
    severity = Column(String, nullable=False, default="medium")  # low, medium, high
    status = Column(String, nullable=False, default="open")     # open, closed

    cases = relationship("Case", back_populates="crime")

class Entity(Base):
    __tablename__ = "entities"

    id = Column(String, primary_key=True, index=True)
    type = Column(String, nullable=False, index=True)  # person, vehicle, phone, account
    name = Column(String, nullable=False)               # identifier or full name
    metadata_json = Column(Text, nullable=True)         # JSON string for extra fields

class Relationship(Base):
    __tablename__ = "relationships"

    id = Column(String, primary_key=True, index=True)
    source_entity_id = Column(String, ForeignKey("entities.id"), nullable=False, index=True)
    target_entity_id = Column(String, ForeignKey("entities.id"), nullable=False, index=True)
    relationship_type = Column(String, nullable=False) # associate, transaction, co_location, call
    weight = Column(Float, default=1.0)
    timestamp = Column(DateTime, default=datetime.utcnow)

class Alert(Base):
    __tablename__ = "alerts"

    id = Column(String, primary_key=True, index=True)
    type = Column(String, nullable=False, index=True)       # Hotspot Spike, Anomaly Detected, High Risk Entity
    severity = Column(String, nullable=False, default="high") # low, medium, high, critical
    district = Column(String, nullable=False, index=True)
    station = Column(String, nullable=False, index=True)
    message = Column(Text, nullable=False)
    confidence_score = Column(Float, default=0.85)
    top_factors_json = Column(Text, nullable=True)          # JSON string explaining AI factors
    status = Column(String, nullable=False, default="active") # active, acknowledged
    created_at = Column(DateTime, default=datetime.utcnow)

class Case(Base):
    __tablename__ = "cases"

    id = Column(String, primary_key=True, index=True)
    crime_id = Column(String, ForeignKey("crimes.id"), nullable=False, index=True)
    narrative_text = Column(Text, nullable=False)
    status = Column(String, default="under_investigation")  # open, closed, under_investigation
    assigned_officer = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    crime = relationship("Crime", back_populates="cases")
