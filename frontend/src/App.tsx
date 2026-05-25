import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#fcd34d";

const ABI = [
  { name: "ask", type: "function", stateMutability: "nonpayable", inputs: [{ name: "title", type: "string" }, { name: "description", type: "string" }, { name: "category", type: "string" }, { name: "goal", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "support", type: "function", stateMutability: "payable", inputs: [{ name: "requestId", type: "uint256" }, { name: "message", type: "string" }], outputs: [] },
  { name: "close", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getRequest", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "requester", type: "address" }, { name: "title", type: "string" }, { name: "description", type: "string" }, { name: "category", type: "string" }, { name: "goal", type: "uint256" }, { name: "raised", type: "uint256" }, { name: "closed", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getRecent", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ type: "tuple[]", components: [{ name: "requester", type: "address" }, { name: "title", type: "string" }, { name: "description", type: "string" }, { name: "category", type: "string" }, { name: "goal", type: "uint256" }, { name: "raised", type: "uint256" }, { name: "closed", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyRequests", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "totalRequests", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};

type Req = { requester: string; title: string; description: string; category: string; goal: bigint; raised: bigint; closed: boolean };

function ReqCard({ req, idx }: { req: Req; idx: number }) {
  const [amt, setAmt] = useState("0.01"); const [msg, setMsg] = useState(""); const [showSupport, setShowSupport] = useState(false);
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  const pct = req.goal > 0n ? Math.min(100, Number(req.raised * 100n / req.goal)) : 0;
  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontWeight: 700 }}>{req.title}</span>
        <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 12, background: "#1e2533", color: "#94a3b8" }}>{req.category}</span>
      </div>
      <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 8 }}>{req.description}</div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
        <span style={{ color: ACCENT }}>{formatEther(req.raised)} raised</span>
        <span style={{ color: "#64748b" }}>Goal: {formatEther(req.goal)} ETH</span>
      </div>
      <div style={{ height: 6, borderRadius: 3, background: "#1e2533", overflow: "hidden", marginBottom: 12 }}>
        <div style={{ height: "100%", width: `${pct}%`, background: ACCENT }} />
      </div>
      {!req.closed && (
        showSupport ? (
          <div>
            <input type="number" style={s.input} value={amt} onChange={e => setAmt(e.target.value)} placeholder="ETH amount" step="0.001" />
            <input style={s.input} value={msg} onChange={e => setMsg(e.target.value)} placeholder="Encouragement message..." />
            <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => { writeContract({ address: ADDR, abi: ABI, functionName: "support", args: [BigInt(idx), msg], value: parseEther(amt || "0") }); setShowSupport(false); }} disabled={isPending || isLoading}>Send Support ❤️</button>
          </div>
        ) : (
          <button style={s.btn} onClick={() => setShowSupport(true)}>Support ❤️</button>
        )
      )}
      {req.closed && <span style={{ fontSize: 12, color: "#64748b" }}>Closed</span>}
    </div>
  );
}

export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"feed" | "ask">("feed");
  const [form, setForm] = useState({ title: "", description: "", category: "Medical", goal: "0.1" });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: recent } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecent", args: [20n] });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalRequests" });

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>❤️ SupportRing</div><div style={{ fontSize: 13, color: "#64748b" }}>Community support network • {total?.toString() ?? 0} requests</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to ask for or give support</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "feed")} onClick={() => setTab("feed")}>Support Requests</button>
            <button style={s.tab(tab === "ask")} onClick={() => setTab("ask")}>Ask for Support</button>
          </div>
          {tab === "feed" && <div>{(recent as Req[])?.length ? (recent as Req[]).map((r, i) => <ReqCard key={i} req={r} idx={Number(total ?? 0) - 1 - i} />) : <div style={{ color: "#64748b", padding: 20 }}>No requests yet</div>}</div>}
          {tab === "ask" && (
            <div style={s.card}>
              <label style={s.label}>Title</label>
              <input style={s.input} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Help needed for..." />
              <label style={s.label}>Description</label>
              <textarea style={{ ...s.input, minHeight: 80, resize: "vertical" as const }} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Describe your situation..." />
              <label style={s.label}>Category</label>
              <select style={s.input} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                {["Medical", "Education", "Emergency", "Housing", "Food", "Other"].map(c => <option key={c}>{c}</option>)}
              </select>
              <label style={s.label}>Goal (ETH)</label>
              <input type="number" style={s.input} value={form.goal} onChange={e => setForm({ ...form, goal: e.target.value })} step="0.01" />
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "ask", args: [form.title, form.description, form.category, parseEther(form.goal || "0")] })} disabled={isPending || confirming}>
                {isPending || confirming ? "Posting..." : "Ask for Support"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
