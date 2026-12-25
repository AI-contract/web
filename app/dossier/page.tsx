"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, FileText, FolderKanban, Loader2, Trash2, Upload } from "lucide-react";
import AppSidebar from "@/app/components/AppSidebar";
import { useLang, type Lang } from "@/lib/lang";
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

const DOSSIER_TEXT: Record<
  Lang,
  {
    title: string;
    subtitle: string;
    formTitle: string;
    nameLabel: string;
    namePlaceholder: string;
    typeLabel: string;
    goalLabel: string;
    goalPlaceholder: string;
    filesLabel: string;
    uploadErr: string;
    submittingBtn: string;
    submitBtn: string;
    listTitle: string;
    loading: string;
    emptyList: string;
    docsWord: string;
    statusDone: string;
    statusProcessing: string;
    statusError: string;
    selectHint: string;
    processingTitle: (n: number) => string;
    processingHint: string;
    failedFallback: string;
    execSummary: string;
    missingDocs: string;
    contradictions: string;
    timeline: string;
    risks: string;
    legalBasis: string;
    recommendations: string;
    perDocTitle: (n: number) => string;
  }
> = {
  vi: {
    title: "Phân tích hồ sơ đa tài liệu",
    subtitle:
      "Tải lên trọn bộ tài liệu (PDF thường, PDF scan OCR, DOCX, ảnh chụp JPG/PNG) để AI dựng dòng thời gian, phát hiện mâu thuẫn, liệt kê giấy tờ thiếu và đánh giá rủi ro pháp lý.",
    formTitle: "Tạo hồ sơ phân tích mới",
    nameLabel: "Tên hồ sơ / Vụ việc",
    namePlaceholder: "vd: Hồ sơ cấp GPLĐ Giám đốc Nhật Bản",
    typeLabel: "Loại hồ sơ",
    goalLabel: "Mục tiêu rà soát (tùy chọn)",
    goalPlaceholder: "vd: Kiểm tra thiếu sót hồ sơ, mâu thuẫn ngày ký và điều kiện miễn GPLĐ",
    filesLabel: "Chọn nhiều tài liệu (tối đa 15 tệp)",
    uploadErr: "Không thể tải hồ sơ lên.",
    submittingBtn: "Đang trích xuất & khởi tạo...",
    submitBtn: "Phân tích bộ hồ sơ",
    listTitle: "Hồ sơ đã tải lên",
    loading: "Đang tải...",
    emptyList: "Chưa có hồ sơ nào.",
    docsWord: "tài liệu",
    statusDone: "Hoàn tất",
    statusProcessing: "Đang xử lý",
    statusError: "Lỗi",
    selectHint: "Chọn một hồ sơ bên trái hoặc tải lên bộ tài liệu mới để xem báo cáo phân tích chéo.",
    processingTitle: (n) => `Đang đọc và đối chiếu ${n} tài liệu...`,
    processingHint: "Hệ thống sẽ tự động cập nhật kết quả sau vài giây.",
    failedFallback: "Phân tích hồ sơ thất bại.",
    execSummary: "Tóm tắt điều hành",
    missingDocs: "Tài liệu còn thiếu / cần bổ sung",
    contradictions: "Mâu thuẫn / Sai lệch phát hiện",
    timeline: "Dòng thời gian sự kiện",
    risks: "Rủi ro pháp lý",
    legalBasis: "Căn cứ",
    recommendations: "Khuyến nghị xử lý",
    perDocTitle: (n) => `Chi tiết từng tài liệu (${n})`,
  },
  en: {
    title: "Multi-Document Dossier Analysis",
    subtitle:
      "Upload a full document set (PDF, scanned PDF with OCR, DOCX, JPG/PNG images) for AI to build a chronological timeline, detect contradictions, list missing papers, and assess legal risks.",
    formTitle: "Create New Analysis Dossier",
    nameLabel: "Dossier / Case Name",
    namePlaceholder: "e.g. Work Permit Dossier for Japanese Director",
    typeLabel: "Dossier Type",
    goalLabel: "Review Objective (optional)",
    goalPlaceholder: "e.g. Check missing documents, signature date conflicts, and work permit exemption",
    filesLabel: "Select multiple documents (up to 15 files)",
    uploadErr: "Unable to upload dossier.",
    submittingBtn: "Extracting & initializing...",
    submitBtn: "Analyze Dossier",
    listTitle: "Uploaded Dossiers",
    loading: "Loading...",
    emptyList: "No dossiers yet.",
    docsWord: "documents",
    statusDone: "Completed",
    statusProcessing: "Processing",
    statusError: "Error",
    selectHint: "Select a dossier on the left or upload a new document set to view the cross-analysis report.",
    processingTitle: (n) => `Reading and cross-checking ${n} documents...`,
    processingHint: "Results will automatically refresh in a few seconds.",
    failedFallback: "Dossier analysis failed.",
    execSummary: "Executive Summary",
    missingDocs: "Missing / Required Documents",
    contradictions: "Detected Contradictions / Discrepancies",
    timeline: "Event Timeline",
    risks: "Legal Risks",
    legalBasis: "Legal basis",
    recommendations: "Action Recommendations",
    perDocTitle: (n) => `Document Breakdown (${n})`,
  },
  zh: {
    title: "多文件案卷综合分析",
    subtitle:
      "上传全套材料（普通 PDF、扫描版 PDF OCR、DOCX、JPG/PNG 图片），由 AI 自动梳理时间线、排查矛盾、列出缺失文件并评估法律风险。",
    formTitle: "新建分析案卷",
    nameLabel: "案卷 / 案件名称",
    namePlaceholder: "例如：日籍总经理工作许可申请案卷",
    typeLabel: "案卷类型",
    goalLabel: "审查目标（可选）",
    goalPlaceholder: "例如：排查缺失文件、签署日期矛盾及免办工作许可条件",
    filesLabel: "选择多份文件（最多 15 个）",
    uploadErr: "无法上传案卷。",
    submittingBtn: "正在提取并初始化...",
    submitBtn: "分析整套案卷",
    listTitle: "已上传案卷",
    loading: "加载中...",
    emptyList: "暂无案卷。",
    docsWord: "份文件",
    statusDone: "已完成",
    statusProcessing: "处理中",
    statusError: "错误",
    selectHint: "请在左侧选择一个案卷或上传新材料以查看交叉分析报告。",
    processingTitle: (n) => `正在读取并交叉比对 ${n} 份文件...`,
    processingHint: "系统将在几秒后自动更新结果。",
    failedFallback: "案卷分析失败。",
    execSummary: "执行摘要",
    missingDocs: "缺失 / 需补充的文件",
    contradictions: "发现的矛盾 / 偏差",
    timeline: "事件时间线",
    risks: "法律风险",
    legalBasis: "法律依据",
    recommendations: "处理建议",
    perDocTitle: (n) => `各文件详情 (${n})`,
  },
  ko: {
    title: "다중 서류 일괄 분석",
    subtitle:
      "전체 서류(일반 PDF, 스캔 PDF OCR, DOCX, JPG/PNG 이미지)를 업로드하면 AI가 타임라인 구성, 모순 탐지, 누락 서류 확인 및 법적 리스크 평가를 수행합니다.",
    formTitle: "새 분석 서류함 만들기",
    nameLabel: "서류함 / 사건명",
    namePlaceholder: "예: 일본인 대표이사 취업허가 서류",
    typeLabel: "서류 유형",
    goalLabel: "검토 목적 (선택 사항)",
    goalPlaceholder: "예: 누락 서류, 서명 날짜 불일치 및 취업허가 면제 요건 점검",
    filesLabel: "여러 파일 선택 (최대 15개)",
    uploadErr: "서류를 업로드할 수 없습니다.",
    submittingBtn: "추출 및 초기화 중...",
    submitBtn: "서류 일괄 분석",
    listTitle: "업로드된 서류함",
    loading: "불러오는 중...",
    emptyList: "등록된 서류함이 없습니다.",
    docsWord: "개 문서",
    statusDone: "완료",
    statusProcessing: "처리 중",
    statusError: "오류",
    selectHint: "왼쪽에서 서류함을 선택하거나 새 문서를 업로드해 교차 분석 보고서를 확인하세요.",
    processingTitle: (n) => `${n}개 문서를 읽고 교차 검증하는 중...`,
    processingHint: "잠시 후 결과가 자동으로 업데이트됩니다.",
    failedFallback: "서류 분석에 실패했습니다.",
    execSummary: "핵심 요약",
    missingDocs: "누락 / 보완 필요 서류",
    contradictions: "발견된 모순 / 불일치",
    timeline: "사건 타임라인",
    risks: "법적 리스크",
    legalBasis: "법적 근거",
    recommendations: "대응 권고사항",
    perDocTitle: (n) => `문서별 세부 내역 (${n})`,
  },
  ja: {
    title: "複数資料一括分析",
    subtitle:
      "一式の書類（通常PDF、スキャンPDF OCR、DOCX、JPG/PNG画像）をアップロードすると、AIが時系列整理、矛盾検出、不足書類の抽出、法的リスク評価を行います。",
    formTitle: "新規分析案件を作成",
    nameLabel: "案件・資料セット名",
    namePlaceholder: "例：日本人取締役の労働許可申請書類一式",
    typeLabel: "資料区分",
    goalLabel: "レビュー目的（任意）",
    goalPlaceholder: "例：不足書類、署名日の矛盾、労働許可免除要件の確認",
    filesLabel: "複数ファイルを選択（最大15件）",
    uploadErr: "資料をアップロードできませんでした。",
    submittingBtn: "抽出・初期化中...",
    submitBtn: "資料一式を分析",
    listTitle: "アップロード済み案件",
    loading: "読み込み中...",
    emptyList: "案件はまだありません。",
    docsWord: "件の資料",
    statusDone: "完了",
    statusProcessing: "処理中",
    statusError: "エラー",
    selectHint: "左側から案件を選択するか、新しい資料一式をアップロードしてクロス分析レポートを表示してください。",
    processingTitle: (n) => `${n}件の資料を読み取り・照合中...`,
    processingHint: "数秒後に結果が自動更新されます。",
    failedFallback: "資料の分析に失敗しました。",
    execSummary: "エグゼクティブサマリー",
    missingDocs: "不足・追加が必要な書類",
    contradictions: "検出された矛盾・不整合",
    timeline: "時系列タイムライン",
    risks: "法的リスク",
    legalBasis: "法的根拠",
    recommendations: "対応推奨事項",
    perDocTitle: (n) => `資料別の詳細 (${n})`,
  },
};

