# Trustless AI Oracle Demo - Seal+Nautilus Implementation Plan

## Overview

This plan provides a step-by-step guide for building a **simplified trustless AI oracle demo** using Sui's Seal solution with Nautilus TEE servers. 

**What We're Building**: A minimal demo showing how Seal + Nautilus enables trustless AI decision-making:
- User provides API keys (News API, OpenAI)
- Keys are encrypted with Seal (distributed key management)
- Keys are unsealed inside a TEE enclave
- Enclave fetches news and makes AI-powered decisions
- Returns verifiable, signed results

**What We're NOT Building**: The full SecretAgent.sh system (too complex for 4-hour demo):
- Multi-agent fleet management
- Project/agent on-chain management  
- Complex billing/usage tracking
- SDK interceptors
- Proxy-based secret injection

**Original SecretAgent.sh**: A proxy-based secret management system where agents use placeholder API keys, and the SDK intercepts HTTP calls to proxy them through a server that inserts real keys. Supports multi-agent fleets, billing, and complex project management. See `README.md` for details.

For the simplified demo architecture, see `TRUSTLESS_AI_ORACLE_DEMO.md`.

**Prerequisites:**
- Sui CLI installed and configured
- AWS account with EC2/Nitro Enclaves access
- Rust toolchain (for enclave development)
- Node.js/pnpm (for SDK and frontend)
- Seal CLI installed from source (see 1.1)
- Nautilus repository cloned (see 1.1)
- Access to Sui testnet/mainnet

**Estimated Time:** 10-12 hours (including frontend migration)

## Current Implementation Status - UPDATED

**Last Updated**: After enclave rebuild and PCR update

### ✅ Completed Phases

**Phase 2: Move Smart Contracts** ✅ COMPLETED & DEPLOYED
- ✅ Project module created (`packages/move-contracts/sources/project.move`)
- ✅ Agent module created (`packages/move-contracts/sources/agent.move`)
- ✅ Seal policy module created (`packages/move-contracts/sources/seal_policy.move`)
- ✅ Billing module created (`packages/move-contracts/sources/billing.move`)
- ✅ App module created (`packages/move-contracts/sources/app.move`) - Required for enclave registration
- ✅ Move.toml configured with dependencies
- ✅ **DEPLOYED**: Package ID `0xfdef60b51249a5de61cf11b331b3a15e8e3d491b978f94ab34959648f26846c9`
- ✅ EnclaveConfig created: `0x5f5eaecadc0751a24516c986bf04fe58b46467430b5ffb89a3499ef0041f3184`
- ✅ Cap object created: `0xa0bb516435ee366c0ff913c804a7767fd58e7105b7fc34668f0e212423658d6c`
- ✅ PCR values updated in EnclaveConfig

**Phase 3: Nautilus Enclave Development** ✅ COMPLETED & BUILT
- ✅ SecretAgent app created inside nautilus-server structure
- ✅ Follows seal-example pattern exactly
- ✅ Structure: `nautilus/src/nautilus-server/src/apps/secret-agent/`
- ✅ All files created: types.rs, endpoints.rs, mod.rs, seal_config.yaml, allowed_endpoints.yaml
- ✅ Cargo.toml updated with secretagent feature
- ✅ lib.rs updated to register secretagent module
- ✅ IntentScope enum extended with LLMRequest and ProxyRequest
- ✅ LLM and Proxy request handlers implemented
- ✅ Seal bootstrap endpoints implemented
- ✅ **BUILD SUCCESSFUL**: Enclave image created (`out/nitro.eif` - 106MB)
- ✅ **REBUILT** with updated package ID in seal_config.yaml
- ✅ **PCR VALUES GENERATED** (updated after rebuild):
  - PCR0: `eb181b0d4c5e73fab94b93afd9eab7f3805c1e92406f17e8f925fce2206e68e4ca5aa548b097424f02b65e2ca28df2a6`
  - PCR1: `eb181b0d4c5e73fab94b93afd9eab7f3805c1e92406f17e8f925fce2206e68e4ca5aa548b097424f02b65e2ca28df2a6`
  - PCR2: `21b9efbc184807662e966d34f390821309eeac6802309798826296bf3e8bec7c10edb30948c90ba67310f7b964fc500a`
- ✅ **PCR VALUES UPDATED** in EnclaveConfig on-chain
- ⚠️ **RUNNING**: Requires nitro-cli (not available locally) or EC2 instance deployment

**Phase 5: Simplified Frontend Demo** 🔄 **IN PROGRESS**
- **Decision**: Building simplified "Trustless AI Oracle" demo instead of full SecretAgent frontend
- **Reason**: Full SecretAgent is too complex for 4-hour demo (multi-agent fleet, billing, etc.)
- **Focus**: Core value demonstration - Seal secrets → Enclave makes AI decisions
- **Status**: Demo page structure defined, needs implementation

**Note on Original SecretAgent**:
The original SecretAgent.sh is a **proxy-based secret management system** for AI agents:
- Agents use placeholder API keys
- SDK intercepts HTTP calls and proxies through server
- Server inserts real API keys before forwarding
- Supports multi-agent fleets, billing, project management
- **Too complex for this demo** - we're building a simpler trustless AI oracle instead

### 🔄 Next Steps (Deployment)

**Phase 3: Nautilus Enclave Development** ✅ COMPLETED
- All enclave code implemented and ready for build
- ✅ Local build completed (for PCR generation)
- ✅ PCR values extracted and updated on-chain
- ⚠️ **TODO**: Add AIOracleRequest handler to enclave (for simplified demo)

**Phase 3.5: AWS EC2 Deployment** 🔄 **NEXT STEP**
- ⚠️ **MISSING**: Run `configure_enclave.sh` to set up EC2 instance
- ⚠️ **MISSING**: Deploy enclave to EC2 instance (must build on EC2, not locally)
- ⚠️ **MISSING**: Expose enclave using `expose_enclave.sh`
- ⚠️ **MISSING**: Register enclave on-chain using `register_enclave.sh`
- **NEXT**: Follow Phase 3.5 steps below to deploy to AWS

**Phase 4: Seal Integration** - Waiting for Enclave Deployment
- ✅ Move contracts published (Package ID: `0xfdef60b51249a5de61cf11b331b3a15e8e3d491b978f94ab34959648f26846c9`)
- ✅ Seal encryption workflow ready
- ✅ Bootstrap process documented
- ✅ Enclave seal_config.yaml configured with package ID
- ✅ EnclaveConfig created and PCR values updated
- 🔄 **BLOCKED**: Enclave must be running before Seal bootstrap (needs port 3001)

**Phase 5: Simplified Frontend Demo** 🔄 **IN PROGRESS**
- ✅ Demo architecture defined (see `TRUSTLESS_AI_ORACLE_DEMO.md`)
- 🔄 **NEXT**: Implement demo page (`app/demo/page.tsx`)
- 🔄 **NEXT**: Add AIOracleRequest handler to enclave
- 🔄 **NEXT**: Test end-to-end flow

