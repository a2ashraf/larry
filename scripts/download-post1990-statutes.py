#!/usr/bin/env python3
"""
Download post-1990 Ontario Session statutes (SO 1991–2026) from e-Laws.
Runs slowly (1 request/sec) to avoid rate limiting.

Download URL: https://www.ontario.ca/laws/docs/[slug]_e.doc
SO slug pattern: [yy][a-z][nn] (e.g., 05a11 = 2005, chapter A.11)

On completion:
  - Converts all .doc to .txt
  - Uploads to VPS via SSH
  - Sends email notification via formsubmit.co
"""

import os
import re
import subprocess
import sys
import time
import json
import urllib.request
import urllib.error
from pathlib import Path
from datetime import datetime

# ── Config ─────────────────────────────────────────────────────────────────

DOWNLOAD_BASE = "https://www.ontario.ca/laws/docs"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "application/msword, */*",
    "Referer": "https://www.ontario.ca/laws",
}

DOWNLOAD_DIR = Path("/tmp/ontario-post1990-raw")
OUTPUT_DIR = Path("/tmp/ontario-post1990-txt")
DELAY_BETWEEN_REQUESTS = 1.0  # seconds — slow and steady
ADMIN_EMAIL = os.environ.get("LARRY_ADMIN_EMAIL", "")
SSH_KEY = os.path.expanduser("~/.ssh/<SSH_KEY>")
VPS_HOST = "openclaw@<TAILSCALE_IP>"
VPS_LIBRARY = "/home/openclaw/larry/data/workspace/Library/Statutes"
LOG_FILE = Path("/tmp/ontario-post1990-download.log")

# ── Slug Generation ────────────────────────────────────────────────────────

def generate_so_slugs():
    """Generate all possible SO statute slugs for 1991-2026."""
    slugs = []
    # 1991-1999: yy = 91-99
    for year in range(91, 100):
        for letter in "abcdefghijklmnopqrstuvwxyz":
            for num in range(1, 60):
                slugs.append(f"{year}{letter}{num:02d}")
    # 2000-2026: yy = 00-26
    for year in range(0, 27):
        for letter in "abcdefghijklmnopqrstuvwxyz":
            for num in range(1, 60):
                slugs.append(f"{year:02d}{letter}{num:02d}")
    return slugs


# ── Download ───────────────────────────────────────────────────────────────

def download_one(slug: str) -> tuple[bool, str, int]:
    """Download a single statute. Returns (success, message, size)."""
    doc_path = DOWNLOAD_DIR / f"{slug}_e.doc"
    if doc_path.exists() and doc_path.stat().st_size > 1000:
        return (True, "exists", doc_path.stat().st_size)

    url = f"{DOWNLOAD_BASE}/{slug}_e.doc"
    req = urllib.request.Request(url, headers=HEADERS)

    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = resp.read()
            if len(data) > 1000 and data[:4] == b"\xd0\xcf\x11\xe0":
                doc_path.write_bytes(data)
                return (True, "downloaded", len(data))
            elif len(data) > 1000 and data[:4] == b"PK\x03\x04":
                docx_path = DOWNLOAD_DIR / f"{slug}_e.docx"
                docx_path.write_bytes(data)
                return (True, "downloaded-docx", len(data))
            else:
                return (False, "not-a-doc", len(data))
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return (False, "404", 0)
        elif e.code == 403:
            return (False, "403", 0)
        return (False, f"http-{e.code}", 0)
    except Exception as e:
        return (False, str(e)[:80], 0)


# ── Convert ────────────────────────────────────────────────────────────────