export default function DossierPage() {
  const router = useRouter();
  const [lang] = useLang();
  const t = DOSSIER_TEXT[lang];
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

  const reloadList = (targetLang = lang) => {
    listDossiers(targetLang)
      .then((rows) => {
        setDossiers(rows);
        if (selected) {
          const match = rows.find((r) => r.id === selected.id);
          if (match && match.status !== "processing") {
            getDossier(match.id, targetLang).then(setSelected).catch(() => {});
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!authChecked) return;
    listDossierTypes(lang).then((r) => setTypes(r.types || [])).catch(() => {});
    reloadList(lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authChecked, lang]);

  useEffect(() => {
    if (!selected || selected.status !== "processing") return;
    const timer = setInterval(() => {
      getDossier(selected.id, lang)
        .then((fresh) => {
          setSelected(fresh);
          if (fresh.status !== "processing") {
            reloadList(lang);
          }
        })
        .catch(() => {});
    }, 3000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id, selected?.status, lang]);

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
      fd.append("lang", lang);
      Array.from(files).forEach((f) => fd.append("files", f));
      const created = await createDossier(fd);
      setTitle("");
      setDescription("");
      setFiles(null);
      setSelected(created);
      reloadList(lang);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.uploadErr);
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
          <h1 className="text-2xl font-serif font-semibold text-[#1C2333]">{t.title}</h1>
        </div>
        <p className="text-sm text-[#5B6472] mb-6">{t.subtitle}</p>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-6">
            <form onSubmit={handleSubmit} className="bg-white rounded-lg border border-[#DCD7C9] p-5 space-y-4 shadow-sm">
              <h2 className="text-base font-semibold text-[#1C2333]">{t.formTitle}</h2>
              <div>
                <label className="block text-xs font-semibold text-[#1C2333] mb-1">{t.nameLabel}</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t.namePlaceholder}
                  className="w-full rounded-md border border-[#DCD7C9] px-3 py-2 text-sm focus:border-[#9C7A3C] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1C2333] mb-1">{t.typeLabel}</label>
                <select
                  value={dossierType}
                  onChange={(e) => setDossierType(e.target.value)}
                  className="w-full rounded-md border border-[#DCD7C9] px-3 py-2 text-sm bg-white focus:border-[#9C7A3C] focus:outline-none"
                >
                  {types.map((tp) => (
                    <option key={tp.key} value={tp.key}>
                      {tp.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1C2333] mb-1">{t.goalLabel}</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t.goalPlaceholder}
                  className="w-full rounded-md border border-[#DCD7C9] px-3 py-2 text-sm focus:border-[#9C7A3C] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1C2333] mb-1">{t.filesLabel}</label>
                <input
                  type="file"
                  multiple
                  required
                  accept=".pdf,.docx,.txt,.jpg,.jpeg,.png"
                  onChange={(e) => setFiles(e.target.files)}
                  className="w-full text-xs text-[#5B6472] file:mr-3 file:rounded-md file:border file:border-[#DCD7C9] file:bg-[#FAF8F3] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[#1C2333]"
                />
              </div>
              <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 leading-relaxed">
                {lang === "vi"
                  ? "Lưu ý bảo mật dữ liệu: Tính năng tự động ẩn thông tin cá nhân/bí mật kinh doanh (masking) hiện chưa khả dụng. Vui lòng xóa hoặc che các thông tin nhạy cảm (CMND/CCCD, số tài khoản, bí mật thương mại) trước khi tải hồ sơ lên."
                  : lang === "ja"
                  ? "個人情報・機密情報の注意：自動マスキング機能はまだ利用できません。アップロード前に、個人情報（身分証番号、口座番号、営業秘密など）を削除または伏せてからご利用ください。"
                  : lang === "zh"
                  ? "数据隐私提示：自动脱敏功能尚未上线。上传前请先删除或遮蔽个人身份信息、银行账号及商业机密。"
                  : lang === "ko"
                  ? "개인정보 보호 안내: 자동 마스킹 기능이 아직 준비되지 않았습니다. 업로드 전에 주민등록번호, 계좌번호, 영업비밀 등 민감 정보를 삭제하거나 가려 주세요."
                  : "Privacy notice: Automatic data masking is not available yet. Please remove or redact personal IDs, bank details, and trade secrets before uploading."}
              </div>
              {error && <p className="text-xs text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#16213E] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1C2333] disabled:opacity-60"
              >
                {submitting ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                {submitting ? t.submittingBtn : t.submitBtn}
              </button>
            </form>

            <div className="bg-white rounded-lg border border-[#DCD7C9] p-5 shadow-sm">
              <h2 className="text-base font-semibold text-[#1C2333] mb-3">{t.listTitle}</h2>
              {loading ? (
                <p className="text-sm text-[#5B6472]">{t.loading}</p>
              ) : dossiers.length === 0 ? (
                <p className="text-sm text-[#5B6472]">{t.emptyList}</p>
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
                            {d.dossier_type_label} · {d.document_count} {t.docsWord}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] px-2 py-0.5 rounded-full border border-[#DCD7C9] bg-white text-[#5B6472]">
                            {d.status === "done" ? t.statusDone : d.status === "processing" ? t.statusProcessing : t.statusError}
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
                {t.selectHint}
              </div>
            ) : selected.status === "processing" ? (
              <div className="bg-white rounded-lg border border-[#DCD7C9] p-8 flex flex-col items-center gap-3">
                <Loader2 size={28} className="animate-spin text-[#9C7A3C]" />
                <p className="text-sm font-medium text-[#1C2333]">{t.processingTitle(selected.document_count)}</p>
                <p className="text-xs text-[#5B6472]">{t.processingHint}</p>
              </div>
            ) : selected.status === "failed" ? (
              <div className="bg-white rounded-lg border border-red-200 p-6 text-sm text-red-700">
                {selected.error_message || t.failedFallback}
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
                      <h3 className="text-sm font-semibold text-[#1C2333] mb-1">{t.execSummary}</h3>
                      <p className="text-sm text-[#3B4252] leading-relaxed text-justify">
                        {selected.summary.executive_summary}
                      </p>
                    </div>

                    {selected.summary.missing_documents.length > 0 && (
                      <div>
                        <h3 className="text-sm font-semibold text-[#1C2333] mb-2 flex items-center gap-1.5">
                          <AlertTriangle size={15} className="text-amber-600" /> {t.missingDocs}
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
                        <h3 className="text-sm font-semibold text-[#1C2333] mb-2">{t.contradictions}</h3>
                        <ul className="list-disc pl-5 space-y-1 text-sm text-red-700">
                          {selected.summary.contradictions.map((c, i) => (
                            <li key={i}>{c}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {selected.summary.timeline.length > 0 && (
                      <div>
                        <h3 className="text-sm font-semibold text-[#1C2333] mb-2">{t.timeline}</h3>
                        <div className="space-y-1.5">
                          {selected.summary.timeline.map((ev, i) => (
                            <div key={i} className="text-sm border-l-2 border-[#C6A15C] pl-3 py-0.5">
                              <span className="font-semibold text-[#1C2333]">{ev.date}</span>: {ev.event}{" "}
                              <span className="text-xs text-[#8A919C]">({ev.source_doc})</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {selected.summary.risks.length > 0 && (
                      <div>
                        <h3 className="text-sm font-semibold text-[#1C2333] mb-2">{t.risks}</h3>
                        <div className="space-y-2">
                          {selected.summary.risks.map((r, i) => (
                            <div key={i} className="rounded border border-[#EAE5D8] p-3 text-sm">
                              <div className="font-semibold text-[#1C2333]">
                                [{r.severity.toUpperCase()}] {r.title}
                              </div>
                              <p className="text-xs text-[#3B4252] mt-1">{r.detail}</p>
                              <p className="text-[11px] text-[#9C7A3C] mt-1">{t.legalBasis}: {r.legal_basis}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {selected.summary.recommendations.length > 0 && (
                      <div>
                        <h3 className="text-sm font-semibold text-[#1C2333] mb-2 flex items-center gap-1.5">
                          <CheckCircle2 size={15} className="text-emerald-600" /> {t.recommendations}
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
                    <h3 className="text-sm font-semibold text-[#1C2333] mb-2">{t.perDocTitle(selected.documents.length)}</h3>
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
