const fs = require("fs");
const path = require("path");
const hre = require("hardhat");


async function main() {
const [deployer] = await hre.ethers.getSigners();
console.log("Deployer:", deployer.address);


const MockUSDC = await hre.ethers.getContractFactory("MockUSDC");
const usdc = await MockUSDC.deploy();
await usdc.waitForDeployment();


const addr = await usdc.getAddress();
console.log("MockUSDC:", addr);


// write addresses
const file = path.join(__dirname, "..", "deploy-addresses.json");
let json = {};
if (fs.existsSync(file)) json = JSON.parse(fs.readFileSync(file, "utf8"));
json.MockUSDC = addr;
fs.writeFileSync(file, JSON.stringify(json, null, 2));
console.log("Saved:", file);
}


main().catch((e) => { console.error(e); process.exit(1); });