import { expect } from "chai";
import { ethers } from "hardhat";

describe("Batcher: contribute", function () {
  async function deployFixture() {
    const [owner, user] = await ethers.getSigners();

    // NOTE: підстав свій конструктор для MockUSDC
    const USDC = await ethers.getContractFactory("MockUSDC");
    const usdc = await USDC.deploy("USD Coin", "USDC", 6);
    await usdc.waitForDeployment();

    // NOTE: якщо у тебе є MockRouter / Vault — задій їх тут або передай у Batcher
    const Vault = await ethers.getContractFactory("Vault");
    const vault = await Vault.deploy(/* args якщо потрібні */);
    await vault.waitForDeployment();

    const Batcher = await ethers.getContractFactory("Batcher");
    // Приклад: (usdc, vault, kTarget, timeoutSec)
    const kTarget =  ethers.parseUnits("100", 6);
    const timeoutSec = 3600n;
    const batcher = await Batcher.deploy(await usdc.getAddress(), await vault.getAddress(), kTarget, timeoutSec);
    await batcher.waitForDeployment();

    return { owner, user, usdc, vault, batcher };
  }

  it("accepts positive contribution and rejects zero", async function () {
    const { user, usdc, batcher } = await deployFixture();

    // mint -> approve
    const amount = ethers.parseUnits("25", 6);
    await usdc.mint(user.address, amount);
    await usdc.connect(user).approve(await batcher.getAddress(), amount);

    // ZERO: має зафейлитися
    await expect(batcher.connect(user).contribute(0)).to.be.reverted; // NOTE: додай .withMessage(...) якщо є

    // POSITIVE: має пройти
    await expect(batcher.connect(user).contribute(amount)).to.emit(usdc, "Transfer");

    // перевірити totalIn та мапу внесків
    const totalIn = await batcher.totalIn();
    const contrib = await batcher.contributions(user.address);

    expect(totalIn).to.equal(amount);
    expect(contrib).to.equal(amount);
  });
});