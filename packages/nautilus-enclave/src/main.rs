use axum::{
    routing::{get, post},
    Router,
};
use fastcrypto::ed25519::Ed25519KeyPair;
use fastcrypto::traits::KeyPair;
use nautilus_enclave::app::endpoints::*;
use nautilus_enclave::app::types::*;
use nautilus_enclave::common::*;
use rand::thread_rng;
use std::sync::Arc;
use tokio::net::TcpListener;
use tracing::info;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    tracing_subscriber::fmt::init();

    let eph_kp = Ed25519KeyPair::generate(&mut thread_rng());
    let state = Arc::new(AppState { eph_kp });

    let app = Router::new()
        .route("/process_data", post(process_data_handler))
        .route("/get_attestation", get(get_attestation))
        .with_state(state.clone());

    let listener = TcpListener::bind("0.0.0.0:3000").await?;
    info!("Public API server listening on {}", listener.local_addr()?);

    let host_state = state.clone();
    tokio::spawn(async move {
        let host_app = Router::new()
            .route("/seal/init_parameter_load", post(init_parameter_load))
            .route("/seal/complete_parameter_load", post(complete_parameter_load))
            .with_state(host_state);

        let host_listener = TcpListener::bind("0.0.0.0:3001").await
            .expect("Failed to bind host init server");
        info!("Host-only init server listening on {}", host_listener.local_addr().unwrap());

        axum::serve(host_listener, host_app.into_make_service())
            .await
            .expect("Host init server failed");
    });

    axum::serve(listener, app.into_make_service()).await?;
    Ok(())
}

async fn process_data_handler(
    axum::extract::State(state): axum::extract::State<Arc<AppState>>,
    axum::Json(request): axum::Json<serde_json::Value>,
) -> Result<axum::Json<serde_json::Value>, axum::http::StatusCode> {
    let intent_scope: IntentScope = serde_json::from_value(request["intent_scope"].clone())
        .map_err(|_| axum::http::StatusCode::BAD_REQUEST)?;

    match intent_scope {
        IntentScope::LLMRequest => {
            let llm_request: ProcessDataRequest<LLMRequest> = serde_json::from_value(request)
                .map_err(|_| axum::http::StatusCode::BAD_REQUEST)?;
            match process_llm(axum::extract::State(state), axum::Json(llm_request)).await {
                Ok(response) => Ok(axum::Json(serde_json::to_value(response).unwrap())),
                Err(e) => {
                    eprintln!("Error processing LLM request: {}", e);
                    Err(axum::http::StatusCode::INTERNAL_SERVER_ERROR)
                }
            }
        }
        IntentScope::ProxyRequest => {
            let proxy_request: ProcessDataRequest<ProxyRequest> = serde_json::from_value(request)
                .map_err(|_| axum::http::StatusCode::BAD_REQUEST)?;
            match process_proxy(axum::extract::State(state), axum::Json(proxy_request)).await {
                Ok(response) => Ok(axum::Json(serde_json::to_value(response).unwrap())),
                Err(e) => {
                    eprintln!("Error processing proxy request: {}", e);
                    Err(axum::http::StatusCode::INTERNAL_SERVER_ERROR)
                }
            }
        }
        IntentScope::StaticConfig => {
            Err(axum::http::StatusCode::NOT_IMPLEMENTED)
        }
    }
}

async fn get_attestation() -> axum::Json<serde_json::Value> {
    axum::Json(serde_json::json!({
        "message": "Attestation endpoint - PCR values should be returned here"
    }))
}

