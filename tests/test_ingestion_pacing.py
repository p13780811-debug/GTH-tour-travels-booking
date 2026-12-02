import sys
import unittest
from pathlib import Path
from urllib.error import HTTPError, URLError
from email.message import Message
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from ingestion_pacing import IngestionPacer

class PacingTests(unittest.TestCase):
    def setup_pacer(self):
        clock=[100.0]
        delays=[]
        def sleep(seconds):
            delays.append(seconds)
            clock[0]+=seconds
        return IngestionPacer(clock=lambda:clock[0],sleeper=sleep,jitter=lambda:0),delays

    def test_serial_gap_and_success(self):
        pacer,delays=self.setup_pacer()
        self.assertEqual(pacer.run(lambda:3),3)
        self.assertEqual(pacer.run(lambda:4),4)
        self.assertEqual(delays,[5.5])

    def test_429_respects_retry_after(self):
        pacer,delays=self.setup_pacer()
        calls=[]
        def send():
            calls.append(1)
            if len(calls)==1:
                headers=Message()
                headers["Retry-After"]="20"
                raise HTTPError("https://fixture.invalid",429,"secret",headers,None)
            return 1
        self.assertEqual(pacer.run(send),1)
        self.assertEqual(delays,[20])
        self.assertEqual(len(calls),2)

    def test_long_retry_window_stops_no_second_request(self):
        pacer,delays=self.setup_pacer()
        calls=[]
        def send():
            calls.append(1)
            headers=Message()
            headers["Retry-After"]="120"
            raise HTTPError("https://fixture.invalid",429,"secret",headers,None)
        with self.assertRaisesRegex(RuntimeError,"paused"):
            pacer.run(send)
        self.assertEqual(len(calls),1)
        self.assertEqual(delays,[])

    def test_permanent_failure_never_retries_and_network_is_bounded(self):
        pacer,delays=self.setup_pacer()
        calls=[]
        def denied():
            calls.append(1)
            raise HTTPError("https://fixture.invalid",401,"private",None,None)
        with self.assertRaisesRegex(RuntimeError,"HTTP 401"):
            pacer.run(denied)
        self.assertEqual(len(calls),1)
        pacer,delays=self.setup_pacer()
        def bad():raise URLError("private upstream details")
        with self.assertRaisesRegex(RuntimeError,"endpoint unavailable"):
            pacer.run(bad)
        self.assertEqual(delays,[5.5,11.0])

if __name__=="__main__":
    unittest.main()
