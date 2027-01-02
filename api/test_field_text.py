import io
import unittest
import wave
from unittest.mock import patch
import httpx
from fastapi.testclient import TestClient
from api.main import app
from api.field_text import draft, vocabulary, HI


class FieldText(unittest.TestCase):
    def test_quantities(self):
        self.assertEqual(len(set(HI)), 100)
        for lang, raw, expected in [
            ("en", "guage reads twenty-five volts", "gauge reads 25 volts"),
            ("hi", "पम्प पर इकतालीस वोल्ट", "पंप पर 41 वोल्ट"),
            ("hi", "पांच एम्पीयर", "5 एम्पियर"),
        ]:
            self.assertEqual(draft(raw, lang), {"text": expected, "raw_text": raw})

    def test_unchanged(self):
        for raw in ["one hundred twenty five volts", "two point five meters",
                    "i can see the clear view of the given location with green fields exactly matched"]:
            self.assertEqual(draft(raw, "en")["text"], raw)
        for raw in ["एक सौ पांच वोल्ट", "रिपोर्ट भेज दो", "दो दशमलव तीन मीटर"]:
            self.assertEqual(draft(raw, "hi")["text"], raw)
        self.assertEqual(draft("రెండు పంపులు five meters", "te"), {"text":"రెండు పంపులు five meters"})

    def test_scope(self):
        tid = "00000000-0000-0000-0000-000000000001"
        data = io.BytesIO()
        with wave.open(data, "wb") as out:
            out.setparams((1,2,16000,0,"NONE","NONE"))
            out.writeframes(bytes(32000))
        client = TestClient(app)
        scope = {"role":"worker", "tasks":[
            {"id":tid, "state":"active", "title":"Pump check", "steps":["Inspect pressure"]},
            {"id":"other", "title":"valve"}]}
        with patch("httpx.AsyncClient.post") as post, patch("api.main.transcribe", side_effect=lambda *_: {"text":vocabulary.get()}) as recognizer:
            def request(lang):
                post.return_value = httpx.Response(200,json=scope)
                return client.post("/api/transcribe/"+tid+"?language="+lang,content=data.getvalue(),
                                   headers={"Authorization":"Bearer test","Content-Type":"audio/wav"})
            for lang, expected in [("en","pump, pressure"), ("te",""), ("hi","")]:
                self.assertEqual(request(lang).json()["text"], expected)
            scope["role"]="admin"
            self.assertEqual(request("en").status_code,403)
            self.assertEqual(recognizer.call_count,3)
