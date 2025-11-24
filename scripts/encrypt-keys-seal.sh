#!/bin/bash
# Encrypt API keys with Seal CLI
# Usage: ./scripts/encrypt-keys-seal.sh

set -e

PACKAGE_ID=$(cat .package-id 2>/dev/null || echo "0xbd6a2ee7095e8f5738e33ddbcecbcc1d9c304036dc50af3809a20aa492d5514b")
SEAL_CLI="$HOME/repos/seal/target/release/seal-cli"

if [ ! -f "$SEAL_CLI" ]; then
    echo "❌ Seal CLI not found at $SEAL_CLI"
    echo "   Please build it first: cd ~/repos/seal && cargo build --release --bin seal-cli"
    exit 1
fi

echo "🔐 Encrypting API keys with Seal..."
echo "📦 Package ID: $PACKAGE_ID"
echo ""

KEY_SERVER_1="0x73d05d62c18d9374e3ea529e8e0ed6161da1a141a94d3f76ae3fe4e99356db75"
KEY_SERVER_2="0xf5d14a81a982144ae441cd7d64b09027f116a468bd36e7eca494f750591623c8"

KEYS_HEX=()
IDS=()

echo "Enter API keys to encrypt (press Enter with empty key ID to finish):"
echo ""

while true; do
    read -p "Key ID (e.g., llm_key, proxy_key_1): " KEY_ID
    if [ -z "$KEY_ID" ]; then
        break
    fi
    
    read -sp "API Key Value: " KEY_VALUE
    echo ""
    
    if [ -z "$KEY_VALUE" ]; then
        echo "⚠️  Skipping empty key..."
        continue
    fi
    
    KEY_HEX=$(echo -n "$KEY_VALUE" | xxd -p -c 1000 | tr -d '\n')
    KEYS_HEX+=("$KEY_HEX")
    IDS+=("$KEY_ID")
    
    echo "✅ Added $KEY_ID (hex: ${KEY_HEX:0:20}...)"
    echo ""
done

if [ ${#KEYS_HEX[@]} -eq 0 ]; then
    echo "❌ No keys provided. Exiting."
    exit 1
fi

echo "🔐 Encrypting ${#KEYS_HEX[@]} key(s)..."
echo "   Key IDs: $(IFS=','; echo "${IDS[*]}")"
echo ""

ENCRYPTED_OBJECTS_ARRAY=()

for i in "${!KEYS_HEX[@]}"; do
    KEY_HEX="${KEYS_HEX[$i]}"
    KEY_ID_RAW="${IDS[$i]}"
    KEY_ID_HEX=$(echo -n "$KEY_ID_RAW" | xxd -p -c 1000 | tr -d '\n')
    
    echo "🔐 Encrypting $KEY_ID_RAW (ID hex: $KEY_ID_HEX)..."
    
    OUTPUT=$(~/repos/seal/target/release/seal-cli encrypt \
      --secret "$KEY_HEX" \
      --id "$KEY_ID_HEX" \
      -p "$PACKAGE_ID" \
      -t 2 \
      -k "$KEY_SERVER_1,$KEY_SERVER_2" \
      -n testnet 2>&1)
    
    if [ $? -ne 0 ]; then
        echo "❌ Encryption failed for $KEY_ID:"
        echo "$OUTPUT"
        exit 1
    fi
    
    ENCRYPTED_OBJ=$(echo "$OUTPUT" | grep -A 1 "Encoded encrypted object:" | tail -1 | tr -d '\n' | tr -d ' ')
    
    if [ -z "$ENCRYPTED_OBJ" ]; then
        ENCRYPTED_OBJ=$(echo "$OUTPUT" | tail -1 | tr -d '\n' | tr -d ' ')
    fi
    
    if [ -z "$ENCRYPTED_OBJ" ]; then
        echo "❌ Could not extract encrypted object from output:"
        echo "$OUTPUT"
        exit 1
    fi
    
    ENCRYPTED_OBJECTS_ARRAY+=("$ENCRYPTED_OBJ")
    echo "✅ Encrypted $KEY_ID_RAW"
    echo ""
done

echo "✅ All encryptions successful!"
echo ""

ENCRYPTED_OBJECTS=$(printf '%s\n' "${ENCRYPTED_OBJECTS_ARRAY[@]}")

echo "📋 Encrypted objects (one per line):"
echo "$ENCRYPTED_OBJECTS"
echo ""

echo "💾 These will be used as an array in the bootstrap step."
echo "   The enclave expects encrypted_objects as a JSON array of hex strings."
echo ""

cd /Users/kyler/repos/secret-agent

# Save as JSON array for easy use
JSON_ARRAY=$(printf '%s\n' "${ENCRYPTED_OBJECTS_ARRAY[@]}" | jq -R . | jq -s .)
echo "$JSON_ARRAY" > .encrypted-objects.json

# Also save as newline-separated for shell scripts
printf '%s\n' "${ENCRYPTED_OBJECTS_ARRAY[@]}" > .encrypted-objects

echo "✅ Saved encrypted objects:"
echo "   - .encrypted-objects (newline-separated)"
echo "   - .encrypted-objects.json (JSON array)"
echo ""
echo "📝 For bootstrap, use the JSON array format in the complete_parameter_load request."

