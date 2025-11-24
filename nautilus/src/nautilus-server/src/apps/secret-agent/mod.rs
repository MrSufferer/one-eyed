pub mod endpoints;
pub mod types;

pub use endpoints::{complete_parameter_load, init_parameter_load};
pub use types::*;

use crate::app::endpoints::SEAL_API_KEY;
use crate::app::endpoints::PROXY_KEYS;
use crate::common::IntentMessage;
use crate::common::{to_signed_response, IntentScope, ProcessDataRequest, ProcessedDataResponse};
use crate::AppState;
use crate::EnclaveError;
use axum::extract::State;
use axum::Json;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashMap;
use std::sync::Arc;
use tracing::info;
use reqwest::Client;

#[derive(Debug, Serialize, Deserialize)]
pub struct SecretAgentPayload {
    pub request_type: String,
    #[serde(flatten)]
    pub data: Value,
}

fn parse_intent_scope(request: &ProcessDataRequest<SecretAgentPayload>) -> IntentScope {
    if let Some(scope) = request.intent_scope {
        return scope;
    }
    
    if let Some(request_type) = request.payload.data.get("request_type").and_then(|v| v.as_str()) {
        match request_type {
            "llm" => return IntentScope::LLMRequest,
            "proxy" => return IntentScope::ProxyRequest,
            _ => {}
        }
    }
    
    IntentScope::ProcessData
}

