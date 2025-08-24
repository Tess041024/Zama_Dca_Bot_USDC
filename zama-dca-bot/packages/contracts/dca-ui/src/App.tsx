import { useState } from "react";
import { useAccount, useConnect, useDisconnect, useReadContract, useWriteContract, readContract } from "wagmi";
import { InjectedConnector } from "wagmi/connectors/injected";
import { keccak256, encodePacked, parseUnits, formatUnits, hexToBytes } from "viem";
import { BATCHER_ABI, ERC20_ABI } from "./abi";

const USDC = (import.meta.env.VITE_USDC_ADDRESS || "").trim() as `0x${string}`;
const BATCHER = (import.meta.env.VITE_BATCHER_ADDRESS || "").trim() as `0x${string}`;
const PAIR_KEY = (() => {
  const v = (import.meta.env.VITE_PAIR_KEY_HEX || "").trim();
  if (v) return v as `0x${string}`;
  return keccak256(hexToBytes(encodePacked(["string"], ["USDC-ETH"])));
})();

export default function App() {
  const { connect } = useConnect({ connector: new InjectedConnector() });
  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();
  const { writeContractAsync } = useWriteContract();
  const [amount, setAmount] = useState("25");
  const [status, setStatus] = useState<string>("");

  const { data: balUSDC } = useReadContract({
    address: USDC,
    abi: ERC20_ABI as any,
    functionName: "balanceOf",
    args: [address || "0x0000000000000000000000000000000000000000"],
    query: { enabled: isConnected && !!address },
  });

  const step = async (label: string, fn: () => Promise<any>) => {
    setStatus(label + "…");
    try { const tx = await fn(); setStatus(label + " ✅"); return tx; }
    catch (e:any) { setStatus(label + " ❌: " + (e?.shortMessage || e?.message || e)); throw e; }
  };

  const onOpen = () => step("Open batch", () => writeContractAsync({ address: BATCHER, abi: BATCHER_ABI as any, functionName: "openBatch", args: [PAIR_KEY] }));

  const onApprove = () => {
    const v = parseUnits(amount || "0", 6);
    return step("Approve USDC", () => writeContractAsync({ address: USDC, abi: ERC20_ABI as any, functionName: "approve", args: [BATCHER, v] }));
  };

  const onContribute = () => {
    const v = parseUnits(amount || "0", 6);
    return step("Contribute", () => writeContractAsync({ address: BATCHER, abi: BATCHER_ABI as any, functionName: "contribute", args: [PAIR_KEY, v] }));
  };

  const onExecute = () => step("Execute batch", () => writeContractAsync({ address: BATCHER, abi: BATCHER_ABI as any, functionName: "executeBatch", args: [PAIR_KEY] }));

  const onClaim = async () => {
    const batchId = (await readContract({ address: BATCHER, abi: BATCHER_ABI as any, functionName: "batchCounter" })) as unknown as bigint;
    return step("Claim", () => writeContractAsync({ address: BATCHER, abi: BATCHER_ABI as any, functionName: "claim", args: [batchId] }));
  };

  return (
    <div style={{ maxWidth: 700, margin: "40px auto", fontFamily: "Inter, system-ui" }}>
      <h1>DCA Batcher (Sepolia)</h1>
      {!isConnected ? (
        <button onClick={() => connect()}>Connect Wallet</button>
      ) : (
        <div>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <span>Connected: {address}</span>
            <button onClick={() => disconnect()}>Disconnect</button>
          </div>

          <div style={{ marginTop: 16 }}>USDC balance: {balUSDC ? formatUnits(balUSDC as bigint, 6) : "…"}</div>

          <div style={{ marginTop: 24 }}>
            <label>
              Amount (USDC):
              <input value={amount} onChange={(e) => setAmount(e.target.value)} style={{ marginLeft: 8 }} />
            </label>
          </div>

          <div style={{ marginTop: 16, display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button onClick={onOpen}>Open</button>
            <button onClick={onApprove}>Approve</button>
            <button onClick={onContribute}>Contribute</button>
            <button onClick={onExecute}>Execute</button>
            <button onClick={onClaim}>Claim (last)</button>
          </div>

          <div style={{ marginTop: 16, minHeight: 24 }}>{status}</div>
        </div>
      )}
    </div>
  );
}
