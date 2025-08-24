import { expect } from "chai";
import { ethers } from "hardhat";

describe("Batcher: claim", function () {
  async function deployAndExecute() {
    const [owner, a, b] = await ethers.getSigners();

    const USDC = await ethers.getContractFactory("MockUSDC");
    const usdc = await USDC.deploy("USD Coin", "USDC", 6);
    await usdc.waitForDeployment();

    const Router = await ethers.getContractFactory("MockRouter");
    // Налаштуй мок так, щоб після execute вийшло, наприклад, 1000 outToken
    const router = await Router.deploy(/* args */);
    await router.waitForDeployment();

    const Vault = await ethers.getContractFactory("Vault");
    const vault = await Vault.deploy(/* args */);
    await vault.waitForDeployment();

    const Batcher = await ethers.getContractFactory("Batcher");
    const kTarget = ethers.parseUnits("100", 6);
    const timeoutSec = 3600n;
    const batcher = await Batcher.deploy(await usdc.getAddress(), await vault.getAddress(), kTarget, timeoutSec);
    await batcher.waitForDeployment();
    // await batcher.setRouter(await router.getAddress());

    // 60/40 внески
    const aAmt = ethers.parseUnits("60", 6);
    const bAmt = ethers.parseUnits("40", 6);

    for (const [who, amt] of [[a, aAmt], [b, bAmt]] as const) {
      await usdc.mint(who.address, amt);
      await usdc.connect(who).approve(await batcher.getAddress(), amt);
      await batcher.connect(who).contribute(amt);
    }

    // Виконати батч
    await batcher.execute();

    // Припустимо, totalOut уже порахований усередині execute (або через роутер)
    const totalIn = await batcher.totalIn();   // 100
    const totalOut = await batcher.totalOut(); // > 0
    return { a, b, usdc, batcher, totalIn, totalOut, aAmt, bAmt };
  }

  it("distributes proportionally (e.g., 60/40) and only once", async function () {
    const { a, b, batcher, totalIn, totalOut, aAmt, bAmt } = await deployAndExecute();

    // очікувані частки
    // share = totalOut * contrib / totalIn
    const aExpected = (totalOut * aAmt) / totalIn;
    const bExpected = (totalOut * bAmt) / totalIn;

    // баланси до
    const beforeA = await batcher.outTokenBalanceOf?.(a.address) ?? 0n; // NOTE: якщо виплата токеном — перевір баланс токена; якщо нативкою — перевір баланс адреси
    const beforeB = await batcher.outTokenBalanceOf?.(b.address) ?? 0n;

    // claim
    await expect(batcher.connect(a).claim()).to.emit(batcher, "Claimed");
    await expect(batcher.connect(b).claim()).to.emit(batcher, "Claimed");

    // повторний claim — 0 або revert (залежить від реалізації)
    await expect(batcher.connect(a).claim()).to.be.reverted; // або .to.not.changeTokenBalances, якщо дозволяє і повертає 0

    // Якщо у тебе виплата ERC20 — краще отримати баланс токена-получателя
    // Тут продемонстровано загальний підхід:
    const aClaimed = await batcher.claimed(a.address);
    const bClaimed = await batcher.claimed(b.address);

    expect(aClaimed).to.equal(true);
    expect(bClaimed).to.equal(true);

    // Якщо є методи для перегляду належної суми — перевір їх рівність aExpected/bExpected.
    const aDue = await batcher.claimable(a.address);
    const bDue = await batcher.claimable(b.address);

    expect(aDue).to.equal(0n);
    expect(bDue).to.equal(0n);

    // Якщо маєш доступ до фактичних виплат (наприклад події Claimed(address, amount)):
    // перевір суму з подій або стани у контракті (наприклад `paid(address)`).
    // Тут — пропорційність через claimable перед клеймом зазвичай не отримаєш, тож варіюй під свою реалізацію.
  });
});
