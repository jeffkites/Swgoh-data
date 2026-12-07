import unittest
from compare_trace import compare

class CompareTests(unittest.TestCase):
    def test_prefix_and_divergence(self):
        review={'schemaVersion':1,'evidenceClass':'reviewed-contiguous-turn-prefix','videoSha256':'test','frames':[{},{}],'observations':[{'frameIndex':0,'actor':'personal:REY','bonus':None},{'frameIndex':1,'actor':'opponent:REY','bonus':False}]}
        trace={'schemaVersion':1,'requestHash':'test','events':[{'type':'turn','actor':'personal:REY','bonus':False},{'type':'turn','actor':'opponent:REY','bonus':False}]}
        self.assertEqual(compare(review,trace)['status'],'observed-prefix-matched')
        trace['events'][1]['actor']='personal:REY'
        self.assertEqual(compare(review,trace)['firstDivergence']['turnIndex'],1)
        trace['events'].pop()
        self.assertEqual(compare(review,trace)['status'],'prediction-too-short')
        review['evidenceClass']='sampled-video-unreviewed'
        with self.assertRaises(ValueError): compare(review,trace)
