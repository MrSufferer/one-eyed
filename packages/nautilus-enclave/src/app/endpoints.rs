use std::collections::HashMap;
use std::sync::Arc;
use std::time::{SystemTime, UNIX_EPOCH};

use axum::extract::State;
use axum::Json;
use fastcrypto::ed25519::Ed25519KeyPair;
use fastcrypto::encoding::{Base64, Encoding, Hex};
use fastcrypto::traits::{KeyPair, Signer};
use fastcrypto::serde_helpers::ToFromByteArray;
use rand::thread_rng;
use seal_sdk::types::{FetchKeyRequest, KeyId};
use seal_sdk::{
    genkey, seal_decrypt_all_objects, signed_message, signed_request, Certificate, ElGamalSecretKey,
};
use sui_sdk_types::{
    Address as ObjectID, Argument, Command, Identifier, Input, MoveCall, PersonalMessage,
    ProgrammableTransaction,
};
use tokio::sync::RwLock;

use super::types::*;
use crate::common::{get_timestamp, to_signed_response, IntentMessage, IntentScope, ProcessDataRequest, ProcessedDataResponse};
use crate::{AppState, EnclaveError};

lazy_static::lazy_static! {
    pub static ref SEAL_CONFIG: SealConfig = {
        let config_str = include_str!("seal_config.yaml");
        serde_yaml::from_str(config_str)
            .expect("Failed to parse seal_config.yaml")
    };
    pub static ref ENCRYPTION_KEYS: (ElGamalSecretKey, seal_sdk::types::ElGamalPublicKey, seal_sdk::types::ElgamalVerificationKey) = {
        genkey(&mut thread_rng())
    };
    pub static ref LLM_API_KEY: Arc<RwLock<Option<String>>> = Arc::new(RwLock::new(None));
    pub static ref PROXY_KEYS: Arc<RwLock<HashMap<String, String>>> = Arc::new(RwLock::new(HashMap::new()));
}

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct SealConfig {
    pub key_servers: Vec<ObjectID>,
    pub public_keys: Vec<seal_sdk::IBEPublicKey>,
    pub package_id: ObjectID,
    pub server_pk_map: HashMap<ObjectID, seal_sdk::IBEPublicKey>,
}

impl<'de> serde::Deserialize<'de> for SealConfig {
    fn deserialize<D>(deserializer: D) -> Result<Self, D::Error>
    where
        D: serde::Deserializer<'de>,
    {
        #[derive(serde::Deserialize)]
        struct SealConfigRaw {
            key_servers: Vec<String>,
            public_keys: Vec<String>,
            package_id: String,
        }

        let raw = SealConfigRaw::deserialize(deserializer)?;
        let key_servers: Result<Vec<ObjectID>, _> = raw.key_servers.iter().map(|s| {
            ObjectID::from_str(s).map_err(|e| serde::de::Error::custom(format!("Invalid ObjectID: {}", e)))
        }).collect();
        let key_servers = key_servers.map_err(serde::de::Error::custom)?;
        
        let public_keys: Result<Vec<seal_sdk::IBEPublicKey>, _> = raw.public_keys.iter().map(|pk_hex| {
            let pk_bytes = Hex::decode(pk_hex).map_err(serde::de::Error::custom)?;
            seal_sdk::IBEPublicKey::from_byte_array(&pk_bytes.try_into().map_err(|_| serde::de::Error::custom("Invalid public key length"))?)
                .map_err(serde::de::Error::custom)
        }).collect();
        let public_keys = public_keys.map_err(serde::de::Error::custom)?;
        
        let package_id = ObjectID::from_str(&raw.package_id)
            .map_err(|e| serde::de::Error::custom(format!("Invalid package ID: {}", e)))?;
        
        let server_pk_map: HashMap<ObjectID, seal_sdk::IBEPublicKey> = key_servers
            .iter()
            .zip(public_keys.iter())
            .map(|(id, pk)| (*id, *pk))
            .collect();

        Ok(SealConfig {
            key_servers,
            public_keys,
            package_id,
            server_pk_map,
        })
    }
}

use std::str::FromStr;

pub async fn process_llm(
    State(state): State<Arc<AppState>>,
    Json(request): Json<ProcessDataRequest<LLMRequest>>,
) -> Result<Json<ProcessedDataResponse<IntentMessage<LLMResponse>>>, EnclaveError> {
    let llm_key = LLM_API_KEY.read().await
        .as_ref()
        .ok_or(EnclaveError::GenericError("LLM key not initialized".to_string()))?
        .clone();
    
    let response = match request.payload.provider.as_str() {
        "openai" => call_openai(&llm_key, &request.payload).await?,
        "google" => call_google(&llm_key, &request.payload).await?,
        _ => return Err(EnclaveError::GenericError("Unknown provider".to_string())),
    };
    
    Ok(Json(to_signed_response(
        &state.eph_kp,
        response,
        get_timestamp(),
        IntentScope::LLMRequest,
    )))
}