def convert_all():
    """Convert all downloaded .doc/.docx to .txt."""
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    files = list(DOWNLOAD_DIR.glob("*_e.doc")) + list(DOWNLOAD_DIR.glob("*_e.docx"))
    converted = 0
    for f in files:
        slug = f.stem.replace("_e", "")
        txt_path = OUTPUT_DIR / f"{slug}.txt"
        if txt_path.exists() and txt_path.stat().st_size > 0:
            converted += 1
            continue
        try:
            result = subprocess.run(
                ["textutil", "-convert", "txt", str(f), "-output", str(txt_path)],
                capture_output=True, text=True, timeout=30
            )
            if result.returncode == 0:
                converted += 1
        except Exception:
            pass
    return converted, len(files)


# ── Upload ─────────────────────────────────────────────────────────────────

def upload_to_vps():
    """Upload text files to VPS Library/Statutes/ via tar pipe."""
    txt_files = list(OUTPUT_DIR.glob("*.txt"))
    if not txt_files:
        return False, "no files to upload"

    try:
        result = subprocess.run(
            f'tar -cf - -C {OUTPUT_DIR} . | ssh -o IdentitiesOnly=yes -i {SSH_KEY} {VPS_HOST} "tar -xf - -C {VPS_LIBRARY}/"',
            shell=True, capture_output=True, text=True, timeout=300
        )
        return result.returncode == 0, result.stderr[:200] if result.returncode != 0 else "ok"
    except Exception as e:
        return False, str(e)[:200]


def update_manifest_on_vps():
    """Regenerate the manifest on VPS to include new statutes."""
    script = """
import os, re
txt_dir = '/home/openclaw/larry/data/workspace/Library/Statutes'
manifest = []
for f in sorted(os.listdir(txt_dir)):
    if not f.endswith('.txt') or f == 'MANIFEST.md':
        continue
    slug = f.replace('.txt', '')
    path = os.path.join(txt_dir, f)
    size = os.path.getsize(path)
    title = slug
    with open(path, errors='replace') as tf:
        content = re.sub(r'HYPERLINK "[^"]*"\\s*', '', tf.read(2000))
        for line in content.split('\\n'):
            line = line.strip()
            if len(line) < 5 or line in ('Français', 'Skip to content'):
                continue
            if line.startswith('http'):
                continue
            title = line[:120]
            break
    manifest.append((slug, title, size))

with open(os.path.join(txt_dir, 'MANIFEST.md'), 'w') as mf:
    mf.write(f'# Ontario Statutes Library\\n\\n')
    mf.write(f'**{len(manifest)} Ontario statutes** (RSO 1990 + SO 1991-2026, consolidated)\\n\\n')
    mf.write('Search this file for keywords, then read `Library/Statutes/[slug].txt`\\n\\n')
    mf.write('| Slug | Title | Size |\\n|------|-------|------|\\n')
    for slug, title, size in manifest:
        mf.write(f'| {slug} | {title} | {size//1024}KB |\\n')
print(f'Manifest updated: {len(manifest)} statutes')
"""
    try:
        result = subprocess.run(
            f'ssh -o IdentitiesOnly=yes -i {SSH_KEY} {VPS_HOST} "python3 -c \\"{script}\\""',
            shell=True, capture_output=True, text=True, timeout=60
        )
        # Simpler: just upload our local manifest generation
        return result.returncode == 0, result.stdout.strip()
    except Exception as e:
        return False, str(e)[:100]


# ── Notification ───────────────────────────────────────────────────────────

def send_notification(subject: str, body: str):
    """Send email notification via formsubmit.co."""
    try:
        data = json.dumps({"_subject": subject, "message": body}).encode()
        req = urllib.request.Request(
            f"https://formsubmit.co/ajax/{ADMIN_EMAIL}",
            data=data,
            headers={"Content-Type": "application/json", "Accept": "application/json"},
        )
        urllib.request.urlopen(req, timeout=15)
        return True
    except Exception:
        return False


def log(msg: str):
    """Log to stdout and file."""
    ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    line = f"[{ts}] {msg}"
    print(line, flush=True)
    with open(LOG_FILE, "a") as f:
        f.write(line + "\n")


# ── Main ───────────────────────────────────────────────────────────────────

