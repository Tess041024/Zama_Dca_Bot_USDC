
import { createConfig, http } from "wagmi";
import { sepolia } from "wagmi/chains";
import { injected } from "@wagmi/connectors";


export const config = createConfig({
chains: [sepolia],
connectors: [injected({ target: "metaMask", shimDisconnect: true })],
transports: { [sepolia.id]: http(import.meta.env.VITE_RPC_URL) },
multiInjectedProviderDiscovery: false,
ssr: false,
});