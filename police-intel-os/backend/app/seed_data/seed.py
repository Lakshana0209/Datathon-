import json
import random
from datetime import datetime, timedelta
from app.database import engine, Base, SessionLocal
from app.models.models import Crime, Entity, Relationship, Alert, Case

# Full 31 Karnataka Districts with representative Police Stations and Lat/Lng Coordinates
KARNATAKA_31_DISTRICTS = {
    "Bagalkot": {"stations": ["Bagalkot Town", "Jamkhandi", "Mudhol", "Ilkal"], "lat": (16.15, 16.30), "lng": (75.60, 75.80)},
    "Ballari": {"stations": ["Ballari City", "Siruguppa", "Kampli", "Kurugodu"], "lat": (15.10, 15.20), "lng": (76.85, 77.00)},
    "Belagavi": {"stations": ["Belagavi Market", "Camp", "Tilakwadi", "Gokak", "Chikodi"], "lat": (15.80, 15.90), "lng": (74.48, 74.58)},
    "Bengaluru Rural": {"stations": ["Doddaballapura", "Devanahalli", "Hosakote", "Nelamangala"], "lat": (13.15, 13.30), "lng": (77.45, 77.75)},
    "Bengaluru Urban": {"stations": ["Indiranagar", "Koramangala", "Whitefield", "MG Road", "Cubbon Park", "Hebbal", "Jayanagar", "HSR Layout", "Electronic City", "Yashwanthpur"], "lat": (12.90, 13.05), "lng": (77.52, 77.72)},
    "Bidar": {"stations": ["Bidar Town", "Basavakalyan", "Bhalki", "Humnabad"], "lat": (17.88, 17.95), "lng": (77.50, 77.60)},
    "Chamarajanagar": {"stations": ["Chamarajanagar Town", "Gundlupet", "Kollegal", "Yelandur"], "lat": (11.90, 12.00), "lng": (76.90, 77.00)},
    "Chikkaballapur": {"stations": ["Chikkaballapur Town", "Gauribidanur", "Bagepalli", "Chintamani"], "lat": (13.40, 13.50), "lng": (77.70, 77.85)},
    "Chikkamagaluru": {"stations": ["Chikkamagaluru Town", "Kadur", "Tarikere", "Mudigere"], "lat": (13.30, 13.40), "lng": (75.75, 75.85)},
    "Chitradurga": {"stations": ["Chitradurga Town", "Challakere", "Hiriyur", "Holalkere"], "lat": (14.20, 14.30), "lng": (76.35, 76.45)},
    "Dakshina Kannada": {"stations": ["Mangaluru Urwa", "Pandeshwar", "Kadri", "Bunder", "Puttur", "Bantwal"], "lat": (12.85, 12.95), "lng": (74.82, 74.92)},
    "Davanagere": {"stations": ["Davanagere City", "Harihar", "Honnali", "Channagiri"], "lat": (14.43, 14.50), "lng": (75.88, 75.96)},
    "Dharwad": {"stations": ["Dharwad Subhash Nagar", "Vidyanagar", "Navanagar", "Hubballi South"], "lat": (15.34, 15.48), "lng": (75.00, 75.16)},
    "Gadag": {"stations": ["Gadag Town", "Ron", "Shirhatti", "Nargund"], "lat": (15.40, 15.48), "lng": (75.60, 75.70)},
    "Hassan": {"stations": ["Hassan Town", "Arsikere", "Channarayapatna", "Sakleshpur"], "lat": (13.00, 13.10), "lng": (76.08, 76.15)},
    "Haveri": {"stations": ["Haveri Town", "Ranebennur", "Byadgi", "Hangal"], "lat": (14.78, 14.85), "lng": (75.38, 75.45)},
    "Kalaburagi": {"stations": ["Kalaburagi Station", "Sedam", "Chittapur", "Aland"], "lat": (17.30, 17.38), "lng": (76.80, 76.90)},
    "Kodagu": {"stations": ["Madikeri", "Virajpet", "Somwarpet", "Kushalnagar"], "lat": (12.40, 12.48), "lng": (75.70, 75.80)},
    "Kolar": {"stations": ["Kolar Town", "KGF Robertsonpet", "Bangarapet", "Mulbagal"], "lat": (13.12, 13.20), "lng": (78.10, 78.20)},
    "Koppal": {"stations": ["Koppal Town", "Gangavathi", "Kushtagi", "Yelbarga"], "lat": (15.32, 15.40), "lng": (76.12, 76.22)},
    "Mandya": {"stations": ["Mandya Town", "Maddur", "Srirangapatna", "Malavalli"], "lat": (12.50, 12.58), "lng": (76.88, 76.95)},
    "Mysuru": {"stations": ["Vijayanagar", "Devaraja", "Kuvempunagar", "Nazarbad", "Vontikoppal"], "lat": (12.28, 12.35), "lng": (76.60, 76.68)},
    "Raichur": {"stations": ["Raichur City", "Sindhanur", "Manvi", "Devadurga"], "lat": (16.18, 16.25), "lng": (77.33, 77.40)},
    "Ramanagara": {"stations": ["Ramanagara Town", "Channapatna", "Kanakapura", "Magadi"], "lat": (12.70, 12.78), "lng": (77.25, 77.35)},
    "Shivamogga": {"stations": ["Shivamogga City", "Bhadravathi", "Sagar", "Shikaripura"], "lat": (13.90, 13.98), "lng": (75.55, 75.65)},
    "Tumakuru": {"stations": ["Tumakuru Town", "Tiptur", "Sira", "Gubbi", "Madhugiri"], "lat": (13.32, 13.40), "lng": (77.08, 77.16)},
    "Udupi": {"stations": ["Udupi Town", "Manipal", "Kundapura", "Karkala"], "lat": (13.32, 13.40), "lng": (74.72, 74.80)},
    "Uttara Kannada": {"stations": ["Karwar", "Sirsi", "Bhatkal", "Kumta", "Dandeli"], "lat": (14.78, 14.88), "lng": (74.10, 74.22)},
    "Vijayapura": {"stations": ["Vijayapura City", "Indi", "Muddebihal", "Basavana Bagewadi"], "lat": (16.80, 16.88), "lng": (75.68, 75.78)},
    "Vijayanagara": {"stations": ["Hospet Town", "Hampi Police Station", "Harapanahalli", "Kudligi"], "lat": (15.25, 15.33), "lng": (76.38, 76.46)},
    "Yadgir": {"stations": ["Yadgir Town", "Shahapur", "Shorapur", "Gurmatkal"], "lat": (16.75, 16.83), "lng": (77.10, 77.20)}
}

