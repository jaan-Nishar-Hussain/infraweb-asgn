# Simplified Staking (BEP‑20)

This repository contains a minimal staking system where users stake a chosen BEP‑20 token and earn a fixed 1% ROI per 24 hours on their principal. A 0.5% referral reward from each deposit is paid immediately to the referrer. Users can claim once every 24 hours; unclaimed full days accrue and are paid when claimed.

## Features
- Stake any BEP‑20 selected at deployment
- ROI: 1% per 24h on principal (non‑compounding)
- Referral: 0.5% of deposit paid instantly to referrer
- Claim gating: one claim per 24h; multiple days accrue

## Contracts
- `contracts/Staking.sol` — core staking logic (SafeERC20, ReentrancyGuard, Ownable)
- `contracts/MockBEP20.sol` — simple mintable token for testing

## Deploy

Local:
```bash

npx hardhat node
# new terminal
npx hardhat run --network localhost scripts/deploy_staking.js
```

BSC Testnet:
1) Create `.env` from `.env.example` and set `PRIVATE_KEY`
2) Run one of:
```bash
# Deploy mock token + staking
npx hardhat run --network bsctestnet scripts/deploy_staking.js

# Or deploy staking for an existing token
npx hardhat ignition deploy ./ignition/modules/Staking.js \
	--parameters.tokenAddress <BEP20_ADDRESS> \
	--network bsctestnet
```

Deployed addresses are saved to `deployments/<network>.json`.

## Test
```bash
npx hardhat test
```
Covers stake with referral, 24h claim gating and accrual, and unstake.

## Notes
- The staking contract must hold enough tokens to pay ROI. Fund it as needed.
- Referral is deducted from the depositor’s amount; principal is net of the referral fee.