**Phase 6: Testing** - Ready after deployment
- Test scripts prepared
- Integration test structure ready
- Next: Build enclave and run integration tests

**Phase 7: Deployment** - Ready after testing
- Deployment guide created
- Production checklist ready

---

## Phase 1: Setup and Prerequisites (1 hour)

### 1.1 Environment Setup (15 min)
```bash
# Install Sui CLI
cargo install --locked --git https://github.com/MystenLabs/sui.git --branch devnet sui

# Install Seal CLI globally (from seal repo)
git clone https://github.com/MystenLabs/seal ~/repos/seal
cd ~/repos/seal
cargo install --path crates/seal-cli --force

# Verify installations
sui --version
seal-cli --help  # Should work from anywhere now

# Clone/Setup Nautilus (if not already done)
# The nautilus repo should be available at nautilus/ in the project root
# This is the base template for building enclaves
```

### 1.2 AWS Infrastructure Setup (30 min)
**IMPORTANT**: This step must be run from the `nautilus/` directory, not `nautilus-twitter/`

```bash
# Set AWS credentials
export KEY_PAIR=<your-key-pair-name>
export AWS_ACCESS_KEY_ID=<your-access-key>
export AWS_SECRET_ACCESS_KEY=<your-secret-key>
export AWS_SESSION_TOKEN=<your-session-token>  # if using temporary credentials

# Optional: Set region if not us-east-1
export REGION=us-east-1  # defaults to us-east-1
export AMI_ID=ami-085ad6ae776d8f09c  # for us-east-1, change if different region

# Run configuration script from nautilus directory
cd nautilus/
sh configure_enclave.sh secret-agent

# This script will:
# 1. Launch EC2 m5.xlarge instance with Nitro Enclaves support
# 2. Configure traffic forwarding based on allowed_endpoints.yaml
# 3. Optionally set up AWS Secrets Manager for API keys
# 4. Generate run.sh and expose_enclave.sh scripts

# After completion:
# - Commit the generated files (run.sh, expose_enclave.sh)
# - Note the EC2 instance public IP address
export ENCLAVE_IP=<instance-public-ip>
```

### 1.3 Sui Network Configuration (15 min)
```bash
# Configure Sui client for testnet
sui client switch --env testnet

# Create new address for deployment
sui client new-address ed25519

# Fund address from faucet
curl -X POST https://faucet.testnet.sui.io/gas \
  -H "Content-Type: application/json" \
  -d '{"FixedAmountRequest":{"recipient":"<your-address>"}}'
```

---

## Phase 2: Move Smart Contracts (2 hours)

### 2.1 Create Project Structure (15 min)
```bash
mkdir -p packages/move-contracts
cd packages/move-contracts
sui move new secretagent
```

### 2.2 Implement Project Module (30 min)
```move
// sources/project.move
module secretagent::project {
    use sui::object::{Self, UID, ID};
    use sui::tx_context::{Self, TxContext};
    use std::string::{Self, String};

    struct Project has key {
        id: UID,
        name: String,
        owner: address,
        enclave_config: ID,
        key_ids: vector<String>,
        created_at: u64,
    }

    public fun create(
        name: vector<u8>,
        enclave_config: ID,
        key_ids: vector<String>,
        ctx: &mut TxContext
    ): Project {
        Project {
            id: object::new(ctx),
            name: string::utf8(name),
            owner: tx_context::sender(ctx),
            enclave_config,
            key_ids,
            created_at: tx_context::epoch_timestamp_ms(ctx),
        }
    }

    public fun get_enclave_config(project: &Project): ID {
        project.enclave_config
    }

    public fun get_key_ids(project: &Project): vector<String> {
        project.key_ids
    }
}
```

### 2.3 Implement Agent Module (30 min)
```move
// sources/agent.move
module secretagent::agent {
    use sui::object::{Self, UID, ID};
    use sui::tx_context::{Self, TxContext};
    use std::string::{Self, String};

    const STATUS_PENDING: u8 = 0;
    const STATUS_ENABLED: u8 = 1;
    const STATUS_PAUSED: u8 = 2;
    const STATUS_DISABLED: u8 = 3;

    struct Agent has key {
        id: UID,
        project_id: ID,
        agent_address: address,
        label: String,
        status: u8,
        created_at: u64,
    }

    public fun create(
        project_id: ID,
        agent_address: address,
        label: vector<u8>,
        ctx: &mut TxContext
    ): Agent {
        Agent {
            id: object::new(ctx),
            project_id,
            agent_address,
            label: string::utf8(label),
            status: STATUS_PENDING,
            created_at: tx_context::epoch_timestamp_ms(ctx),
        }
    }

    public fun approve(agent: &mut Agent) {
        agent.status = STATUS_ENABLED;
    }

    public fun is_enabled(agent: &Agent): bool {
        agent.status == STATUS_ENABLED
    }
}
```

### 2.4 Implement Seal Policy (30 min)
**IMPORTANT**: Follow the exact pattern from `nautilus/move/seal-policy/sources/seal_policy.move`

```move
// packages/move-contracts/sources/seal_policy.move
module secretagent::seal_policy {
    use sui::tx_context::{Self, TxContext};
    use sui::hash::blake2b256;
    use enclave::enclave::Enclave;
    use secretagent::project::Project;

    const ENoAccess: u64 = 0;

    entry fun seal_approve(
        _id: vector<u8>,
        enclave: &Enclave<Project>,
        ctx: &TxContext
    ) {
        // Verify sender matches enclave ephemeral public key
        // Derive address from enclave's ephemeral public key
        assert!(
            tx_context::sender(ctx).to_bytes() == pk_to_address(enclave.pk()),
            ENoAccess
        );
    }

    fun pk_to_address(pk: &vector<u8>): vector<u8> {
        // Assume ed25519 flag for enclave's ephemeral key
        // Derive address as blake2b_hash(flag || pk)
        let mut arr = vector[0u8];
        arr.append(*pk);
        let hash = blake2b256(&arr);
        hash
    }
}
```

**Note**: The seal_policy follows the nautilus pattern - it only verifies the enclave's ephemeral key matches the transaction sender. Key ID validation can be added if needed, but the base pattern is simpler.

### 2.5 Implement Billing Module (15 min)
```move
// sources/billing.move
module secretagent::billing {
    use sui::event;
    use sui::tx_context::{Self, TxContext};

    const COST_LLM_BASE: u64 = 5000000;
    const COST_PROXY_BASE: u64 = 2000000;
    const COST_PER_TOKEN: u64 = 100;

    struct RequestProcessed has copy, drop {
        project_id: ID,
        agent_id: ID,
        request_type: u8,
        cost_sui: u64,
        timestamp: u64,
    }

    public fun calculate_cost(request_type: u8, token_count: u64): u64 {
        let base = if (request_type == 1) {
            COST_LLM_BASE
        } else {
            COST_PROXY_BASE
        };
        base + (token_count * COST_PER_TOKEN)
    }

    public fun emit_event(
        project_id: ID,
        agent_id: ID,
        request_type: u8,
        cost: u64,
        ctx: &mut TxContext
    ) {
        event::emit(RequestProcessed {
            project_id,
            agent_id,
            request_type,
            cost_sui: cost,
            timestamp: tx_context::epoch_timestamp_ms(ctx),
        });
    }
}
```

