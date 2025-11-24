use fastcrypto::ed25519::Ed25519KeyPair;
use fastcrypto::encoding::Encoding;
use fastcrypto::traits::{KeyPair, Signer};
use serde::{Deserialize, Serialize};
use std::time::{SystemTime, UNIX_EPOCH};

pub struct AppState {
    pub eph_kp: Ed25519KeyPair,
}

#[derive(Debug, thiserror::Error)]
pub enum EnclaveError {
    #[error("Generic error: {0}")]
    GenericError(String),
    #[error("Serialization error: {0}")]
    SerializationError(String),
    #[error("HTTP error: {0}")]
    HttpError(String),
}

impl From<serde_json::Error> for EnclaveError {
    fn from(e: serde_json::Error) -> Self {
        EnclaveError::SerializationError(e.to_string())
    }
}

impl From<reqwest::Error> for EnclaveError {
    fn from(e: reqwest::Error) -> Self {
        EnclaveError::HttpError(e.to_string())
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum IntentScope {
    #[serde(rename = "LLMRequest")]
    LLMRequest,
    #[serde(rename = "ProxyRequest")]
    ProxyRequest,
    #[serde(rename = "StaticConfig")]
    StaticConfig,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct IntentMessage<T> {
    pub intent: u8,
    pub timestamp_ms: u64,
    pub data: T,
}

impl<T> IntentMessage<T> {
    pub fn new(data: T, timestamp_ms: u64, scope: IntentScope) -> Self {
        let intent = match scope {
            IntentScope::LLMRequest => 0,
            IntentScope::ProxyRequest => 1,
            IntentScope::StaticConfig => 2,
        };
        Self {
            intent,
            timestamp_ms,
            data,
        }
    }
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ProcessDataRequest<T> {
    pub payload: T,
    #[serde(rename = "intent_scope")]
    pub intent_scope: IntentScope,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ProcessedDataResponse<T> {
    pub response: T,
    pub signature: String,
}

pub fn to_signed_response<T: Serialize>(
    keypair: &Ed25519KeyPair,
    data: T,
    timestamp_ms: u64,
    scope: IntentScope,
) -> ProcessedDataResponse<IntentMessage<T>> {
    let intent_msg = IntentMessage::new(data, timestamp_ms, scope);
    let signing_payload = bcs::to_bytes(&intent_msg).expect("BCS serialization should not fail");
    let signature = keypair.sign(&signing_payload);
    let signature_bytes = signature.as_ref();
    let signature_hex = format!("0x{}", fastcrypto::encoding::Hex::encode(signature_bytes));

    ProcessedDataResponse {
        response: intent_msg,
        signature: signature_hex,
    }
}

pub fn get_timestamp() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .expect("Time went backwards")
        .as_millis() as u64
}

