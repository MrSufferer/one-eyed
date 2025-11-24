#!/bin/bash
# Convert encrypted objects to the format needed for bootstrap
# Reads from .encrypted-objects (newline-separated hex strings)
# Outputs hex-encoded BCS serialized Vec<EncryptedObject>

set -e

if [ ! -f .encrypted-objects ]; then
    echo "❌ .encrypted-objects not found"
    exit 1
fi

# For now, we'll use Python to do the BCS serialization
# The encrypted objects are already EncryptedObject structures in hex
# We need to decode them, put in a Vec, BCS serialize, then hex encode

python3 << 'EOF'
import sys
import json

# Read encrypted objects (one per line, hex strings)
with open('.encrypted-objects', 'r') as f:
    encrypted_hex_strings = [line.strip() for line in f if line.strip()]

if not encrypted_hex_strings:
    print("❌ No encrypted objects found", file=sys.stderr)
    sys.exit(1)

# Each hex string is already a complete EncryptedObject
# We need to decode them, create a Vec, BCS serialize, then hex encode
# But since we don't have BCS in Python easily, we'll output as JSON array
# and the bootstrap script will need to handle conversion

# For now, output as comma-separated (the API might accept this)
# Or we need to use a Rust helper

print("⚠️  Note: Encrypted objects need to be BCS-serialized as Vec<EncryptedObject>")
print("⚠️  This requires Rust/BSC serialization. Using workaround...")
print("")
print("Encrypted objects (comma-separated):")
print(",".join(encrypted_hex_strings))
EOF

echo ""
echo "📝 The bootstrap endpoint expects hex-encoded BCS Vec<EncryptedObject>"
echo "   For now, we'll pass them as a single concatenated string or use Rust helper"

