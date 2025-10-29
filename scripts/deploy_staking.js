const { ethers, network } = require("hardhat");
const fs = require("fs");
const path = require("path");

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

  // write addresses to deployments/<network>.json
  try {
    const outDir = path.join(__dirname, "..", "deployments");
    if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
    const outPath = path.join(outDir, `${network.name}.json`);
    const data = {
      network: network.name,
      deployer: deployer.address,
      token: await mock.getAddress(),
      staking: await staking.getAddress(),
      funded: fund.toString(),
      timestamp: Math.floor(Date.now() / 1000),
    };
    fs.writeFileSync(outPath, JSON.stringify(data, null, 2));
    console.log("Saved:", outPath);
  } catch (e) {
    console.warn("Could not save deployments file:", e.message || e);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
