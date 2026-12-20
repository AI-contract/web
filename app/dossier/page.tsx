"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, FileText, FolderKanban, Loader2, Trash2, Upload } from "lucide-react";
import AppSidebar from "@/app/components/AppSidebar";
import {
  ApiError,
  createDossier,
  deleteDossier,
  getDossier,
  getMe,
  listDossiers,
  listDossierTypes,
  type LegalDossierItem,
} from "@/lib/api";

export default function DossierPage() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [types, setTypes] = useState<Array<{ key: string; label: string }>>([]);
  const [dossiers, setDossiers] = useState<LegalDossierItem[]>([]);
  const [selected, setSelected] = useState<LegalDossierItem | null>(null);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [dossierType, setDossierType] = useState("general");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<FileList | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getMe()
      .then(() => setAuthChecked(true))
      .catch(() => router.push("/login"));
  }, [router]);

  const reloadList = () => {
    listDossiers()
      .then((rows) => {
        setDossiers(rows);
        if (selected) {
          const match = rows.find((r) => r.id === selected.id);
          if (match && match.status !== "processing") {
            getDossier(match.id).then(setSelected).catch(() => {});
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!authChecked) return;
    listDossierTypes().then((r) => setTypes(r.types || [])).catch(() => {});
    reloadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authChecked]);

  useEffect(() => {
    if (!selected || selected.status !== "processing") return;
    const timer = setInterval(() => {
      getDossier(selected.id)
        .then((fresh) => {
          setSelected(fresh);
          if (fresh.status !== "processing") {
            reloadList();
          }
        })
        .catch(() => {});
    }, 3000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id, selected?.status]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !files || files.length === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("title", title.trim());
      fd.append("dossier_type", dossierType);
      fd.append("description", description.trim());
      Array.from(files).forEach((f) => fd.append("files", f));
      const created = await createDossier(fd);
      setTitle("");
      setDescription("");
      setFiles(null);
      setSelected(created);
      reloadList();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không thể tải hồ sơ lên.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    try {
      await deleteDossier(id);
      if (selected?.id === id) setSelected(null);
      reloadList();
    } catch {
      // ignore
    }
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F3]">
        <Loader2 className="animate-spin text-[#9C7A3C]" size={28} />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#FAF8F3]">
      <AppSidebar active="dossier" />
      <main className="flex-1 p-6 md:p-10 max-w-6xl mx-auto">
        <div className="flex items-center gap-3 mb-2">
          <FolderKanban size={24} className="text-[#9C7A3C]" />
          <h1 className="text-2xl font-serif font-semibold text-[#1C2333]">Phân tích hồ sơ đa tài liệu</h1>
        </div>
        <p className="text-sm text-[#5B6472] mb-6">
          Tải lên trọn bộ tài liệu (PDF thường, PDF scan OCR, DOCX, ảnh chụp JPG/PNG) để AI dựng dòng thời gian, phát hiện mâu thuẫn, liệt kê giấy tờ thiếu và đánh giá rủi ro pháp lý.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-6">
            <form onSubmit={handleSubmit} className="bg-white rounded-lg border border-[#DCD7C9] p-5 space-y-4 shadow-sm">
              <h2 className="text-base font-semibold text-[#1C2333]">Tạo hồ sơ phân tích mới</h2>
              <div>
                <label className="block text-xs font-semibold text-[#1C2333] mb-1">Tên hồ sơ / Vụ việc</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="vd: Hồ sơ cấp GPLĐ Giám đốc Nhật Bản"
                  className="w-full rounded-md border border-[#DCD7C9] px-3 py-2 text-sm focus:border-[#9C7A3C] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1C2333] mb-1">Loại hồ sơ</label>
                <select
                  value={dossierType}
                  onChange={(e) => setDossierType(e.target.value)}
                  className="w-full rounded-md border border-[#DCD7C9] px-3 py-2 text-sm bg-white focus:border-[#9C7A3C] focus:outline-none"
                >
                  {types.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1C2333] mb-1">Mục tiêu rà soát (tùy chọn)</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="vd: Kiểm tra thiếu sót hồ sơ, mâu thuẫn ngày ký và điều kiện miễn GPLĐ"
                  className="w-full rounded-md border border-[#DCD7C9] px-3 py-2 text-sm focus:border-[#9C7A3C] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1C2333] mb-1">Chọn nhiều tài liệu (tối đa 15 tệp)</label>
                <input
                  type="file"
                  multiple
                  required
                  accept=".pdf,.docx,.txt,.jpg,.jpeg,.png"
                  onChange={(e) => setFiles(e.target.files)}
                  className="w-full text-xs text-[#5B6472] file:mr-3 file:rounded-md file:border file:border-[#DCD7C9] file:bg-[#FAF8F3] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[#1C2333]"
                />
              </div>
              {error && <p className="text-xs text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#16213E] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1C2333] disabled:opacity-60"
              >
                {submitting ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                {submitting ? "Đang trích xuất & khởi tạo..." : "Phân tích bộ hồ sơ"}
              </button>
            </form>

            <div className="bg-white rounded-lg border border-[#DCD7C9] p-5 shadow-sm">
              <h2 className="text-base font-semibold text-[#1C2333] mb-3">Hồ sơ đã tải lên</h2>
              {loading ? (
                <p className="text-sm text-[#5B6472]">Đang tải...</p>
              ) : dossiers.length === 0 ? (
                <p className="text-sm text-[#5B6472]">Chưa có hồ sơ nào.</p>
              ) : (
                <div className="space-y-2">
                  {dossiers.map((d) => (
                    <div
                      key={d.id}
                      className={`rounded-md border p-3 cursor-pointer transition ${
                        selected?.id === d.id
                          ? "border-[#9C7A3C] bg-[#FAF8F3]"
                          : "border-[#EAE5D8] hover:border-[#9C7A3C]/60"
                      }`}
                      onClick={() => getDossier(d.id).then(setSelected).catch(() => setSelected(d))}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-[#1C2333]">{d.title}</div>
                          <div className="text-xs text-[#5B6472]">
                            {d.dossier_type_label} · {d.document_count} tài liệu
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] px-2 py-0.5 rounded-full border border-[#DCD7C9] bg-white text-[#5B6472]">
                            {d.status === "done" ? "Hoàn tất" : d.status === "processing" ? "Đang xử lý" : "Lỗi"}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(d.id);
                            }}
                            className="text-red-500 hover:text-red-700"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            {!selected ? (
              <div className="bg-white rounded-lg border border-[#DCD7C9] p-8 text-center text-sm text-[#5B6472]">
                Chọn một hồ sơ bên trái hoặc tải lên bộ tài liệu mới để xem báo cáo phân tích chéo.
              </div>
            ) : selected.status === "processing" ? (
              <div className="bg-white rounded-lg border border-[#DCD7C9] p-8 flex flex-col items-center gap-3">
                <Loader2 size={28} className="animate-spin text-[#9C7A3C]" />
                <p className="text-sm font-medium text-[#1C2333]">Đang đọc và đối chiếu {selected.document_count} tài liệu...</p>
                <p className="text-xs text-[#5B6472]">Hệ thống sẽ tự động cập nhật kết quả sau vài giây.</p>
              </div>
            ) : selected.status === "failed" ? (
              <div className="bg-white rounded-lg border border-red-200 p-6 text-sm text-red-700">
                {selected.error_message || "Phân tích hồ sơ thất bại."}
              </div>
            ) : (
              <div className="bg-white rounded-lg border border-[#DCD7C9] p-6 space-y-5 shadow-sm">
                <div>
                  <h2 className="text-lg font-semibold text-[#1C2333]">{selected.title}</h2>
                  <p className="text-xs text-[#5B6472]">{selected.dossier_type_label}</p>
                </div>

                {selected.summary && (
                  <>
                    <div className="rounded-md bg-[#FAF8F3] border border-[#EAE5D8] p-4">
                      <h3 className="text-sm font-semibold text-[#1C2333] mb-1">Tóm tắt điều hành</h3>
                      <p className="text-sm text-[#3B4252] leading-relaxed text-justify">
                        {selected.summary.executive_summary}
                      </p>
                    </div>

                    {selected.summary.missing_documents.length > 0 && (
                      <div>
                        <h3 className="text-sm font-semibold text-[#1C2333] mb-2 flex items-center gap-1.5">
                          <AlertTriangle size={15} className="text-amber-600" /> Tài liệu còn thiếu / cần bổ sung
                        </h3>
                        <ul className="list-disc pl-5 space-y-1 text-sm text-[#3B4252]">
                          {selected.summary.missing_documents.map((m, i) => (
                            <li key={i}>{m}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {selected.summary.contradictions.length > 0 && (
                      <div>
                        <h3 className="text-sm font-semibold text-[#1C2333] mb-2">Mâu thuẫn / Sai lệch phát hiện</h3>
                        <ul className="list-disc pl-5 space-y-1 text-sm text-red-700">
                          {selected.summary.contradictions.map((c, i) => (
                            <li key={i}>{c}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {selected.summary.timeline.length > 0 && (
                      <div>
                        <h3 className="text-sm font-semibold text-[#1C2333] mb-2">Dòng thời gian sự kiện</h3>
                        <div className="space-y-1.5">
                          {selected.summary.timeline.map((t, i) => (
                            <div key={i} className="text-sm border-l-2 border-[#C6A15C] pl-3 py-0.5">
                              <span className="font-semibold text-[#1C2333]">{t.date}</span>: {t.event}{" "}
                              <span className="text-xs text-[#8A919C]">({t.source_doc})</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {selected.summary.risks.length > 0 && (
                      <div>
                        <h3 className="text-sm font-semibold text-[#1C2333] mb-2">Rủi ro pháp lý</h3>
                        <div className="space-y-2">
                          {selected.summary.risks.map((r, i) => (
                            <div key={i} className="rounded border border-[#EAE5D8] p-3 text-sm">
                              <div className="font-semibold text-[#1C2333]">
                                [{r.severity.toUpperCase()}] {r.title}
                              </div>
                              <p className="text-xs text-[#3B4252] mt-1">{r.detail}</p>
                              <p className="text-[11px] text-[#9C7A3C] mt-1">Căn cứ: {r.legal_basis}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {selected.summary.recommendations.length > 0 && (
                      <div>
                        <h3 className="text-sm font-semibold text-[#1C2333] mb-2 flex items-center gap-1.5">
                          <CheckCircle2 size={15} className="text-emerald-600" /> Khuyến nghị xử lý
                        </h3>
                        <ul className="list-disc pl-5 space-y-1 text-sm text-[#3B4252]">
                          {selected.summary.recommendations.map((rec, i) => (
                            <li key={i}>{rec}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}

                {selected.documents && selected.documents.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-[#1C2333] mb-2">Chi tiết từng tài liệu ({selected.documents.length})</h3>
                    <div className="space-y-2">
                      {selected.documents.map((doc) => (
                        <div key={doc.id} className="rounded border border-[#EAE5D8] p-3 text-xs">
                          <div className="font-semibold text-[#1C2333] flex items-center gap-1.5">
                            <FileText size={13} className="text-[#9C7A3C]" /> {doc.filename}
                          </div>
                          {doc.summary && (
                            <p className="mt-1 text-[#5B6472]">
                              <span className="font-medium text-[#1C2333]">{doc.summary.doc_role}:</span> {doc.summary.summary}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
