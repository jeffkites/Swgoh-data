import argparse
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from PIL import Image
from import_video import import_video, parse_roi, signature, change_score

class ImportTests(unittest.TestCase):
    def test_roi_and_score(self):
        roi=parse_roi('0,0,0.5,1')
        a=Image.new('RGB',(20,20),'black'); b=a.copy(); b.paste('white',(10,0,20,20))
        self.assertEqual(change_score(signature(a,roi),signature(b,roi)),0)
        self.assertGreater(change_score(signature(a,(0,0,1,1)),signature(b,(0,0,1,1))),.4)
        for value in ['0,0,2,1','nan,0,1,1','0,0,0,1']:
            with self.assertRaises(argparse.ArgumentTypeError): parse_roi(value)

    @unittest.skipUnless(shutil.which('ffmpeg'),'FFmpeg required')
    def test_whole_video(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp); video=root/'sample.mp4'; out=root/'evidence'
            subprocess.run(['ffmpeg','-loglevel','error','-f','lavfi','-i','color=black:s=320x180:r=10:d=1','-f','lavfi','-i','color=white:s=320x180:r=10:d=1','-filter_complex','[0:v][1:v]concat=n=2:v=1:a=0','-pix_fmt','yuv420p',str(video)],check=True)
            data=import_video(video,out,5)
            self.assertEqual(len(data['frames']),10)
            self.assertEqual([r['index'] for r in data['frames'] if r['candidate']],[0,5])
            self.assertEqual(data['observations'],[])
            self.assertEqual(json.loads((out/'manifest.json').read_text())['videoSha256'],data['videoSha256'])
            self.assertTrue((out/'all-0001.jpg').exists()); self.assertTrue((out/'changes-0001.jpg').exists())
            with self.assertRaises(FileExistsError): import_video(video,out)

if __name__=='__main__': unittest.main()
