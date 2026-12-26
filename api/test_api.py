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
            post.side_effect = [httpx.Response(200,json={"tasks":[{"id":task,"steps":["Reference"],"answers":{}}]}),
                                httpx.Response(200,json={"response":"Missing reference"}, request=httpx.Request("POST","http://localhost"))]
            result=client.post('/api/assist',json=body,headers=auth)
            self.assertEqual(result.json(),{"suggestion":"Missing reference"})
            self.assertNotIn('headers',post.call_args.kwargs)