async fn call_openai(key: &str, request: &LLMRequest) -> Result<LLMResponse, EnclaveError> {
    let client = reqwest::Client::new();
    let mut body = serde_json::json!({
        "model": request.model,
        "messages": request.messages,
    });
    
    if let Some(temp) = request.temperature {
        body["temperature"] = serde_json::Value::Number(serde_json::Number::from_f64(temp).unwrap());
    }
    if let Some(ref tools) = request.tools {
        body["tools"] = serde_json::to_value(tools).map_err(|e| EnclaveError::SerializationError(e.to_string()))?;
    }
    
    let response = client
        .post("https://api.openai.com/v1/chat/completions")
        .header("Authorization", format!("Bearer {}", key))
        .json(&body)
        .send()
        .await?;
    
    let llm_response: LLMResponse = response.json().await?;
    Ok(llm_response)
}

async fn call_google(key: &str, request: &LLMRequest) -> Result<LLMResponse, EnclaveError> {
    let client = reqwest::Client::new();
    let mut body = serde_json::json!({
        "model": request.model,
        "messages": request.messages,
    });
    
    if let Some(temp) = request.temperature {
        body["temperature"] = serde_json::Value::Number(serde_json::Number::from_f64(temp).unwrap());
    }
    
    let response = client
        .post("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions")
        .header("Authorization", format!("Bearer {}", key))
        .json(&body)
        .send()
        .await?;
    
    let llm_response: LLMResponse = response.json().await?;
    Ok(llm_response)
}

pub async fn process_proxy(
    State(state): State<Arc<AppState>>,
    Json(request): Json<ProcessDataRequest<ProxyRequest>>,
) -> Result<Json<ProcessedDataResponse<IntentMessage<ProxyResponse>>>, EnclaveError> {
    let proxy_keys = PROXY_KEYS.read().await;
    let mut headers = request.payload.headers.clone();
    
    for (placeholder, key_id) in &request.payload.key_mapping {
        if let Some(key_value) = proxy_keys.get(key_id) {
            let placeholder_str = format!("$${}$$", placeholder);
            for (_, v) in headers.iter_mut() {
                *v = v.replace(&placeholder_str, key_value);
            }
        }
    }
    
    let client = reqwest::Client::new();
    let method = request.payload.method.parse::<reqwest::Method>()
        .map_err(|e| EnclaveError::GenericError(format!("Invalid method: {}", e)))?;
    
    let mut req = client.request(method, &request.payload.url);
    
    for (k, v) in headers {
        req = req.header(k, v);
    }
    
    if let Some(body) = request.payload.body {
        req = req.body(body);
    }
    
    let response = req.send().await?;
    let status = response.status().as_u16();
    let response_headers: HashMap<String, String> = response
        .headers()
        .iter()
        .map(|(k, v)| (k.to_string(), v.to_str().unwrap_or("").to_string()))
        .collect();
    let body = response.text().await?;
    
    Ok(Json(to_signed_response(
        &state.eph_kp,
        ProxyResponse {
            status_code: status,
            headers: response_headers,
            body,
        },
        get_timestamp(),
        IntentScope::ProxyRequest,
    )))
}

#[derive(serde::Serialize, serde::Deserialize)]
pub struct InitParameterLoadRequest {
    pub enclave_object_id: ObjectID,
    pub initial_shared_version: u64,
    pub ids: Vec<String>,
}

#[derive(serde::Serialize, serde::Deserialize)]
pub struct InitParameterLoadResponse {
    pub encoded_request: String,
}

#[derive(serde::Serialize, serde::Deserialize)]
pub struct CompleteParameterLoadRequest {
    pub encrypted_objects: String,
    pub seal_responses: String,
}

#[derive(serde::Serialize, serde::Deserialize)]
pub struct CompleteParameterLoadResponse {
    pub success: bool,
}

