# Deployment Scripts

## Overview

These scripts automate the deployment process for SecretAgent to Sui testnet/mainnet.

## Prerequisites

1. **Sui CLI installed and configured**
   ```bash
   cargo install --locked --git https://github.com/MystenLabs/sui.git --branch devnet sui
   sui client switch --env testnet
   ```

2. **Seal CLI built**
   ```bash
   git clone https://github.com/MystenLabs/seal.git
   cd seal
   cargo build --release --bin seal-cli
   ```

3. **Enclave running** (for bootstrap)
   - Locally: `cd packages/nautilus-enclave && cargo run`
   - Or on EC2 instance

## Scripts

### 1. deploy-contracts.sh
Deploys Move contracts to Sui testnet.

**Usage:**
```bash
cd scripts
./deploy-contracts.sh
```

**Output:**
- Saves package ID to `.package-id`
- Prints package ID for manual configuration

**Next Steps:**
- Update frontend `.env.local` with package ID
- Update enclave `seal_config.yaml` with package ID

### 2. encrypt-keys.sh
Encrypts API keys using Seal CLI.

**Usage:**
```bash
cd scripts
export PACKAGE_ID=<package-id>  # Or it will read from .package-id
./encrypt-keys.sh
```

**Interactive:**
- Prompts for key IDs and values
- Converts to hex automatically
- Encrypts all keys at once

**Output:**
- Saves encrypted objects to `.encrypted-objects`
- Prints encrypted objects for manual use

### 3. bootstrap-enclave.sh
Bootstraps enclave with encrypted secrets.

**Prerequisites:**
- Enclave must be running
- Enclave must be registered on-chain
- Need enclave object ID and version

**Usage:**
```bash
cd scripts
export ENCLAVE_OBJECT_ID=<enclave-object-id>
export ENCLAVE_OBJ_VERSION=<version>
export ENCLAVE_URL=http://localhost:3001  # Optional, defaults to localhost
./bootstrap-enclave.sh
```

**What it does:**
1. Calls `init_parameter_load` on enclave
2. Fetches keys from Seal servers
3. Calls `complete_parameter_load` on enclave
4. Verifies success

## Complete Deployment Flow

```bash
# 1. Deploy contracts
./scripts/deploy-contracts.sh
export PACKAGE_ID=$(cat .package-id)

# 2. Update configs with package ID
# (manual step - edit files)

# 3. Encrypt keys
./scripts/encrypt-keys.sh
export ENCRYPTED_OBJECTS=$(cat .encrypted-objects)

# 4. Register enclave on-chain
# (manual step - use Nautilus SDK)

# 5. Bootstrap enclave
export ENCLAVE_OBJECT_ID=<from-registration>
export ENCLAVE_OBJ_VERSION=<from-registration>
./scripts/bootstrap-enclave.sh
```

## Troubleshooting

### deploy-contracts.sh fails
- Check Sui CLI is installed: `sui --version`
- Check you're on testnet: `sui client active-env`
- Check you have gas: `sui client gas`
- Check Move.toml dependencies are correct

### encrypt-keys.sh fails
- Check Seal CLI is built: `ls seal/target/release/seal-cli`
- Check PACKAGE_ID is set correctly
- Check key servers are accessible
- Verify package ID exists on-chain

### bootstrap-enclave.sh fails
- Check enclave is running: `curl http://localhost:3001/ping`
- Check enclave object ID is correct
- Check version matches on-chain object
- Verify encrypted objects are valid
- Check Seal responses are valid

## Environment Variables

These scripts use the following environment variables:

- `PACKAGE_ID` - Published Move package ID
- `ENCLAVE_OBJECT_ID` - Registered enclave object ID
- `ENCLAVE_OBJ_VERSION` - Enclave object initial shared version
- `ENCLAVE_URL` - Enclave host-only URL (default: http://localhost:3001)
- `ENCRYPTED_OBJECTS` - Output from Seal encryption

Scripts will try to read from `.package-id` and `.encrypted-objects` files if variables aren't set.

