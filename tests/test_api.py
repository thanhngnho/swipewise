import os
import tempfile
import unittest

from fastapi.testclient import TestClient
from backend.forecast import simulate

tmp = tempfile.TemporaryDirectory()
os.environ['SWIPEWISE_DB'] = os.path.join(tmp.name,'test.sqlite3')
from backend.main import app

class ForecastTest(unittest.TestCase):
    def test_empty_days(self):
        self.assertEqual(simulate(9, [0,0])['line'], [9,9,9])

    def test_exact_use_is_not_short(self):
        self.assertEqual(simulate(8, [4,4])['short'], 0)

    def test_excess_demand(self):
        f=simulate(1,[4])
        self.assertEqual(f['short'],f['runs'])
        self.assertEqual(f['line'],[1,0])

    def test_known_probability(self):
        # P(more than 2 of 4 independent fair trials) = 5/16
        f=simulate(2,[2])
        self.assertAlmostEqual(f['short']/f['runs'],5/16,delta=.04)

    def test_repeatable(self):
        self.assertEqual(simulate(19,[2.2]*7),simulate(19,[2.2]*7))

class APITest(unittest.TestCase):
    client=TestClient(app)
    def test_first_year(self):
        plans=self.client.get('/api/plans?group=first').json()
        self.assertEqual([(p['meals'],p['extra'],p['dollars'],p['flex']) for p in plans],
                         [(19,15,95,0),(15,15,75,75),(12,15,125,400)])
    def test_returning(self):
        plans=self.client.get('/api/plans?group=returning').json()
        self.assertEqual([p["id"] for p in plans],['aw','at','b','c','d','ez18','ez19','ez350'])
        self.assertEqual([p["meals"] for p in plans],[14,235,175,150,100,18,19,350])
    def test_barnard(self):
        data=self.client.get('/api/plans?group=barnard').json()
        self.assertEqual([(p['meals'],p['points']) for p in data],[(19,150),(150,625),(125,400),(75,200),(30,150),(0,500)])
    def test_points_only(self):
        self.assertEqual(self.client.post('/api/forecast',json=dict(plan='bcp500',swipes=0,daily=[2])).status_code,422)
    def test_unknown(self):
        self.assertEqual(self.client.post('/api/forecast',json=dict(plan='x',swipes=2,daily=[2])).status_code,404)
    def test_invalid(self):
        for n,r in [(-1,[2]),(13,[1]),(12,[2]*8),(0,[]),(4,[5])]:
            self.assertEqual(self.client.post('/api/forecast',json=dict(plan='fy3',swipes=n,daily=r)).status_code,422)
    def test_term_with_rollover(self):
        f=self.client.post('/api/forecast',json=dict(plan='d',swipes=105,daily=[1.5]*130))
        self.assertEqual(f.status_code,200)
        self.assertEqual(len(f.json()['line']),131)

if __name__=='__main__':
    unittest.main()
