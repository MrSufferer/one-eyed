module secretagent::billing;

use sui::event;
use sui::object::ID;
use sui::tx_context::{Self, TxContext};

const COST_LLM_BASE: u64 = 5000000;
const COST_PROXY_BASE: u64 = 2000000;
const COST_PER_TOKEN: u64 = 100;

public struct RequestProcessed has copy, drop {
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

