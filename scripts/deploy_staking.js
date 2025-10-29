const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deployer:", deployer.address);

  const Mock = await ethers.getContractFactory("MockBEP20");
  const initialSupply = ethers.parseEther("1000000");
  const mock = await Mock.deploy("Mock Token", "MOCK", initialSupply, deployer.address);
  await mock.waitForDeployment();
  console.log("MockBEP20 deployed:", await mock.getAddress());

  const Staking = await ethers.getContractFactory("Staking");
  const staking = await Staking.deploy(await mock.getAddress(), deployer.address);
  await staking.waitForDeployment();
  console.log("Staking deployed:", await staking.getAddress());

  // Optionally fund the staking contract with ROI tokens
  const fund = ethers.parseEther("100000");
  await (await mock.transfer(await staking.getAddress(), fund)).wait();
  console.log("Funded staking with:", fund.toString(), "tokens");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
