module secretagent::project;

use sui::object::{Self, UID, ID};
use sui::tx_context::{Self, TxContext};
use std::string::{Self, String};

public struct Project has key {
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

public fun get_owner(project: &Project): address {
    project.owner
}