pub async fn process_data(
    State(state): State<Arc<AppState>>,
    Json(request): Json<ProcessDataRequest<SecretAgentPayload>>,
) -> Result<Json<ProcessedDataResponse<IntentMessage<Value>>>, EnclaveError> {
    let intent_scope = parse_intent_scope(&request);
    
    match intent_scope {
        IntentScope::LLMRequest => {
            let mut payload_value = request.payload.data.clone();
            payload_value.as_object_mut().map(|obj| {
                obj.remove("request_type");
            });
            let llm_request: LLMRequest = serde_json::from_value(payload_value)
                .map_err(|e| EnclaveError::GenericError(format!("Invalid LLM request: {e}")))?;
            
            let api_key_guard = SEAL_API_KEY.read().await;
            let api_key = api_key_guard.as_ref().ok_or_else(|| {
                EnclaveError::GenericError(
                    "API key not initialized. Please complete parameter load first.".to_string(),
                )
            })?;

            let client = Client::new();
            let url = match llm_request.provider.as_str() {
                "openai" => "https://api.openai.com/v1/chat/completions".to_string(),
                "google" => format!("https://generativelanguage.googleapis.com/v1beta/models/{}:generateContent", llm_request.model),
                _ => return Err(EnclaveError::GenericError(format!("Unsupported provider: {}", llm_request.provider))),
            };

            let mut headers = reqwest::header::HeaderMap::new();
            headers.insert(
                reqwest::header::AUTHORIZATION,
                format!("Bearer {}", api_key).parse().unwrap(),
            );
            headers.insert(
                reqwest::header::CONTENT_TYPE,
                "application/json".parse().unwrap(),
            );

            let mut body = serde_json::json!({
                "model": llm_request.model,
                "messages": llm_request.messages,
            });

            if let Some(temp) = llm_request.temperature {
                body["temperature"] = temp.into();
            }
            if let Some(tools) = llm_request.tools {
                body["tools"] = tools.into();
            }

            let response = client
                .post(&url)
                .headers(headers)
                .json(&body)
                .send()
                .await
                .map_err(|e| EnclaveError::GenericError(format!("LLM API request failed: {e}")))?;

            let status = response.status();
            let response_body: Value = response
                .json()
                .await
                .map_err(|e| EnclaveError::GenericError(format!("Failed to parse LLM response: {e}")))?;

            if !status.is_success() {
                return Err(EnclaveError::GenericError(format!(
                    "LLM API error: {}",
                    response_body
                )));
            }

            let timestamp_ms = std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map_err(|e| EnclaveError::GenericError(format!("Time error: {e}")))?
                .as_millis() as u64;

            Ok(Json(to_signed_response(
                &state.eph_kp,
                response_body,
                timestamp_ms,
                IntentScope::LLMRequest,
            )))
        }
        IntentScope::ProxyRequest => {
            let mut payload_value = request.payload.data.clone();
            payload_value.as_object_mut().map(|obj| {
                obj.remove("request_type");
            });
            let proxy_request: ProxyRequest = serde_json::from_value(payload_value)
                .map_err(|e| EnclaveError::GenericError(format!("Invalid proxy request: {e}")))?;

            let proxy_keys_guard = PROXY_KEYS.read().await;
            let client = Client::new();

            let mut headers = reqwest::header::HeaderMap::new();
            for (key, value) in proxy_request.headers.iter() {
                let mut header_value = value.clone();
                
                for (pattern, key_id) in proxy_request.key_mapping.iter() {
                    if header_value.contains(pattern) {
                        if let Some(api_key) = proxy_keys_guard.get(key_id) {
                            header_value = header_value.replace(pattern, api_key);
                        }
                    }
                }
                
                headers.insert(
                    reqwest::header::HeaderName::from_bytes(key.as_bytes())
                        .map_err(|e| EnclaveError::GenericError(format!("Invalid header name: {e}")))?,
                    header_value.parse().map_err(|e| EnclaveError::GenericError(format!("Invalid header value: {e}")))?,
                );
            }

            let mut request_builder = match proxy_request.method.as_str() {
                "GET" => client.get(&proxy_request.url),
                "POST" => client.post(&proxy_request.url),
                "PUT" => client.put(&proxy_request.url),
                "DELETE" => client.delete(&proxy_request.url),
                "PATCH" => client.patch(&proxy_request.url),
                _ => return Err(EnclaveError::GenericError(format!("Unsupported method: {}", proxy_request.method))),
            };

            request_builder = request_builder.headers(headers);
            
            if let Some(body) = proxy_request.body {
                request_builder = request_builder.body(body);
            }

            let response = request_builder
                .send()
                .await
                .map_err(|e| EnclaveError::GenericError(format!("Proxy request failed: {e}")))?;

            let status_code = response.status().as_u16();
            let response_headers: HashMap<String, String> = response
                .headers()
                .iter()
                .map(|(k, v)| (k.to_string(), v.to_str().unwrap_or("").to_string()))
                .collect();
            let response_body = response
                .text()
                .await
                .map_err(|e| EnclaveError::GenericError(format!("Failed to read response body: {e}")))?;

            let proxy_response = ProxyResponse {
                status_code,
                headers: response_headers,
                body: response_body,
            };

            let timestamp_ms = std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map_err(|e| EnclaveError::GenericError(format!("Time error: {e}")))?
                .as_millis() as u64;

            let response_value = serde_json::to_value(proxy_response)
                .map_err(|e| EnclaveError::GenericError(format!("Failed to serialize response: {e}")))?;

            Ok(Json(to_signed_response(
                &state.eph_kp,
                response_value,
                timestamp_ms,
                IntentScope::ProxyRequest,
            )))
        }
        _ => Err(EnclaveError::GenericError(
            "Unsupported intent scope".to_string(),
        )),
    }
}

use axum::{
    routing::{get, post},
    Router,
};
use tokio::net::TcpListener;

#[derive(Debug, Serialize, Deserialize)]
pub struct PingResponse {
    pub message: String,
}

pub async fn ping() -> Json<PingResponse> {
    info!("Host init ping received");
    Json(PingResponse {
        message: "pong".to_string(),
    })
}

pub async fn spawn_host_init_server(state: Arc<AppState>) -> Result<(), EnclaveError> {
    let host_app = Router::new()
        .route("/ping", get(ping))
        .route("/seal/init_parameter_load", post(init_parameter_load))
        .route(
            "/seal/complete_parameter_load",
            post(complete_parameter_load),
        )
        .with_state(state);

    let host_listener = TcpListener::bind("0.0.0.0:3001")
        .await
        .map_err(|e| EnclaveError::GenericError(format!("Failed to bind host init server: {e}")))?;

    info!(
        "Host-only init server listening on {}",
        host_listener.local_addr().unwrap()
    );

    tokio::spawn(async move {
        axum::serve(host_listener, host_app.into_make_service())
            .await
            .expect("Host init server failed");
    });

    Ok(())
}