CRIME_TYPES = [
    "Theft", "Robbery", "Assault", "Cybercrime", 
    "Narcotics", "Burglary", "Chain Snatching", "Extortion", "Vehicle Theft"
]

SEVERITIES = ["low", "medium", "high"]
CRIME_STATUSES = ["open", "closed"]

OFFICERS = [
    "Insp. Ramesh Kumar", "Insp. Priya Sharma", "Sub-Insp. Anand Patil",
    "Sub-Insp. Divya Hegde", "Insp. Suresh Gowda", "Sub-Insp. Venkatesh Naik"
]

def generate_random_timestamp(days_back=180):
    now = datetime.utcnow()
    random_seconds = random.randint(0, days_back * 24 * 3600)
    return now - timedelta(seconds=random_seconds)

def seed_database():
    print("Resetting database tables for all 31 Karnataka districts...")
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()

    try:
        print("Generating ~350 synthetic crime records across all 31 districts...")
        crimes = []
        district_list = list(KARNATAKA_31_DISTRICTS.keys())
        
        for i in range(1, 351):
            district = random.choice(district_list)
            info = KARNATAKA_31_DISTRICTS[district]
            station = random.choice(info["stations"])
            beat = f"Beat 0{random.randint(1, 4)}"
            
            lat = round(random.uniform(*info["lat"]), 5)
            lng = round(random.uniform(*info["lng"]), 5)
            
            crime_type = random.choice(CRIME_TYPES)
            severity = random.choices(SEVERITIES, weights=[0.4, 0.4, 0.2])[0]
            status = random.choices(CRIME_STATUSES, weights=[0.6, 0.4])[0]
            ts = generate_random_timestamp(days_back=180)

            crime = Crime(
                id=f"CRM-{1000 + i}",
                type=crime_type,
                lat=lat,
                lng=lng,
                timestamp=ts,
                district=district,
                station=station,
                beat=beat,
                severity=severity,
                status=status
            )
            crimes.append(crime)
            db.add(crime)
        db.commit()

        print("Generating synthetic entities (physical gangs & cyber fraud rings)...")
        entities = []
        entity_types = ["person", "vehicle", "phone", "account", "device_ip"]
        person_names = [
            "Kiran 'Don' Reddy", "Sunil Gowda", "Arjun Rao (Mule Operator)", "Deepak Naik", 
            "Vijay Shettar", "Rajesh Paramesh", "Sanjay Hegde", "Mohan Das", "Rohan Cyber-x"
        ]
        
        for i in range(1, 75):
            etype = random.choice(entity_types)
            if etype == "person":
                name = random.choice(person_names) + f" #{i}"
                meta = {"role": random.choice(["Gang Leader", "Mule Operator", "Suspect", "Broker"]), "risk_score": round(random.uniform(0.5, 0.98), 2)}
            elif etype == "vehicle":
                name = f"KA-0{random.randint(1,9)}-{chr(65+random.randint(0,25))}{chr(65+random.randint(0,25))}-{random.randint(1000,9999)}"
                meta = {"type": "Vehicle", "color": random.choice(["Black", "White", "Silver"])}
            elif etype == "phone":
                name = f"+91-9876{random.randint(10000, 99999)}"
                meta = {"type": "Phone", "carrier": random.choice(["Airtel", "Jio"])}
            elif etype == "account":
                name = f"MULE-UPI-{random.randint(100000, 999999)}@okicici"
                meta = {"type": "Mule Account", "bank": random.choice(["Canara Bank", "SBI", "HDFC"])}
            else:
                name = f"IP-192.168.{random.randint(1,250)}.{random.randint(1,250)}"
                meta = {"type": "Device/IP", "device_fingerprint": f"FP-{random.randint(1000,9999)}"}

            entity = Entity(
                id=f"ENT-{2000 + i}",
                type=etype,
                name=name,
                metadata_json=json.dumps(meta)
            )
            entities.append(entity)
            db.add(entity)
        db.commit()

        print("Generating synthetic relationships (physical & financial)...")
        rel_types = ["owns", "calls", "seen-near", "co-arrested", "transacts-with"]
        for i in range(1, 140):
            source = random.choice(entities)
            target = random.choice(entities)
            if source.id != target.id:
                rtype = random.choice(rel_types)
                weight = round(random.uniform(2.5, 8.0), 2) if rtype == "transacts-with" else round(random.uniform(0.5, 3.0), 2)
                rel = Relationship(
                    id=f"REL-{3000 + i}",
                    source_entity_id=source.id,
                    target_entity_id=target.id,
                    relationship_type=rtype,
                    weight=weight,
                    timestamp=generate_random_timestamp(days_back=90)
                )
                db.add(rel)
        db.commit()

        print("Generating synthetic alerts across all 31 districts...")
        alert_types = ["Hotspot Spike", "Anomaly Detected", "High Risk Entity Link", "Pattern Match"]
        for i in range(1, 35):
            district = random.choice(district_list)
            station = random.choice(KARNATAKA_31_DISTRICTS[district]["stations"])
            severity = random.choice(["medium", "high", "critical"])
            atype = random.choice(alert_types)
            
            top_factors = [
                "Clustering density > 85%",
                "Repeat offender associated with 3 recent incidents",
                "Spike of +40% in theft incidents during night hours"
            ]

            alert = Alert(
                id=f"ALT-{4000 + i}",
                type=atype,
                severity=severity,
                district=district,
                station=station,
                message=f"{atype} reported near {station} ({district}). Increased vigilance advised.",
                confidence_score=round(random.uniform(0.75, 0.98), 2),
                top_factors_json=json.dumps(top_factors),
                status=random.choice(["active", "acknowledged"]),
                created_at=generate_random_timestamp(days_back=30)
            )
            db.add(alert)
        db.commit()

        print("Generating synthetic cases...")
        for i in range(1, 51):
            crime_sample = random.choice(crimes)
            case = Case(
                id=f"CAS-{5000 + i}",
                crime_id=crime_sample.id,
                narrative_text=f"Investigation opened for {crime_sample.type} incident registered at {crime_sample.station} ({crime_sample.district}). Evidence collected from site.",
                status=random.choice(["open", "under_investigation", "closed"]),
                assigned_officer=random.choice(OFFICERS),
                created_at=crime_sample.timestamp + timedelta(hours=random.randint(1, 24))
            )
            db.add(case)
        db.commit()

        print("[SUCCESS] Database seeded cleanly with all 31 Karnataka Districts!")
    except Exception as e:
        db.rollback()
        print(f"[ERROR] Seeding error: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
