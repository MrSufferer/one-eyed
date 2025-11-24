# Trustless AI Oracle - Seal+Nautilus Architecture

## What is This?

A **simplified demo** of a trustless AI oracle that:
- Takes user API keys (News API, OpenAI)
- Encrypts them with Seal (distributed key management)
- Unseals them inside a TEE enclave
- Makes AI-powered decisions based on news data
- Returns verifiable, signed results

**Note**: This is a simplified version focused on demonstrating Seal+Nautilus. The full SecretAgent system (multi-agent fleet management, billing, etc.) is more complex and not included in this demo.

## System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    FRONTEND DEMO (Next.js)                                  │
│  ┌──────────────────────────────────────────────────────────────────────┐ │
│  │  Simple Form:                                                        │ │
│  │  - News API Key (input)                                              │ │
│  │  - OpenAI API Key (input)                                            │ │
│  │  - News URL (input)                                                  │ │
│  │  - "Encrypt & Bootstrap" button                                      │ │
│  │  - "Get AI Decision" button                                         │ │
│  │  - Result display                                                    │ │
│  └──────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────┬─────────────────────────────────────────┘
                                  │
                                  │ HTTPS
                                  │
┌─────────────────────────────────▼─────────────────────────────────────────┐
│                        NAUTILUS ENCLAVE (TEE)                              │
│  ┌──────────────────────────────────────────────────────────────────────┐ │
│  │  Port 3000: Public API                                               │ │
│  │  ┌──────────────────────────────────────────────────────────────┐ │ │
│  │  │  POST /process_data                                            │ │ │
│  │  │  - AI Oracle Requests                                         │ │ │
│  │  │  - Returns signed responses with AI decisions                  │ │ │
│  │  └──────────────────────────────────────────────────────────────┘ │ │
│  │  ┌──────────────────────────────────────────────────────────────┐ │ │
│  │  │  GET /get_attestation                                         │ │ │
│  │  │  - Returns PCR values for verification                        │ │ │
│  │  └──────────────────────────────────────────────────────────────┘ │ │
│  └──────────────────────────────────────────────────────────────────────┘ │
│                                                                             │
│  ┌──────────────────────────────────────────────────────────────────────┐ │
│  │  Port 3001: Host-Only Bootstrap                                      │ │
│  │  ┌──────────────────────────────────────────────────────────────┐ │ │
│  │  │  POST /seal/init_parameter_load                              │ │ │
│  │  │  - Creates FetchKeyRequest                                    │ │ │
│  │  └──────────────────────────────────────────────────────────────┘ │ │
│  │  ┌──────────────────────────────────────────────────────────────┐ │ │
│  │  │  POST /seal/complete_parameter_load                          │ │ │
│  │  │  - Decrypts secrets from Seal                                │ │ │
│  │  └──────────────────────────────────────────────────────────────┘ │ │
│  └──────────────────────────────────────────────────────────────────────┘ │
│                                                                             │
│  ┌──────────────────────────────────────────────────────────────────────┐ │
│  │  Enclave Memory (Secrets Never Leave)                                │ │
│  │  - NEWS_API_KEY: String                                              │ │
│  │  - OPENAI_API_KEY: String                                            │ │
│  │  - Ephemeral Keypair (Ed25519)                                      │ │
│  │  - Encryption Keypair (ElGamal)                                     │ │
│  └──────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────┬─────────────────────────────────────────────┘
                                  │
                    ┌─────────────┼─────────────┐
                    │             │             │
                    ▼             ▼             ▼
        ┌───────────────┐ ┌──────────────┐ ┌──────────────┐
        │  News API     │ │  OpenAI API  │ │  Sui Chain   │
        │  (newsapi)    │ │  (openai)    │ │  (verify)    │
        └───────────────┘ └──────────────┘ └──────────────┘
```

## Data Flow: AI Oracle Request

```
1. User (Frontend)
   │
   ├─> Enters News API Key, OpenAI Key, News URL
   │
   └─> Clicks "Get AI Decision"
       │
       ▼
2. Frontend
   │
   └─> POST http://<enclave-ip>:3000/process_data {
         payload: {
           request_type: "ai_oracle",
           news_url: "https://newsapi.org/v2/everything?q=crypto"
         },
         intent_scope: "AIOracleRequest"
       }
       │
       ▼
3. Nautilus Enclave
   │
   ├─> 1. Reads NEWS_API_KEY from memory
   │
   ├─> 2. Fetches news from news_url
   │   │
   │   └─> GET https://newsapi.org/v2/everything?q=crypto
   │       Headers: { "X-API-Key": NEWS_API_KEY }
   │
   ├─> 3. Reads OPENAI_API_KEY from memory
   │
   ├─> 4. Sends news to OpenAI for analysis
   │   │
   │   └─> POST https://api.openai.com/v1/chat/completions
   │       Body: {
   │         model: "gpt-4o-mini",
   │         messages: [{
   │           role: "system",
   │           content: "Analyze news and provide trading decision..."
   │         }, {
   │           role: "user",
   │           content: <news_articles>
   │         }]
   │       }
   │
   ├─> 5. Parses AI response
   │   │
   │   └─> Extracts: decision, confidence, reasoning
   │
   ├─> 6. Creates signed response
   │   │
   │   └─> Signs with enclave ephemeral key
   │
   └─> Returns {
         response: {
           news_summary: "...",
           ai_analysis: "...",
           decision: "BUY",
           confidence: 0.85,
           reasoning: "..."
         },
         signature: "0x..."
       }
       │
       ▼
