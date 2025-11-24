module secretagent::agent;

use sui::object::{Self, UID, ID};
use sui::tx_context::{Self, TxContext};
use std::string::{Self, String};
use secretagent::project::Project;

const STATUS_PENDING: u8 = 0;
const STATUS_ENABLED: u8 = 1;
const STATUS_PAUSED: u8 = 2;
const STATUS_DISABLED: u8 = 3;

public struct Agent has key {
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

public fun pause(agent: &mut Agent) {
    agent.status = STATUS_PAUSED;
}

public fun disable(agent: &mut Agent) {
    agent.status = STATUS_DISABLED;
}

public fun is_enabled(agent: &Agent): bool {
    agent.status == STATUS_ENABLED
}

public fun get_project_id(agent: &Agent): ID {
    agent.project_id
}

public fun get_agent_address(agent: &Agent): address {
    agent.agent_address
}

public fun get_status(agent: &Agent): u8 {
    agent.status
}

