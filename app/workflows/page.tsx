"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, Clock, GitBranch, Loader2, Play, Trash2 } from "lucide-react";
import AppSidebar from "@/app/components/AppSidebar";
import { useLang, type Lang } from "@/lib/lang";
import {
  createWorkflowRun,
  deleteWorkflowRun,
  getMe,
  listWorkflowRuns,
  listWorkflowTemplates,
  updateWorkflowTask,
  type WorkflowRunItem,
  type WorkflowTemplateItem,
} from "@/lib/api";

const WF_TEXT: Record<
  Lang,
  {
    title: string;
    subtitle: string;
    startTitle: string;
    tplLabel: string;
    nameLabel: string;
    namePlaceholder: string;
    startBtn: string;
    loading: string;
    empty: string;
    progress: string;
    stepsWord: string;
    status: string;
    completed: string;
    inProgress: string;
    del: string;
    toggleTitle: string;
    stepPrefix: string;
    slaLabel: string;
    legalBasisLabel: string;
  }
> = {
  vi: {
    title: "Tự động hóa quy trình pháp chế",
    subtitle: "Khởi tạo và theo dõi từng bước quy trình pháp chế chuẩn hóa (kèm căn cứ pháp luật và hạn SLA tự động).",
    startTitle: "Khởi tạo quy trình mới",
    tplLabel: "Chọn mẫu quy trình chuẩn",
    nameLabel: "Tên vụ việc / Hợp đồng (tùy chọn)",
    namePlaceholder: "vd: Trình ký HĐ dịch vụ Công ty ABC",
    startBtn: "Khởi tạo quy trình",
    loading: "Đang tải...",
    empty: "Chưa có quy trình nào đang chạy. Chọn một mẫu phía trên để bắt đầu.",
    progress: "Tiến độ",
    stepsWord: "bước",
    status: "Trạng thái",
    completed: "Hoàn tất",
    inProgress: "Đang thực hiện",
    del: "Xóa",
    toggleTitle: "Đánh dấu hoàn tất / Đang làm",
    stepPrefix: "Bước",
    slaLabel: "Hạn SLA",
    legalBasisLabel: "Căn cứ",
  },
  en: {
    title: "Legal Workflow Automation",
    subtitle: "Launch and track standardized multi-step legal workflows with statutory basis and automatic SLA deadlines.",
    startTitle: "Start a New Workflow",
    tplLabel: "Select Standard Workflow Template",
    nameLabel: "Case / Contract Name (optional)",
    namePlaceholder: "e.g. Service Contract Approval - ABC Corp",
    startBtn: "Start Workflow",
    loading: "Loading...",
    empty: "No active workflows yet. Select a template above to begin.",
    progress: "Progress",
    stepsWord: "steps",
    status: "Status",
    completed: "Completed",
    inProgress: "In progress",
    del: "Delete",
    toggleTitle: "Toggle completed / in progress",
    stepPrefix: "Step",
    slaLabel: "SLA Due",
    legalBasisLabel: "Legal basis",
  },
  zh: {
    title: "法务流程自动化",
    subtitle: "启动并跟踪标准化法务流程（附法律依据与自动 SLA 期限）。",
    startTitle: "启动新流程",
    tplLabel: "选择标准流程模板",
    nameLabel: "案件 / 合同名称（可选）",
    namePlaceholder: "例如：ABC 公司服务合同审批",
    startBtn: "启动流程",
    loading: "加载中...",
    empty: "暂无运行中的流程。请在上方选择模板开始。",
    progress: "进度",
    stepsWord: "步",
    status: "状态",
    completed: "已完成",
    inProgress: "进行中",
    del: "删除",
    toggleTitle: "切换已完成 / 进行中",
    stepPrefix: "第",
    slaLabel: "SLA 期限",
    legalBasisLabel: "法律依据",
  },
  ko: {
    title: "법무 워크플로우 자동화",
    subtitle: "법적 근거와 자동 SLA 기한이 포함된 표준 법무 프로세스를 시작하고 추적합니다.",
    startTitle: "새 워크플로우 시작",
    tplLabel: "표준 워크플로우 템플릿 선택",
    nameLabel: "사건 / 계약명 (선택 사항)",
    namePlaceholder: "예: ABC사 용역계약 체결 승인",
    startBtn: "워크플로우 시작",
    loading: "불러오는 중...",
    empty: "실행 중인 워크플로우가 없습니다. 위에서 템플릿을 선택해 시작하세요.",
    progress: "진행률",
    stepsWord: "단계",
    status: "상태",
    completed: "완료",
    inProgress: "진행 중",
    del: "삭제",
    toggleTitle: "완료 / 진행 중 전환",
    stepPrefix: "단계",
    slaLabel: "SLA 기한",
    legalBasisLabel: "법적 근거",
  },
  ja: {
    title: "法務ワークフロー自動化",
    subtitle: "法的根拠と自動SLA期限付きの標準法務プロセスを開始・追跡します。",
    startTitle: "新しいワークフローを開始",
    tplLabel: "標準ワークフローテンプレートを選択",
    nameLabel: "案件・契約名（任意）",
    namePlaceholder: "例：ABC社 業務委託契約 承認申請",
    startBtn: "ワークフロー開始",
    loading: "読み込み中...",
    empty: "実行中のワークフローはありません。上のテンプレートを選択して開始してください。",
    progress: "進捗",
    stepsWord: "ステップ",
    status: "ステータス",
    completed: "完了",
    inProgress: "進行中",
    del: "削除",
    toggleTitle: "完了 / 進行中を切り替え",
    stepPrefix: "ステップ",
    slaLabel: "SLA期限",
    legalBasisLabel: "法的根拠",
  },
};

