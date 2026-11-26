import asyncio
import os
from pathlib import Path
import pandas as pd
from app.core.config import settings
from app.core.mongodb import get_database, init_indexes, close_database
from app.repositories.dataset_repository import DatasetRepository
from app.repositories.session_repository import SessionRepository
from app.services.file_storage import save_uploaded_file

DATASETS_TO_SEED = [
    {
        "filename": "students_research_data.csv",
        "path": Path(__file__).resolve().parent.parent / "students_research_data.csv",
        "description": "Primary Institutional Research Cohort",
        "source_type": "institutional"
    },
    {
        "filename": "dataset_1_cs_engineering.csv",
        "path": Path(__file__).resolve().parent.parent / "sample_datasets" / "dataset_1_cs_engineering.csv",
        "description": "Computer Science & Engineering Cohort",
        "source_type": "institutional_engineering"
    },
    {
        "filename": "dataset_2_management_business.csv",
        "path": Path(__file__).resolve().parent.parent / "sample_datasets" / "dataset_2_management_business.csv",
        "description": "Management & Business Studies Cohort",
        "source_type": "institutional_management"
    },
    {
        "filename": "dataset_3_freshman_remedial.csv",
        "path": Path(__file__).resolve().parent.parent / "sample_datasets" / "dataset_3_freshman_remedial.csv",
        "description": "Freshman Foundation & Remedial Cohort",
        "source_type": "institutional_remedial"
    }
]

async def seed_database():
    print(f"=== StudyMetrics MongoDB Seeder ===")
    print(f"Target Database: {settings.MONGODB_DATABASE}")
    print(f"Target Collection: {settings.MONGODB_COLLECTION}")
    
    db = await get_database()
    repo = DatasetRepository()
    session_repo = SessionRepository()
    
    print("\n1. Ensuring database indexes...")
    await init_indexes()
    
    # Check existing datasets
    existing = await repo.list_datasets()
    print(f"Found {len(existing)} existing dataset(s) in MongoDB.")
    
    seeded_dataset_ids = []
    
    for item in DATASETS_TO_SEED:
        file_path = item["path"]
        if not file_path.exists():
            print(f"Warning: File not found at {file_path}, skipping.")
            continue
            
        with open(file_path, "rb") as f:
            content = f.read()
            
        df = pd.read_csv(file_path)
        storage_key, checksum, size = save_uploaded_file(content, item["filename"])
        
        dataset_doc = {
            "original_name": item["filename"],
            "storage_key": storage_key,
            "checksum": checksum,
            "file_size": size,
            "source_type": item["source_type"],
            "description": item["description"],
            "row_count": len(df),
            "column_count": len(df.columns),
            "columns": list(df.columns),
            "sheet_names": [],
            "status": "ready",
            "owner_id": "default_researcher"
        }
        
        dataset_id = await repo.create_dataset(dataset_doc)
        
        # Create Version 1 (Cleaned & Mapped)
        version_id = await repo.create_version(
            dataset_id=dataset_id,
            version_no=1,
            version_type="cleaned",
            storage_key=storage_key,
            schema_mapping={c: c for c in df.columns}
        )
        
        seeded_dataset_ids.append((dataset_id, item["filename"], len(df)))
        print(f"✓ Seeded: {item['filename']} -> Dataset ID: {dataset_id} ({len(df)} rows)")

    # Create a default active session if datasets were seeded
    if seeded_dataset_ids:
        primary_id = seeded_dataset_ids[0][0]
        session_doc = {
            "title": "Primary Institutional Academic Analytics Session",
            "dataset_id": primary_id,
            "active_version_id": None,
            "owner_id": "default_researcher",
            "status": "active",
            "settings": {
                "attendance_threshold_pct": 75.0,
                "confidence_level": 0.95,
                "score_max": 100.0,
                "study_hour_bins": [0.0, 2.5, 5.0, 10.0]
            }
        }
        session_id = await session_repo.create_session(session_doc)
        print(f"✓ Created Active Research Session: {session_id}")

    # Verify counts in MongoDB collection
    coll = await repo.get_collection()
    total_docs = await coll.count_documents({})
    datasets_count = await coll.count_documents({"doc_type": "dataset"})
    versions_count = await coll.count_documents({"doc_type": "dataset_version"})
    sessions_count = await coll.count_documents({"doc_type": "session"})
    
    print(f"\n=== Seeding Summary in MongoDB Atlas ===")
    print(f"Total Documents in '{settings.MONGODB_COLLECTION}': {total_docs}")
    print(f"- Datasets: {datasets_count}")
    print(f"- Versions: {versions_count}")
    print(f"- Sessions: {sessions_count}")
    
    await close_database()
    print("Done!")

if __name__ == "__main__":
    asyncio.run(seed_database())
