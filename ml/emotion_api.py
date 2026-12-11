"""Optional emotion microservice (FastAPI). Deploy on Render/Fly/Cloud Run, then set EMOTION_SERVICE_URL.
POST /emotion/text   {"text": "..."}       -> VADER-based mood scores
POST /emotion/face   multipart image file   -> dominant facial emotion (DeepFace, optional)"""
from fastapi import FastAPI, File, UploadFile
from pydantic import BaseModel
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

app = FastAPI(title="MoodReel emotion service")
vader = SentimentIntensityAnalyzer()
FACE_TO_MOOD = {"happy": "happy", "sad": "sad", "angry": "angry", "fear": "anxious", "surprise": "excited", "neutral": "calm", "disgust": "angry"}

class Text(BaseModel): text: str

@app.get("/health")
def health(): return {"ok": True}

@app.post("/emotion/text")
def text_emotion(body: Text):
    s = vader.polarity_scores(body.text[:500])
    mood = "happy" if s["compound"] > 0.35 else "sad" if s["compound"] < -0.35 else "calm"
    return {"mood": mood, "scores": s}

@app.post("/emotion/face")
async def face_emotion(file: UploadFile = File(...)):
    import numpy as np, cv2
    from deepface import DeepFace  # heavy dependency, imported lazily
    img = cv2.imdecode(np.frombuffer(await file.read(), np.uint8), cv2.IMREAD_COLOR)
    res = DeepFace.analyze(img, actions=["emotion"], enforce_detection=False)[0]
    return {"mood": FACE_TO_MOOD.get(res["dominant_emotion"], "calm"), "raw": res["emotion"]}