### 2.6 Build and Publish (15 min)
```bash
# Build contracts
sui move build

# Publish to testnet
sui client publish --gas-budget 100000000

# Save package ID and object IDs
export PACKAGE_ID=<package-id>
export PROJECT_OBJECT_ID=<project-object-id>
export AGENT_OBJECT_ID=<agent-object-id>
```

---

## Phase 3: Nautilus Enclave Development (3 hours)

**IMPORTANT**: The enclave must be built as an app inside the nautilus-server structure, following the seal-example pattern. The nautilus repository provides the base infrastructure.

### 3.1 Create SecretAgent App Inside Nautilus (30 min)
```bash
# Structure should be: nautilus/src/nautilus-server/src/apps/secretagent/
cd nautilus/src/nautilus-server/src/apps

# Create secretagent app directory (following seal-example pattern)
mkdir -p secretagent
cd secretagent

# Copy structure from seal-example as template
# Files needed:
# - mod.rs (main app logic, process_data, spawn_host_init_server)
# - endpoints.rs (init_parameter_load, complete_parameter_load, LLM/proxy handlers)
# - types.rs (LLMRequest, LLMResponse, ProxyRequest, ProxyResponse, etc.)
# - seal_config.yaml (Seal key server config)
# - allowed_endpoints.yaml (API endpoints enclave can access)
```

### 3.2 Update Nautilus Server Cargo.toml (10 min)
```toml
# Add secretagent feature to nautilus/src/nautilus-server/Cargo.toml
[features]
weather-example = []
twitter-example = ["regex"]
seal-example = ["sui-crypto", "sui-sdk-types", "seal-sdk"]
secretagent = ["sui-crypto", "sui-sdk-types", "seal-sdk"]  # Add this
```

### 3.3 Update Nautilus Server lib.rs (10 min)
```rust
// Add to nautilus/src/nautilus-server/src/lib.rs
mod apps {
    #[cfg(feature = "secretagent")]
    #[path = "secretagent/mod.rs"]
    pub mod secretagent;
}

pub mod app {
    #[cfg(feature = "secretagent")]
    pub use crate::apps::secretagent::*;
}
```

### 3.4 Implement Request Types (20 min)
```rust
// nautilus/src/nautilus-server/src/apps/secretagent/types.rs
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
pub struct Message {
    pub role: String,
    pub content: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct LLMRequest {
    pub provider: String,
    pub model: String,
    pub temperature: Option<f64>,
    pub messages: Vec<Message>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct LLMResponse {
    pub id: String,
    pub model: String,
    pub choices: Vec<Choice>,
    pub usage: Usage,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ProxyRequest {
    pub url: String,
    pub method: String,
    pub headers: std::collections::HashMap<String, String>,
    pub body: Option<String>,
    pub key_mapping: std::collections::HashMap<String, String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ProxyResponse {
    pub status_code: u16,
    pub body: String,
}
```

### 3.5 Implement LLM and Proxy Endpoints (60 min)
```rust
// nautilus/src/nautilus-server/src/apps/secretagent/endpoints.rs
// Follow the exact pattern from seal-example/endpoints.rs
// Key differences:
// 1. Use SEAL_API_KEY (from bootstrap) for LLM keys
// 2. Use PROXY_KEYS HashMap for proxy keys
// 3. Implement process_data that routes to LLM or Proxy based on IntentScope
// 4. Implement init_parameter_load and complete_parameter_load for Seal bootstrap
// 5. Store multiple keys: first as LLM_API_KEY, rest as PROXY_KEYS with key_id mapping

// See seal-example/endpoints.rs for the exact structure to follow
```

### 3.6 Create mod.rs Following seal-example Pattern (30 min)
```rust
// nautilus/src/nautilus-server/src/apps/secretagent/mod.rs
// Follow seal-example/mod.rs structure exactly:
// 1. Export endpoints and types
// 2. Implement process_data that handles LLMRequest and ProxyRequest
// 3. Implement spawn_host_init_server for Seal bootstrap
// 4. Use IntentScope::LLMRequest and IntentScope::ProxyRequest
```

### 3.7 Create seal_config.yaml (10 min)
```yaml
# nautilus/src/nautilus-server/src/apps/secretagent/seal_config.yaml
# Copy from seal-example/seal_config.yaml
# Update package_id with our deployed package ID
key_servers:
  - "0x73d05d62c18d9374e3ea529e8e0ed6161da1a141a94d3f76ae3fe4e99356db75"
  - "0xf5d14a81a982144ae441cd7d64b09027f116a468bd36e7eca494f750591623c8"

public_keys:
  - "0xa040b5548bb0428fba159895c07080cbfdc76ef01bb88ca2ced5c85b07782e09970a1f5684e2a0dd3d3e31beb6cbd7ea02c49a3794b26c6d3d9ffdc99e4984cc981d0d72e933c2af3309216bf7011e9e82c7b68276882f18ba0ea7f45a7721db"
  - "0xa8cb6f59027d14e0a3e97ea1bd79aa6a942f36ffc835f5025591c680d598a5541f087facb39fb12a1d9d71b3a510942b1760e5f6685f86660a4c38b178928bb6d0362a6c7e244985527832c783a8b5195db743ff2289de3b23226dad86cd70f1"

package_id: "0xbd6a2ee7095e8f5738e33ddbcecbcc1d9c304036dc50af3809a20aa492d5514b"
```

### 3.8 Create allowed_endpoints.yaml (10 min)
```yaml
# nautilus/src/nautilus-server/src/apps/secretagent/allowed_endpoints.yaml
endpoints:
  - "api.openai.com"
  - "generativelanguage.googleapis.com"  # Google Gemini
  - "api.anthropic.com"  # Claude
  # Add other LLM provider endpoints as needed
  # Proxy endpoints will be dynamic based on user requests
```

### 3.9 Build Enclave Locally (20 min)
**NOTE**: This local build is for PCR generation only. Production deployment requires building on EC2.

```bash
# From nautilus root directory
cd nautilus

# Build enclave image (uses Docker, creates EIF file)
make build ENCLAVE_APP=secretagent

# Get PCR values for registration (already done)
cat out/nitro.pcrs
```

