# Local battle video import (experimental evidence tool)

Process one original full recording locally; no upload, cloud service, game interaction or simulator changes. Do not commit recordings, generated sheets, private paths or unredacted manifests. Use output outside the repository.

## Windows setup

Install Python 3 (with Tk for the optional file picker) and FFmpeg on PATH. From PowerShell in the repository:

    python -m pip install Pillow
    python combat-engine/video/import_video.py

Select the complete MP4, MOV, MKV or WebM from your local ChatGPT recordings folder. Output is a new sibling folder named <video-stem>-evidence. Alternatively:

    python combat-engine/video/import_video.py "C:\path\battle.mp4" --fps 10 --output "C:\path\battle-evidence"

Existing output directories are refused, not overwritten. For a focused visual change detector supply normalized x,y,width,height using --roi, e.g. --roi 0,0,1,0.25 for the top quarter (example only; calibrate to the actual UI). --threshold controls mean normalized RGB difference (default .05); --fps defaults to 5 and accepts 1–30.

## Results

- all-*.jpg: contact sheets of every sampled frame with sample index/time.
- changes-*.jpg: visual-change candidates plus one adjacent sample on each side.
- manifest.json: source SHA-256, sampling rate/region/threshold and scores for every sample, with an empty observations array.

Review candidate sheets, then the complete sheets and original video for gaps or unreadable details. All sample times are relative to the normalized FFmpeg sampling grid, not original packet timestamps. The sampler may miss short events and the sheet thumbnails may obscure small icons; revisit original at full resolution or resample at higher FPS. Animations, menus and camera motion can trigger false positives. The detector does not recognize character identities, turns, abilities or deaths. No exact meter or tie inference from rounded UI bars.

For ChatGPT review, attach selected JPG sheets instead of cutting up the MP4. Share additional sheets as needed; keep original available. Redact personal data. The PC file picker and real SWGOH footage still need owner verification.

## Compare against a trace

Run existing trace CLI on a locked request matching the video:

    node combat-engine/trace.mjs request.json > predicted.json

Use a copy of the generated manifest. After reviewing the uninterrupted opening-to-last-reviewed sequence, set evidenceClass to reviewed-contiguous-turn-prefix and populate observations, e.g.:

    {"frameIndex": 5, "actor": "personal:REY", "bonus": null}

The mirror opponent is opponent:REY. Bonus is true, false, or null (unknown). Record distinct turn selections, not assists, counters, animation hits or repeat frames. Keep consecutive turns by the same actor as separate entries. Frame indices must increase. Never label an incomplete or uncertain sequence as a contiguous reviewed prefix; stop at the uncertainty. Ensure trace setup, sides and lineup match before comparison. The comparator checks actor order and known bonus flags, not ability outcomes or actual timing.

    python combat-engine/video/compare_trace.py reviewed.json predicted.json

The report identifies the first divergence or a matching observed prefix, retains both evidence hashes, and always marks reliable=false. A matching prefix is not engine validation for unsupported effects.

## Tests

    python -m unittest discover -s combat-engine/video -v

Local synthetic tests cover region validation and difference scores, an entire two-second MP4 with a known cut at one second, output protection, matching prefixes, divergence, short predictions and unreviewed evidence rejection. No real game footage or Windows file-picker test has been performed. This is a first evidence-preparation increment, not a fully automatic battle-event recognizer.
