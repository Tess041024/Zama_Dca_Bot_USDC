const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Swapper:", deployer.address);

  // 👉 Замінити на свій MockUSDC з деплою
  const MOCKUSDC_ADDRESS = "0xb4bC4a1c816240523090fF33eF9229b015937950";
  // 👉 Uniswap V2 Router на Sepolia (приклад Pancake fork або тестовий router)
  const UNISWAP_ROUTER = "0x9Ac64Cc6e4415144C455BD8E4837Fea55603e5c3"; // приклад

  // 👉 WETH токен в Sepolia
  const WETH_ADDRESS = "0xB4FBF271143F4FBf7B91A5ded31805e42b2208d6";

  // Підключаємо MockUSDC
  const MockUSDC = await ethers.getContractFactory("MockUSDC");
  const mockUSDC = MockUSDC.attach(MOCKUSDC_ADDRESS);

  // Баланс
  const balance = await mockUSDC.balanceOf(deployer.address);
  console.log("USDC balance:", ethers.formatUnits(balance, 6));

  // Approve
  const approveTx = await mockUSDC.approve(UNISWAP_ROUTER, ethers.parseUnits("50", 6));
  await approveTx.wait();
  console.log("✅ Approved 50 USDC to Uniswap Router");

  // Підключаємо Router
  const router = await ethers.getContractAt("IUniswapV2Router02", UNISWAP_ROUTER);

  // Своп USDC → WETH
  const amountIn = ethers.parseUnits("10", 6);
  const path = [MOCKUSDC_ADDRESS, WETH_ADDRESS];
  const deadline = Math.floor(Date.now() / 1000) + 60 * 10;

  const swapTx = await router.swapExactTokensForTokens(
    amountIn,
    0,
    path,
    deployer.address,
    deadline
  );
  await swapTx.wait();

  console.log("🚀 Swapped 10 USDC to WETH");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