**PCR Values** (already updated on-chain):
- PCR0: `eb181b0d4c5e73fab94b93afd9eab7f3805c1e92406f17e8f925fce2206e68e4ca5aa548b097424f02b65e2ca28df2a6`
- PCR1: `eb181b0d4c5e73fab94b93afd9eab7f3805c1e92406f17e8f925fce2206e68e4ca5aa548b097424f02b65e2ca28df2a6`
- PCR2: `21b9efbc184807662e966d34f390821309eeac6802309798826296bf3e8bec7c10edb30948c90ba67310f7b964fc500a`

---

## Phase 3.5: AWS EC2 Deployment (1.5 hours) - **NEXT STEP**

**IMPORTANT**: The enclave MUST be built and run on the EC2 instance, not locally. Local build is only for PCR generation.

### 3.5.1 Configure EC2 Instance (30 min)
**CRITICAL**: This step generates required scripts and configures traffic forwarding.

**Note**: According to the Nautilus guide, you can use AWS Secrets Manager as an alternative to Seal for storing API keys. This is simpler for initial testing but less secure than Seal's distributed key management.

```bash
# From nautilus directory
cd nautilus/

# Set AWS credentials (required)
export KEY_PAIR=<your-key-pair-name>
export AWS_ACCESS_KEY_ID=<your-access-key>
export AWS_SECRET_ACCESS_KEY=<your-secret-key>
export AWS_SESSION_TOKEN=<your-session-token>  # if using temporary credentials

# Optional: Set region if not us-east-1
export REGION=us-east-1  # defaults to us-east-1
export AMI_ID=ami-085ad6ae776d8f09c  # for us-east-1, change if different region

# Run configuration script
sh configure_enclave.sh secret-agent

# Follow prompts:
# - Enter EC2 instance base name: secret-agent (or your choice)
# - Use secret? (y/n): n (we'll use Seal instead, but you can use AWS Secrets Manager for testing)
#   OR: y (if you want to store API keys in AWS Secrets Manager as an alternative to Seal)
#   If yes:
#   - Create new or use existing: new
#   - Enter secret name: secretagent-api-keys (or your choice)
#   - Enter secret value: <your-api-key> (if using secrets)

# After completion:
# 1. Commit the generated files (IMPORTANT - required for build)
git add src/nautilus-server/run.sh expose_enclave.sh
git commit -m "Add EC2 configuration scripts"

# 2. Note the EC2 instance public IP
export ENCLAVE_IP=<instance-public-ip>
```

**What this does**:
- Launches EC2 m5.xlarge instance with Nitro Enclaves support
- Configures traffic forwarding for endpoints in `allowed_endpoints.yaml`
- Optionally sets up AWS Secrets Manager for API keys (alternative to Seal)
- Generates `run.sh` and `expose_enclave.sh` scripts

