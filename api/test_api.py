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