4. Frontend
   │
   ├─> Displays result
   └─> (Optional) Verify signature on Sui chain
```

## Data Flow: Seal Bootstrap

```
1. Admin (Offline)
   │
   ├─> Encrypts API keys with Seal CLI
   │   │
   │   └─> seal-cli encrypt \
   │         --secrets <key1_hex>,<key2_hex> \
   │         --ids llm_key,proxy_key \
   │         -p $PACKAGE_ID \
   │         -t 2 \
   │         -k $KEY_SERVER_1,$KEY_SERVER_2
   │
   └─> Gets: <ENCRYPTED_OBJECTS>
       │
       ▼
2. Host Machine (EC2 Instance)
   │
   ├─> POST localhost:3001/seal/init_parameter_load {
         enclave_object_id: "...",
         initial_shared_version: 123,
         ids: ["llm_key", "proxy_key"]
       }
       │
       └─> Enclave returns: <FETCH_KEY_REQUEST>
           │
           ▼
3. Host Machine
   │
   ├─> Uses Seal CLI to fetch keys
   │   │
   │   └─> seal-cli fetch-keys \
   │         --request <FETCH_KEY_REQUEST> \
   │         -k $KEY_SERVER_1,$KEY_SERVER_2 \
   │         -t 2
   │
   └─> Gets: <SEAL_RESPONSES>
       │
       ▼
4. Host Machine
   │
   └─> POST localhost:3001/seal/complete_parameter_load {
         encrypted_objects: <ENCRYPTED_OBJECTS>,
         seal_responses: <SEAL_RESPONSES>
       }
       │
       ▼
5. Enclave
   │
   ├─> Decrypts using threshold decryption
   │
   ├─> Verifies key server signatures
   │
   └─> Stores in memory:
       - LLM_API_KEY = decrypted_secrets[0]
       - PROXY_KEYS["proxy_key"] = decrypted_secrets[1]
```

## On-Chain Components

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          SUI BLOCKCHAIN                                  │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  Project Objects                                                    │ │
│  │  struct Project {                                                   │ │
│  │    id: UID,                                                         │ │
│  │    name: String,                                                   │ │
│  │    owner: address,                                                 │ │
│  │    enclave_config: ID,                                             │ │
│  │    key_ids: vector<String>,                                        │ │
│  │  }                                                                  │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  Agent Objects                                                      │ │
│  │  struct Agent {                                                     │ │
│  │    id: UID,                                                         │ │
│  │    project_id: ID,                                                 │ │
│  │    agent_address: address,                                         │ │
│  │    status: u8,                                                     │ │
│  │  }                                                                  │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  Enclave Objects (Nautilus)                                         │ │
│  │  struct Enclave<Project> {                                          │ │
│  │    id: UID,                                                         │ │
│  │    config: EnclaveConfig,                                          │ │
│  │    ephemeral_pk: vector<u8>,                                       │ │
│  │  }                                                                  │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  Seal Policy Contract                                               │ │
│  │  module secretagent::seal_policy {                                  │ │
│  │    entry fun seal_approve(                                          │ │
│  │      key_id: vector<u8>,                                           │ │
│  │      enclave: &Enclave<Project>,                                   │ │
│  │      ctx: &TxContext                                               │ │
│  │    ) {                                                              │ │
│  │      // Verify enclave ownership                                   │ │
│  │      // Verify key_id is allowed                                   │ │
│  │    }                                                                │ │
│  │  }                                                                  │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  Billing Events                                                     │ │
│  │  event RequestProcessed {                                           │ │
│  │    project_id: ID,                                                  │ │
│  │    agent_id: ID,                                                    │ │
│  │    request_type: u8,                                               │ │
│  │    cost_sui: u64,                                                  │ │
│  │    timestamp: u64,                                                 │ │
│  │  }                                                                  │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────────────┘
```

