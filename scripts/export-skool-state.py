#!/usr/bin/env python3
import argparse
import hashlib
import json
import os
import shutil
import sqlite3
import subprocess
import tempfile

from cryptography.hazmat.primitives import hashes, padding
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

CHROME_DIR = os.path.expanduser(
    "~/Library/Application Support/Google/Chrome"
)
DEFAULT_OUT = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    ".secrets",
    "skool-state.json",
)


def chrome_key():
    raw = subprocess.check_output(
        [
            "security",
            "find-generic-password",
            "-s",
            "Chrome Safe Storage",
            "-a",
            "Chrome",
            "-w",
        ],
        text=True,
    ).strip()
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA1(),
        length=16,
        salt=b"saltysalt",
        iterations=1003,
    )
    return kdf.derive(raw.encode())


def decrypt(encrypted, key, host):
    if encrypted[:3] in (b"v10", b"v11"):
        data = encrypted[3:]
    else:
        data = encrypted
    decryptor = Cipher(algorithms.AES(key), modes.CBC(b" " * 16)).decryptor()
    plain = decryptor.update(data) + decryptor.finalize()
    try:
        unpadder = padding.PKCS7(128).unpadder()
        plain = unpadder.update(plain) + unpadder.finalize()
    except ValueError:
        pass
    host_hash = hashlib.sha256(host.encode()).digest()
    if plain[:32] == host_hash:
        plain = plain[32:]
    return plain.decode("utf-8")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--profile", default="Default")
    parser.add_argument("--domain", default="skool.com")
    parser.add_argument("--out", default=DEFAULT_OUT)
    args = parser.parse_args()

    source = os.path.join(CHROME_DIR, args.profile, "Cookies")
    workdir = tempfile.mkdtemp(prefix="pw-mcp-cookies-")
    try:
        copy = os.path.join(workdir, "Cookies")
        shutil.copy2(source, copy)
        con = sqlite3.connect(copy)
        rows = con.execute(
            """
            SELECT host_key, name, path, expires_utc, is_secure,
                   is_httponly, encrypted_value, samesite
            FROM cookies
            WHERE host_key LIKE ?
            """,
            (f"%{args.domain}%",),
        ).fetchall()
    finally:
        shutil.rmtree(workdir, ignore_errors=True)

    key = chrome_key()
    cookies = []
    for host, name, path, expires, secure, httponly, encrypted, samesite in rows:
        value = decrypt(encrypted, key, host)
        if expires:
            expires = expires / 1_000_000 - 11_644_473_600
        cookies.append(
            {
                "name": name,
                "value": value,
                "domain": host,
                "path": path or "/",
                "expires": expires if expires else -1,
                "httpOnly": bool(httponly),
                "secure": bool(secure),
                "sameSite": {0: "None", 1: "Lax", 2: "Strict"}.get(
                    samesite, "Lax"
                ),
            }
        )

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    with open(args.out, "w") as handle:
        json.dump({"cookies": cookies, "origins": []}, handle, indent=1)
    os.chmod(args.out, 0o600)
    names = sorted(cookie["name"] for cookie in cookies)
    print(f"profile: {args.profile}")
    print(f"cookies: {len(cookies)}")
    print(f"names: {', '.join(names)}")
    print(f"auth_token: {'yes' if 'auth_token' in names else 'no'}")
    print(f"out: {args.out}")


if __name__ == "__main__":
    main()
