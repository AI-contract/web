"use client";

/**
 * app/legal-lookup/_components/admin-metadata-panel.tsx — Quản lý Metadata pháp lý trong DB (U-B, chỉ Admin).
 *
 * Dùng trực tiếp bộ API `/legal/admin/metadata/*`: xem, lọc chờ duyệt, đề xuất thêm/sửa (kèm JSON mẫu),
 * đề xuất gỡ, duyệt, từ chối, đối chiếu (`verify`), nạp từ mã (`seed`), và xem nhật ký audit.
 */

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  Database,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import {
  ApiError,
  approveLegalMetadata,
  getLegalMetadataAudit,
  getLegalMetadataEntries,
  getLegalMetadataKinds,
  proposeLegalMetadata,
  rejectLegalMetadata,
  retireLegalMetadata,
  seedLegalMetadata,
  verifyLegalMetadata,
  type LegalMetadataAuditItem,
  type LegalMetadataEntry,
  type LegalMetadataKind,
  type LegalMetadataSeedReport,
  type LegalMetadataVerifyKind,
} from "@/lib/api";

export default function AdminMetadataPanel() {
  const [kinds, setKinds] = useState<LegalMetadataKind[]>([]);
  const [selectedKind, setSelectedKind] = useState<string>("core_law");
  const [pendingOnly, setPendingOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [entries, setEntries] = useState<LegalMetadataEntry[]>([]);
  const [audit, setAudit] = useState<LegalMetadataAuditItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [showPropose, setShowPropose] = useState(false);
  const [proposeKind, setProposeKind] = useState("core_law");
  const [expectedKey, setExpectedKey] = useState("");
  const [payloadText, setPayloadText] = useState("");
  const [proposeNote, setProposeNote] = useState("");

  const [seedReport, setSeedReport] = useState<LegalMetadataSeedReport | null>(null);
  const [verifyReport, setVerifyReport] = useState<Record<string, LegalMetadataVerifyKind> | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [k, e, a] = await Promise.all([
        getLegalMetadataKinds(),
        getLegalMetadataEntries({
          kind: selectedKind || undefined,
          pendingOnly,
        }),
        getLegalMetadataAudit({ kind: selectedKind || undefined, limit: 25 }),
      ]);
      setKinds(k);
      setEntries(e);
      setAudit(a);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không tải được metadata từ máy chủ.");
    } finally {
      setLoading(false);
    }
  }, [selectedKind, pendingOnly]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function openNewProposal(kind: string, existing?: LegalMetadataEntry) {
    setError(null);
    setNotice(null);
    setProposeKind(kind);
    if (existing) {
      setExpectedKey(existing.key);
      const base = existing.pending_payload ?? existing.payload ?? {};
      setPayloadText(JSON.stringify(base, null, 2));
    } else {
      setExpectedKey("");
      const info = kinds.find((x) => x.kind === kind);
      setPayloadText(JSON.stringify(info?.example ?? {}, null, 2));
    }
    setProposeNote("");
    setShowPropose(true);
  }

  async function onSubmitProposal() {
    setError(null);
    setNotice(null);
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(payloadText);
    } catch {
      setError("Payload JSON không hợp lệ. Kiểm tra lại dấu ngoặc/dấu phẩy.");
      return;
    }
    setBusyKey("propose");
    try {
      const saved = await proposeLegalMetadata(
        proposeKind,
        parsed,
        proposeNote.trim() || undefined,
        expectedKey || undefined
      );
      setShowPropose(false);
      setNotice(`Đã lưu đề xuất cho '${saved.key}' (chờ bấm Duyệt để có hiệu lực).`);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không gửi được đề xuất.");
    } finally {
      setBusyKey(null);
    }
  }

  async function onApprove(entry: LegalMetadataEntry) {
    setError(null);
    setNotice(null);
    setBusyKey(`${entry.kind}:${entry.key}`);
    try {
      await approveLegalMetadata(entry.kind, entry.key, entry.version);
      setNotice(`Đã duyệt '${entry.key}'. Có hiệu lực ngay trong tiến trình này (tối đa 60s ở worker khác).`);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không duyệt được mục này.");
    } finally {
      setBusyKey(null);
    }
  }

  async function onReject(entry: LegalMetadataEntry) {
    setError(null);
    setNotice(null);
    setBusyKey(`${entry.kind}:${entry.key}`);
    try {
      await rejectLegalMetadata(entry.kind, entry.key);
      setNotice(`Đã từ chối đề xuất của '${entry.key}'.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không từ chối được đề xuất.");
    } finally {
      setBusyKey(null);
    }
  }

  async function onRetire(entry: LegalMetadataEntry) {
    setError(null);
    setNotice(null);
    setBusyKey(`${entry.kind}:${entry.key}`);
    try {
      await retireLegalMetadata(entry.kind, entry.key, "Đề xuất gỡ từ giao diện quản trị");
      setNotice(`Đã tạo đề xuất gỡ '${entry.key}' (bấm Duyệt để xác nhận gỡ).`);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không đề xuất gỡ được.");
    } finally {
      setBusyKey(null);
    }
  }

  async function onSeed(apply: boolean) {
    setError(null);
    setNotice(null);
    setBusyKey("seed");
    try {
      const rep = await seedLegalMetadata(apply);
      setSeedReport(rep);
      setVerifyReport(null);
      setNotice(
        apply
          ? `Đã nạp ${rep.total_inserted} mục còn thiếu từ mã vào DB (không ghi đè mục đã có).`
          : `Chạy thử seed: phát hiện ${rep.total_inserted} mục còn thiếu so với mã.`
      );
      if (apply) await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Lỗi khi seed metadata.");
    } finally {
      setBusyKey(null);
    }
  }

  async function onVerify() {
    setError(null);
    setNotice(null);
    setBusyKey("verify");
    try {
      setVerifyReport(await verifyLegalMetadata());
      setSeedReport(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Lỗi khi đối chiếu DB với mã.");
    } finally {
      setBusyKey(null);
    }
  }

  const q = search.trim().toLowerCase();
  const filtered = entries.filter((e) => {
    if (!q) return true;
    const text = `${e.key} ${JSON.stringify(e.payload || {})}`.toLowerCase();
    return text.includes(q);
  });

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-[#DCD7C9] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#1C2333]">
              Quản lý Metadata pháp lý trong DB (U-B)
            </h2>
            <p className="text-xs text-[#5B6472] mt-0.5">
              Thêm luật lõi mới hoặc sửa danh mục hết hiệu lực / Điều bị sửa đổi mà không cần sửa code hay deploy.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onVerify}
              disabled={busyKey !== null}
              className="inline-flex items-center gap-1 rounded-lg border border-[#DCD7C9] px-3 py-1.5 text-xs font-medium text-[#1C2333] hover:bg-[#FAF8F3]"
            >
              <ShieldCheck size={13} className="text-[#9C7A3C]" /> Đối chiếu với mã
            </button>
            <button
              type="button"
              onClick={() => onSeed(false)}
              disabled={busyKey !== null}
              className="inline-flex items-center gap-1 rounded-lg border border-[#DCD7C9] px-3 py-1.5 text-xs font-medium text-[#1C2333] hover:bg-[#FAF8F3]"
            >
              <Database size={13} className="text-[#9C7A3C]" /> Thử Seed
            </button>
            <button
              type="button"
              onClick={() => onSeed(true)}
              disabled={busyKey !== null}
              className="inline-flex items-center gap-1 rounded-lg bg-[#1A2340] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
            >
              Nạp mục thiếu (Seed)
            </button>
            <button
              type="button"
              onClick={() => openNewProposal(selectedKind || "core_law")}
              className="inline-flex items-center gap-1 rounded-lg bg-[#9C7A3C] px-3 py-1.5 text-xs font-medium text-white"
            >
              <Plus size={13} /> Đề xuất thêm mới
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedKind}
            onChange={(e) => setSelectedKind(e.target.value)}
            className="rounded-lg border border-[#DCD7C9] bg-white px-3 py-1.5 text-xs text-[#1C2333]"
          >
            <option value="">Tất cả loại metadata</option>
            {kinds.map((k) => (
              <option key={k.kind} value={k.kind}>
                {k.kind} — {k.label}
              </option>
            ))}
          </select>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Lọc theo mã khóa, số hiệu, tên..."
            className="flex-1 min-w-[200px] rounded-lg border border-[#DCD7C9] px-3 py-1.5 text-xs outline-none focus:border-[#9C7A3C]"
          />

          <label className="inline-flex items-center gap-1.5 text-xs text-[#5B6472]">
            <input
              type="checkbox"
              checked={pendingOnly}
              onChange={(e) => setPendingOnly(e.target.checked)}
            />
            <span>Chỉ hiện mục chờ duyệt</span>
          </label>

          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="inline-flex items-center gap-1 rounded border border-[#DCD7C9] px-2.5 py-1.5 text-xs text-[#5B6472]"
          >
            <RefreshCw size={12} className={loading ? "animate-spin" : ""} /> Tải lại
          </button>
        </div>

        {notice && (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            {notice}
          </p>
        )}
        {error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        )}

        {seedReport && (
          <div className="rounded-lg border border-[#DCD7C9] bg-[#FAF8F3] p-3 text-xs space-y-1">
            <p className="font-medium text-[#1C2333]">
              Kết quả Seed ({seedReport.applied ? "ĐÃ GHI" : "CHẠY THỬ"}): tổng {seedReport.total_inserted} mục
            </p>
            {Object.keys(seedReport.inserted).map((k) => (
              <div key={k} className="text-[#5B6472]">
                <code>{k}</code>: thêm {seedReport.inserted[k].length} | giống mã {seedReport.unchanged[k] ?? 0} | khác mã (giữ DB){" "}
                {seedReport.differs[k]?.length ?? 0}
              </div>
            ))}
          </div>
        )}

        {verifyReport && (
          <div className="rounded-lg border border-[#DCD7C9] bg-[#FAF8F3] p-3 text-xs space-y-1">
            <p className="font-medium text-[#1C2333]">Đối chiếu DB với dữ liệu trong mã:</p>
            {Object.entries(verifyReport).map(([k, v]) => (
              <div key={k} className="text-[#5B6472]">
                <code>{k}</code>: thiếu {v.missing.length} | khác {v.differs.length} | chỉ có trong DB {v.extra.length}
              </div>
            ))}
          </div>
        )}

        {showPropose && (
          <div className="rounded-lg border border-[#9C7A3C]/40 bg-[#FAF8F3] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-[#1C2333]">
                {expectedKey ? `Đề xuất sửa '${expectedKey}'` : "Đề xuất thêm mục mới"} ({proposeKind})
              </p>
              <button
                type="button"
                onClick={() => setShowPropose(false)}
                className="text-xs text-[#5B6472] hover:text-[#1C2333]"
              >
                Đóng
              </button>
            </div>
            <textarea
              value={payloadText}
              onChange={(e) => setPayloadText(e.target.value)}
              rows={10}
              className="w-full rounded-lg border border-[#DCD7C9] bg-white p-2.5 font-mono text-xs outline-none focus:border-[#9C7A3C]"
            />
            <input
              type="text"
              value={proposeNote}
              onChange={(e) => setProposeNote(e.target.value)}
              placeholder="Ghi chú lý do đề xuất (tùy chọn)"
              className="w-full rounded-lg border border-[#DCD7C9] bg-white px-3 py-1.5 text-xs outline-none focus:border-[#9C7A3C]"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onSubmitProposal}
                disabled={busyKey === "propose"}
                className="inline-flex items-center gap-1 rounded-lg bg-[#9C7A3C] px-3.5 py-1.5 text-xs font-medium text-white disabled:opacity-50"
              >
                {busyKey === "propose" && <Loader2 size={12} className="animate-spin" />}
                Gửi đề xuất (chờ duyệt)
              </button>
            </div>
          </div>
        )}

        {loading && entries.length === 0 ? (
          <p className="text-xs text-[#5B6472]">Đang tải danh sách metadata…</p>
        ) : filtered.length === 0 ? (
          <p className="text-xs text-[#5B6472]">
            Chưa có mục nào khớp bộ lọc (nếu mới migrate trên production, bấm &ldquo;Nạp mục thiếu (Seed)&rdquo; ở góc trên).
          </p>
        ) : (
          <div className="divide-y divide-[#ECE7DC] rounded-lg border border-[#DCD7C9]">
            {filtered.map((entry) => {
              const title = String(
                entry.payload?.name || entry.payload?.label || entry.pending_payload?.name || entry.pending_payload?.label || entry.key
              );
              const num = String(entry.payload?.number || entry.pending_payload?.number || "");
              const isBusy = busyKey === `${entry.kind}:${entry.key}`;
              return (
                <div key={`${entry.kind}:${entry.key}`} className="p-3 flex flex-wrap items-start justify-between gap-3 text-xs">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <code className="rounded bg-[#FAF8F3] border border-[#DCD7C9] px-1.5 py-0.5 text-[11px] font-medium text-[#1C2333]">
                        {entry.key}
                      </code>
                      <span className="font-medium text-[#1C2333]">{title}</span>
                      {num && <span className="text-[#5B6472]">({num})</span>}
                      {entry.active ? (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-800">
                          Đang áp dụng
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                          Chưa kích hoạt / đã gỡ
                        </span>
                      )}
                      {entry.pending_action && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-900">
                          Chờ duyệt: {entry.pending_action}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#5B6472]">
                      Loại: {entry.kind} · Phiên bản: {entry.version}
                      {entry.reviewed_by ? ` · Duyệt gần nhất: ${entry.reviewed_by}` : ""}
                      {entry.pending_note ? ` · Ghi chú đề xuất: ${entry.pending_note}` : ""}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {entry.pending_action && (
                      <>
                        <button
                          type="button"
                          onClick={() => onApprove(entry)}
                          disabled={isBusy}
                          className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2.5 py-1 text-[11px] font-medium text-white disabled:opacity-50"
                        >
                          <Check size={12} /> Duyệt
                        </button>
                        <button
                          type="button"
                          onClick={() => onReject(entry)}
                          disabled={isBusy}
                          className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-medium text-red-700 disabled:opacity-50"
                        >
                          <X size={12} /> Từ chối
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => openNewProposal(entry.kind, entry)}
                      className="rounded border border-[#DCD7C9] px-2.5 py-1 text-[11px] text-[#1C2333] hover:bg-[#FAF8F3]"
                    >
                      Sửa
                    </button>
                    {entry.active && !entry.pending_action && (
                      <button
                        type="button"
                        onClick={() => onRetire(entry)}
                        disabled={isBusy}
                        className="inline-flex items-center gap-1 rounded border border-[#DCD7C9] px-2 py-1 text-[11px] text-red-700 hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 size={11} /> Gỡ
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {audit.length > 0 && (
        <section className="rounded-lg border border-[#DCD7C9] bg-white p-5 space-y-2">
          <h3 className="text-sm font-semibold text-[#1C2333]">Nhật ký Metadata gần đây</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#DCD7C9] text-[#5B6472]">
                  <th className="py-1.5 pr-3 font-medium">Thời gian</th>
                  <th className="py-1.5 pr-3 font-medium">Người thực hiện</th>
                  <th className="py-1.5 pr-3 font-medium">Hành động</th>
                  <th className="py-1.5 pr-3 font-medium">Loại / Khóa</th>
                  <th className="py-1.5 font-medium">Ghi chú</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE7DC]">
                {audit.map((a) => (
                  <tr key={a.id}>
                    <td className="py-1.5 pr-3 whitespace-nowrap text-[#5B6472]">
                      {a.at ? new Date(a.at).toLocaleString("vi-VN") : "—"}
                    </td>
                    <td className="py-1.5 pr-3">{a.actor}</td>
                    <td className="py-1.5 pr-3 font-medium">{a.action}</td>
                    <td className="py-1.5 pr-3">
                      <code>{a.kind}</code> / <code>{a.key}</code>
                    </td>
                    <td className="py-1.5 text-[#5B6472]">{a.note || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
