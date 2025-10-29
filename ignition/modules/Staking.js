// Hardhat Ignition module for deploying MockBEP20 (optional) and Staking
const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");

module.exports = buildModule("StakingModule", (m) => {
  // Either pass an existing token address or deploy a mock (for local/testing)
  const tokenAddress = m.getParameter("tokenAddress", undefined);
  let token;

  if (tokenAddress) {
    token = m.contractAt("MockBEP20", tokenAddress); // type only; ABI-compatible ERC20
  } else {
    const name = m.getParameter("name", "Mock Token");
    const symbol = m.getParameter("symbol", "MOCK");
    const initialSupply = m.getParameter("initialSupply", 10n ** 24n); // 1,000,000 tokens with 18 decimals
    const recipient = m.getAccount(0);
    token = m.contract("MockBEP20", [name, symbol, initialSupply, recipient]);
  }

  const owner = m.getAccount(0);
  const staking = m.contract("Staking", [token, owner]);

  return { token, staking };
});
