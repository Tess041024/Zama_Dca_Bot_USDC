const fs = require("fs");
const path = require("path");
const hre = require("hardhat");


async function main() {
const [minter] = await hre.ethers.getSigners();
const file = path.join(__dirname, "..", "deploy-addresses.json");
const { MockUSDC } = JSON.parse(fs.readFileSync(file, "utf8"));
if (!MockUSDC) throw new Error("MockUSDC not found");


const usdc = await hre.ethers.getContractAt("MockUSDC", MockUSDC);


const amount = hre.ethers.parseUnits("1000", 6); // 1000 USDC
const tx = await usdc.mint(minter.address, amount);
await tx.wait();
console.log("Minted", amount.toString(), "to", minter.address);
}


main().catch((e) => { console.error(e); process.exit(1); });