#!/usr/bin/env python3
"""Send a signed bundle to a Google Play test track. Adapted from the IlmShelf uploader."""
import argparse
import base64
import json
import os
import subprocess
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request

API = "https://androidpublisher.googleapis.com"
TOKEN_URL = "https://oauth2.googleapis.com/token"


def encoded(value):
    return base64.urlsafe_b64encode(value).rstrip(b"=").decode()


def request(url, token, method="GET", body=None, kind="application/json"):
    headers = {"Authorization": "Bearer " + token, "Content-Type": kind}
    try:
        with urllib.request.urlopen(urllib.request.Request(url, body, headers, method=method), timeout=300) as response:
            return json.loads(response.read() or b"{}")
    except urllib.error.HTTPError as error:
        raise RuntimeError(f"Google Play API {error.code}: {error.read().decode(errors='replace')}") from error


def access_token(account):
    now = int(time.time())
    claims = {"iss": account["client_email"], "scope": "https://www.googleapis.com/auth/androidpublisher",
              "aud": TOKEN_URL, "iat": now, "exp": now + 300}
    unsigned = ".".join(encoded(json.dumps(part).encode()) for part in ({"alg": "RS256", "typ": "JWT"}, claims))
    with tempfile.NamedTemporaryFile("w", suffix=".pem") as key:
        key.write(account["private_key"])
        key.flush()
        signature = subprocess.check_output(["openssl", "dgst", "-sha256", "-sign", key.name], input=unsigned.encode())
    form = urllib.parse.urlencode({"grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",
                                   "assertion": unsigned + "." + encoded(signature)}).encode()
    with urllib.request.urlopen(TOKEN_URL, form, timeout=60) as response:
        return json.loads(response.read())["access_token"]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--package", required=True)
    parser.add_argument("--bundle", required=True)
    parser.add_argument("--track", required=True, choices=("internal", "alpha", "beta"))
    parser.add_argument("--notes", required=True)
    args = parser.parse_args()
    token = access_token(json.loads(os.environ["PLAY_SERVICE_ACCOUNT_JSON"]))
    path = f"/androidpublisher/v3/applications/{args.package}/edits"
    # Google accepts only draft releases until an app has passed its first review.
    for status in ("completed", "draft"):
        edit = request(API + path, token, "POST", b"{}")["id"]
        with open(args.bundle, "rb") as stream:
            code = request(f"{API}/upload{path}/{edit}/bundles?uploadType=media", token, "POST", stream.read(), "application/octet-stream")["versionCode"]
        release = {"versionCodes": [str(code)], "status": status, "releaseNotes": [{"language": "en-US", "text": args.notes[:500]}]}
        try:
            request(f"{API}{path}/{edit}/tracks/{args.track}", token, "PUT", json.dumps({"track": args.track, "releases": [release]}).encode())
            request(f"{API}{path}/{edit}:commit", token, "POST", b"{}")
            print(f"Version code {code} is on {args.track} ({status})")
            return
        except RuntimeError as error:
            if status == "draft" or "draft app" not in str(error):
                raise


if __name__ == "__main__":
    main()
