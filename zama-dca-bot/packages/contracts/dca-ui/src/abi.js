import { parseAbi } from "viem";


export const ERC20_ABI = parseAbi([
"function balanceOf(address) view returns (uint256)",
"function approve(address spender, uint256 value) returns (bool)",
]);


export const BATCHER_ABI = parseAbi([
"function openBatch(bytes32 pair)",
"function contribute(bytes32 pair, uint256 amount)",
"function executeBatch(bytes32 pair)",
"function batchCounter() view returns (uint256)",
"function claim(uint256 batchId)",
"function claimable(uint256,address) view returns (uint256)",
]);