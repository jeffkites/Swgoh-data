"""Compare a manually reviewed contiguous prefix of turns, not animation events."""
import argparse
import json
from pathlib import Path


def compare(review, trace):
    if review.get('schemaVersion') != 1 or trace.get('schemaVersion') != 1 or review.get('evidenceClass') != 'reviewed-contiguous-turn-prefix':
        raise ValueError('Expected version 1 reviewed contiguous turn prefix and trace')
    observations=review['observations']; events=[e for e in trace['events'] if e['type']=='turn']
    if not observations:
        raise ValueError('No reviewed turns')
    last=-1
    for row in observations:
        t=row['frameIndex']
        if type(t) is not int or t<=last or t<0 or t>=len(review['frames']) or not isinstance(row['actor'],str) or not row['actor'].startswith(('personal:','opponent:')) or not row['actor'].split(':',1)[1]:
            raise ValueError('Expected increasing sampled frame indices and side-qualified actor IDs')
        if row.get('bonus') is not None and type(row['bonus']) is not bool:
            raise ValueError('bonus must be true, false or null')
        last=t
    matched=0; divergence=None
    for i,row in enumerate(observations):
        if i>=len(events):
            break
        event=events[i]
        if row['actor']!=event['actor'] or (row.get('bonus') is not None and row['bonus']!=event['bonus']):
            divergence={'turnIndex':i,'observed':row,'predicted':event}; break
        matched+=1
    return {'schemaVersion':1,'videoSha256':review['videoSha256'],'requestHash':trace['requestHash'],'matchedPrefix':matched,'observedTurns':len(observations),'predictedTurns':len(events),'firstDivergence':divergence,'status':'diverged' if divergence else 'observed-prefix-matched' if matched==len(observations) else 'prediction-too-short','reliable':False}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('review',type=Path); p.add_argument('trace',type=Path); args=p.parse_args()
    print(json.dumps(compare(json.loads(args.review.read_text(encoding='utf-8')),json.loads(args.trace.read_text(encoding='utf-8'))),indent=2))
