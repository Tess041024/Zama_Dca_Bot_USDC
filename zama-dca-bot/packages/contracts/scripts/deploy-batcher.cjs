const fs = require("fs");
const path = require("path");
const hre = require("hardhat");


const {
UNISWAP_V2_ROUTER,
WETH,
K_TARGET = "1",
TIMEOUT_SEC = "120",
PAIR_KEY_HEX,
} = process.env;


async function main() {
const [deployer] = await hre.ethers.getSigners();
console.log("Deployer:", deployer.address);


// load USDC from file
const file = path.join(__dirname, "..", "deploy-addresses.json");
if (!fs.existsSync(file)) throw new Error("deploy-addresses.json not found (deploy MockUSDC first)");
const addrs = JSON.parse(fs.readFileSync(file, "utf8"));
const USDC = addrs.MockUSDC;
if (!USDC) throw new Error("MockUSDC address missing in deploy-addresses.json");


const pairKey = PAIR_KEY_HEX?.trim() || hre.ethers.id("USDC-ETH");


const Batcher = await hre.ethers.getContractFactory("Batcher");
const batcher = await Batcher.deploy(
USDC,
UNISWAP_V2_ROUTER,
hre.ethers.ZeroAddress, // vault unused in MVP
WETH,
pairKey,
BigInt(K_TARGET),
BigInt(TIMEOUT_SEC)
);
await batcher.waitForDeployment();


const addr = await batcher.getAddress();
console.log("Batcher:", addr);


addrs.Batcher = addr;
addrs.UniswapV2Router = UNISWAP_V2_ROUTER;
addrs.WETH = WETH;
addrs.pairKey = pairKey;
fs.writeFileSync(file, JSON.stringify(addrs, null, 2));
console.log("Saved:", file);
}


main().catch((e) => { console.error(e); process.exit(1); });