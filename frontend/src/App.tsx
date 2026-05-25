import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "rate", type: "function", stateMutability: "nonpayable", inputs: [{ name: "addr", type: "address" }, { name: "score", type: "uint8" }, { name: "comment", type: "string" }, { name: "category", type: "string" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "getScore", type: "function", stateMutability: "view", inputs: [{ name: "addr", type: "address" }], outputs: [{ name: "avg", type: "uint256" }, { name: "count", type: "uint256" }] },
  { name: "getRating", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "tuple", components: [{ name: "rater", type: "address" }, { name: "rated", type: "address" }, { name: "score", type: "uint8" }, { name: "comment", type: "string" }, { name: "category", type: "string" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getReceived", type: "function", stateMutability: "view", inputs: [{ name: "addr", type: "address" }], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "hasRated", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }, { name: "", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "totalRatings", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#fcd34d";
const CATS = ["🤝 Trust", "💼 Work", "🚀 Delivery", "📞 Comms", "💡 Skills", "🌟 Overall"];

function ScoreDisplay({ addr }: { addr: string }) {
  const { data: score } = useReadContract({ address: ADDR, abi: ABI, functionName: "getScore", args: [addr as `0x${string}`] });
  if (!score) return null;
  const s = score as any;
  const avg = Number(s.avg);
  const count = Number(s.count);
  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ fontSize: 40, fontWeight: 700, color: count > 0 ? ACCENT : "#334155" }}>{count > 0 ? "⭐".repeat(avg) + (avg < 5 ? "☆".repeat(5 - avg) : "") : "—"}</div>
      <div style={{ fontSize: 14, color: "#94a3b8" }}>{count > 0 ? `${avg}/5 from ${count} ratings` : "No ratings yet"}</div>
    </div>
  );
}

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"check" | "rate">("check");
  const [lookupAddr, setLookupAddr] = useState("");
  const [rateAddr, setRateAddr] = useState("");
  const [score, setScore] = useState(5);
  const [comment, setComment] = useState("");
  const [category, setCategory] = useState(CATS[0]);
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalRatings" });
  const { data: receivedIds } = useReadContract({ address: ADDR, abi: ABI, functionName: "getReceived", args: lookupAddr.startsWith("0x") ? [lookupAddr as `0x${string}`] : undefined, query: { enabled: lookupAddr.startsWith("0x") } });
  const { data: alreadyRated } = useReadContract({ address: ADDR, abi: ABI, functionName: "hasRated", args: address && rateAddr.startsWith("0x") ? [address, rateAddr as `0x${string}`] : undefined, query: { enabled: !!address && rateAddr.startsWith("0x") } });

  useEffect(() => { if (isSuccess) { refetch(); setComment(""); setTxHash(undefined); } }, [isSuccess]);

  const ratingIds = (receivedIds as bigint[]) ?? [];

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>⭐ TrustScore</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{total?.toString() ?? "0"} ratings submitted</div>
          </div>
          <ConnectButton />
        </div>

        {/* My score */}
        {address && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 16, marginBottom: 20, textAlign: "center" }}>
            <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>Your Trust Score</div>
            <ScoreDisplay addr={address} />
          </div>
        )}

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["check", "rate"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: tab === t ? "#000" : "#fff", fontWeight: 600, fontSize: 13 }}>
              {t === "check" ? "🔍 Check Score" : "⭐ Rate Someone"}
            </button>
          ))}
        </div>

        {tab === "check" && (
          <div>
            <input value={lookupAddr} onChange={e => setLookupAddr(e.target.value)} placeholder="Enter address to check (0x...)..." style={{ width: "100%", background: "#1e293b", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 12 }} />
            {lookupAddr.startsWith("0x") && (
              <div>
                <div style={{ background: "#1e293b", borderRadius: 12, padding: 20, marginBottom: 12 }}>
                  <ScoreDisplay addr={lookupAddr} />
                </div>
                {ratingIds.slice().reverse().slice(0, 10).map(id => <RatingCard key={id.toString()} id={id} />)}
              </div>
            )}
          </div>
        )}

        {tab === "rate" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> : (
              <>
                <input value={rateAddr} onChange={e => setRateAddr(e.target.value)} placeholder="Address to rate (0x...)..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 10 }} />
                {alreadyRated && <div style={{ color: "#ef4444", fontSize: 12, marginBottom: 8 }}>You already rated this address</div>}
                <div style={{ marginBottom: 10 }}>
                  <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 6 }}>Category</div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {CATS.map(c => (
                      <button key={c} onClick={() => setCategory(c)} style={{ padding: "4px 10px", background: category === c ? ACCENT : "#0f172a", color: category === c ? "#000" : "#94a3b8", border: `1px solid ${category === c ? ACCENT : "#334155"}`, borderRadius: 6, cursor: "pointer", fontSize: 11 }}>{c}</button>
                    ))}
                  </div>
                </div>
                <div style={{ marginBottom: 10 }}>
                  <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 6 }}>Score (1–5)</div>
                  <div style={{ display: "flex", gap: 8 }}>
                    {[1,2,3,4,5].map(s => (
                      <button key={s} onClick={() => setScore(s)} style={{ flex: 1, padding: "10px 4px", background: score === s ? ACCENT : "#0f172a", color: score === s ? "#000" : "#64748b", border: `1px solid ${score === s ? ACCENT : "#334155"}`, borderRadius: 8, cursor: "pointer", fontWeight: 700, fontSize: 16 }}>{"⭐".repeat(s)}</button>
                    ))}
                  </div>
                </div>
                <textarea value={comment} onChange={e => setComment(e.target.value)} placeholder="Leave a comment..." rows={2} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box", marginBottom: 14 }} />
                <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "rate", args: [rateAddr as `0x${string}`, score as any, comment, category] }, { onSuccess: h => setTxHash(h) })} disabled={!rateAddr || !!alreadyRated || isPending} style={{ width: "100%", padding: 12, background: rateAddr && !alreadyRated ? ACCENT : "#334155", color: "#000", border: "none", borderRadius: 8, cursor: rateAddr && !alreadyRated ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Rating..." : isSuccess ? "✅ Rated!" : "⭐ Submit Rating"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function RatingCard({ id }: { id: bigint }) {
  const { data: r } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRating", args: [id] });
  if (!r) return null;
  const rating = r as any;
  return (
    <div style={{ background: "#1e293b", borderRadius: 8, padding: "12px 14px", marginBottom: 6 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ color: "#fcd34d", fontSize: 16 }}>{"⭐".repeat(rating.score)}</span>
        <span style={{ fontSize: 11, color: "#475569" }}>{formatDistanceToNow(Number(rating.createdAt))}</span>
      </div>
      <div style={{ fontSize: 12, color: "#94a3b8" }}>{rating.comment || "No comment"}</div>
      <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>by {shortAddr(rating.rater)} • {rating.category}</div>
    </div>
  );
}
