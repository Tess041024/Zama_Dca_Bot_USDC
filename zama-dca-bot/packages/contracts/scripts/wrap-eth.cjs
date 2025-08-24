const { ethers } = require("hardhat");
const WETH_ABI = [
  "function deposit() payable",
  "function balanceOf(address) view returns (uint256)"
];

async function main() {
  const [me] = await ethers.getSigners();
  const WETH = new ethers.Contract("0x7b79995e5f793A07Bc00c21412e50Ecae098E7f9", WETH_ABI, me);
  const tx = await WETH.deposit({ value: ethers.parseEther("0.02") }); // wrap 0.02 ETH
  await tx.wait();
  const bal = await WETH.balanceOf(me.address);
  console.log("WETH:", ethers.formatEther(bal));
}
main().catch(e => (console.error(e), process.exit(1)));
