import base64
import json
import unittest
from unittest.mock import patch
import httpx
from fastapi.testclient import TestClient
from api.main import app


def reply(**data):
    return httpx.Response(200,json=data,request=httpx.Request("POST","http://localhost"))


def procedure_pdf():
    from io import BytesIO
    from pypdf import PdfWriter
    from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject
    pdf = PdfWriter()
    font = DictionaryObject({NameObject("/Type"):NameObject("/Font"),
                             NameObject("/Subtype"):NameObject("/Type1"),
                             NameObject("/BaseFont"):NameObject("/Helvetica")})
    for text in (b"Inspect packaging on receipt.", b"Record the pump serial number from the nameplate."):
        page = pdf.add_blank_page(400,200)
        page["/Resources"][NameObject("/Font")] = DictionaryObject({NameObject("/F1"):font})
        stream = DecodedStreamObject()
        stream.set_data(b"BT /F1 10 Tf 10 100 Td ("+text+b") Tj ET")
        page.replace_contents(stream)
    out = BytesIO()
    pdf.write(out)
    return base64.b64encode(out.getvalue()).decode()


class SourceTests(unittest.TestCase):
    def test_pdf(self):
        from api.retrieval import passages
        self.assertEqual(passages("SOP.pdf",procedure_pdf()),
                         [(1,1,"Inspect packaging on receipt."),
                          (2,1,"Record the pump serial number from the nameplate.")])

    @patch.dict("os.environ", {"FIELDSAKSHI_VISION_MODEL":"local-test"})
    @patch("httpx.AsyncClient.post")
    def test_sources(self, post):
        client = TestClient(app)
        uid = "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa"
        source = "bbbbbbbb-bbbb-4bbb-abbb-bbbbbbbbbbbb"
        record = dict(id=uid,title="Site",version=1,state="active",steps=["Pump"],answers={})
        scope = reply(role="worker",tasks=[record])
        auth = {"Authorization":"Bearer test"}
        for path, body, name in [
            ("/api/chat",dict(task=uid,step=1,source=source,question="Check?",version=1),"procedure.txt"),
            ("/api/assist",dict(task=uid,image=source),"pump.png")]:
            post.side_effect = [scope,reply(files=[dict(id=source,task="other",name=name)])]
            self.assertEqual(client.post(path,json=body,headers=auth).status_code,403)
            file = reply(files=[dict(id=source,task=uid,name=name)])
            content = reply(content=base64.b64encode(b"Record pump ID.").decode())
            if path == "/api/chat":
                model = reply(embeddings=[[1,0],[1,0]])
                expected = "procedure.txt · page 1, character 1 · “Record pump ID.”"
            else:
                model = reply(response=json.dumps(dict(equipment="Pump",visible_features="Rotor",
                                                        ocr="P-42",quality="Glare")))
                expected = "OCR · P-42"
            post.side_effect = [scope,file,content,model]
            result = client.post(path,json=body,headers=auth)
            self.assertEqual(result.status_code,200)
            self.assertIn(expected,str(result.json()))
            self.assertNotIn("headers",post.call_args.kwargs)
            if path == "/api/assist":
                self.assertEqual(post.call_args.kwargs["json"]["keep_alive"],0)
            post.side_effect = [scope,file,content,reply(response="invalid",embeddings=[])]
            self.assertEqual(client.post(path,json=body,headers=auth).status_code,503)
