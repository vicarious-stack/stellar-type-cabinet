#![no_std]

use soroban_sdk::{contract, contractimpl, symbol_short, Env};

#[contract]
pub struct TypeCabinetProof;

#[contractimpl]
impl TypeCabinetProof {
    pub fn __constructor(env: Env) {
        env.storage().persistent().set(&symbol_short!("TideRoom"), &1u32);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use soroban_sdk::{Bytes, String};

    #[test]
    fn constructor_seeds_only_the_persistent_symbol() {
        let env = Env::default();
        let contract = env.register(TypeCabinetProof, ());
        env.as_contract(&contract, || {
            let persistent = env.storage().persistent();
            assert_eq!(persistent.get::<_, u32>(&symbol_short!("TideRoom")), Some(1));
            assert!(!persistent.has(&String::from_str(&env, "TideRoom")));
            assert!(!persistent.has(&Bytes::from_slice(&env, b"TideRoom")));
            assert!(!env.storage().temporary().has(&symbol_short!("TideRoom")));
        });
    }
}
