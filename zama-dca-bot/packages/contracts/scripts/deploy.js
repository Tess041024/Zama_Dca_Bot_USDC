const hre = require("hardhat");
const path = require("path");
const fs = require("fs");
require("dotenv").config({ path: path.resolve(process.cwd(), "../../.env") });

async function main() {
  const USDC_ADDRESS = process.env.USDC_ADDRESS;
  const UNISWAP_ROUTER = process.env.UNISWAP_ROUTER;
  const WETH_ADDRESS = process.env.WETH_ADDRESS;
  const K_TARGET = parseInt(process.env.K_TARGET || "10");
  const TIMEOUT_SEC = parseInt(process.env.TIMEOUT_SEC || "300");
  const PAIR_KEY = hre.ethers.keccak256(
    hre.ethers.toUtf8Bytes(process.env.PAIR_KEY || "USDC-ETH")
  );

  // Deploy IntentVault
  const IntentVault = await hre.ethers.getContractFactory("IntentVault");
  const vault = await IntentVault.deploy(USDC_ADDRESS);
  await vault.waitForDeployment();
  const vaultAddress = await vault.getAddress();
  console.log("✅ IntentVault:", vaultAddress);

  // Deploy Batcher
  const Batcher = await hre.ethers.getContractFactory("Batcher");
  const batcher = await Batcher.deploy(
    USDC_ADDRESS,
    UNISWAP_ROUTER,
    vaultAddress,
    WETH_ADDRESS,
    PAIR_KEY,
    K_TARGET,
    TIMEOUT_SEC
  );
  await batcher.waitForDeployment();
  const batcherAddress = await batcher.getAddress();
  console.log("✅ Batcher:", batcherAddress);

  // Link Vault <-> Batcher
  const tx = await vault.setBatcher(batcherAddress);
  await tx.wait();
  console.log("🔗 Vault batcher set.");

  // Save addresses to deploy-addresses.json
  const savePath = path.resolve(__dirname, "../deploy-addresses.json");
  const addresses = { IntentVault: vaultAddress, Batcher: batcherAddress };
  fs.writeFileSync(savePath, JSON.stringify(addresses, null, 2));
  console.log(`💾 Saved addresses to ${savePath}`);
}

main().catch((err) => {
  console.error("❌ Deployment failed:", err);
  process.exit(1);
});