**Troubleshooting**:
- If you need to reset the enclave configuration: `cd nautilus && sh reset_enclave.sh`
- If Docker is not running: Wait a few moments for EC2 instance to fully start
- To verify secrets were created: Check [AWS Secrets Manager console](https://us-east-1.console.aws.amazon.com/secretsmanager/listsecrets?region=<REGION>)

### 3.5.2 Deploy Enclave to EC2 (30 min)
**IMPORTANT**: Build must happen on EC2 instance, not locally.

```bash
# SSH into EC2 instance
ssh -i ~/.ssh/<your-key>.pem ec2-user@$ENCLAVE_IP

# On EC2 instance:
# Clone repository (or use git pull if already cloned)
git clone <your-repo-url>
cd secret-agent/nautilus/

# OR if repository already exists:
cd secret-agent/nautilus/
git pull

# Build enclave on EC2 (this is the production build)
make build ENCLAVE_APP=secretagent

# Run enclave (production mode)
make run

# OR run in debug mode (prints all logs, but PCRs will be zeros - not for production)
# make run-debug

# Note: Keep this terminal open, or run in background with nohup
# The enclave will be running and accessible via VSOCK
```

**Note**: According to the guide, you can test the `process_data` endpoint locally (without enclave) for development:
```bash
# Local testing (from your local machine, not EC2)
cd nautilus/src/nautilus-server/
RUST_LOG=debug API_KEY=<your-key> cargo run --features=secretagent --bin nautilus-server
# Then test: curl -X POST http://localhost:3000/process_data ...
# Note: get_attestation won't work locally (requires NSM driver)
```

### 3.5.3 Expose Enclave to Internet (10 min)
```bash
# In a new terminal (still on EC2 instance)
ssh -i ~/.ssh/<your-key>.pem ec2-user@$ENCLAVE_IP

cd secret-agent/nautilus/

# Expose enclave port 3000 to Internet
sh expose_enclave.sh

# This sets up port forwarding from EC2 port 3000 to enclave VSOCK
# Keep this running or run in background
```

### 3.5.4 Verify Enclave is Running (10 min)
```bash
# From your local machine
export ENCLAVE_IP=<your-ec2-public-ip>

# Test health check
curl -H 'Content-Type: application/json' -X GET http://$ENCLAVE_IP:3000/health_check

# Test attestation endpoint
curl -H 'Content-Type: application/json' -X GET http://$ENCLAVE_IP:3000/get_attestation

# Expected response includes:
# - pk: enclave public key
# - endpoints_status: status of allowed endpoints
```

### 3.5.5 Deploy Enclave Module (15 min)
**IMPORTANT**: According to the Nautilus guide (lines 211-217), you must deploy the `move/enclave` package FIRST before registering the enclave. This package provides utility functions for enclave registration.

**Check if already deployed**: If you already have `ENCLAVE_CONFIG_OBJECT_ID` and `CAP_OBJECT_ID` values, you may have already deployed this. Verify by checking if these objects exist on-chain.

```bash
# From your local machine
cd nautilus/move/enclave

# Build and publish the enclave utility module
sui move build
sui client publish --gas-budget 100000000

# Save ENCLAVE_PACKAGE_ID from publish output
# Also save CAP_OBJECT_ID and ENCLAVE_CONFIG_OBJECT_ID from output
export ENCLAVE_PACKAGE_ID=<package-id-from-output>
export CAP_OBJECT_ID=<cap-object-id-from-output>
export ENCLAVE_CONFIG_OBJECT_ID=<enclave-config-object-id-from-output>
```

**Note**: 
- If you already have an EnclaveConfig from a previous deployment (e.g., `0x5f5eaecadc0751a24516c986bf04fe58b46467430b5ffb89a3499ef0041f3184`), you can reuse it and skip this step.
- However, you still need `ENCLAVE_PACKAGE_ID` for the registration step. If you don't have it, you must deploy the enclave module.

### 3.5.6 Update PCRs On-Chain (5 min)
**IMPORTANT**: Before registering the enclave, update the PCR values in the EnclaveConfig.

```bash
# From your local machine
cd nautilus/

# Set environment variables
ENCLAVE_PACKAGE_ID=<from-step-3.5.5>
APP_PACKAGE_ID=0xfdef60b51249a5de61cf11b331b3a15e8e3d491b978f94ab34959648f26846c9
ENCLAVE_CONFIG_OBJECT_ID=<from-step-3.5.5-or-existing>
CAP_OBJECT_ID=<from-step-3.5.5-or-existing>
MODULE_NAME=app
OTW_NAME=SECRETAGENT

# PCR values from local build (already extracted)
PCR0=eb181b0d4c5e73fab94b93afd9eab7f3805c1e92406f17e8f925fce2206e68e4ca5aa548b097424f02b65e2ca28df2a6
PCR1=eb181b0d4c5e73fab94b93afd9eab7f3805c1e92406f17e8f925fce2206e68e4ca5aa548b097424f02b65e2ca28df2a6
PCR2=21b9efbc184807662e966d34f390821309eeac6802309798826296bf3e8bec7c10edb30948c90ba67310f7b964fc500a

# Update PCRs in EnclaveConfig
sui client call \
  --function update_pcrs \
  --module enclave \
  --package $ENCLAVE_PACKAGE_ID \
  --type-args "$APP_PACKAGE_ID::$MODULE_NAME::$OTW_NAME" \
  --args $ENCLAVE_CONFIG_OBJECT_ID $CAP_OBJECT_ID 0x$PCR0 0x$PCR1 0x$PCR2

# Optional: Update enclave name
sui client call \
  --function update_name \
  --module enclave \
  --package $ENCLAVE_PACKAGE_ID \
  --type-args "$APP_PACKAGE_ID::$MODULE_NAME::$OTW_NAME" \
  --args $ENCLAVE_CONFIG_OBJECT_ID $CAP_OBJECT_ID "SecretAgent enclave"
```

### 3.5.7 Register Enclave On-Chain (10 min)
```bash
# From your local machine
cd nautilus/

# Set environment variables
ENCLAVE_PACKAGE_ID=<from-step-3.5.5>
APP_PACKAGE_ID=0xfdef60b51249a5de61cf11b331b3a15e8e3d491b978f94ab34959648f26846c9
ENCLAVE_CONFIG_OBJECT_ID=<from-step-3.5.5>
ENCLAVE_URL=http://$ENCLAVE_IP:3000
MODULE_NAME=app
OTW_NAME=SECRETAGENT

# Register enclave (this calls get_attestation from enclave and registers on-chain)
sh register_enclave.sh \
  $ENCLAVE_PACKAGE_ID \
  $APP_PACKAGE_ID \
  $ENCLAVE_CONFIG_OBJECT_ID \
  $ENCLAVE_URL \
  $MODULE_NAME \
  $OTW_NAME

# Save the ENCLAVE_OBJECT_ID from output
export ENCLAVE_OBJECT_ID=<from-register-output>
export ENCLAVE_OBJ_VERSION=<version-from-output>
```

---

## Phase 4: Seal Integration (1.5 hours)
**IMPORTANT**: This phase requires the enclave to be running (Phase 3.5 must be completed first).

### 4.1 Configure Seal (15 min)
```yaml
# seal_config.yaml
key_servers:
  - "0x73d05d62c18d9374e3ea529e8e0ed6161da1a141a94d3f76ae3fe4e99356db75"
  - "0xf5d14a81a982144ae441cd7d64b09027f116a468bd36e7eca494f750591623c8"

public_keys:
  - "0xa040b5548bb0428fba159895c07080cbfdc76ef01bb88ca2ced5c85b07782e09970a1f5684e2a0dd3d3e31beb6cbd7ea02c49a3794b26c6d3d9ffdc99e4984cc981d0d72e933c2af3309216bf7011e9e82c7b68276882f18ba0ea7f45a7721db"
  - "0xa8cb6f59027d14e0a3e97ea1bd79aa6a942f36ffc835f5025591c680d598a5541f087facb39fb12a1d9d71b3a510942b1760e5f6685f86660a4c38b178928bb6d0362a6c7e244985527832c783a8b5195db743ff2289de3b23226dad86cd70f1"

package_id: "<PACKAGE_ID>"
```

### 4.2 Encrypt API Keys (30 min)
**IMPORTANT**: Seal CLI must be installed globally (see 1.1) or run from seal repo root.

```bash
# Convert API keys to hex
python3 -c "print('your-api-key'.encode('utf-8').hex())"

# Encrypt with Seal CLI (from anywhere, if installed globally)
# OR from seal repo: cd ~/repos/seal && cargo run --bin seal-cli encrypt ...

# Encrypt each key separately (CLI only supports one at a time)
# Key IDs must be hex-encoded
LLM_KEY_HEX=$(echo -n "your-llm-api-key" | xxd -p -c 1000)
LLM_KEY_ID_HEX=$(echo -n "llm_key" | xxd -p -c 1000)

seal-cli encrypt \
  --secret "$LLM_KEY_HEX" \
  --id "$LLM_KEY_ID_HEX" \
  -p $PACKAGE_ID \
  -t 2 \
  -k 0x73d05d62c18d9374e3ea529e8e0ed6161da1a141a94d3f76ae3fe4e99356db75,0xf5d14a81a982144ae441cd7d64b09027f116a468bd36e7eca494f750591623c8 \
  -n testnet

# Repeat for each proxy key
# Save all encrypted objects (one per line) to .encrypted-objects
```

**Note**: Use the `scripts/encrypt-keys-seal.sh` script which handles this automatically.

### 4.3 Bootstrap Enclave (45 min)
**IMPORTANT**: The enclave must be running on EC2 (Phase 3.5 must be completed). The bootstrap process requires the enclave to be accessible on port 3001 (host-only endpoint). Run these commands from the EC2 instance or use SSH port forwarding.

```bash
# Option 1: Run from EC2 instance (recommended)
ssh -i ~/.ssh/<your-key>.pem ec2-user@$ENCLAVE_IP

# Option 2: Use SSH port forwarding from local machine
ssh -i ~/.ssh/<your-key>.pem -L 3001:localhost:3001 ec2-user@$ENCLAVE_IP

# Step 1: Init parameter load (host-only endpoint, port 3001)
# Key IDs must match what was used during encryption (hex-encoded)
curl -X POST http://localhost:3001/seal/init_parameter_load \
  -H 'Content-Type: application/json' \
  -d '{
    "enclave_object_id": "<ENCLAVE_OBJECT_ID>",
    "initial_shared_version": <VERSION>,
    "ids": ["6c6c6d5f6b6579", "70726f78795f6b65795f31"]
  }'
  # ids are hex-encoded: "llm_key" = "6c6c6d5f6b6579", "proxy_key_1" = "70726f78795f6b65795f31"

# Save FETCH_KEY_REQUEST from response
export FETCH_KEY_REQUEST="<encoded_request>"

# Step 2: Fetch keys from Seal servers (can run from anywhere)
seal-cli fetch-keys \
  --request $FETCH_KEY_REQUEST \
  -k 0x73d05d62c18d9374e3ea529e8e0ed6161da1a141a94d3f76ae3fe4e99356db75,0xf5d14a81a982144ae441cd7d64b09027f116a468bd36e7eca494f750591623c8 \
  -t 2 \
  -n testnet

# Save SEAL_RESPONSES (hex-encoded BCS serialized)
export SEAL_RESPONSES="<encoded_responses>"

# Step 3: Complete parameter load
# encrypted_objects must be hex-encoded BCS Vec<EncryptedObject>
# Use the JSON array format from .encrypted-objects.json
curl -X POST http://localhost:3001/seal/complete_parameter_load \
  -H 'Content-Type: application/json' \
  -d '{
    "encrypted_objects": "<hex-encoded-bcs-vec>",
    "seal_responses": "'$SEAL_RESPONSES'"
  }'
```

**Note**: The `encrypted_objects` format is complex - it needs to be a hex-encoded BCS-serialized `Vec<EncryptedObject>`. The bootstrap script handles this conversion.

---

## Phase 5: Simplified Frontend Demo (1 hour) - **FOR DEMO**

**IMPORTANT**: We're building a **simplified trustless AI oracle demo** instead of the full SecretAgent frontend. This focuses on the core value: Seal secrets → Enclave makes AI decisions.

**What we're skipping** (too complex for 4-hour demo):
- Multi-agent fleet management
- Project/agent on-chain management
- Complex billing/usage tracking
- SDK interceptors
- Multiple config types

**What we're building**:
- Simple form: News API Key, OpenAI Key, News URL
- Seal encryption & bootstrap
- AI oracle endpoint in enclave
- Result display

### 5.1 Create Simple Demo Page (30 min)

```typescript
// app/demo/page.tsx
'use client';

import { ConnectButton, useCurrentAccount } from '@mysten/dapp-kit';
import { useState } from 'react';

export default function AIOracleDemo() {
  const account = useCurrentAccount();
  const [newsApiKey, setNewsApiKey] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');
  const [newsUrl, setNewsUrl] = useState('https://newsapi.org/v2/everything?q=crypto');
  const [isBootstrapped, setIsBootstrapped] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleBootstrap = async () => {
    // Use scripts/bootstrap-enclave.sh or call Seal endpoints directly
    // After success: setIsBootstrapped(true)
  };

  const handleGetDecision = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_ENCLAVE_URL}/process_data`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payload: {
            request_type: 'ai_oracle',
            news_url: newsUrl,
          },
          intent_scope: 'AIOracleRequest',
        }),
      });
      const data = await response.json();
      setResult(data.response.data);
    } catch (error) {
      console.error('Failed:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-8 max-w-2xl">
      <div className="flex justify-end mb-4">
        <ConnectButton />
      </div>
      
      <h1 className="text-4xl font-bold mb-8">Trustless AI Oracle</h1>
      
      {account ? (
        <>
          <div className="card p-6 mb-6 border rounded-lg">
            <h2 className="text-2xl font-bold mb-4">1. Configure Secrets</h2>
            <div className="space-y-4">
              <input
                type="password"
                placeholder="News API Key"
                value={newsApiKey}
                onChange={(e) => setNewsApiKey(e.target.value)}
                className="w-full p-2 border rounded"
              />
              <input
                type="password"
                placeholder="OpenAI API Key"
                value={openaiKey}
                onChange={(e) => setOpenaiKey(e.target.value)}
                className="w-full p-2 border rounded"
              />
              <input
                type="text"
                placeholder="News URL"
                value={newsUrl}
                onChange={(e) => setNewsUrl(e.target.value)}
                className="w-full p-2 border rounded"
              />
              <button
                onClick={handleBootstrap}
                className="w-full px-4 py-2 bg-green-500 text-white rounded"
              >
                Encrypt & Bootstrap to Enclave
              </button>
              {isBootstrapped && <p className="text-green-500">✓ Ready</p>}
            </div>
          </div>

          {isBootstrapped && (
            <div className="card p-6 mb-6 border rounded-lg">
              <h2 className="text-2xl font-bold mb-4">2. Get AI Decision</h2>
              <button
                onClick={handleGetDecision}
                disabled={loading}
                className="w-full px-4 py-2 bg-blue-500 text-white rounded"
              >
                {loading ? 'Processing...' : 'Analyze News & Get Decision'}
              </button>
            </div>
          )}

          {result && (
            <div className="card p-6 border rounded-lg">
              <h2 className="text-2xl font-bold mb-4">AI Decision</h2>
              <pre className="bg-gray-100 p-4 rounded">{JSON.stringify(result, null, 2)}</pre>
            </div>
          )}
        </>
      ) : (
        <p>Please connect your wallet</p>
      )}
    </div>
  );
}
```

### 5.2 Update Enclave for AI Oracle (30 min)

Add AI Oracle request type to enclave:

```rust
// nautilus/src/nautilus-server/src/apps/secret-agent/types.rs
#[derive(Debug, Serialize, Deserialize)]
pub struct AIOracleRequest {
    pub news_url: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct AIOracleResponse {
    pub news_summary: String,
    pub ai_analysis: String,
    pub decision: String,  // "BUY", "SELL", "HOLD"
    pub confidence: f64,
    pub reasoning: String,
}
```

Update `process_data` handler to support `AIOracleRequest` intent scope.

---

## Phase 5 (OLD): Client SDK Migration (1.5 hours) - SKIPPED FOR DEMO

### 5.1 Update SDK Structure (30 min)
```typescript
// packages/secretagent-lib/src/index.ts
import { SuiClient } from '@mysten/sui/client';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';

class SecretAgent {
  private enclaveUrl: string;
  private suiClient: SuiClient;
  private keypair: Ed25519Keypair;
  private projectId: string;
  
