"""Extractive search over one authorized assignment attachment."""
import base64
import io
import math
import os
import httpx
from fastapi import HTTPException
from starlette.concurrency import run_in_threadpool
from api.local_model import BASE


def passages(name, content):
    try:
        raw = base64.b64decode("".join(content.split()), validate=True)
        if len(raw) > 2097152:
            raise ValueError()
        if name.lower().endswith(".pdf"):
            from pypdf import PdfReader
            pdf = PdfReader(io.BytesIO(raw), strict=True)
            if pdf.is_encrypted or len(pdf.pages) > 24:
                raise ValueError()
            pages = (page.extract_text() for page in pdf.pages)
        else:
            pages = [raw.decode("utf-8-sig")]
        chunks = []
        for page, text in enumerate(pages, 1):
            clean = " ".join(text.split())
            for start in range(0, len(clean), 540):
                chunks.append((page, start+1, clean[start:start+600]))
                if len(chunks) > 48:
                    raise ValueError()
        if chunks:
            return chunks
    except Exception:
        pass
    raise HTTPException(422, "Use a readable text PDF or UTF-8 SOP within 24 pages and 48 passages.")


def similarity(a, b):
    score = sum(x*y for x,y in zip(a,b,strict=True)) / (math.hypot(*a)*math.hypot(*b))
    if not math.isfinite(score):
        raise ValueError()
    return score


async def retrieve(client, url, headers, body, task):
    model = os.getenv("FIELDSAKSHI_EMBED_MODEL","nomic-embed-text")
    if not model or "cloud" in model.lower():
        raise HTTPException(503, "Configure local embeddings.")
    async def rpc(**params):
        response = await client.post(url+"/rest/v1/rpc/field_workspace", headers=headers,json={"p":params})
        if not response.is_success:
            raise HTTPException(403, "Source unavailable.")
        return response.json()
    try:
        files = (await rpc(action="overview"))["files"]
        file = next((f for f in files if f["task"] == task["id"] and f["id"] == str(body.source)
                     and f["name"].lower().endswith((".pdf",".txt"))), None)
        if not file:
            raise HTTPException(403, "Source unavailable.")
        data = await rpc(action="download", id=file["id"])
        chunks = await run_in_threadpool(passages,file["name"],data["content"])
        query = task["steps"][body.step-1]+" "+body.question
        response = await client.post(BASE+"/api/embed",json=dict(model=model,truncate=False,
            input=["search_query: "+query]+["search_document: "+c[2] for c in chunks]))
        response.raise_for_status()
        vector,*docs = response.json()["embeddings"]
        scores = [similarity(vector,v) for v in docs]
        if len(scores) != len(chunks):
            raise ValueError()
        best = max(range(len(scores)),key=scores.__getitem__)
    except (httpx.HTTPError,KeyError,ValueError,TypeError,ArithmeticError):
        raise HTTPException(503,"Document search unavailable. Check the local embedding model.")
    page,start,quote = chunks[best]
    answer = "No close passage found."
    if scores[best] >= .45:
        answer = f"Closest excerpt · {file['name']} · page {page}, character {start} · “{quote}” Verify the source before use."
    return {"step":body.step,"answer":answer}