pub async fn init_parameter_load(
    State(state): State<Arc<AppState>>,
    Json(request): Json<InitParameterLoadRequest>,
) -> Result<Json<InitParameterLoadResponse>, EnclaveError> {
    if LLM_API_KEY.read().await.is_some() {
        return Err(EnclaveError::GenericError(
            "API keys already set".to_string(),
        ));
    }
    
    let session = Ed25519KeyPair::generate(&mut thread_rng());
    let session_vk = session.public();
    let creation_time = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|e| EnclaveError::GenericError(format!("Time error: {e}")))?
        .as_millis() as u64;
    let ttl_min = 10;
    let message = signed_message(
        SEAL_CONFIG.package_id.to_string(),
        session_vk,
        creation_time,
        ttl_min,
    );

    let sui_private_key = {
        let priv_key_bytes = state.eph_kp.as_ref();
        let key_bytes: [u8; 32] = priv_key_bytes
            .try_into()
            .map_err(|e| EnclaveError::GenericError(format!("Invalid private key length: {e}")))?;
        sui_crypto::ed25519::Ed25519PrivateKey::new(key_bytes)
    };

    let signature = {
        use sui_sdk_types::SuiSigner;
        sui_private_key
            .sign_personal_message(&PersonalMessage(message.as_bytes().into()))
            .map_err(|e| {
                EnclaveError::GenericError(format!("Failed to sign personal message: {e}"))
            })?
    };

    let certificate = Certificate {
        user: sui_private_key.public_key().derive_address(),
        session_vk: session_vk.clone(),
        creation_time,
        ttl_min,
        signature,
        mvr_name: None,
    };

    let key_ids: Vec<KeyId> = request.ids.iter().map(|id| id.as_bytes().to_vec()).collect();
    let ptb = create_ptb(
        SEAL_CONFIG.package_id,
        request.enclave_object_id,
        request.initial_shared_version,
        key_ids,
    )
    .await
    .map_err(|e| EnclaveError::GenericError(format!("Failed to create PTB: {e}")))?;

    let (_enc_secret, enc_key, enc_verification_key) = &*ENCRYPTION_KEYS;

    let request_message = signed_request(&ptb, enc_key, enc_verification_key);
    let request_signature = session.sign(&request_message);
    let fetch_request = FetchKeyRequest {
        ptb: Base64::encode(bcs::to_bytes(&ptb).expect("should not fail")),
        enc_key: enc_key.clone(),
        enc_verification_key: enc_verification_key.clone(),
        request_signature,
        certificate,
    };

    Ok(Json(InitParameterLoadResponse {
        encoded_request: Hex::encode(bcs::to_bytes(&fetch_request).expect("should not fail")),
    }))
}

pub async fn complete_parameter_load(
    State(_state): State<Arc<AppState>>,
    Json(request): Json<CompleteParameterLoadRequest>,
) -> Result<Json<CompleteParameterLoadResponse>, EnclaveError> {
    if LLM_API_KEY.read().await.is_some() {
        return Err(EnclaveError::GenericError(
            "API keys already set".to_string(),
        ));
    }

    let encrypted_objects_bytes = Hex::decode(&request.encrypted_objects)
        .map_err(|e| EnclaveError::GenericError(format!("Failed to decode encrypted objects: {e}")))?;
    let encrypted_objects: Vec<seal_sdk::EncryptedObject> = bcs::from_bytes(&encrypted_objects_bytes)
        .map_err(|e| EnclaveError::GenericError(format!("Failed to deserialize encrypted objects: {e}")))?;

    let seal_responses_bytes = Hex::decode(&request.seal_responses)
        .map_err(|e| EnclaveError::GenericError(format!("Failed to decode seal responses: {e}")))?;
    let seal_responses: Vec<(ObjectID, seal_sdk::types::FetchKeyResponse)> = bcs::from_bytes(&seal_responses_bytes)
        .map_err(|e| EnclaveError::GenericError(format!("Failed to deserialize seal responses: {e}")))?;

    let (enc_secret, _enc_key, _enc_verification_key) = &*ENCRYPTION_KEYS;
    let decrypted_results = seal_decrypt_all_objects(
        enc_secret,
        &seal_responses,
        &encrypted_objects,
        &SEAL_CONFIG.server_pk_map,
    )
    .map_err(|e| EnclaveError::GenericError(format!("Failed to decrypt objects: {e}")))?;

    if decrypted_results.is_empty() {
        return Err(EnclaveError::GenericError(
            "No secrets were decrypted".to_string(),
        ));
    }

    let first_key = String::from_utf8(decrypted_results[0].clone())
        .map_err(|e| EnclaveError::GenericError(format!("Invalid UTF-8 in secret: {e}")))?;
    *LLM_API_KEY.write().await = Some(first_key);

    let mut proxy_keys_map = PROXY_KEYS.write().await;
    for (idx, key_bytes) in decrypted_results.iter().skip(1).enumerate() {
        let key_str = String::from_utf8(key_bytes.clone())
            .map_err(|e| EnclaveError::GenericError(format!("Invalid UTF-8 in secret: {e}")))?;
        proxy_keys_map.insert(format!("key_{}", idx), key_str);
    }

    Ok(Json(CompleteParameterLoadResponse {
        success: true,
    }))
}

async fn create_ptb(
    package_id: ObjectID,
    enclave_object_id: ObjectID,
    initial_shared_version: u64,
    ids: Vec<KeyId>,
) -> Result<ProgrammableTransaction, Box<dyn std::error::Error>> {
    let mut inputs = vec![];
    let mut commands = vec![];

    for id in ids.iter() {
        inputs.push(Input::Pure {
            value: bcs::to_bytes(id)?,
        });
    }

    let enclave_input_idx = inputs.len();
    inputs.push(Input::Shared {
        object_id: enclave_object_id,
        initial_shared_version,
        mutable: false,
    });

    for (idx, _id) in ids.iter().enumerate() {
        let move_call = MoveCall {
            package: package_id,
            module: Identifier::new("seal_policy")?,
            function: Identifier::new("seal_approve")?,
            type_arguments: vec![],
            arguments: vec![
                Argument::Input(idx as u16),
                Argument::Input(enclave_input_idx as u16),
            ],
        };
        commands.push(Command::MoveCall(move_call));
    }
    Ok(ProgrammableTransaction { inputs, commands })
}