  async init(settings: {
    projectId: string;
    agentId: string;
    agentLabel: string;
    signMessage: (msg: string) => Promise<string>;
    enclaveUrl: string;
    suiClient: SuiClient;
  }) {
    this.projectId = settings.projectId;
    this.enclaveUrl = settings.enclaveUrl;
    this.suiClient = settings.suiClient;
    // Verify agent is approved
    await this.verifyAgent();
    this.enableInterceptors();
  }
  
  async callLLM(request: LLMRequest): Promise<LLMResponse> {
    const authHeader = await this.getAuthHeader();
    const response = await fetch(`${this.enclaveUrl}/process_data`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'sa-agent-auth': authHeader,
      },
      body: JSON.stringify({
        payload: {
          request_type: 'llm',
          ...request,
        },
        intent_scope: 'LLMRequest',
      }),
    });
    
    const data = await response.json();
    // Optional: Verify signature on-chain
    return data.response.data;
  }
  
  private enableInterceptors() {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (...args) => {
      const [url, options] = args;
      if (this.isLLMRequest(url)) {
        return this.callLLM(this.parseLLMRequest(url, options));
      }
      return originalFetch(...args);
    };
  }
}
```

### 5.2 Maintain Backward Compatibility (30 min)
```typescript
// Keep existing API working
config = new Proxy({} as Record<string, string>, {
  get: (target, prop) => {
    // Return placeholder for LLM keys
    if (prop === 'LLM_API_KEY') {
      return '$$LLM_API_KEY$$';
    }
    // Return actual value for static config
    return this.staticConfig[prop] || `$$${prop}$$`;
  },
});

