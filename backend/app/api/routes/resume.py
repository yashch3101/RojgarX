import os
import uuid

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.core.security import get_current_user_id
from app.db.database import get_db
from app.models.resume import Resume
from app.services.resume_parser import extract_text_from_pdf
from app.services.profile_extractor import extract_profile_from_resume
from app.services.profile_persistence import save_resume_profile


router = APIRouter(
    prefix="/resume",
    tags=["Resume"],
)


ALLOWED_EXTENSIONS = {".pdf", ".doc", ".docx"}

MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB


@router.post("/upload")
async def upload_resume(
    file: UploadFile = File(...),
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):

    # -------------------------
    # 1. Validate filename
    # -------------------------

    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="Filename is required",
        )

    original_filename = file.filename

    # -------------------------
    # 2. Validate extension
    # -------------------------

    extension = os.path.splitext(original_filename)[1].lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Only PDF, DOC and DOCX files are allowed",
        )

    # -------------------------
    # 3. Read file
    # -------------------------

    file_content = await file.read()

    # -------------------------
    # 4. Validate file size
    # -------------------------

    file_size = len(file_content)

    if file_size == 0:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty",
        )

    if file_size > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail="File size must be less than 5 MB",
        )

    # -------------------------
    # 5. Generate safe filename
    # -------------------------

    stored_filename = f"{uuid.uuid4()}{extension}"

    storage_dir = os.path.join(
        "storage",
        "resumes",
    )

    os.makedirs(
        storage_dir,
        exist_ok=True,
    )

    file_path = os.path.join(
        storage_dir,
        stored_filename,
    )

    # -------------------------
    # 6. Save file
    # -------------------------

    with open(file_path, "wb") as buffer:
        buffer.write(file_content)

    # -------------------------
    # 7. Create DB record
    # -------------------------

    resume = Resume(
        user_id=user_id,
        original_filename=original_filename,
        stored_filename=stored_filename,
        file_path=file_path,
        file_type=extension.replace(".", ""),
        file_size=file_size,
        processing_status="processing",
    )

    db.add(resume)
    db.commit()
    db.refresh(resume)

    # -------------------------
    # 8. Extract resume text
    # -------------------------

    try:

        if extension == ".pdf":

            # Extract text from PDF
            extracted_text = extract_text_from_pdf(file_path)

            if not extracted_text:
                resume.processing_status = "failed"
                db.commit()

                raise HTTPException(
                    status_code=400,
                    detail="Could not extract text from the PDF",
                )

            resume.extracted_text = extracted_text
            db.commit()
            db.refresh(resume)

            # -------------------------
            # 8.1 AI profile extraction
            # -------------------------

            extracted_profile = extract_profile_from_resume(
                extracted_text
            )

            # -------------------------
            # 8.2 Save & merge resume profile data
            # -------------------------

            save_resume_profile(
                db=db,
                user_id=user_id,
                extracted_profile=extracted_profile,
            )

            # -------------------------
            # 8.3 Mark resume processed
            # -------------------------

            resume.processing_status = "processed"

            db.commit()
            db.refresh(resume)

        else:

            # DOC/DOCX extraction will be implemented later
            resume.processing_status = "uploaded"

            db.commit()
            db.refresh(resume)

    except HTTPException:
        raise

    except Exception as e:

        db.rollback()

        resume.processing_status = "failed"
        db.commit()

        raise HTTPException(
            status_code=500,
            detail=f"Resume processing failed: {str(e)}",
        )

    # -------------------------
    # 9. Response
    # -------------------------

    return {
        "message": "Resume uploaded and processed successfully",
        "resume_id": str(resume.id),
        "filename": resume.original_filename,
        "file_type": resume.file_type,
        "file_size": resume.file_size,
        "processing_status": resume.processing_status,
        "text_extracted": bool(resume.extracted_text),
    }