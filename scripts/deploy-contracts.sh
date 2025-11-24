#!/bin/bash
# Deploy Move contracts to Sui testnet

set -e

echo "🚀 Deploying SecretAgent Move contracts to Sui testnet..."

cd packages/move-contracts

echo "📦 Building Move contracts..."
sui move build

if [ $? -ne 0 ]; then
    echo "❌ Build failed. Please check errors above."
    exit 1
fi

echo "✅ Build successful!"

echo "📤 Publishing to testnet..."
OUTPUT=$(sui client publish --gas-budget 100000000 --json)

if [ $? -ne 0 ]; then
    echo "❌ Publish failed. Please check errors above."
    exit 1
fi

echo "✅ Publish successful!"

# Extract package ID from output
PACKAGE_ID=$(echo $OUTPUT | jq -r '.objectChanges[] | select(.type == "published") | .packageId')

if [ -z "$PACKAGE_ID" ]; then
    echo "⚠️  Could not extract package ID from output. Please check manually:"
    echo "$OUTPUT"
    exit 1
fi

echo ""
echo "✅ Deployment complete!"
echo "📋 Package ID: $PACKAGE_ID"
echo ""
echo "📝 Next steps:"
echo "1. Update packages/frontend/.env.local:"
echo "   NEXT_PUBLIC_PACKAGE_ID=$PACKAGE_ID"
echo ""
echo "2. Update packages/nautilus-enclave/src/app/seal_config.yaml:"
echo "   package_id: \"$PACKAGE_ID\""
echo ""
echo "3. Export for use in other scripts:"
echo "   export PACKAGE_ID=$PACKAGE_ID"

# Save to file for other scripts
echo "$PACKAGE_ID" > ../../.package-id
echo "$PACKAGE_ID" > .package-id

