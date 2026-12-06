import json
from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pathlib import Path
from uuid import uuid4

from app.ai.llm_client import generate_response
from app.document_processing.pdf_extractor import extract_pdf
from app.document_processing.docx_extractor import extract_docx
from app.ai.summarizer import summarize_document
from app.ai.visual_selector import select_visualizations
from app.schemas.summary import SummaryResult

app = FastAPI(
    title="DocuVision AI",
    description="AI-powered document understanding platform",
    version="1.0.0"
)

# Allow frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create upload directory
BASE_DIR = Path(__file__).resolve().parents[2]
UPLOAD_DIR = BASE_DIR / "storage" / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@app.get("/")
def home():
    return {
        "message": "Welcome to DocuVision AI!"
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "running",
        "application": "DocuVision AI"
    }


# Upload and extract documents
@app.post("/api/documents/upload")
async def upload_document(file: UploadFile = File(...)):
    file_extension = Path(file.filename or "").suffix.lower()

    if file_extension not in [".pdf", ".docx"]:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are supported."
        )

    unique_filename = f"{uuid4()}{file_extension}"
    file_path = UPLOAD_DIR / unique_filename

    try:
        content = await file.read()

        if len(content) > 20 * 1024 * 1024:
            raise HTTPException(
                status_code=413,
                detail="File size must not exceed 20 MB."
            )

        file_path.write_bytes(content)

        if file_extension == ".pdf":
            extracted_content = extract_pdf(str(file_path))
        else:
            extracted_content = extract_docx(str(file_path))

        return {
            "filename": file.filename,
            "message": "Document uploaded and extracted successfully.",
            "content": extracted_content
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Document processing failed: {str(error)}"
        )

    finally:
        await file.close()


class PromptRequest(BaseModel):
    prompt: str


@app.post("/api/ai/test")
def test_ai(request: PromptRequest):
    if not request.prompt.strip():
        raise HTTPException(
            status_code=400,
            detail="Prompt cannot be empty."
        )

    try:
        answer = generate_response(request.prompt)

        return {
            "message": "AI response generated successfully.",
            "answer": answer
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"AI request failed: {str(error)}"
        )


@app.post("/api/documents/summarize")
async def summarize_uploaded_document(
    file: UploadFile = File(...),
    mode: str = Form("study")
):
    file_extension = Path(file.filename or "").suffix.lower()

    if file_extension not in [".pdf", ".docx"]:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are supported."
        )

    unique_filename = f"{uuid4()}{file_extension}"
    file_path = UPLOAD_DIR / unique_filename

    try:
        content = await file.read()

        if len(content) > 20 * 1024 * 1024:
            raise HTTPException(
                status_code=413,
                detail="File size must not exceed 20 MB."
            )

        file_path.write_bytes(content)

        if file_extension == ".pdf":
            extracted_content = extract_pdf(str(file_path))
        else:
            extracted_content = extract_docx(str(file_path))

        document_text = json.dumps(
            extracted_content,
            ensure_ascii=False
        )

        if not document_text.strip() or not extracted_content:
            raise HTTPException(
                status_code=400,
                detail="No readable content found in the document."
            )

        # Pass both the text and the selected mode
        summary = summarize_document(document_text, mode=mode)

        return {
            "message": "Document summarized successfully.",
            "summary": summary.model_dump()
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Summarization failed: {str(error)}"
        )

    finally:
        await file.close()


@app.post("/api/visualizations/recommend")
def recommend_visualizations(summary: SummaryResult):
    try:
        result = select_visualizations(summary)

        return {
            "message": "Visual recommendations generated successfully.",
            "visualizations": result.model_dump()
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Visualization selection failed: {str(error)}"
        )