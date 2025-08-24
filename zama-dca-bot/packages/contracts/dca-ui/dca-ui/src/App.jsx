import { useState } from "react";
import {
  useAccount, useConnect, useDisconnect,
  useReadContract, useWriteContract,
} from "wagmi";
import { injected } from "wagmi/connectors";           // <-- ВАЖЛИВО: так у wagmi v2
import { keccak256, encodePacked, parseUnits, formatUnits, hexToBytes } from "viem";
import { BATCHER_ABI, ERC20_ABI } from "./abi.js";

const USDC    = (import.meta.env.VITE_USDC_ADDRESS || "").trim();
const BATCHER = (import.meta.env.VITE_BATCHER_ADDRESS || "").trim();
const PAIR_KEY = (() => {
  const v = (import.meta.env.VITE_PAIR_KEY_HEX || "").trim();
  if (v) return v;
  return keccak256(hexToBytes(encodePacked(["string"], ["USDC-ETH"])));
})();

export default function App() {
  const { connect } = useConnect();                     // конектор передаємо під час виклику
  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();
  const { writeContractAsync } = useWriteContract();

  const [amount, setAmount] = useState("25");
  const [status, setStatus] = useState("");

  const { data: balUSDC } = useReadContract({
    address: USDC,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: [address || "0x0000000000000000000000000000000000000000"],
    query: { enabled: isConnected && !!address },
  });

  const { data: batchId } = useReadContract({
    address: BATCHER,
    abi: BATCHER_ABI,
    functionName: "batchCounter",
    args: [],
    query: { enabled: isConnected },
  });

  const step = async (label, fn) => {
    setStatus(label + "…");
    try { const tx = await fn(); setStatus(label + " ✅"); return tx; }
    catch (e) { setStatus(label + " ❌: " + (e?.shortMessageString(e))); throw e; }
  };

  const onOpen = () => step("Open batch", () =>
    writeContractAsync({ address: BATCHER, abi: BATCHER_ABI, functionName: "openBatch", args: [PAIR_KEY] })
  );

  const onApprove = () => {
    const v = parseUnits(amount || "0", 6);
    return step("Approve USDC", () =>
      writeContractAsync({ address: USDC, abi: ERC20_ABI, functionName: "approve", args: [BATCHER, v] })
    );
  };

  const onContribute = () => {
    const v = parseUnits(amount || "0", 6);
    return step("Contribute", () =>
      writeContractAsync({ address: BATCHER, abi: BATCHER_ABI, functionName: "contribute", args: [PAIR_KEY, v] })
    );
  };

  const onExecute = () => step("Execute batch", () =>
    writeContractAsync({ address: BATCHER, abi: BATCHER_ABI, functionName: "executeBatch", args: [PAIR_KEY] })
  );

  const onClaim = () => step("Claim (last)", () =>
    writeContractAsync({ address: BATCHER, abi: BATCHER_ABI, functionName: "claim", args: [batchId ?? 1n] })
  );

  return (
    <div style={{ maxWidth: 720, margin: "40px auto", fontFamily: "Inter, system-ui" }}>
      <h1>DCA Batcher (Sepolia)</h1>

      {!isConnected ? (
        <button onClick={() => connect({ connector: injected() })}>Connect Wallet</button>
      ) : (
        <>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <span>Connected: {address}</span>
            <button onClick={() => disconnect()}>Disconnect</button>
          </div>

          <div style={{ marginTop: 12 }}>
            USDC balance: {balUSDC != null ? formatUnits(balUSDC, 6) : "…"}
          </div>

          <div style={{ marginTop: 20 }}>
            <label>
              Amount (USDC):{" "}
              <input value={amount} onChange={(e) => setAmount(e.target.value)} />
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
        </>
      )}
    </div>
  );
}