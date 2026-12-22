#!/bin/bash
# Add a phone number to Larry's WhatsApp allowlist and restart
# Usage: ./larry-add-whatsapp-user.sh +1XXXXXXXXXX

set -e

SSH_CMD="ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> openclaw@<TAILSCALE_IP>"
CONFIG_PATH="/home/openclaw/larry/data/config/openclaw.json"

if [ -z "$1" ]; then
  echo "Usage: $0 <phone-number>"
  echo "Example: $0 +1XXXXXXXXXX"
  echo ""
  echo "Current allowlist:"
  $SSH_CMD "python3 -c \"import json; d=json.load(open('$CONFIG_PATH')); print('\n'.join(d['channels']['whatsapp']['allowFrom']))\""
  exit 1
fi

PHONE="$1"

# Validate format
if [[ ! "$PHONE" =~ ^\+[0-9]{10,15}$ ]]; then
  echo "Error: Phone number must be in international format (e.g. +1XXXXXXXXXX)"
  exit 1
fi

# Check if already exists, add if not, then restart
$SSH_CMD "python3 -c \"
import json, sys
with open('$CONFIG_PATH') as f:
    d = json.load(f)
allow = d['channels']['whatsapp']['allowFrom']
phone = '$PHONE'
if phone in allow:
    print(f'{phone} is already in the allowlist')
    sys.exit(0)
allow.append(phone)
with open('$CONFIG_PATH', 'w') as f:
    json.dump(d, f, indent=2)
print(f'Added {phone} to allowlist: {allow}')
\"" && \
$SSH_CMD "cd /home/openclaw/larry && docker compose restart" && \
echo "" && \
echo "Done. $PHONE can now message Larry on WhatsApp."
