# Simplified Staking on BSC Testnet

This project adds a simple staking system where users stake a chosen BEP-20 token and earn a fixed 1% ROI per 24 hours on their principal. A 0.5% referral reward from each deposit is paid immediately to the referrer. Users can only claim ROI once every 24 hours; unclaimed full-day periods accrue and are paid when claimed.

## Contract

- `contracts/Staking.sol` — core staking logic
- `contracts/MockBEP20.sol` — simple ERC20 for local testing

Key details:
- Token is provided in the constructor; works with any BEP-20 (ERC20) token.
- Daily ROI: 1% (100 basis points), paid on principal (non-compounding).
- Referral: 0.5% of the deposit, paid out immediately to referrer; deducted from the depositor's net staked amount.
- Claiming: one claim per 24h minimum; if multiple days have passed, rewards for all full days are paid in one claim.
- Optional unstake with no lock (not required but included for convenience).

Assumptions:
- Referral reward is deducted from the deposit (no external funding needed on deposit).
- ROI payouts require the contract to have enough tokens. Fund the contract (treasury) to cover rewards.

## BSC Testnet config (example)

Add the following to `hardhat.config.js` (replace keys as needed):

```js
networks: {
  bsctestnet: {
    url: "https://data-seed-prebsc-1-s1.binance.org:8545/",
    chainId: 97,
    accounts: [process.env.PRIVATE_KEY],
  }
},
``` 

## Deploy with Ignition

- Module: `ignition/modules/Staking.js`
- Use an existing token address:

```bash
npx hardhat ignition deploy ./ignition/modules/Staking.js \
  --parameters.tokenAddress <BEP20_ADDRESS> \
  --network bsctestnet
```

- Or deploy a mock token locally (no tokenAddress param required):

```bash
npx hardhat node
npx hardhat ignition deploy ./ignition/modules/Staking.js --network localhost
```

## Interactions

1. Approve tokens to staking contract
2. Stake: `stake(amount, referrer)`
3. Claim after 24h: `claim()`
4. Optional unstake: `unstake(amount)`
5. View pending: `pendingRewards(user)`

## Tests

Run:

```bash
npx hardhat test
```

Covers:
- Referral payout and net principal
- Claim timing and accrual over days
- Self-referral ignored
- Unstake flow

## Security Notes

- Uses OpenZeppelin SafeERC20 and ReentrancyGuard.
- Includes `rescue()` for owner to recover tokens.
- This is a simplified demo and has no fee management or complex accounting; audit before production.