export default function WorkflowsPage() {
  const router = useRouter();
  const [lang] = useLang();
  const t = WF_TEXT[lang];
  const [authChecked, setAuthChecked] = useState(false);
  const [templates, setTemplates] = useState<WorkflowTemplateItem[]>([]);
  const [runs, setRuns] = useState<WorkflowRunItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTpl, setSelectedTpl] = useState("contract_approval");
  const [customTitle, setCustomTitle] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    getMe()
      .then(() => setAuthChecked(true))
      .catch(() => router.push("/login"));
  }, [router]);

  const reload = (targetLang = lang) => {
    listWorkflowRuns(targetLang)
      .then(setRuns)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!authChecked) return;
    listWorkflowTemplates(lang).then((r) => setTemplates(r.templates || [])).catch(() => {});
    reload(lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authChecked, lang]);

  async function handleStart(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      await createWorkflowRun({
        template_key: selectedTpl,
        title: customTitle.trim() || undefined,
        lang,
      });
      setCustomTitle("");
      reload(lang);
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleTask(taskId: number, currentStatus: string) {
    const nextStatus = currentStatus === "done" ? "in_progress" : "done";
    const updated = await updateWorkflowTask(taskId, { status: nextStatus }, lang);
    setRuns((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  }

  async function handleDeleteRun(runId: number) {
    await deleteWorkflowRun(runId);
    setRuns((prev) => prev.filter((r) => r.id !== runId));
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
      <AppSidebar active="workflows" />
      <main className="flex-1 p-6 md:p-10 max-w-6xl mx-auto">
        <div className="flex items-center gap-3 mb-2">
          <GitBranch size={24} className="text-[#9C7A3C]" />
          <h1 className="text-2xl font-serif font-semibold text-[#1C2333]">{t.title}</h1>
        </div>
        <p className="text-sm text-[#5B6472] mb-6">{t.subtitle}</p>

        <form onSubmit={handleStart} className="bg-white rounded-lg border border-[#DCD7C9] p-5 mb-8 shadow-sm">
          <h2 className="text-base font-semibold text-[#1C2333] mb-3">{t.startTitle}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-[#1C2333] mb-1">{t.tplLabel}</label>
              <select
                value={selectedTpl}
                onChange={(e) => setSelectedTpl(e.target.value)}
                className="w-full rounded-md border border-[#DCD7C9] px-3 py-2 text-sm bg-white focus:border-[#9C7A3C] focus:outline-none"
              >
                {templates.map((tpl) => (
                  <option key={tpl.key} value={tpl.key}>
                    [{tpl.category}] {tpl.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C2333] mb-1">{t.nameLabel}</label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder={t.namePlaceholder}
                className="w-full rounded-md border border-[#DCD7C9] px-3 py-2 text-sm focus:border-[#9C7A3C] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[#16213E] px-4 py-2 text-sm font-medium text-white hover:bg-[#1C2333] disabled:opacity-60"
            >
              {creating ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
              {t.startBtn}
            </button>
          </div>
        </form>

        {loading ? (
          <p className="text-sm text-[#5B6472]">{t.loading}</p>
        ) : runs.length === 0 ? (
          <div className="bg-white rounded-lg border border-[#DCD7C9] p-8 text-center text-sm text-[#5B6472]">
            {t.empty}
          </div>
        ) : (
          <div className="space-y-6">
            {runs.map((run) => (
              <div key={run.id} className="bg-white rounded-lg border border-[#DCD7C9] p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <h3 className="text-base font-semibold text-[#1C2333]">{run.title}</h3>
                    <p className="text-xs text-[#5B6472]">
                      {t.progress}: {run.progress.done}/{run.progress.total} {t.stepsWord} · {t.status}:{" "}
                      <span className={run.status === "completed" ? "text-emerald-700 font-semibold" : "text-[#9C7A3C] font-semibold"}>
                        {run.status === "completed" ? t.completed : t.inProgress}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteRun(run.id)}
                    className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
                  >
                    <Trash2 size={14} /> {t.del}
                  </button>
                </div>

                <div className="space-y-2.5">
                  {run.tasks.map((task) => {
                    const isDone = task.status === "done";
                    return (
                      <div
                        key={task.id}
                        className={`rounded-md border p-3.5 flex items-start gap-3 transition ${
                          isDone ? "border-emerald-200 bg-emerald-50/40" : "border-[#EAE5D8] bg-[#FAF8F3]/50"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleTask(task.id, task.status)}
                          className="mt-0.5 text-[#9C7A3C] hover:text-[#16213E]"
                          title={t.toggleTitle}
                        >
                          {isDone ? (
                            <CheckCircle2 size={18} className="text-emerald-600" />
                          ) : task.status === "in_progress" ? (
                            <Clock size={18} className="text-amber-600" />
                          ) : (
                            <Circle size={18} className="text-slate-400" />
                          )}
                        </button>
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className={`text-sm font-semibold ${isDone ? "line-through text-[#5B6472]" : "text-[#1C2333]"}`}>
                              {t.stepPrefix} {task.step_order}: {task.title}
                            </span>
                            {task.due_date && (
                              <span className="text-[11px] px-2 py-0.5 rounded border border-[#DCD7C9] bg-white text-[#5B6472]">
                                {t.slaLabel}: {task.due_date}
                              </span>
                            )}
                          </div>
                          {task.description && <p className="text-xs text-[#3B4252] mt-1">{task.description}</p>}
                          {task.legal_basis && (
                            <p className="text-[11px] text-[#9C7A3C] mt-1 font-medium">{t.legalBasisLabel}: {task.legal_basis}</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
