"""Fetch only a requested public opponent; raw response stays outside the repository."""
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from scripts.refresh import post, catalog_from

def main():
    request = json.loads(Path(sys.argv[1]).read_text())
    target = str(request.get("allyCode", ""))
    if not re.fullmatch(r"[0-9]{9}", target):
        raise ValueError("Nine-digit ally code required")
    player = post("/player", {"payload": {"allyCode": target}, "enums": False})
    if str(player.get("allyCode")) != target:
        raise ValueError("Seed account mismatch")
    if request.get("memberName"):
        name = request["memberName"]
        if not isinstance(name, str) or len(name) > 100 or not player.get("guildId"):
            raise ValueError("Invalid guild member request")
        guild = post("/guild", {"payload": {"guildId": player["guildId"],
                    "includeRecentGuildActivityInfo": False}, "enums": False})
        members = guild.get("member", guild.get("guild", {}).get("member", []))
        matches = [m for m in members if m.get("playerName") == name and m.get("playerId")]
        if len(matches) != 1:
            raise ValueError("Guild member name missing or ambiguous")
        player = post("/player", {"payload": {"playerId": matches[0]["playerId"]}, "enums": False})
        if player.get("name") != name:
            raise ValueError("Resolved player name mismatch")
        target = str(player.get("allyCode", ""))
    if not re.fullmatch(r"[0-9]{9}", target) or str(player.get("allyCode")) != target or not player.get("rosterUnit"):
        raise ValueError("Invalid or wrong public roster")
    for key, field in (("expectedName","name"),("expectedGuild","guildName")):
        if request.get(key) and request[key] != player.get(field):
            raise ValueError("Opponent identity mismatch: " + key)
    stamp = datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
    metadata = post("/metadata", {})
    versions = {k: metadata[k] for k in ("latestGamedataVersion","latestLocalizationBundleVersion")}
    catalog = json.loads(Path("data/unit-catalog.json").read_text())
    if catalog.get("versions") != versions:
        game = post("/data", {"payload":{"version":versions["latestGamedataVersion"],"includePveUnits":False,"items":"137438953472"},"enums":False})
        localization = post("/localization", {"payload":{"id":versions["latestLocalizationBundleVersion"]+":ENG_US"},"unzip":True})
        catalog = {"versions":versions,"units":catalog_from(game,localization)}
    Path(sys.argv[2]).write_text(json.dumps({"player":player,"catalog":catalog,"sourceTimestamp":stamp,"allyCode":target}))
    print("Fetched requested public opponent",target,"at",stamp)

if __name__ == "__main__":
    main()
