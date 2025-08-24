
import { useState } from "react";
import {
useAccount,
useConnect,
useDisconnect,
useReadContract,
useWriteContract,
useChainId,
useSwitchChain,
usePublicClient,
} from "wagmi";
import { sepolia } from "wagmi/chains";
import {
keccak256,
encodePacked,
parseUnits,
formatUnits,
isAddress,
zeroAddress,
} from "viem";
import { BATCHER_ABI, ERC20_ABI } from "./abi.js";


// .env
const USDC_RAW = (import.meta.env.VITE_USDC_ADDRESS || "").trim();
const BATCHER_RAW = (import.meta.env.VITE_BATCHER_ADDRESS || "").trim();
const USDC = isAddress(USDC_RAW) ? USDC_RAW : undefined;
const BATCHER = isAddress(BATCHER_RAW) ? BATCHER_RAW : undefined;


const PAIR_KEY = (import.meta.env.VITE_PAIR_KEY_HEX || "").trim() ||
keccak256(encodePacked(["string"], ["USDC-ETH"]));


export default function App() {
const { address, isConnected } = useAccount();
const { disconnect } = useDisconnect();
const { writeContractAsync } = useWriteContract();
const publicClient = usePublicClient();


const { connect, connectors = [], isPending, error: connectError } = useConnect();
const chainId = useChainId();
const { switchChain, switchChainAsync } = useSwitchChain();


const [amount, setAmount] = useState("25");
const [status, setStatus] = useState("");


const { data: balUSDC } = useReadContract({
address: USDC,
abi: ERC20_ABI,
functionName: "balanceOf",
args: [address ?? zeroAddress],
query: { enabled: isConnected && !!address && !!USDC },
});


const { data: batchId } = useReadContract({
address: BATCHER,
abi: BATCHER_ABI,
functionName: "batchCounter",
args: [],
query: { enabled: isConnected && !!BATCHER },
});


const { data: claimAmt } = useReadContract({
address: BATCHER,
abi: BATCHER_ABI,
functionName: "claimable",
args: [batchId ?? 0n, address ?? zeroAddress],
query: { enabled: isConnected && !!BATCHER && !!address && (batchId ?? 0n) > 0n },
});


const step = async (label, fn) => {
setStatus(label + "…");
try {
const hash = await fn();
setStatus(`${label}: pending ${hash.slice(0, 10)}…`);
}