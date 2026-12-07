"""Local SWGOH video evidence sampler. No game event inference or upload."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import shutil
import subprocess
import tempfile

from PIL import Image, ImageChops, ImageStat, ImageDraw

def parse_roi(value):
    try:
        x, y, w, h = map(float, value.split(','))
    except ValueError as exc:
        raise argparse.ArgumentTypeError('ROI must be x,y,width,height') from exc
    if not all(map(math.isfinite, (x, y, w, h))) or min(x,y) < 0 or min(w,h) <= 0 or x+w > 1 or y+h > 1:
        raise argparse.ArgumentTypeError('ROI must fit inside normalized frame')
    return x,y,w,h

def signature(image, roi):
    x,y,w,h = roi
    a,b = image.size
    box = (int(x*a), int(y*b), max(int(x*a)+1,round((x+w)*a)), max(int(y*b)+1,round((y+h)*b)))
    return image.crop(box).convert('RGB').resize((96,54))

def change_score(previous, current):
    return sum(ImageStat.Stat(ImageChops.difference(previous,current)).mean)/3/255

def sha256(path):
    digest = hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1024*1024), b''):
            digest.update(block)
    return digest.hexdigest()

def make_sheet(paths, records, destination):
    canvas = Image.new('RGB',(960, math.ceil(len(paths)/3)*204),'#151515')
    draw = ImageDraw.Draw(canvas)
    for i,(path,record) in enumerate(zip(paths,records)):
        x,y = i%3*320,i//3*204
        with Image.open(path) as image:
            image.thumbnail((320,180))
            canvas.paste(image,(x,y))
        draw.text((x+4,y+182),f"{record['timeSeconds']:.3f}s  #{record['index']}" + ('  CHANGE' if record['candidate'] else ''),fill='white')
    canvas.save(destination)

def import_video(source, output, fps=5, roi=(0,0,1,1), threshold=.05):
    if not source.is_file():
        raise ValueError('Input must be a local video file')
    if not 1 <= fps <= 30 or not 0 < threshold <= 1:
        raise ValueError('FPS must be 1–30 and threshold must be >0 and <=1')
    if not shutil.which('ffmpeg'):
        raise RuntimeError('Install FFmpeg and add it to PATH')
    output.mkdir(parents=True,exist_ok=False)
    try:
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            subprocess.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-i',str(source.resolve()),'-map','0:v:0','-vf',f'fps={fps}:start_time=0,scale=960:-2:force_original_aspect_ratio=decrease','-q:v','3',str(folder/'%08d.jpg')],check=True)
            frames = sorted(folder.glob('*.jpg'))
            if not frames:
                raise ValueError('No video frames decoded')
            records=[]
            previous=None
            for i,path in enumerate(frames):
                with Image.open(path) as image:
                    current=signature(image,roi)
                score=0 if previous is None else change_score(previous,current)
                records.append({'index':i,'timeSeconds':round(i/fps,6),'changeScore':round(score,6),'candidate':i==0 or score>=threshold})
                previous=current
            for start in range(0,len(frames),24):
                make_sheet(frames[start:start+24],records[start:start+24],output/f'all-{start//24+1:04d}.jpg')
            selected=sorted({j for i,r in enumerate(records) if r['candidate'] for j in range(max(0,i-1),min(len(records),i+2))})
            for start in range(0,len(selected),24):
                group=selected[start:start+24]
                make_sheet([frames[i] for i in group],[records[i] for i in group],output/f'changes-{start//24+1:04d}.jpg')
            manifest={'schemaVersion':1,'evidenceClass':'sampled-video-unreviewed','videoSha256':sha256(source),'sampleFps':fps,'roi':roi,'threshold':threshold,'frames':records,'observations':[]}
            (output/'manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
    except BaseException:
        shutil.rmtree(output)
        raise
    return manifest

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('video',nargs='?',type=Path)
    parser.add_argument('--output',type=Path)
    parser.add_argument('--fps',type=int,default=5)
    parser.add_argument('--roi',type=parse_roi,default=(0,0,1,1))
    parser.add_argument('--threshold',type=float,default=.05)
    args=parser.parse_args()
    if args.video is None:
        from tkinter import Tk,filedialog
        root=Tk(); root.withdraw()
        choice=filedialog.askopenfilename(title='Select complete SWGOH battle recording',filetypes=[('Video','*.mp4 *.mkv *.mov *.webm'),('All files','*')]); root.destroy()
        if not choice:
            return
        args.video=Path(choice)
    output=args.output or args.video.with_name(args.video.stem+'-evidence')
    result=import_video(args.video,output,args.fps,args.roi,args.threshold)
    print(f"{len(result['frames'])} frames sampled. Review sheets: {output}")


if __name__=='__main__':
    main()
