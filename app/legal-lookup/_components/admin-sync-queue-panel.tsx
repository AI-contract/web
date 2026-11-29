"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Link2,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import {
  ApiError,
  approveLegalSyncItem,
  attachOfficialUrlToSyncItem,
  listLegalSyncQueue,
  rejectLegalSyncItem,
  triggerLegalSyncDiscovery,
  type LegalSyncDiscoverReport,
  type LegalSyncQueueItem,
} from "@/lib/api";

const STATUS_BADGES: Record<string, { label: string; cls: string }> = {
  pending: {
    label: "Chờ duyệt (Bậc 1)",
    cls: "bg-amber-100 text-amber-800 border border-amber-300",
  },
  waiting_official: {
    label: "Chờ bản chính thống (Bậc 2)",
    cls: "bg-slate-100 text-slate-700 border border-slate-300",
  },
  approved: {
    label: "Đã duyệt",
    cls: "bg-emerald-100 text-emerald-800 border border-emerald-300",
  },
  auto_approved: {
    label: "Tự duyệt Bậc 1",
    cls: "bg-emerald-100 text-emerald-800 border border-emerald-300",
  },
  rejected: {
    label: "Đã từ chối",
    cls: "bg-red-100 text-red-700 border border-red-300",
  },
};

export default function AdminSyncQueuePanel() {
  const [items, setItems] = useState<LegalSyncQueueItem[]>([]);
  const [filter, setFilter] = useState<"active" | "all">("active");
  const [loading, setLoading] = useState(true);
  const [discovering, setDiscovering] = useState(false);
  const [discoverReport, setDiscoverReport] = useState<LegalSyncDiscoverReport | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [urlInputs, setUrlInputs] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const statusParam = filter === "active" ? "pending,waiting_official" : "all";
      const data = await listLegalSyncQueue(statusParam, 100);
      setItems(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không tải được hàng đợi đồng bộ.");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  async function onDiscover(apply: boolean) {
    setDiscovering(true);
    setError(null);
    setMessage(null);
    setDiscoverReport(null);
    try {
      const report = await triggerLegalSyncDiscovery(14, apply);
      setDiscoverReport(report);
      await loadQueue();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không quét được nguồn phát hiện văn bản mới.");
    } finally {
      setDiscovering(false);
    }
  }

  async function onAttachUrl(itemId: number) {
    const raw = (urlInputs[itemId] || "").trim();
    if (!raw) return;
    setBusyId(itemId);
    setError(null);
    setMessage(null);
    try {
      await attachOfficialUrlToSyncItem(itemId, raw);
      setMessage(`Đã gắn URL chính thống Bậc 1 cho mục #${itemId}.`);
      await loadQueue();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "URL không hợp lệ hoặc không thuộc Bậc 1.");
    } finally {
      setBusyId(null);
    }
  }

  async function onApprove(itemId: number) {
    setBusyId(itemId);
    setError(null);
    setMessage(null);
    try {
      const updated = await approveLegalSyncItem(itemId);
      setMessage(`Đã duyệt và ghi kho mục #${itemId}: ${updated.note || "Thành công"}.`);
      await loadQueue();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Duyệt văn bản thất bại.");
    } finally {
      setBusyId(null);
    }
  }

  async function onReject(itemId: number) {
    setBusyId(itemId);
    setError(null);
    setMessage(null);
    try {
      await rejectLegalSyncItem(itemId, "Admin bỏ qua trên giao diện");
      setMessage(`Đã từ chối mục #${itemId}.`);
      await loadQueue();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không thể từ chối mục này.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-[#DCD7C9] bg-white p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#1C2333]">
              Hàng đợi Đồng bộ Tự động (S1–S4)
            </h2>
            <p className="text-xs text-[#5B6472] mt-0.5">
              Văn bản Bậc 1 đủ 4 điều kiện sẽ tự duyệt; văn bản Bậc 1 cần rà soát hoặc nguồn Bậc 2 chờ bản chính thống sẽ hiển thị tại đây.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onDiscover(false)}
              disabled={discovering}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD7C9] bg-white px-3 py-2 text-xs font-medium text-[#1C2333] hover:bg-[#FAF8F3] disabled:opacity-50"
            >
              {discovering ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
              Quét thử (14 ngày)
            </button>
            <button
              type="button"
              onClick={() => onDiscover(true)}
              disabled={discovering}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A2340] px-3 py-2 text-xs font-medium text-white hover:bg-[#25325B] disabled:opacity-50"
            >
              {discovering ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
              Quét &amp; Tự duyệt Bậc 1
            </button>
            <button
              type="button"
              onClick={() => void loadQueue()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD7C9] px-2.5 py-2 text-xs text-[#5B6472] hover:text-[#1C2333]"
              title="Làm mới"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setFilter("active")}
            className={`rounded-md px-2.5 py-1 font-medium ${
              filter === "active"
                ? "bg-[#9C7A3C]/15 text-[#7A5E28] border border-[#9C7A3C]/40"
                : "text-[#5B6472] hover:bg-slate-100"
            }`}
          >
            Đang chờ xử lý
          </button>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`rounded-md px-2.5 py-1 font-medium ${
              filter === "all"
                ? "bg-[#9C7A3C]/15 text-[#7A5E28] border border-[#9C7A3C]/40"
                : "text-[#5B6472] hover:bg-slate-100"
            }`}
          >
            Tất cả lịch sử
          </button>
        </div>

        {discoverReport && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900 space-y-1">
            <div className="font-semibold">Kết quả quét nguồn phát hiện:</div>
            <div>
              Phát hiện: <strong>{discoverReport.discovered_total}</strong> · Cần xử lý:{" "}
              <strong>{discoverReport.to_process}</strong> · Tự duyệt Bậc 1:{" "}
              <strong>{discoverReport.auto_approved}</strong> · Hàng đợi Bậc 1:{" "}
              <strong>{discoverReport.queued_review}</strong> · Chờ Bậc 1 (Bậc 2):{" "}
              <strong>{discoverReport.queued_tier2}</strong> · Bỏ qua đã có:{" "}
              <strong>{discoverReport.skipped_known}</strong>
            </div>
            {discoverReport.errors.length > 0 && (
              <div className="text-red-700">Lỗi: {discoverReport.errors.join("; ")}</div>
            )}
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}
        {message && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            {message}
          </div>
        )}

        {loading ? (
          <div className="flex items-center gap-2 py-8 justify-center text-xs text-[#5B6472]">
            <Loader2 size={16} className="animate-spin" /> Đang tải hàng đợi…
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#DCD7C9] py-8 text-center text-xs text-[#5B6472]">
            Chưa có mục nào trong hàng đợi.
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => {
              const badge = STATUS_BADGES[item.queue_status] || {
                label: item.queue_status,
                cls: "bg-slate-100 text-slate-700",
              };
              const isActive = item.queue_status === "pending" || item.queue_status === "waiting_official";
              const isBusy = busyId === item.id;

              return (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#DCD7C9] bg-[#FAF8F3]/60 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-[#1A2340] px-2 py-0.5 text-[11px] font-medium text-white">
                          {item.number || "(không số hiệu)"}
                        </span>
                        <span className={`rounded px-2 py-0.5 text-[11px] font-medium ${badge.cls}`}>
                          {badge.label}
                        </span>
                        <span className="text-[11px] text-[#5B6472]">
                          Nguồn phát hiện: {item.discovery_source || "—"}
                        </span>
                      </div>
                      <div className="text-sm font-medium text-[#1C2333]">
                        {item.title || "(Không có tiêu đề)"}
                      </div>
                      <div className="text-[11px] text-[#5B6472] flex flex-wrap gap-3">
                        {item.issue_date && <span>Ban hành: {item.issue_date}</span>}
                        {item.effective_date && <span>Hiệu lực: {item.effective_date}</span>}
                        {item.official_url && (
                          <a
                            href={item.official_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[#9C7A3C] hover:underline"
                          >
                            Nguồn Bậc 1 <ExternalLink size={11} />
                          </a>
                        )}
                      </div>
                    </div>

                    {isActive && (
                      <div className="flex items-center gap-2">
                        {item.official_url && (
                          <button
                            type="button"
                            onClick={() => onApprove(item.id)}
                            disabled={isBusy}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
                          >
                            {isBusy ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
                            Duyệt &amp; Ghi kho
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onReject(item.id)}
                          disabled={isBusy}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          <XCircle size={13} /> Bỏ qua
                        </button>
                      </div>
                    )}
                  </div>

                  {item.reasons && item.reasons.length > 0 && (
                    <div className="rounded bg-white border border-amber-200 px-3 py-2 text-xs text-amber-900 space-y-0.5">
                      {item.reasons.map((r, i) => (
                        <div key={i} className="flex items-start gap-1.5">
                          <ShieldAlert size={13} className="shrink-0 mt-0.5 text-amber-700" />
                          <span>{r}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {isActive && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <input
                        type="url"
                        value={urlInputs[item.id] ?? item.official_url ?? ""}
                        onChange={(e) =>
                          setUrlInputs((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        placeholder="Dán URL chính thống Bậc 1 (vbpl.vn, congbao.chinhphu.vn, chinhphu.vn, quochoi.vn)..."
                        className="flex-1 min-w-[240px] rounded-lg border border-[#DCD7C9] bg-white px-3 py-1.5 text-xs outline-none focus:border-[#9C7A3C]"
                      />
                      <button
                        type="button"
                        onClick={() => onAttachUrl(item.id)}
                        disabled={isBusy || !(urlInputs[item.id] || "").trim()}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#DCD7C9] bg-white px-3 py-1.5 text-xs font-medium text-[#1C2333] hover:bg-slate-50 disabled:opacity-50"
                      >
                        <Link2 size={13} /> Gắn URL Bậc 1
                      </button>
                    </div>
                  )}

                  {!isActive && item.resolved_by && (
                    <div className="text-[11px] text-[#5B6472]">
                      Xử lý bởi: <strong>{item.resolved_by}</strong>
                      {item.note ? ` · ${item.note}` : ""}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
