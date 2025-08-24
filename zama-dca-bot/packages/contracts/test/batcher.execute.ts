import { expect } from "chai";
import { ethers, time } from "hardhat";

describe("Batcher: execute", function () {
  async function deployFixture() {
    const [owner, a, b] = await ethers.getSigners();

    const USDC = await ethers.getContractFactory("MockUSDC");
    const usdc = await USDC.deploy("USD Coin", "USDC", 6);
    await usdc.waitForDeployment();

    // Мок роутера з фіксованим conversion на виході (щоб totalOut > 0)
    const Router = await ethers.getContractFactory("MockRouter");
    const router = await Router.deploy(/* args якщо потрібні */);
    await router.waitForDeployment();

    const Vault = await ethers.getContractFactory("Vault");
    const vault = await Vault.deploy(/* args */);
    await vault.waitForDeployment();

    const kTarget = ethers.parseUnits("100", 6);
    const timeoutSec = 3600n;

    const Batcher = await ethers.getContractFactory("Batcher");
    const batcher = await Batcher.deploy(await usdc.getAddress(), await vault.getAddress(), kTarget, timeoutSec);
    await batcher.waitForDeployment();

    // NOTE: якщо Batcher потребує сетап роутера — встанови його
    // await batcher.setRouter(await router.getAddress());

    // Підготуємо внески
    const fund = async (who: any, amt: bigint) => {
      await usdc.mint(who.address, amt);
      await usdc.connect(who).approve(await batcher.getAddress(), amt);
      await batcher.connect(who).contribute(amt);
    };

    return { owner, a, b, usdc, router, vault, batcher, kTarget, timeoutSec, fund };
  }

  it("fails execute when totalIn == 0", async function () {
    const { batcher } = await deployFixture();
    await expect(batcher.execute()).to.be.reverted; // NOTE: додай .withMessage(...) якщо є
  });

  it("executes when kTarget is reached", async function () {
    const { a, b, batcher, kTarget, fund } = await deployFixture();

    // два внески сумою >= kTarget
    await fund(a, ethers.parseUnits("60", 6));
    await fund(b, ethers.parseUnits("40", 6)); // totalIn = 100

    const tx = await batcher.execute();
    await expect(tx).to.emit(batcher, "BatchExecuted");

    const executed = await batcher.executed();
    const totalOut = await batcher.totalOut();

    expect(executed).to.equal(true);
    expect(totalOut).to.be.gt(0n);
  });

  it("executes when timeout passed even if < kTarget", async function () {
    const { a, batcher, timeoutSec, fund } = await deployFixture();

    await fund(a, ethers.parseUnits("10", 6)); // < kTarget

    // промотати час
    await time.increase(timeoutSec + 1n);

    const tx = await batcher.execute();
    await expect(tx).to.emit(batcher, "BatchExecuted");

    expect(await batcher.executed()).to.equal(true);
    expect(await batcher.totalOut()).to.be.gt(0n);
  });

  it("reverts if neither kTarget nor timeout reached", async function () {
    const { a, batcher, fund } = await deployFixture();

    await fund(a, ethers.parseUnits("10", 6)); // < kTarget
    await expect(batcher.execute()).to.be.reverted; // умови не виконані
  });
});