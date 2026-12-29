import unittest
from unittest.mock import Mock,patch
from api import speech
from fastapi import HTTPException
class Safety(unittest.TestCase):
 def tearDown(self):
  speech._loaded.clear()
 def test_memory(self):
  with patch.object(speech,'engine',side_effect=MemoryError):
   with self.assertRaises(HTTPException) as err:speech.transcribe(b'', 'te')
   self.assertEqual(err.exception.status_code,503)
   self.assertFalse(speech.lock.locked())
 def test_mixed(self):
  with self.assertRaises(HTTPException):speech.check_script('\u0c05\u0c05\u0c05\u0c05\u0c05 xyz','te')
 def test_switch(self):
  fake=Mock()
  def allocate(*args,**kwargs):
   self.assertFalse(speech._loaded)
   self.assertTrue(kwargs['local_files_only'])
   return object()
  fake.WhisperModel.side_effect=allocate
  with patch.dict('sys.modules',{'onnxruntime':Mock(),'faster_whisper':fake}),patch.object(speech,'activate'),patch('pathlib.Path.is_file',return_value=True),patch.dict('os.environ'):
   a=speech.engine()
   self.assertIs(a,speech.engine())
   self.assertIsNot(a,speech.engine('indic'))
   self.assertEqual(fake.WhisperModel.call_count,2)
 def test_missing(self):
  with patch.dict('sys.modules',{'onnxruntime':Mock(),'faster_whisper':Mock()}),patch.object(speech,'activate'),patch('pathlib.Path.is_file',return_value=False),patch.dict('os.environ'):
   with self.assertRaises(HTTPException) as err:speech.engine('indic')
   self.assertEqual(err.exception.status_code,503)
