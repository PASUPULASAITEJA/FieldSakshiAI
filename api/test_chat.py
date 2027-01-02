import json
import unittest
from unittest.mock import patch
import httpx
from fastapi.testclient import TestClient
from api.main import app


class ChatTests(unittest.TestCase):
    def test_references_override_model_guess(self):
        from api.main import Chat, resolve_reference
        def resolve(question):
            body = Chat(task="aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa",step=1,version=2,question=question)
            return resolve_reference(body, ["Site ID","Serial number"], "observation", 2)
        self.assertEqual(resolve("What was saved at checkpoint 1?"), ("observation",1))
        self.assertEqual(resolve("Repeat that saved value"), ("observation",1))
        self.assertEqual(resolve("What is the site ID?"), ("observation",1))
        self.assertEqual(resolve("Approve checkpoint 1"), ("unknown",1))
        self.assertEqual(resolve("Checkpoint 3"), ("unknown",1))
        self.assertEqual(resolve("How many are saved?"), ("progress",1))

    @patch("httpx.AsyncClient.post")
    def test_scope_and_grounding(self, post):
        client = TestClient(app)
        task = "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa"
        body = dict(task=task, step=1, version=2, question="What next?")
        record = dict(id=task, title="Pump", version=2, state="active",
                      steps=["Serial", "Valve"], answers={"1":"A123"})

        def ask(**updates):
            return client.post("/api/chat", json={**body, **updates},
                               headers={"Authorization":"Bearer worker"})

        self.assertIn(client.post("/api/chat", json=body).status_code, (401,403))
        self.assertEqual(ask(role="worker").status_code, 422)
        for role, tasks, code in [
            ("supervisor",[record],403), ("worker",[],403),
            ("worker",[dict(record,state="submitted")],403),
            ("worker",[dict(record,version=3)],409)]:
            post.return_value = httpx.Response(200,json=dict(role=role,tasks=tasks))
            self.assertEqual(ask().status_code, code)
        self.assertEqual(post.call_count, 4)
        for intent, step, expected in [
            ("next",1,"Valve"), ("observation",1,"A123"), ("progress",2,"1 of 2"),
            ("unknown",1,"supervisor"), ("observation",3,None), ("approve",1,None)]:
            post.side_effect = [
                httpx.Response(200,json=dict(role="worker",tasks=[record])),
                httpx.Response(200,request=httpx.Request("POST","http://localhost"),
                    json=dict(response=json.dumps(dict(intent=intent, step=step, claim="approved"))))]
            response = ask()
            self.assertEqual(response.status_code, 200 if expected else 503)
            if expected:
                self.assertIn(expected,response.json()["answer"])
            self.assertNotIn("approved",response.text)
            self.assertNotIn("headers",post.call_args.kwargs)
            self.assertNotIn("A123",post.call_args.kwargs["json"]["prompt"])