// Interceptor converts placeholder usage to enclave calls
```

### 5.3 Update Package Exports (30 min)
```typescript
// packages/secretagent-lib/src/index.ts
export default new SecretAgent();
export { SecretAgent };
export type { LLMRequest, LLMResponse, ProxyRequest, ProxyResponse };
```

---

## Phase 6: Testing and Validation (1 hour)

### 6.1 Unit Tests (20 min)
```bash
# Test Move contracts
sui move test

# Test enclave endpoints locally
cargo test
```

### 6.2 Integration Tests (30 min)
```typescript
// Test SDK with enclave
import SecretAgent from 'secretagent.sh';

await SecretAgent.init({
  projectId: '<project-id>',
  agentId: '<agent-id>',
  agentLabel: 'test',
  signMessage: (msg) => keypair.signPersonalMessage(msg),
  enclaveUrl: 'http://localhost:3000',
  suiClient: new SuiClient({ url: 'https://fullnode.testnet.sui.io' }),
});

// Test LLM call
const response = await SecretAgent.callLLM({
  provider: 'openai',
  model: 'gpt-4o-mini',
  messages: [{ role: 'user', content: 'Hello' }],
});
```

### 6.3 End-to-End Test (10 min)
```bash
# 1. Create project on-chain
# 2. Register enclave
# 3. Bootstrap secrets
# 4. Make API call through SDK
# 5. Verify response signature on-chain
```

---

## Phase 7: Production Deployment (1 hour) - AFTER TESTING

### 7.1 Deploy Move Contracts to Mainnet (15 min)
```bash
cd packages/move-contracts

# Switch to mainnet
sui client switch --env mainnet

# Build for mainnet
sui move build

# Publish to mainnet
sui client publish --gas-budget 100000000

# Save mainnet package ID
export MAINNET_PACKAGE_ID=<package-id>
```

### 7.2 Deploy Enclave to Production EC2 (30 min)
```bash
# On production EC2 instance (follow Phase 3.5 steps):
# 1. SSH into production EC2 instance
# 2. Clone repository
# 3. Build enclave: make build ENCLAVE_APP=secretagent
# 4. Run enclave: make run
# 5. Expose enclave: sh expose_enclave.sh

# Get PCR values from production build
cat out/nitro.pcrs

# Update EnclaveConfig on mainnet with production PCRs
sui client call --function update_pcrs \
  --module enclave \
  --package $ENCLAVE_PACKAGE_ID \
  --type-args "$APP_PACKAGE_ID::app::SECRETAGENT" \
  --args $ENCLAVE_CONFIG_OBJECT_ID $CAP_OBJECT_ID 0x$PCR0 0x$PCR1 0x$PCR2

# Register production enclave
sh register_enclave.sh \
  $ENCLAVE_PACKAGE_ID \
  $MAINNET_PACKAGE_ID \
  $ENCLAVE_CONFIG_OBJECT_ID \
  http://<production-ec2-ip>:3000 \
  app \
  SECRETAGENT
```

### 7.3 Update Frontend for Production (15 min)
```bash
cd packages/frontend

# Update environment variables
echo "NEXT_PUBLIC_PACKAGE_ID=$MAINNET_PACKAGE_ID" >> .env.production
echo "NEXT_PUBLIC_ENCLAVE_URL=http://<production-ec2-ip>:3000" >> .env.production
echo "NEXT_PUBLIC_SUI_NETWORK=mainnet" >> .env.production

# Build frontend
pnpm build

# Deploy to hosting (Vercel, etc.)
```

---

## Critical Path

1. **Move Contracts** (2h) → Must be published before enclave ✅ DONE
2. **Enclave Development** (3h) → Code complete, PCRs generated ✅ DONE
3. **AWS EC2 Deployment** (1.5h) → **NEXT STEP** - Configure and deploy enclave to EC2
4. **Enclave Registration** (20 min) → Register enclave on-chain
5. **Seal Integration** (1.5h) → Bootstrap secrets (requires running enclave)
6. **SDK Migration** (1.5h) → Can be done in parallel with testing ✅ DONE
7. **Testing** (1h) → Final validation

**Total Critical Path:** ~11 hours (including frontend)
**Remaining:** ~3.5 hours (EC2 deployment + Seal bootstrap + testing)

---

## Risk Mitigation

### Risk: Enclave Build Fails
- **Mitigation**: Test build early, have backup EC2 instance ready

### Risk: Seal Key Server Unavailable
- **Mitigation**: Use multiple key servers, have fallback servers

### Risk: Migration Breaks Existing Users
- **Mitigation**: Maintain backward compatibility, dual-mode operation

### Risk: Performance Issues
- **Mitigation**: Load test enclave, optimize critical paths

---

## Success Criteria

- [x] Move contracts created and ready for deployment
- [x] Enclave application structure created with LLM/Proxy endpoints
- [x] SDK updated with Sui support and backward compatibility
- [x] Frontend wallet integration migrated to Sui
- [x] Frontend hooks created for Sui operations
- [x] Move contracts deployed and functional
- [x] EnclaveConfig created and PCR values updated
- [ ] Enclave running (requires nitro-cli or EC2)
- [ ] Enclave registered on-chain
- [ ] Enclave successfully bootstraps secrets from Seal
- [ ] LLM API calls work through enclave
- [ ] Proxy API calls work through enclave
- [ ] Responses are properly signed
- [ ] On-chain verification works
- [ ] Billing events are emitted correctly
- [x] Frontend fully integrated with Sui blockchain

---

## Post-Migration Tasks (Not in 1-day scope)

- Data migration from old system (Ethereum → Sui)
- User documentation updates
- Performance optimization
- Cost analysis and optimization
- Dual-mode operation (support both Ethereum and Sui during transition)

---

## Deployment Scripts

Automated deployment scripts have been created in `scripts/` directory:

- **`deploy-contracts.sh`** - Deploys Move contracts to Sui testnet/mainnet
  - Builds contracts
  - Publishes to network
  - Extracts and saves package ID
  - Provides next steps

- **`encrypt-keys.sh`** - Encrypts API keys using Seal CLI
  - Interactive key input
  - Automatic hex conversion
  - Encrypts with Seal
  - Saves encrypted objects

- **`bootstrap-enclave.sh`** - Bootstraps enclave with encrypted secrets
  - Calls init_parameter_load
  - Fetches keys from Seal servers
  - Completes parameter load
  - Verifies success

**Usage:**
```bash
# Deploy contracts
./scripts/deploy-contracts.sh

# Encrypt keys (interactive)
./scripts/encrypt-keys.sh