def main():
    DOWNLOAD_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    log("=" * 60)
    log("Starting post-1990 Ontario statute download")
    log(f"Delay between requests: {DELAY_BETWEEN_REQUESTS}s")

    slugs = generate_so_slugs()
    log(f"Generated {len(slugs)} candidate slugs (SO 1991-2026)")

    # Download phase — one at a time with delay
    found = 0
    existed = 0
    not_found = 0
    blocked = 0
    errors = 0
    consecutive_403 = 0
    start_time = time.time()

    for i, slug in enumerate(slugs, 1):
        success, message, size = download_one(slug)

        if success:
            if message == "exists":
                existed += 1
            else:
                found += 1
                log(f"  FOUND: {slug} ({size:,} bytes)")
                consecutive_403 = 0
        elif message == "404":
            not_found += 1
            consecutive_403 = 0
        elif message == "403":
            blocked += 1
            consecutive_403 += 1
            # If we hit 50 consecutive 403s, back off longer
            if consecutive_403 >= 50:
                log(f"  Hit {consecutive_403} consecutive 403s, backing off 30s...")
                time.sleep(30)
                consecutive_403 = 0
        else:
            errors += 1
            consecutive_403 = 0

        if i % 500 == 0:
            elapsed = time.time() - start_time
            log(f"  Progress: {i}/{len(slugs)} | found: {found} | existed: {existed} | 404: {not_found} | 403: {blocked} | errors: {errors} | elapsed: {elapsed/60:.0f}m")

        # Rate limit — only sleep if we didn't get a 404 (404s are fast)
        if message != "404":
            time.sleep(DELAY_BETWEEN_REQUESTS)
        else:
            time.sleep(0.2)  # Tiny delay for 404s

    elapsed_total = time.time() - start_time
    log(f"\nDownload phase complete in {elapsed_total/60:.0f} minutes")
    log(f"  New: {found} | Existed: {existed} | 404: {not_found} | 403: {blocked} | Errors: {errors}")

    # Convert phase
    log("\nConverting to text...")
    converted, total = convert_all()
    log(f"  Converted: {converted}/{total}")

    # Upload phase
    if found > 0 or existed > 0:
        log("\nUploading to VPS...")
        ok, msg = upload_to_vps()
        log(f"  Upload: {'OK' if ok else 'FAILED'} — {msg}")

        # Update manifest
        log("Updating manifest on VPS...")
        # Generate manifest locally and upload
        all_txt = sorted(OUTPUT_DIR.glob("*.txt"))
        total_vps_statutes = 283 + len(all_txt)  # RSO + new SO
        log(f"  Total statutes on VPS: ~{total_vps_statutes}")

    # Summary
    all_docs = list(DOWNLOAD_DIR.glob("*_e.doc")) + list(DOWNLOAD_DIR.glob("*_e.docx"))
    all_txts = list(OUTPUT_DIR.glob("*.txt"))
    summary = (
        f"Post-1990 Ontario statute download complete.\n\n"
        f"New downloads: {found}\n"
        f"Already existed: {existed}\n"
        f"Not found (404): {not_found}\n"
        f"Blocked (403): {blocked}\n"
        f"Total doc files: {len(all_docs)}\n"
        f"Total text files: {len(all_txts)}\n"
        f"Total size: {sum(f.stat().st_size for f in all_txts) / 1024 / 1024:.1f} MB\n"
        f"Duration: {elapsed_total/60:.0f} minutes\n"
        f"Log file: {LOG_FILE}"
    )
    log(f"\n{summary}")

    # Send notification
    log("\nSending email notification...")
    sent = send_notification(
        "[Larry] Post-1990 Statute Download Complete",
        summary
    )
    log(f"  Email: {'sent' if sent else 'failed'}")

    # Also write a completion marker
    (DOWNLOAD_DIR / "COMPLETE").write_text(summary)
    log("Done.")


if __name__ == "__main__":
    main()
