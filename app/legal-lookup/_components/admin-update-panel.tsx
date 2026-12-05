"use client";

/**
 * app/legal-lookup/_components/admin-update-panel.tsx — Cập nhật kho văn bản pháp luật (U-C, chỉ Admin).
 *
 * Hỗ trợ 2 nguồn:
 *   1. Kéo thả / chọn tệp PDF, DOCX, TXT (chạy `legal_update.plan_core` -> bảng so sánh từng Điều -> duyệt ghi & embed).
 *   2. Dán URL vbpl.vn (chạy `legal_update.plan_vbpl` -> bảng so sánh -> duyệt ghi & embed).
 * Mọi lượt duyệt ghi nhật ký bền vững vào bảng PostgreSQL `legal_update_audit`.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { DragEvent, FormEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  History,
  Link2,
  Loader2,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import {
  ApiError,
  applyLegalUpdateFile,
  applyLegalUpdateUrl,
  getLegalUpdateHistory,
  getLegalUpdateJob,
  previewLegalUpdateFile,
  previewLegalUpdateUrl,
  type LegalCoreLawOption,
  type LegalUpdateAuditItem,
  type LegalUpdateJob,
  type LegalUpdatePreview,
} from "@/lib/api";

type SourceMode = "file" | "url";

const STAGE_LABEL: Record<string, string> = {
  queued: "Đang chờ bắt đầu…",
  planning: "Đang đối chiếu nguồn với kho…",
  saving: "Đang ghi văn bản vào cơ sở dữ liệu…",
  embedding: "Đang tạo embedding cho Điều mới/đã đổi…",
  finished: "Đã kết thúc",
};

const POLL_MS = 1800;

function VerdictBadge({ verdict }: { verdict: LegalUpdatePreview["verdict"] }) {
  if (verdict === "auto_ok") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
        <CheckCircle2 size={13} /> ĐẠT (có thể duyệt)
      </span>
    );
  }
  if (verdict === "needs_review") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-900">
        <AlertTriangle size={13} /> CẦN XEM LẠI
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-800">
      <XCircle size={13} /> CHẶN
    </span>
  );
}

function ArticleGroup({
  label,
  items,
  tone,
}: {
  label: string;
  items: string[];
  tone: "emerald" | "amber" | "red" | "slate";
}) {
  const [expanded, setExpanded] = useState(false);
  if (items.length === 0) return null;
  const shown = expanded ? items : items.slice(0, 12);
  const badgeClass =
    tone === "emerald"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : tone === "amber"
        ? "border-amber-200 bg-amber-50 text-amber-900"
        : tone === "red"
          ? "border-red-200 bg-red-50 text-red-800"
          : "border-[#DCD7C9] bg-white text-[#5B6472]";

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-[#1E1E1E]">
          {label} ({items.length})
        </span>
        {items.length > 12 && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="text-[#9C7A3C] hover:underline"
          >
            {expanded ? "Thu gọn" : `Xem hết ${items.length} Điều`}
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {shown.map((art) => (
          <span key={art} className={`rounded border px-2 py-0.5 text-[11px] font-medium ${badgeClass}`}>
            {art}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function AdminUpdatePanel({
  coreLaws,
  initialJobs,
}: {
  coreLaws: LegalCoreLawOption[];
  initialJobs: LegalUpdateJob[];
}) {
  const [mode, setMode] = useState<SourceMode>("file");
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [coreKey, setCoreKey] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [skipNumberCheck, setSkipNumberCheck] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [vbplUrl, setVbplUrl] = useState("");

  const [previewing, setPreviewing] = useState(false);
  const [preview, setPreview] = useState<LegalUpdatePreview | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [starting, setStarting] = useState(false);
  const [job, setJob] = useState<LegalUpdateJob | null>(
    () => initialJobs.find((j) => j.state === "running") ?? null
  );
  const [error, setError] = useState<string | null>(null);

  const [history, setHistory] = useState<LegalUpdateAuditItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [expandedAuditId, setExpandedAuditId] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      setHistory(await getLegalUpdateHistory(30));
    } catch {
      // Bỏ qua lỗi phụ khi tải lịch sử
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const runningId = job && job.state === "running" ? job.job_id : null;
  useEffect(() => {
    if (!runningId) return;
    let cancelled = false;
    const timer = window.setInterval(() => {
      getLegalUpdateJob(runningId)
        .then((next) => {
          if (cancelled) return;
          setJob(next);
          if (next.state !== "running") {
            loadHistory();
          }
        })
        .catch((err) => {
          if (cancelled) return;
          if (err instanceof ApiError && err.status === 404) {
            setJob((cur) =>
              cur && cur.job_id === runningId
                ? { ...cur, state: "failed", stage: "finished", message: err.message }
                : cur
            );
          }
        });
    }, POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [runningId, loadHistory]);

  const busy = runningId !== null;
  const canApply =
    !!preview &&
    preview.can_apply &&
    (!preview.needs_acknowledge || acknowledged) &&
    !starting &&
    !busy &&
    (preview.kind === "vbpl" || Boolean(preview.key || coreKey));

  function clearPreview() {
    setPreview(null);
    setAcknowledged(false);
    setError(null);
  }

  function handleSelectFile(next: File | null) {
    setFile(next);
    clearPreview();
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files?.[0] ?? null;
    if (dropped) handleSelectFile(dropped);
  }

  async function onPreview(e: FormEvent) {
    e.preventDefault();
    if (previewing || busy) return;
    setPreviewing(true);
    setError(null);
    setPreview(null);
    setAcknowledged(false);
    try {
      if (mode === "file") {
        if (!file) {
          setError("Hãy chọn hoặc kéo thả tệp .pdf, .docx hoặc .txt.");
          return;
        }
        const res = await previewLegalUpdateFile(file, {
          coreKey: coreKey || undefined,
          sourceUrl: sourceUrl.trim() || undefined,
          skipNumberCheck,
        });
        setPreview(res);
        if (res.key && !coreKey) {
          setCoreKey(res.key);
        }
      } else {
        const clean = vbplUrl.trim();
        if (!clean) return;
        setPreview(await previewLegalUpdateUrl(clean));
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không xem trước được văn bản.");
    } finally {
      setPreviewing(false);
    }
  }

  async function onApply() {
    if (!preview || !canApply) return;
    setStarting(true);
    setError(null);
    try {
      if (mode === "url") {
        const started = await applyLegalUpdateUrl(
          vbplUrl.trim(),
          preview.fingerprint,
          acknowledged
        );
        setJob(started);
      } else {
        if (!file) {
          setError("Không còn tệp nguồn trên trình duyệt. Vui lòng chọn lại tệp.");
          return;
        }
        const targetKey = preview.kind === "core" ? (preview.key || coreKey) : coreKey;
        const started = await applyLegalUpdateFile(file, targetKey, preview.fingerprint, {
          sourceUrl: sourceUrl.trim() || undefined,
          acknowledgeWarnings: acknowledged,
          skipNumberCheck,
        });
        setJob(started);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không bắt đầu được lượt cập nhật.");
    } finally {
      setStarting(false);
    }
  }

  const pct =
    job && job.embed_total > 0 ? Math.min(100, Math.round((job.embed_done / job.embed_total) * 100)) : 0;

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-[#DCD7C9] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#1C2333]">
              Cập nhật kho văn bản pháp luật (chạy trực tiếp trên máy chủ)
            </h2>
            <p className="text-xs text-[#5B6472] mt-0.5">
              Chạy thử để đối chiếu từng Điều với bản đang lưu, chỉ embed Điều mới hoặc thay đổi, giữ tình trạng đã duyệt.
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-[#DCD7C9] bg-[#FAF8F3] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setMode("file");
                clearPreview();
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                mode === "file" ? "bg-[#1A2340] text-white" : "text-[#5B6472] hover:text-[#1C2333]"
              }`}
            >
              <FileUp size={13} /> Tải tệp PDF / DOCX
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("url");
                clearPreview();
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                mode === "url" ? "bg-[#1A2340] text-white" : "text-[#5B6472] hover:text-[#1C2333]"
              }`}
            >
              <Link2 size={13} /> Dán URL chính thống
            </button>
          </div>
        </div>

        <form onSubmit={onPreview} className="space-y-3">
          {mode === "file" ? (
            <>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`cursor-pointer rounded-lg border-2 border-dashed px-4 py-6 text-center transition ${
                  dragging
                    ? "border-[#9C7A3C] bg-[#FAF8F3]"
                    : "border-[#DCD7C9] bg-[#FAF8F3]/50 hover:border-[#9C7A3C]"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt"
                  className="hidden"
                  onChange={(e) => handleSelectFile(e.target.files?.[0] ?? null)}
                />
                <FileUp size={24} className="mx-auto text-[#9C7A3C]" />
                {file ? (
                  <div className="mt-2">
                    <p className="text-sm font-medium text-[#1C2333]">{file.name}</p>
                    <p className="text-xs text-[#5B6472]">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB · Bấm để chọn tệp khác
                    </p>
                  </div>
                ) : (
                  <div className="mt-2">
                    <p className="text-sm font-medium text-[#1C2333]">
                      Kéo thả tệp PDF / DOCX / TXT vào đây hoặc bấm để chọn
                    </p>
                    <p className="text-xs text-[#5B6472]">Tối đa 30 MB · Cần tệp có lớp chữ (không dùng PDF ảnh quét)</p>
                  </div>
                )}
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  className="text-xs font-medium text-[#5B6472] hover:text-[#1C2333] underline underline-offset-2"
                >
                  {showAdvanced ? "Ẩn tùy chọn nâng cao" : "Tùy chọn nâng cao (Chọn mã luật lõi / URL nguồn)"}
                </button>
              </div>

              {showAdvanced && (
                <div className="space-y-3 rounded-lg border border-[#ECE8DD] bg-[#FAF8F3]/60 p-3">
                  <div className="grid gap-3 md:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[#1C2333] mb-1">
                        Mã luật lõi (tùy chọn — bỏ trống cho văn bản mới hoặc tự nhận diện)
                      </label>
                      <select
                        value={coreKey}
                        onChange={(e) => {
                          setCoreKey(e.target.value);
                          clearPreview();
                        }}
                        disabled={busy}
                        className="w-full rounded-lg border border-[#DCD7C9] bg-white px-3 py-2 text-sm outline-none focus:border-[#9C7A3C]"
                      >
                        <option value="">Tự động nhận diện (Luật lõi hoặc Văn bản mới)</option>
                        {coreLaws.map((l) => (
                          <option key={l.key} value={l.key}>
                            {l.key} — {l.number} ({l.name})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#1C2333] mb-1">
                        URL nguồn chính thống (tùy chọn — giữ nguyên nếu bỏ trống)
                      </label>
                      <input
                        type="url"
                        value={sourceUrl}
                        onChange={(e) => {
                          setSourceUrl(e.target.value);
                          clearPreview();
                        }}
                        placeholder="https://congbao.chinhphu.vn/..."
                        disabled={busy}
                        className="w-full rounded-lg border border-[#DCD7C9] bg-white px-3 py-2 text-sm outline-none focus:border-[#9C7A3C]"
                      />
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs text-[#5B6472]">
                    <input
                      type="checkbox"
                      checked={skipNumberCheck}
                      onChange={(e) => {
                        setSkipNumberCheck(e.target.checked);
                        clearPreview();
                      }}
                    />
                    <span>Bỏ kiểm tra số hiệu ở đầu tệp (chỉ bật khi đã tự đối chiếu đúng văn bản)</span>
                  </label>
                </div>
              )}
            </>
          ) : (
            <div>
              <label className="block text-xs font-medium text-[#1C2333] mb-1">
                Đường dẫn trang văn bản chính thống (Công báo, Chính phủ, Quốc hội, VBPL)
              </label>
              <input
                type="url"
                value={vbplUrl}
                onChange={(e) => {
                  setVbplUrl(e.target.value);
                  clearPreview();
                }}
                placeholder="https://congbao.chinhphu.vn/... hoặc https://vanban.chinhphu.vn/... hoặc https://vbpl.vn/..."
                disabled={busy}
                className="w-full rounded-lg border border-[#DCD7C9] px-3 py-2 text-sm outline-none focus:border-[#9C7A3C]"
              />
            </div>
          )}

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={
                previewing || busy || (mode === "file" ? !file : !vbplUrl.trim())
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A2340] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {previewing && <Loader2 size={14} className="animate-spin" />}
              Xem trước & So sánh Điều
            </button>
            {preview && (
              <span className="text-xs text-[#5B6472]">
                Dấu vân tay xem trước: <code className="text-[#1C2333]">{preview.fingerprint || "—"}</code>
              </span>
            )}
          </div>
        </form>

        {error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}

        {preview && (
          <div className="rounded-lg border border-[#DCD7C9] bg-[#FAF8F3] p-4 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[#1A2340] px-2 py-0.5 text-[11px] font-medium uppercase text-white">
                    {preview.kind}
                  </span>
                  {preview.source_tier_label && (
                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                        preview.source_tier === "tier_1_official"
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                          : "bg-amber-100 text-amber-800 border border-amber-300"
                      }`}
                    >
                      {preview.source_tier_label}
                    </span>
                  )}
                  <span className="text-sm font-semibold text-[#1C2333]">
                    {preview.title || preview.filename || "(Chưa xác định văn bản)"}
                  </span>
                </div>
                <p className="text-xs text-[#5B6472] mt-1">
                  Mã: <code>{preview.key || "—"}</code> · Số hiệu: <strong>{preview.number || "—"}</strong>
                  {preview.pages ? ` · ${preview.pages} trang` : ""}
                  {preview.chars ? ` · ${preview.chars.toLocaleString("vi-VN")} ký tự` : ""}
                </p>
              </div>
              <VerdictBadge verdict={preview.verdict} />
            </div>

            {!preview.needs_key_selection && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-center">
                  <div className="rounded border border-[#DCD7C9] bg-white p-2">
                    <div className="text-[11px] text-[#5B6472]">Điều kho → mới</div>
                    <div className="text-sm font-semibold text-[#1C2333]">
                      {preview.stored_articles} → {preview.new_articles}
                    </div>
                  </div>
                  <div className="rounded border border-emerald-200 bg-emerald-50/70 p-2">
                    <div className="text-[11px] text-emerald-800">Thêm</div>
                    <div className="text-sm font-semibold text-emerald-900">{preview.diff.added.length}</div>
                  </div>
                  <div className="rounded border border-amber-200 bg-amber-50/70 p-2">
                    <div className="text-[11px] text-amber-900">Sửa thực chất</div>
                    <div className="text-sm font-semibold text-amber-950">{preview.diff.modified.length}</div>
                  </div>
                  <div className="rounded border border-red-200 bg-red-50/70 p-2">
                    <div className="text-[11px] text-red-800">Bỏ</div>
                    <div className="text-sm font-semibold text-red-900">{preview.diff.removed.length}</div>
                  </div>
                  <div className="rounded border border-[#DCD7C9] bg-white p-2">
                    <div className="text-[11px] text-[#5B6472]">Khác định dạng</div>
                    <div className="text-sm font-semibold text-[#1C2333]">{preview.diff.format_only.length}</div>
                  </div>
                  <div className="rounded border border-[#DCD7C9] bg-white p-2">
                    <div className="text-[11px] text-[#5B6472]">Giữ nguyên</div>
                    <div className="text-sm font-semibold text-[#1C2333]">{preview.diff.unchanged}</div>
                  </div>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs border-t border-[#DCD7C9] pt-3">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#5B6472]">Tình trạng hiệu lực:</dt>
                    <dd className="font-medium text-[#1C2333]">
                      {preview.stored_status_label || "(chưa có)"} → {preview.final_status_label || "—"}
                      {preview.status_kept && (
                        <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-900">
                          Giữ đã duyệt
                        </span>
                      )}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#5B6472]">Sẽ ghi vào kho:</dt>
                    <dd className="font-medium text-[#1C2333]">
                      {preview.will_write ? "CÓ" : "KHÔNG (chỉ embed Điều còn thiếu nếu có)"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 sm:col-span-2">
                    <dt className="text-[#5B6472]">Nguồn lưu:</dt>
                    <dd className="truncate font-medium text-[#1C2333]">{preview.source_url || "(chưa có URL nguồn)"}</dd>
                  </div>
                </dl>

                <div className="space-y-3">
                  <ArticleGroup label="Điều thêm mới" items={preview.diff.added} tone="emerald" />
                  <ArticleGroup label="Điều sửa nội dung" items={preview.diff.modified} tone="amber" />
                  <ArticleGroup label="Điều bị bỏ" items={preview.diff.removed} tone="red" />
                  <ArticleGroup label="Chỉ khác định dạng (giữ bản cũ)" items={preview.diff.format_only} tone="slate" />
                </div>
              </>
            )}

            {preview.reasons.length > 0 && (
              <ul className="space-y-1.5">
                {preview.reasons.map((r) => (
                  <li
                    key={r}
                    className={`flex items-start gap-2 rounded-md border px-3 py-2 text-xs ${
                      preview.verdict === "blocked"
                        ? "border-red-200 bg-red-50 text-red-800"
                        : "border-amber-200 bg-amber-50 text-amber-900"
                    }`}
                  >
                    <ShieldAlert size={14} className="mt-0.5 shrink-0" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            )}

            {preview.notes.length > 0 && (
              <ul className="space-y-1 text-xs text-[#5B6472]">
                {preview.notes.map((n) => (
                  <li key={n}>• {n}</li>
                ))}
              </ul>
            )}

            {preview.needs_acknowledge && preview.can_apply && (
              <label className="flex items-start gap-2 rounded border border-amber-200 bg-white px-3 py-2 text-xs text-[#1C2333]">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(e) => setAcknowledged(e.target.checked)}
                  className="mt-0.5"
                />
                <span>Tôi đã đọc các lý do cần xem lại ở trên và xác nhận vẫn ghi bản cập nhật này.</span>
              </label>
            )}

            {preview.can_apply && (
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onApply}
                  disabled={!canApply}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#9C7A3C] px-4 py-2 text-sm font-medium text-white hover:bg-[#876832] disabled:opacity-50"
                >
                  {starting && <Loader2 size={14} className="animate-spin" />}
                  Duyệt & Ghi vào kho
                </button>
              </div>
            )}
          </div>
        )}

        {job && (
          <div
            role="status"
            className={`rounded-lg border p-3.5 text-sm ${
              job.state === "failed"
                ? "border-red-200 bg-red-50 text-red-800"
                : job.state === "done"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-[#DCD7C9] bg-[#FAF8F3] text-[#1C2333]"
            }`}
          >
            <p className="flex items-center gap-1.5 font-medium">
              {job.state === "running" && <Loader2 size={14} className="animate-spin" />}
              {job.state === "running"
                ? (STAGE_LABEL[job.stage] ?? job.stage)
                : job.state === "done"
                  ? "Đã duyệt và cập nhật thành công"
                  : "Cập nhật không thành công"}
            </p>
            {job.title && (
              <p className="mt-0.5 text-xs opacity-80">
                {job.title}
                {job.number ? ` (${job.number})` : ""}
              </p>
            )}
            {job.state === "running" && job.embed_total > 0 && (
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#DCD7C9]">
                <div className="h-full bg-[#9C7A3C] transition-all" style={{ width: `${pct}%` }} />
              </div>
            )}
            <p className="mt-1 text-xs leading-relaxed">{job.message}</p>
          </div>
        )}
      </section>

      <section className="rounded-lg border border-[#DCD7C9] bg-white p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History size={16} className="text-[#9C7A3C]" />
            <h3 className="text-sm font-semibold text-[#1C2333]">Nhật ký duyệt cập nhật (lưu trong DB)</h3>
          </div>
          <button
            type="button"
            onClick={loadHistory}
            disabled={loadingHistory}
            className="inline-flex items-center gap-1 rounded border border-[#DCD7C9] px-2.5 py-1 text-xs text-[#5B6472] hover:text-[#1C2333]"
          >
            <RefreshCw size={12} className={loadingHistory ? "animate-spin" : ""} /> Làm mới
          </button>
        </div>

        {history.length === 0 ? (
          <p className="text-xs text-[#5B6472]">Chưa có lượt cập nhật nào được ghi nhận qua giao diện Admin.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#DCD7C9] text-[#5B6472]">
                  <th className="py-2 pr-3 font-medium">Thời gian</th>
                  <th className="py-2 pr-3 font-medium">Người duyệt</th>
                  <th className="py-2 pr-3 font-medium">Văn bản</th>
                  <th className="py-2 pr-3 font-medium">Thay đổi</th>
                  <th className="py-2 pr-3 font-medium">Trạng thái</th>
                  <th className="py-2 font-medium">Embed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE7DC]">
                {history.map((item) => {
                  const diff = item.diff || {};
                  const open = expandedAuditId === item.id;
                  return (
                    <tr key={item.id} className="align-top">
                      <td className="py-2 pr-3 whitespace-nowrap text-[#5B6472]">
                        {item.at ? new Date(item.at).toLocaleString("vi-VN") : "—"}
                      </td>
                      <td className="py-2 pr-3 text-[#1C2333]">{item.actor}</td>
                      <td className="py-2 pr-3">
                        <button
                          type="button"
                          onClick={() => setExpandedAuditId(open ? null : item.id)}
                          className="text-left font-medium text-[#1C2333] hover:text-[#9C7A3C]"
                        >
                          {item.key} {item.number ? `(${item.number})` : ""}
                        </button>
                        {item.filename && <div className="text-[11px] text-[#5B6472]">{item.filename}</div>}
                        {open && (
                          <div className="mt-1.5 space-y-1 rounded bg-[#FAF8F3] p-2 text-[11px] text-[#5B6472]">
                            <div>{item.message}</div>
                            {item.added && item.added.length > 0 && <div>Thêm: {item.added.join(", ")}</div>}
                            {item.modified && item.modified.length > 0 && (
                              <div>Sửa: {item.modified.join(", ")}</div>
                            )}
                            {item.removed && item.removed.length > 0 && <div>Bỏ: {item.removed.join(", ")}</div>}
                          </div>
                        )}
                      </td>
                      <td className="py-2 pr-3 whitespace-nowrap">
                        +{diff.added ?? 0} / ~{diff.modified ?? 0} / -{diff.removed ?? 0}
                      </td>
                      <td className="py-2 pr-3 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            item.state === "written"
                              ? "bg-emerald-50 text-emerald-800"
                              : item.state === "no_change"
                                ? "bg-slate-100 text-slate-700"
                                : "bg-red-50 text-red-700"
                          }`}
                        >
                          {item.state}
                        </span>
                      </td>
                      <td className="py-2 whitespace-nowrap text-[#5B6472]">
                        {item.embedded}/{item.embed_total}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
