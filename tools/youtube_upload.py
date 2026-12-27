#!/usr/bin/env python3
"""Upload the trailer to YouTube with a refresh token that may only upload videos."""
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

with open("store/youtube.json", encoding="utf-8") as stream:
    details = json.load(stream)
if not isinstance(details.get("madeForKids"), bool):
    sys.exit("Set madeForKids to true or false in store/youtube.json. YouTube requires the channel owner to decide.")
with open(sys.argv[1], "rb") as stream:
    video = stream.read()
body = {"snippet": {"title": details["title"], "description": details["description"], "tags": details["tags"], "categoryId": "20"},
        "status": {"privacyStatus": details["privacy"], "selfDeclaredMadeForKids": details["madeForKids"]}}
form = urllib.parse.urlencode({"client_id": os.environ["YOUTUBE_CLIENT_ID"], "client_secret": os.environ["YOUTUBE_CLIENT_SECRET"],
                               "refresh_token": os.environ["YOUTUBE_REFRESH_TOKEN"], "grant_type": "refresh_token"}).encode()
try:
    with urllib.request.urlopen("https://oauth2.googleapis.com/token", form, timeout=60) as response:
        token = json.load(response)["access_token"]
    start = urllib.request.Request("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
                                   json.dumps(body).encode(), {"Authorization": "Bearer " + token, "Content-Type": "application/json",
                                                               "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(len(video))})
    with urllib.request.urlopen(start, timeout=60) as response:
        target = response.headers["Location"]
    with urllib.request.urlopen(urllib.request.Request(target, video, {"Content-Type": "video/mp4"}, method="PUT"), timeout=900) as response:
        result = json.load(response)
except urllib.error.HTTPError as error:
    sys.exit(f"YouTube API {error.code}: {error.read().decode(errors='replace')}")
print(f"Uploaded https://youtu.be/{result['id']} as {result['status']['privacyStatus']}")