## Seal Key Server Interaction

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    SEAL KEY SERVERS (Decentralized)                      │
│                                                                           │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐      │
│  │  Key Server 1   │  │  Key Server 2   │  │  Key Server N    │      │
│  │  (Mysten)        │  │  (Mysten)        │  │  (Optional)      │      │
│  └────────┬─────────┘  └────────┬─────────┘  └────────┬─────────┘      │
│           │                     │                     │                   │
│           └─────────────────────┼─────────────────────┘                   │
│                                 │                                         │
│                    Threshold: 2 of N                                     │
│                    (Need 2 key shares to decrypt)                         │
└─────────────────────────────────┬─────────────────────────────────────────┘
                                  │
                                  │ FetchKeyRequest
                                  │ (from enclave via host)
                                  │
                    ┌──────────────▼──────────────┐
                    │  Seal Key Servers Verify:   │
                    │  1. PTB calls seal_approve  │
                    │  2. Enclave signature valid │
                    │  3. Key ID allowed          │
                    │  4. Return encrypted shares│
                    └─────────────────────────────┘
                                  │
                                  │ Encrypted Key Shares
                                  │ (encrypted to enclave's ElGamal key)
                                  │
                    ┌──────────────▼──────────────┐
                    │  Host forwards to enclave  │
                    │  (host cannot decrypt)      │
                    └─────────────────────────────┘
```

## Frontend Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        FRONTEND DASHBOARD (Next.js)                      │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  Wallet Integration                                                 │ │
│  │  - @mysten/dapp-kit (Sui wallet)                                   │ │
│  │  - useCurrentAccount()                                              │ │
│  │  - useSignAndExecuteTransaction()                                   │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  Project Management                                                 │ │
│  │  - Create project on Sui (TransactionBlock)                         │ │
│  │  - Query owned projects (getOwnedObjects)                           │ │
│  │  - Register enclave (Nautilus SDK)                                  │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  Seal Key Management                                                │ │
│  │  - Encrypt API keys (Seal CLI/WASM)                                 │ │
│  │  - Display key IDs (not values)                                     │ │
│  │  - Bootstrap status tracking                                        │ │
│  │  - Key rotation workflow                                            │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  Agent Management                                                   │ │
│  │  - Create agent (on-chain transaction)                              │ │
│  │  - Approve/pause/disable (on-chain)                                 │ │
│  │  - Query agent status (getObject)                                  │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  Enclave Monitoring                                                 │ │
│  │  - Fetch attestation (/get_attestation)                             │ │
│  │  - Display PCR values                                               │ │
│  │  - Verify enclave status                                            │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  Usage & Billing                                                    │ │
│  │  - Query events (queryEvents)                                        │ │
│  │  - Aggregate costs                                                  │ │
│  │  - Display SUI balance (getCoins)                                   │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────┬─────────────────────────────────────────┘
                                  │
                    ┌─────────────┼─────────────┐
                    │             │             │
                    ▼             ▼             ▼
        ┌───────────────┐ ┌──────────────┐ ┌──────────────┐
        │  Sui          │ │  Nautilus   │ │  Seal CLI/   │
        │  Blockchain   │ │  Enclave    │ │  WASM        │
        │  (JSON-RPC)   │ │  (HTTPS)    │ │  (Local)     │
        └───────────────┘ └──────────────┘ └──────────────┘
```

## Component Interaction Matrix

| Component | Interacts With | Protocol | Purpose |
|-----------|---------------|----------|---------|
| Agent App | SecretAgent SDK | TypeScript API | Make LLM/proxy calls |
| SecretAgent SDK | Nautilus Enclave | HTTPS | Send requests, receive signed responses |
| SecretAgent SDK | Sui Blockchain | JSON-RPC | Verify agent auth, check project status |
| Nautilus Enclave | External APIs | HTTPS | Make actual API calls (OpenAI, etc.) |
| Nautilus Enclave | Sui Blockchain | JSON-RPC | Verify agent permissions |
| Host Machine | Nautilus Enclave | VSOCK | Bootstrap secrets via Seal |
| Host Machine | Seal Key Servers | HTTPS | Fetch encrypted key shares |
| Seal Key Servers | Sui Blockchain | JSON-RPC | Verify seal_approve policy |
| Frontend Dashboard | Sui Blockchain | JSON-RPC | Manage projects, view usage, query events |
| Frontend Dashboard | Sui Wallet | Wallet API | Sign transactions, authenticate |
| Frontend Dashboard | Nautilus Enclave | HTTPS | Monitor enclave status, view attestation |
| Frontend Dashboard | Seal CLI/WASM | CLI/WASM | Encrypt API keys client-side |

## Security Boundaries

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    TRUST BOUNDARY: TEE ENCLAVE                            │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  • API keys never leave enclave memory                             │ │
│  │  • All API calls made from within enclave                          │ │
│  │  • Responses signed by enclave ephemeral key                      │ │
│  │  • Attestation proves code integrity (PCRs)                       │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  • Host cannot access enclave memory                                │ │
│  │  • Even AWS cannot see decrypted keys                               │ │
│  │  • Only attested enclave can decrypt Seal secrets                  │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                    TRUST BOUNDARY: SEAL                                  │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  • Threshold encryption (2-of-N)                                    │ │
│  │  • Key servers cannot decrypt individually                          │ │
│  │  • On-chain policy enforcement                                      │ │
│  │  • Client-side encryption/decryption                                │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                    TRUST BOUNDARY: SUI BLOCKCHAIN                        │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  • Immutable access control policies                                 │ │
│  │  • Agent verification                                                │ │
│  │  • Usage tracking (events)                                           │ │
│  │  • Project/agent management                                          │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────────────┘
```

