const fs = require("fs");
const path = require("path");
const hre = require("hardhat");


async function main() {
const [signer] = await hre.ethers.getSigners();
console.log("Signer:", signer.address);


const file = path.join(__dirname, "..", "deploy-addresses.json");
const { MockUSDC, Batcher, pairKey } = JSON.parse(fs.readFileSync(file, "utf8"));


const usdc = await hre.ethers.getContractAt("MockUSDC", MockUSDC, signer);
const batcher = await hre.ethers.getContractAt("Batcher", Batcher, signer);


// approve 100 USDC
const approveAmt = hre.ethers.parseUnits("100", 6);
await (await usdc.approve(Batcher, approveAmt)).wait();
console.log("Approved 100 USDC");


// open
await (await batcher.openBatch(pairKey)).wait();
console.log("Batch opened");


// contribute 50 USDC
const contribAmt = hre.ethers.parseUnits("50", 6);
await (await batcher.contribute(pairKey, contribAmt)).wait();
console.log("Contributed 50 USDC");


// execute
await (await batcher.executeBatch(pairKey)).wait();
console.log("Executed");


// claim
const id = await batcher.batchCounter();
await (await batcher.claim(id)).wait();
console.log("Claimed batch", id.toString());
}


main().catch((e) => { console.error(e); process.exit(1); });