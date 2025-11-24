#!/bin/bash
# Bootstrap enclave with encrypted secrets

set -e

ENCLAVE_URL="${ENCLAVE_URL:-http://localhost:3001}"

if [ -z "$ENCLAVE_OBJECT_ID" ]; then
    echo "❌ ENCLAVE_OBJECT_ID not set."
    echo "   Please set it after registering enclave on-chain."
    exit 1
fi

if [ -z "$ENCLAVE_OBJ_VERSION" ]; then
    echo "❌ ENCLAVE_OBJ_VERSION not set."
    echo "   Please set it after registering enclave on-chain."
    exit 1
fi

if [ -z "$ENCRYPTED_OBJECTS" ]; then
    if [ -f .encrypted-objects ]; then
        ENCRYPTED_OBJECTS=$(cat .encrypted-objects)
    elif [ -f ../../.encrypted-objects ]; then
        ENCRYPTED_OBJECTS=$(cat ../../.encrypted-objects)
    else
        echo "❌ ENCRYPTED_OBJECTS not set. Please run encrypt-keys.sh first."
        exit 1
    fi
fi

echo "🚀 Bootstrapping enclave with secrets..."
echo "📍 Enclave URL: $ENCLAVE_URL"
echo "🆔 Enclave Object ID: $ENCLAVE_OBJECT_ID"
echo "📌 Version: $ENCLAVE_OBJ_VERSION"
echo ""

# Step 1: Init parameter load
echo "📤 Step 1: Initializing parameter load..."
INIT_RESPONSE=$(curl -s -X POST "$ENCLAVE_URL/seal/init_parameter_load" \
  -H 'Content-Type: application/json' \
  -d "{
    \"enclave_object_id\": \"$ENCLAVE_OBJECT_ID\",
    \"initial_shared_version\": $ENCLAVE_OBJ_VERSION,
    \"ids\": [\"llm_key\", \"proxy_key_1\"]
  }")

if [ $? -ne 0 ]; then
    echo "❌ Failed to call init_parameter_load. Is the enclave running?"
    exit 1
fi

FETCH_KEY_REQUEST=$(echo $INIT_RESPONSE | jq -r '.encoded_request')

if [ -z "$FETCH_KEY_REQUEST" ] || [ "$FETCH_KEY_REQUEST" = "null" ]; then
    echo "❌ Failed to get fetch key request from response:"
    echo "$INIT_RESPONSE"
    exit 1
fi

echo "✅ Init successful!"
echo ""

# Step 2: Fetch keys from Seal servers
echo "🔑 Step 2: Fetching keys from Seal servers..."

SEAL_CLI=""
if [ -f "../../seal/target/release/seal-cli" ]; then
    SEAL_CLI="../../seal/target/release/seal-cli"
elif [ -f "../seal/target/release/seal-cli" ]; then
    SEAL_CLI="../seal/target/release/seal-cli"
elif command -v seal-cli &> /dev/null; then
    SEAL_CLI="seal-cli"
else
    echo "❌ Seal CLI not found."
    exit 1
fi

KEY_SERVER_1="0x73d05d62c18d9374e3ea529e8e0ed6161da1a141a94d3f76ae3fe4e99356db75"
KEY_SERVER_2="0xf5d14a81a982144ae441cd7d64b09027f116a468bd36e7eca494f750591623c8"

SEAL_RESPONSES=$($SEAL_CLI fetch-keys \
  --request "$FETCH_KEY_REQUEST" \
  -k "$KEY_SERVER_1,$KEY_SERVER_2" \
  -t 2 \
  -n testnet)

if [ $? -ne 0 ]; then
    echo "❌ Failed to fetch keys from Seal servers."
    exit 1
fi

echo "✅ Keys fetched!"
echo ""

# Step 3: Complete parameter load
echo "✅ Step 3: Completing parameter load..."
COMPLETE_RESPONSE=$(curl -s -X POST "$ENCLAVE_URL/seal/complete_parameter_load" \
  -H 'Content-Type: application/json' \
  -d "{
    \"encrypted_objects\": \"$ENCRYPTED_OBJECTS\",
    \"seal_responses\": \"$SEAL_RESPONSES\"
  }")

if [ $? -ne 0 ]; then
    echo "❌ Failed to call complete_parameter_load."
    exit 1
fi

SUCCESS=$(echo $COMPLETE_RESPONSE | jq -r '.success')

if [ "$SUCCESS" = "true" ]; then
    echo "✅ Bootstrap complete! Enclave is ready to process requests."
    echo ""
    echo "🧪 Test the enclave:"
    echo "   curl -X POST http://localhost:3000/process_data \\"
    echo "     -H 'Content-Type: application/json' \\"
    echo "     -H 'sa-agent-auth: <auth-header>' \\"
    echo "     -d '{\"payload\": {...}, \"intent_scope\": \"LLMRequest\"}'"
else
    echo "❌ Bootstrap failed. Response:"
    echo "$COMPLETE_RESPONSE"
    exit 1
fi

