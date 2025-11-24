#!/bin/bash
# Encrypt API keys with Seal CLI

set -e

if [ -z "$PACKAGE_ID" ]; then
    if [ -f .package-id ]; then
        PACKAGE_ID=$(cat .package-id)
    elif [ -f ../../.package-id ]; then
        PACKAGE_ID=$(cat ../../.package-id)
    else
        echo "❌ PACKAGE_ID not set. Please run deploy-contracts.sh first or set PACKAGE_ID environment variable."
        exit 1
    fi
fi

echo "🔐 Encrypting API keys with Seal..."
echo "📦 Package ID: $PACKAGE_ID"

# Check if Seal CLI exists
SEAL_CLI=""
if [ -f "../../seal/target/release/seal-cli" ]; then
    SEAL_CLI="../../seal/target/release/seal-cli"
elif [ -f "../seal/target/release/seal-cli" ]; then
    SEAL_CLI="../seal/target/release/seal-cli"
elif command -v seal-cli &> /dev/null; then
    SEAL_CLI="seal-cli"
else
    echo "❌ Seal CLI not found. Please build it first:"
    echo "   cd seal && cargo build --release --bin seal-cli"
    exit 1
fi

echo ""
echo "Enter API keys to encrypt (press Enter after each, empty to finish):"
echo ""

KEYS=()
IDS=()
KEY_COUNT=0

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
    
    # Convert to hex
    KEY_HEX=$(echo -n "$KEY_VALUE" | xxd -p -c 1000)
    
    KEYS+=("$KEY_HEX")
    IDS+=("$KEY_ID")
    KEY_COUNT=$((KEY_COUNT + 1))
    
    echo "✅ Added $KEY_ID"
    echo ""
done

if [ $KEY_COUNT -eq 0 ]; then
    echo "❌ No keys provided. Exiting."
    exit 1
fi

# Join arrays with commas
SECRETS=$(IFS=','; echo "${KEYS[*]}")
KEY_IDS=$(IFS=','; echo "${IDS[*]}")

echo "🔐 Encrypting $KEY_COUNT key(s)..."
echo ""

# Key servers (testnet)
KEY_SERVER_1="0x73d05d62c18d9374e3ea529e8e0ed6161da1a141a94d3f76ae3fe4e99356db75"
KEY_SERVER_2="0xf5d14a81a982144ae441cd7d64b09027f116a468bd36e7eca494f750591623c8"

OUTPUT=$($SEAL_CLI encrypt \
  --secrets "$SECRETS" \
  --ids "$KEY_IDS" \
  -p "$PACKAGE_ID" \
  -t 2 \
  -k "$KEY_SERVER_1,$KEY_SERVER_2" \
  -n testnet)

if [ $? -ne 0 ]; then
    echo "❌ Encryption failed. Please check errors above."
    exit 1
fi

echo "✅ Encryption successful!"
echo ""
echo "📋 Encrypted objects:"
echo "$OUTPUT"
echo ""
echo "💾 Save this output for bootstrap step:"
echo "   export ENCRYPTED_OBJECTS=\"$OUTPUT\""

# Save to file
echo "$OUTPUT" > .encrypted-objects
echo "$OUTPUT" > ../../.encrypted-objects

