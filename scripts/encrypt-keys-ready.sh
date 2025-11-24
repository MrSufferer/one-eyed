#!/bin/bash
# Ready-to-use encryption command template
# Replace <YOUR_KEY_HEX> with actual hex-encoded keys

export PACKAGE_ID=$(cat .package-id 2>/dev/null || echo "0xbd6a2ee7095e8f5738e33ddbcecbcc1d9c304036dc50af3809a20aa492d5514b")

echo "🔐 Seal Encryption Command"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "Package ID: $PACKAGE_ID"
echo ""
echo "Example command (replace with your actual keys):"
echo ""
echo "../seal/target/release/seal-cli encrypt \"
echo "  --secrets <llm_key_hex>,<proxy_key_hex> \"
echo "  --ids llm_key,proxy_key \"
echo "  -p $PACKAGE_ID \"
echo "  -t 2 \"
echo "  -k 0x73d05d62c18d9374e3ea529e8e0ed6161da1a141a94d3f76ae3fe4e99356db75,0xf5d14a81a982144ae441cd7d64b09027f116a468bd36e7eca494f750591623c8 \"
echo "  -n testnet"
echo ""
echo "To convert a key to hex:"
echo "  echo -n 'your-api-key' | xxd -p -c 1000"
echo ""
