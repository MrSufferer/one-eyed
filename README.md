# Trustless AI Oracle - Seal + Nautilus Demo

**A proof-of-concept demonstrating trustless AI decision-making using Seal distributed key management and Nautilus TEE enclaves.**

## What We're Building

A simplified demo that shows how to:
1. Encrypt API keys with Seal (distributed key management)
2. Unseal keys inside a TEE enclave (AWS Nitro)
3. Use keys to fetch data and make AI-powered decisions
4. Return verifiable, signed results

**Demo Flow:**
- User provides News API key and OpenAI key
- Keys are encrypted with Seal and bootstrapped to enclave
- Enclave fetches news from News API
- Enclave uses OpenAI to analyze news and make decisions
- Returns signed, verifiable AI decision

## Project Status

### ✅ Completed

- **Move Smart Contracts**: Deployed to Sui testnet
  - Package ID: `0xfdef60b51249a5de61cf11b331b3a15e8e3d491b978f94ab34959648f26846c9`
  - EnclaveConfig: `0x5f5eaecadc0751a24516c986bf04fe58b46467430b5ffb89a3499ef0041f3184`
  - Cap: `0xa0bb516435ee366c0ff913c804a7767fd58e7105b7fc34668f0e212423658d6c`

- **Nautilus Enclave**: Built and deployed to AWS EC2
  - Enclave app: `nautilus/src/nautilus-server/src/apps/secret-agent/`
  - Enclave image: `nautilus/out/nitro.eif` (106MB)
  - PCR values updated on-chain
  - Enclave running on EC2 instance

- **Enclave Features**:
  - LLM request handler
  - Proxy request handler
  - Seal bootstrap endpoints
  - Signed response generation

### 🔄 In Progress / Remaining

- **Frontend Demo**: Simple form to input API keys and get AI decisions
- **Seal Bootstrap**: Encrypt and bootstrap API keys to enclave
- **AI Oracle Handler**: Add AIOracleRequest handler to enclave
- **End-to-End Testing**: Complete flow from frontend → enclave → AI decision

## Architecture

```
User (Frontend)
  │
  ├─> Input: News API Key, OpenAI Key, News URL
  │
  └─> Encrypt with Seal → Bootstrap to Enclave
      │
      ▼
Nautilus Enclave (AWS Nitro TEE)
  │
  ├─> Unseal API keys (inside TEE)
  │
  ├─> Fetch news from News API
  │
  ├─> Analyze with OpenAI
  │
  └─> Return signed AI decision
```

**Key Technologies:**
- **Seal**: Distributed key management (threshold encryption)
- **Nautilus**: AWS Nitro Enclave TEE framework
- **Sui Blockchain**: Enclave registration and verification
- **Next.js**: Frontend demo

## Documentation

- **`EXECUTION_PLAN.md`**: Complete implementation plan and current status
- **`ARCHITECTURE_DIAGRAM.md`**: System architecture and data flows

## Quick Start

### Prerequisites

- Sui CLI installed
- AWS account with EC2/Nitro Enclaves access
- Rust toolchain
- Node.js v22, pnpm v10.2
- Seal CLI installed

### Deploy Enclave

```bash
cd nautilus/
export KEY_PAIR=<your-key-pair>
export AWS_ACCESS_KEY_ID=<your-key>
export AWS_SECRET_ACCESS_KEY=<your-secret>
sh configure_enclave.sh secret-agent

# SSH to EC2 instance
ssh -i ~/.ssh/<key>.pem ec2-user@<EC2_IP>
cd secret-agent/nautilus/
make build ENCLAVE_APP=secretagent
make run
sh expose_enclave.sh
```

### Register Enclave

```bash
cd nautilus/
sh register_enclave.sh \
  $ENCLAVE_PACKAGE_ID \
  $APP_PACKAGE_ID \
  $ENCLAVE_CONFIG_OBJECT_ID \
  http://<EC2_IP>:3000 \
  app \
  SECRETAGENT
```

### Bootstrap Secrets

```bash
# Encrypt keys with Seal
./scripts/encrypt-keys-seal.sh

# Bootstrap to enclave
export ENCLAVE_OBJECT_ID=<id>
export ENCLAVE_OBJ_VERSION=<version>
./scripts/bootstrap-enclave.sh
```

## Project Structure

```
├── nautilus/                    # Nautilus enclave framework
│   ├── src/nautilus-server/    # Enclave server code
│   │   └── src/apps/
│   │       └── secret-agent/   # Our enclave app
│   ├── move/                   # Move smart contracts
│   │   └── enclave/            # Enclave registration module
│   └── out/                    # Built enclave image
├── packages/
│   ├── move-contracts/         # Move contracts
│   ├── frontend/               # Next.js frontend (demo in progress)
│   └── secretagent-lib/        # Client SDK
└── scripts/                    # Deployment scripts
```

## Next Steps

1. Complete frontend demo (`app/demo/page.tsx`)
2. Add AIOracleRequest handler to enclave
3. Bootstrap API keys to enclave
4. Test end-to-end flow

See `EXECUTION_PLAN.md` for detailed next steps.

---

**Status**: Enclave deployed and running. Frontend demo pending.
