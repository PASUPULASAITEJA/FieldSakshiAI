import unittest
from unittest.mock import patch
import httpx
from fastapi.testclient import TestClient
from api.main import app

class Workflow(unittest.TestCase):
    def test_contract(self):
        client = TestClient(app)
        auth = {"Authorization": "Bearer sample"}
        path = "/api/workflow"
        self.assertIn(client.post(path,json={"action":"load"}).status_code,(401,403))
        for invalid in [{"action":"load","role":"admin"},{"action":"save"},{"action":"create","steps":[]}]:
            self.assertEqual(client.post(path,json=invalid,headers=auth).status_code,422)
        with patch("httpx.AsyncClient.post") as post:
            for code in (200,401,403,409):
                post.return_value = httpx.Response(code,json={"role":"worker"})
                response = client.post(path,json={"action":"load"},headers=auth)
                self.assertEqual(response.status_code,code)
                self.assertEqual(response.headers["cache-control"],"no-store")
                self.assertEqual(post.call_args.kwargs["headers"]["Authorization"],"Bearer sample")
                self.assertEqual(post.call_args.kwargs["json"],{"p":{"action":"load"}})


    def test_assistant_scope(self):
        client = TestClient(app)
        auth = {"Authorization": "Bearer example"}
        task = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa'
        body = {"task": task}
        with patch.dict('os.environ', {'FIELDSAKSHI_MODEL': 'local-test'}), patch("httpx.AsyncClient.post") as post:
            post.return_value = httpx.Response(200,json={"tasks":[]})
            self.assertEqual(client.post('/api/assist',json=body,headers=auth).status_code,403)
            self.assertEqual(post.call_count,1)
            post.side_effect = [httpx.Response(200,json={"role":"worker","tasks":[{"id":task,"steps":["Reference"],"answers":{},"version":1}]}),
                                httpx.Response(200,json={"response":'{"focus":1}' }, request=httpx.Request("POST","http://localhost"))]
            result=client.post('/api/assist',json=body,headers=auth)
            self.assertEqual(result.json(),{"suggestion":"Missing: Reference Suggested review: Reference","model":"local-test","version":1,"focus":1})
            self.assertNotIn('headers',post.call_args.kwargs)

    def test_review_grounding(self):
        client = TestClient(app)
        task = "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa"
        headers = {"Authorization": "Bearer fixture"}
        with patch.dict("os.environ", {"FIELDSAKSHI_MODEL":"local-test"}), patch("httpx.AsyncClient.post") as post:
            def review(answers, output):
                post.side_effect = [
                    httpx.Response(200,json={"role":"worker","tasks":[{"id":task,"steps":["Case reference","Findings"],
                                                       "answers":answers,"version":9}]}),
                    httpx.Response(200,json={"response":output},request=httpx.Request("POST","http://localhost"))
                ]
                return client.post("/api/assist",json={"task":task},headers=headers)
            complete = {"1":"TEST","2":"Test record matched"}
            good = review(complete, '{"focus":2}')
            self.assertEqual(good.status_code,200)
            self.assertIn("All checkpoints have saved answers",good.json()["suggestion"])
            self.assertNotIn("missing",good.json()["suggestion"].lower())
            for bad in ['{"focus":77}', '{"focus":true}', 'Findings contradict themselves', '[]']:
                self.assertGreaterEqual(review(complete,bad).status_code,500)
            self.assertEqual(review({"1":"TEST"},'{"focus":1}').status_code,502)

    def test_transcription_scope(self):
        import io, wave
        buf=io.BytesIO()
        with wave.open(buf,'wb') as audio:
            audio.setparams((1,2,16000,0,'NONE','not compressed'))
            audio.writeframes(bytes(32000))
        task='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa'
        url='/api/transcribe/'+task
        client=TestClient(app)
        headers={'Authorization':'Bearer fixture','Content-Type':'audio/wav'}
        self.assertIn(client.post(url,content=buf.getvalue()).status_code,(401,403))
        with patch('httpx.AsyncClient.post') as post, patch('api.main.transcribe') as speech:
            for role,state,expected in [('admin','active',403),('worker','closed',403),('worker','active',200)]:
                post.return_value=httpx.Response(200,json={'role':role,'tasks':[{'id':task,'state':state}]})
                speech.return_value={'text':'Test observation'}
                result=client.post(url,content=buf.getvalue(),headers=headers)
                self.assertEqual(result.status_code,expected)
            speech.assert_called_once_with(buf.getvalue(), "en")
            for language in ("en", "te", "hi"):
                res = client.post(url, params={"language":language}, content=buf.getvalue(), headers=headers)
                self.assertEqual(res.status_code, 200)
                speech.assert_called_with(buf.getvalue(), language)
            speech.reset_mock()
            self.assertEqual(client.post(url+"?language=xx", content=buf.getvalue(), headers=headers).status_code,422)
            speech.assert_not_called()
            self.assertEqual(client.post(url,content=b'bad',headers=headers).status_code,422)
            self.assertEqual(client.post(url,content=bytes(1920045),headers=headers).status_code,413)

    def test_script_validation(self):
        from api.speech import check_script
        from fastapi import HTTPException
        for code,sample in [('te','నీటి పంపు'),('hi','पानी का पंप')]:
            check_script(sample,code)
            for bad in ['پانی کا پمپ','Hello hello','పంపు పంపు పంపు పంపు']:
                with self.assertRaises(HTTPException):
                    check_script(bad,code)
