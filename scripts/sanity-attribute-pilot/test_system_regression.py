import copy, unittest
import analyzer as a

class SystemRegression(unittest.TestCase):
    def test_root_system_preserved_and_counted(self):
        doc={'_id':'bouquetsPage','_type':'bouquetsPage','_system':{'base':{'id':'opaque'},'custom': [None,1,1.0,True]}}
        before=copy.deepcopy(doc)
        a.check_known_schema(doc)
        after=a.transform([doc],3)
        self.assertTrue(a.exact(before, a.restore(after,3)[0]))
        self.assertTrue(a.exact(before['_system'],after[0]['_system']))
        self.assertTrue(any(p.startswith('["_system"]') for p,t in a.attributes(doc)))
    def test_nested_system_rejected(self):
        with self.assertRaises(a.AuditError): a.check_known_schema({'_id':'balloonsPage','_type':'balloonsPage','hero':{'_system':{}}})
    def test_other_unknown_rejected(self):
        with self.assertRaises(a.AuditError): a.check_known_schema({'_id':'bouquetsPage','_type':'bouquetsPage','unknown':None})
if __name__=='__main__': unittest.main(verbosity=2)
