module secretagent::seal_policy;

use sui::tx_context::{Self, TxContext};
use sui::hash::blake2b256;
use enclave::enclave::Enclave;
use secretagent::app::APP;

const ENoAccess: u64 = 0;

public entry fun seal_approve(
    _id: vector<u8>,
    enclave: &Enclave<APP>,
    ctx: &TxContext
) {
    assert!(tx_context::sender(ctx).to_bytes() == pk_to_address(enclave.pk()), ENoAccess);
}

fun pk_to_address(pk: &vector<u8>): vector<u8> {
    let mut arr = vector[0u8];
    arr.append(*pk);
    let hash = blake2b256(&arr);
    hash
}

