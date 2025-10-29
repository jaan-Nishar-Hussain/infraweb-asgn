const { time, loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { expect } = require("chai");

describe("Staking", function () {
  async function deployFixture() {
    const [owner, alice, bob, carol] = await ethers.getSigners();

    const Mock = await ethers.getContractFactory("MockBEP20");
    const initialSupply = ethers.parseEther("1000000");
    const mock = await Mock.deploy("Mock Token", "MOCK", initialSupply, owner.address);

    const Staking = await ethers.getContractFactory("Staking");
    const staking = await Staking.deploy(mock.getAddress(), owner.address);

    // Fund ROI pool (owner transfers some tokens to staking contract)
    await mock.transfer(await staking.getAddress(), ethers.parseEther("100000"));

    // Distribute tokens to test users
    await mock.transfer(alice.address, ethers.parseEther("1000"));
    await mock.transfer(bob.address, ethers.parseEther("1000"));

    return { owner, alice, bob, carol, mock, staking };
  }

  it("stakes with referral and pays 0.5% to referrer, nets principal", async function () {
    const { alice, bob, mock, staking } = await loadFixture(deployFixture);

    const amount = ethers.parseEther("100");
    await mock.connect(alice).approve(await staking.getAddress(), amount);

    const refFee = amount * 5n / 1000n; // 0.5%

    await expect(staking.connect(alice).stake(amount, bob.address))
      .to.emit(staking, "Staked").withArgs(alice.address, amount, amount - refFee, bob.address, refFee);

    // Referrer got fee
    expect(await mock.balanceOf(bob.address)).to.equal(ethers.parseEther("1000") + refFee);

    // Principal tracked net of fee
    const user = await staking.users(alice.address);
    expect(user.principal).to.equal(amount - refFee);
  });

  it("does not allow self-referral and accrues full-day ROI", async function () {
    const { alice, mock, staking } = await loadFixture(deployFixture);
    const amount = ethers.parseEther("200");
    await mock.connect(alice).approve(await staking.getAddress(), amount);
    await staking.connect(alice).stake(amount, alice.address); // self-ref ignored

    const oneDay = 24 * 60 * 60;
    await time.increase(oneDay * 2 + 10); // 2 days elapsed

    const before = await mock.balanceOf(alice.address);
    await expect(staking.connect(alice).claim())
      .to.emit(staking, "Claimed");

    const after = await mock.balanceOf(alice.address);
    // 1% per day of principal (no referral deduction), over 2 days
    const user = await staking.users(alice.address);
    const rewardPerDay = user.principal * 100n / 10000n; // 1%
    const expected = rewardPerDay * 2n;
    expect(after - before).to.equal(expected);
  });

  it("reverts claim if called too soon and enforces 24h window", async function () {
    const { alice, mock, staking } = await loadFixture(deployFixture);
    const amount = ethers.parseEther("50");
    await mock.connect(alice).approve(await staking.getAddress(), amount);
    await staking.connect(alice).stake(amount, ethers.ZeroAddress);

    // Too soon
    await expect(staking.connect(alice).claim()).to.be.revertedWith("too soon");

    // After 1 day works
    await time.increase(24 * 60 * 60);
    await expect(staking.connect(alice).claim()).to.emit(staking, "Claimed");

    // Claim again before 24h should fail
    await expect(staking.connect(alice).claim()).to.be.revertedWith("too soon");
  });

  it("allows unstake of principal", async function () {
    const { alice, mock, staking } = await loadFixture(deployFixture);
    const amount = ethers.parseEther("30");
    await mock.connect(alice).approve(await staking.getAddress(), amount);
    await staking.connect(alice).stake(amount, ethers.ZeroAddress);

    const half = ethers.parseEther("10");
    await expect(staking.connect(alice).unstake(half)).to.emit(staking, "Unstaked");
    const user = await staking.users(alice.address);
    expect(user.principal).to.equal(amount - half);
  });
});
