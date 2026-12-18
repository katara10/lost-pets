from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form, Query
from sqlalchemy.orm import Session
from typing import List, Optional, Union
from datetime import datetime
import uuid
import shutil
import os
import numpy as np
from app.database import get_db
from app.crud import ad as crud_ad
from app.schemas import ad as schemas
from app.models.ad import AdImage, Ad
from app.models.user import User
from app.models.embedding import AdEmbedding
from app.api.deps import get_current_user

router = APIRouter(prefix="/ads", tags=["ads"])


@router.get("/", response_model=List[schemas.AdResponse])
def read_ads(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud_ad.get_ads(db, skip=skip, limit=limit)


@router.get("/{ad_id}", response_model=schemas.AdResponse)
def read_ad(ad_id: int, db: Session = Depends(get_db)):
    db_ad = crud_ad.get_ad(db, ad_id)
    if db_ad is None:
        raise HTTPException(status_code=404, detail="Объявление не найдено")
    return db_ad


@router.post("/", response_model=schemas.AdResponse, status_code=status.HTTP_201_CREATED)
async def create_ad(
    type: str = Form(...),
    species: str = Form(...),
    name: str = Form(...),
    description: Optional[str] = Form(None),
    location: str = Form(...),
    date: str = Form(...),
    contact_phone: str = Form(...),
    contact_name: Optional[str] = Form(None),
    photo: Union[UploadFile, None] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    ad_data = schemas.AdCreate(
        type=type, species=species, name=name, description=description,
        location=location, date=date, contact_phone=contact_phone, contact_name=contact_name
    )
    
    db_ad = crud_ad.create_ad(db, ad_data)
    
    if db_ad is None:
        raise HTTPException(status_code=500, detail="Не удалось создать объявление")

    if photo and photo.filename:
        allowed_types = [
            "image/jpeg", "image/jpg", "image/pjpeg",
            "image/png", "image/x-png",
            "image/webp", "image/gif"
        ]
        allowed_exts = ["jpg", "jpeg", "png", "webp", "gif"]
        file_extension = (photo.filename.rsplit(".", 1)[-1].lower()
                          if "." in photo.filename else "")

        if photo.content_type in allowed_types or file_extension in allowed_exts:
            try:
                await photo.seek(0)
                photo_bytes = await photo.read()
                await photo.seek(0)

                if len(photo_bytes) > 0:
                    unique_filename = f"{uuid.uuid4()}.{file_extension or 'jpg'}"
                    file_path = f"static/images/{unique_filename}"

                    with open(file_path, "wb") as buffer:
                        buffer.write(photo_bytes)

                    db_image = AdImage(
                        ad_id=db_ad.id,
                        image_url=f"/static/images/{unique_filename}"
                    )
                    db.add(db_image)
                    print(f"[upload] OK: saved {unique_filename} ({len(photo_bytes)} bytes)")

                    # Генерируем эмбеддинг для визуального поиска
                    try:
                        from app.services.matcher import embed_image_bytes
                        vec = embed_image_bytes(photo_bytes)
                        if vec is not None:
                            db.add(AdEmbedding(ad_id=db_ad.id, embedding=vec.tolist()))
                            print(f"[match] embedding created for ad {db_ad.id}")
                    except Exception as exc:
                        print(f"[match] embedding failed for ad {db_ad.id}: {exc}")
                else:
                    print(f"[upload] WARNING: empty file for ad {db_ad.id}")
            except Exception as exc:
                print(f"[upload] ERROR: {exc}")
        else:
            print(f"[upload] REJECTED: content_type={photo.content_type}, ext={file_extension}")

    db.commit()
    
    db.refresh(db_ad)
    
    if db_ad is None:
        raise HTTPException(status_code=500, detail="Ошибка после сохранения")
    
    return db_ad


@router.patch("/{ad_id}", response_model=schemas.AdResponse)
def update_ad(
    ad_id: int,
    ad: schemas.AdUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    db_ad = crud_ad.update_ad(db, ad_id, ad)
    if db_ad is None:
        raise HTTPException(status_code=404, detail="Объявление не найдено")
    return db_ad


@router.delete("/{ad_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_ad(
    ad_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    db_ad = crud_ad.delete_ad(db, ad_id)
    if db_ad is None:
        raise HTTPException(status_code=404, detail="Объявление не найдено")
    return None


@router.post("/match")
async def match_ads_by_photo(
    photo: UploadFile = File(...),
    limit: int = Query(5, ge=1, le=20),
    min_score: float = Query(0.30, ge=0.0, le=1.0),
    db: Session = Depends(get_db),
):
    if photo.content_type not in ["image/jpeg", "image/png", "image/webp"]:
        raise HTTPException(status_code=400, detail="Поддерживаются только jpg/png/webp")

    content = await photo.read()

    try:
        from app.services.matcher import embed_image_bytes
    except ImportError as exc:
        raise HTTPException(status_code=500, detail=f"Сервис matcher не найден: {exc}")

    vec = embed_image_bytes(content)
    if vec is None:
        raise HTTPException(status_code=400, detail="Не удалось обработать изображение")

    query_vec = np.array(vec, dtype=np.float32)
    query_norm = np.linalg.norm(query_vec)

    rows = db.query(Ad, AdEmbedding).join(AdEmbedding, AdEmbedding.ad_id == Ad.id).all()

    scored = []
    for ad_obj, emb_row in rows:
        emb = np.array(emb_row.embedding, dtype=np.float32)
        emb_norm = np.linalg.norm(emb)
        if emb_norm == 0:
            continue
        score = float(np.dot(query_vec, emb) / (query_norm * emb_norm))
        if score >= min_score:
            scored.append((ad_obj, score))

    scored.sort(key=lambda x: x[1], reverse=True)

    return [
        {"ad": schemas.AdResponse.model_validate(ad), "score": round(s, 4)}
        for ad, s in scored[:limit]
    ]