# Bootstrap enclave
export ENCLAVE_OBJECT_ID=<id>
export ENCLAVE_OBJ_VERSION=<version>
./scripts/bootstrap-enclave.sh
```

See `scripts/README.md` for detailed usage and troubleshooting.

---

## Quick Reference

### Current Implementation Status
- ✅ **Move Contracts**: All 5 modules ready and DEPLOYED (`packages/move-contracts/`)
  - Package ID: `0xfdef60b51249a5de61cf11b331b3a15e8e3d491b978f94ab34959648f26846c9`
  - Modules: agent, app, billing, enclave, project, seal_policy
  - EnclaveConfig ID: `0x5f5eaecadc0751a24516c986bf04fe58b46467430b5ffb89a3499ef0041f3184`
  - Cap ID: `0xa0bb516435ee366c0ff913c804a7767fd58e7105b7fc34668f0e212423658d6c`
  - PCR values updated in EnclaveConfig
- ✅ **API Keys**: Ready for encryption with Seal (workflow documented)
- ✅ **Enclave**: SecretAgent app created, built locally, and ready (`nautilus/src/nautilus-server/src/apps/secret-agent/`)
  - All files implemented: types.rs, endpoints.rs, mod.rs
  - Configuration files: seal_config.yaml (with new package ID), allowed_endpoints.yaml
  - Feature flag added to Cargo.toml
  - IntentScope extended with LLMRequest and ProxyRequest
  - ✅ **LOCAL BUILD**: Enclave image built (`out/nitro.eif` - 106MB) for PCR generation
  - ✅ **PCR VALUES**: Updated and ready for registration
  - ⚠️ **DEPLOYMENT**: Must build and run on EC2 instance (Phase 3.5)
  - ⚠️ **MISSING**: EC2 instance not configured yet - run `configure_enclave.sh`
- ✅ **SDK**: Sui support added (`packages/secretagent-lib/`)
- ✅ **Frontend**: Sui wallet integrated (`packages/frontend/`)
- ✅ **Scripts**: Deployment automation ready (`scripts/`)

### Architecture Understanding
- **Nautilus**: Base framework for building enclaves (nautilus repo)
- **seal-example**: Reference implementation inside nautilus-server
- **Our approach**: Create `secretagent` app following seal-example pattern exactly
- **Build process**: Uses Docker + Makefile to create EIF (Enclave Image Format)
- **Seal CLI**: Install globally with `cargo install --path ~/repos/seal/crates/seal-cli`

### Next Actions (Deployment)
1. ✅ Install Sui CLI: Done
2. ✅ Install Seal CLI globally: Done
3. ✅ Deploy contracts: Done (Package ID: `0xfdef60b51249a5de61cf11b331b3a15e8e3d491b978f94ab34959648f26846c9`)
4. ✅ Create secretagent app in nautilus structure: Done
5. ✅ Build enclave locally: Done - Enclave image built successfully (for PCR generation)
6. ✅ Update PCR values: Done - EnclaveConfig updated with PCR values
7. 🔄 **NEXT**: Configure EC2 instance: `cd nautilus && sh configure_enclave.sh secret-agent`
8. 🔄 **NEXT**: Deploy enclave to EC2: SSH to EC2, build and run enclave
9. 🔄 **NEXT**: Expose enclave: Run `expose_enclave.sh` on EC2
10. 🔄 **NEXT**: Register enclave on Sui: `sh register_enclave.sh ...`
11. 🔄 **NEXT**: Encrypt keys with Seal: `./scripts/encrypt-keys-seal.sh`
12. 🔄 **NEXT**: Bootstrap enclave: `./scripts/bootstrap-enclave.sh`
13. Test end-to-end

### Documentation Files
- `DEPLOYMENT_GUIDE.md` - Complete step-by-step deployment guide
- `DEPLOYMENT_CHECKLIST.md` - Deployment checklist with verification steps
- `DEPLOYMENT_READY.md` - What's ready and quick start guide
- `FRONTEND_IMPLEMENTATION_STATUS.md` - Frontend migration status
- `MIGRATION_IMPLEMENTATION.md` - Overall implementation summary
- `scripts/README.md` - Script documentation and troubleshooting

### Key Learnings from Nautilus Structure

1. **Enclave Apps are Feature-Flagged Modules**
   - Located in: `nautilus/src/nautilus-server/src/apps/<app-name>/`
   - Added as feature in `Cargo.toml`: `secretagent = ["sui-crypto", "sui-sdk-types", "seal-sdk"]`
   - Registered in `lib.rs` with `#[cfg(feature = "secretagent")]`

2. **Seal Policy Pattern**
   - Simple verification: `ctx.sender().to_bytes() == pk_to_address(enclave.pk())`
   - Uses `blake2b256(flag || pk)` to derive address from enclave ephemeral key
   - No complex key ID validation needed in base pattern

3. **Build Process**
   - Uses Docker with StageX images for reproducible builds
   - Creates EIF (Enclave Image Format) file
   - Generates PCR values for attestation
   - Command: `make build ENCLAVE_APP=secretagent` from nautilus root

4. **Seal CLI Usage**
   - Install globally: `cargo install --path ~/repos/seal/crates/seal-cli`
   - Can then use `seal-cli` from anywhere
   - Key IDs must be hex-encoded when using `--id` parameter
   - Encrypts one secret at a time (not multiple in one command)

5. **Bootstrap Process**
   - Enclave runs host-only server on port 3001
   - `init_parameter_load` returns `FetchKeyRequest`
   - Host fetches keys from Seal servers (can't be done by enclave directly)
   - `complete_parameter_load` decrypts and stores secrets in enclave memory

6. **Current Deployment State (Latest)**
   - ✅ Move package deployed: `0xfdef60b51249a5de61cf11b331b3a15e8e3d491b978f94ab34959648f26846c9`
   - ✅ EnclaveConfig: `0x5f5eaecadc0751a24516c986bf04fe58b46467430b5ffb89a3499ef0041f3184`
   - ✅ Cap: `0xa0bb516435ee366c0ff913c804a7767fd58e7105b7fc34668f0e212423658d6c`
   - ✅ PCR values updated in EnclaveConfig on-chain
   - ✅ Enclave image built locally: `nautilus/out/nitro.eif` (106MB) - for PCR generation only
   - ✅ PCR values: PCR0/PCR1=`eb181b0d4c5e73fab94b93afd9eab7f3805c1e92406f17e8f925fce2206e68e4ca5aa548b097424f02b65e2ca28df2a6`, PCR2=`21b9efbc184807662e966d34f390821309eeac6802309798826296bf3e8bec7c10edb30948c90ba67310f7b964fc500a`
   - ⚠️ **NEXT STEP**: Run `configure_enclave.sh` to set up EC2 instance
   - ⚠️ **NEXT STEP**: Deploy enclave to EC2 (must build on EC2, not locally)
   - ⚠️ **NEXT STEP**: Register enclave on-chain using `register_enclave.sh`

