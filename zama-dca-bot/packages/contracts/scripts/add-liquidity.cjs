const { ethers } = require("hardhat");

const ERC20_ABI = [
  "function approve(address,uint256) returns (bool)",
  "function balanceOf(address) view returns (uint256)"
];
const V2_ROUTER_ABI = [
  "function addLiquidity(address tokenA, address tokenB, uint amountADesired, uint amountBDesired, uint amountAMin, uint amountBMin, address to, uint deadline) returns (uint amountA, uint amountB, uint liquidity)"
];

async function main() {
  const [me] = await ethers.getSigners();

  const USDC = "0xb4bC4a1c816240523090fF33eF9229b015937950";
  const WETH = "0x7b79995e5f793A07Bc00c21412e50Ecae098E7f9";
  const ROUTER = "0xeE567Fe1712Faf6149d80dA1E6934E354124CfE3";

  const usdc = new ethers.Contract(USDC, ERC20_ABI, me);
  const weth = new ethers.Contract(WETH, ERC20_ABI, me);
  const router = new ethers.Contract(ROUTER, V2_ROUTER_ABI, me);

  const amtUSDC = ethers.parseUnits("100", 6); // 100 USDC
  const amtWETH = ethers.parseEther("0.01");   // 0.01 WETH

  // Approve
  await (await usdc.approve(ROUTER, amtUSDC)).wait();
  await (await weth.approve(ROUTER, amtWETH)).wait();

  const deadline = Math.floor(Date.now() / 1000) + 600;
  const tx = await router.addLiquidity(
    USDC,
    WETH,
    amtUSDC,
    amtWETH,
    0, // min A
    0, // min B
    me.address,
    deadline
  );
  const rcpt = await tx.wait();
  console.log("✅ Liquidity added. Tx:", rcpt.hash);
}
main().catch(e => (console.error(e), process.exit(1)));
