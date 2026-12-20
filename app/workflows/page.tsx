"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, Clock, GitBranch, Loader2, Play, Trash2 } from "lucide-react";
import AppSidebar from "@/app/components/AppSidebar";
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

export default function WorkflowsPage() {
  const router = useRouter();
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

  const reload = () => {
    listWorkflowRuns()
      .then(setRuns)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!authChecked) return;
    listWorkflowTemplates().then((r) => setTemplates(r.templates || [])).catch(() => {});
    reload();
  }, [authChecked]);

  async function handleStart(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      await createWorkflowRun({
        template_key: selectedTpl,
        title: customTitle.trim() || undefined,
      });
      setCustomTitle("");
      reload();
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleTask(taskId: number, currentStatus: string) {
    const nextStatus = currentStatus === "done" ? "in_progress" : "done";
    const updated = await updateWorkflowTask(taskId, { status: nextStatus });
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
          <h1 className="text-2xl font-serif font-semibold text-[#1C2333]">Tự động hóa quy trình pháp chế</h1>
        </div>
        <p className="text-sm text-[#5B6472] mb-6">
          Khởi tạo và theo dõi từng bước quy trình pháp chế chuẩn hóa (kèm căn cứ pháp luật và hạn SLA tự động).
        </p>

        <form onSubmit={handleStart} className="bg-white rounded-lg border border-[#DCD7C9] p-5 mb-8 shadow-sm">
          <h2 className="text-base font-semibold text-[#1C2333] mb-3">Khởi tạo quy trình mới</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-[#1C2333] mb-1">Chọn mẫu quy trình chuẩn</label>
              <select
                value={selectedTpl}
                onChange={(e) => setSelectedTpl(e.target.value)}
                className="w-full rounded-md border border-[#DCD7C9] px-3 py-2 text-sm bg-white focus:border-[#9C7A3C] focus:outline-none"
              >
                {templates.map((t) => (
                  <option key={t.key} value={t.key}>
                    [{t.category}] {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C2333] mb-1">Tên vụ việc / Hợp đồng (tùy chọn)</label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="vd: Trình ký HĐ dịch vụ Công ty ABC"
                className="w-full rounded-md border border-[#DCD7C9] px-3 py-2 text-sm focus:border-[#9C7A3C] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[#16213E] px-4 py-2 text-sm font-medium text-white hover:bg-[#1C2333] disabled:opacity-60"
            >
              {creating ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
              Khởi tạo quy trình
            </button>
          </div>
        </form>

        {loading ? (
          <p className="text-sm text-[#5B6472]">Đang tải...</p>
        ) : runs.length === 0 ? (
          <div className="bg-white rounded-lg border border-[#DCD7C9] p-8 text-center text-sm text-[#5B6472]">
            Chưa có quy trình nào đang chạy. Chọn một mẫu phía trên để bắt đầu.
          </div>
        ) : (
          <div className="space-y-6">
            {runs.map((run) => (
              <div key={run.id} className="bg-white rounded-lg border border-[#DCD7C9] p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <h3 className="text-base font-semibold text-[#1C2333]">{run.title}</h3>
                    <p className="text-xs text-[#5B6472]">
                      Tiến độ: {run.progress.done}/{run.progress.total} bước · Trạng thái:{" "}
                      <span className={run.status === "completed" ? "text-emerald-700 font-semibold" : "text-[#9C7A3C] font-semibold"}>
                        {run.status === "completed" ? "Hoàn tất" : "Đang thực hiện"}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteRun(run.id)}
                    className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
                  >
                    <Trash2 size={14} /> Xóa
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
                          title="Đánh dấu hoàn tất / Đang làm"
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
                              Bước {task.step_order}: {task.title}
                            </span>
                            {task.due_date && (
                              <span className="text-[11px] px-2 py-0.5 rounded border border-[#DCD7C9] bg-white text-[#5B6472]">
                                Hạn SLA: {task.due_date}
                              </span>
                            )}
                          </div>
                          {task.description && <p className="text-xs text-[#3B4252] mt-1">{task.description}</p>}
                          {task.legal_basis && (
                            <p className="text-[11px] text-[#9C7A3C] mt-1 font-medium">Căn cứ: {task.legal_basis}</p>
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
