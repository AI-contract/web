"use client";

/**
 * app/legal-lookup/admin/page.tsx — Trang quản trị cập nhật văn bản & metadata pháp lý (U-C + U-B).
 *
 * Chỉ hiển thị nội dung cho quản trị viên (ADMIN_EMAILS kiểm ở backend /legal/admin/update/access).
 * Người dùng thường nhận thông báo từ chối và không gọi được bất kỳ endpoint cập nhật nào (backend chặn 403).
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Database, FilePlus2, ListChecks, Lock, Loader2 } from "lucide-react";
import AppSidebar from "@/app/components/AppSidebar";
import { PageHeader, useAuthGuard } from "../_components/live";
import AdminUpdatePanel from "../_components/admin-update-panel";
import AdminMetadataPanel from "../_components/admin-metadata-panel";
import AdminSyncQueuePanel from "../_components/admin-sync-queue-panel";
import {
  getLegalUpdateAccess,
  type LegalCoreLawOption,
  type LegalUpdateJob,
} from "@/lib/api";

type Tab = "update" | "queue" | "metadata";
type AccessState = "loading" | "denied" | "granted";

export default function LegalAdminPage() {
  const ready = useAuthGuard();
  const [access, setAccess] = useState<AccessState>("loading");
  const [tab, setTab] = useState<Tab>("update");
  const [coreLaws, setCoreLaws] = useState<LegalCoreLawOption[]>([]);
  const [jobs, setJobs] = useState<LegalUpdateJob[]>([]);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    getLegalUpdateAccess()
      .then((res) => {
        if (cancelled) return;
        if (!res.admin) {
          setAccess("denied");
          return;
        }
        setCoreLaws(res.core_laws);
        setJobs(res.jobs);
        setAccess("granted");
      })
      .catch(() => {
        if (!cancelled) setAccess("denied");
      });
    return () => {
      cancelled = true;
    };
  }, [ready]);

  if (!ready) return null;

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#1C2333] flex">
      <AppSidebar active="legalLookup" />
      <div className="flex-1 min-w-0 flex flex-col">
        <PageHeader
          title="Quản trị kho văn bản pháp luật"
          backHref="/legal-lookup"
          backLabel="Tra cứu pháp lý"
        />

        <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/legal-lookup"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B6472] hover:text-[#1C2333]"
            >
              <ArrowLeft size={14} /> Quay lại Tra cứu pháp lý
            </Link>

            {access === "granted" && (
              <div className="inline-flex rounded-lg border border-[#DCD7C9] bg-white p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setTab("update")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                    tab === "update" ? "bg-[#1A2340] text-white" : "text-[#5B6472] hover:text-[#1C2333]"
                  }`}
                >
                  <FilePlus2 size={13} /> Cập nhật văn bản (U-C)
                </button>
                <button
                  type="button"
                  onClick={() => setTab("queue")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                    tab === "queue" ? "bg-[#1A2340] text-white" : "text-[#5B6472] hover:text-[#1C2333]"
                  }`}
                >
                  <ListChecks size={13} /> Hàng đợi Tự động (S4)
                </button>
                <button
                  type="button"
                  onClick={() => setTab("metadata")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                    tab === "metadata" ? "bg-[#1A2340] text-white" : "text-[#5B6472] hover:text-[#1C2333]"
                  }`}
                >
                  <Database size={13} /> Quản lý Metadata (U-B)
                </button>
              </div>
            )}
          </div>

          {access === "loading" && (
            <div className="rounded-lg border border-[#DCD7C9] bg-white p-6 flex items-center gap-2 text-sm text-[#5B6472]">
              <Loader2 size={16} className="animate-spin text-[#9C7A3C]" />
              <span>Đang kiểm tra quyền quản trị…</span>
            </div>
          )}

          {access === "denied" && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-3 text-sm text-amber-900">
              <Lock size={18} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">Trang này chỉ dành cho quản trị viên</p>
                <p className="text-xs mt-1">
                  Tài khoản hiện tại không nằm trong danh sách quản trị (`ADMIN_EMAILS`).
                </p>
              </div>
            </div>
          )}

          {access === "granted" && tab === "update" && (
            <AdminUpdatePanel coreLaws={coreLaws} initialJobs={jobs} />
          )}

          {access === "granted" && tab === "queue" && <AdminSyncQueuePanel />}

          {access === "granted" && tab === "metadata" && <AdminMetadataPanel />}
        </main>
      </div>
    </div>
  );
}
