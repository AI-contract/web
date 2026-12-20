"use client";

import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import LangSwitcher from "@/app/components/LangSwitcher";
import { useLang } from "@/lib/lang";
import {
  CONTACT_ADDRESS,
  CONTACT_EMAIL,
  CONTACT_PHONE,
  OPERATOR_NAME,
  SUPERVISING_LAWYER,
  TERMS,
  TERMS_UPDATED,
} from "@/lib/terms";
import { PRIVACY } from "@/lib/privacy";

export default function TermsPage() {
  const [lang] = useLang();
  const t = TERMS[lang];

  return (
    <div className="min-h-screen bg-[#FAF8F3]">
      <header className="bg-[#16213E] text-white">
        <div className="max-w-4xl mx-auto px-6 py-3 flex items-center gap-4">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm text-slate-300 hover:text-white"
          >
            <ArrowLeft size={16} /> {t.back}
          </Link>
          <span className="inline-flex items-center gap-2 text-lg font-semibold">
            <FileText size={20} className="text-[#C6A15C]" /> {t.linkLabel}
          </span>
          <LangSwitcher />
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-10">
        <h1 className="text-3xl font-serif font-semibold text-[#1C2333]">{t.pageTitle}</h1>
        <p className="mt-2 text-sm text-[#8A919C]">
          {t.updatedLabel}: {TERMS_UPDATED}
        </p>
        <p className="mt-5 text-base leading-relaxed text-[#1C2333]">{t.intro}</p>

        <div className="mt-8 space-y-6">
          <section className="bg-white border border-[#DCD7C9] border-l-4 border-l-[#9C7A3C] rounded-lg px-6 py-5">
            <h2 className="text-lg font-semibold text-[#1C2333] mb-3">{t.operatorTitle}</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[15px] text-[#3B4252]">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-[#8A919C]">{t.operatorLabel}</dt>
                <dd className="mt-0.5 font-medium text-[#1C2333]">{OPERATOR_NAME || t.pendingConfig}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-[#8A919C]">{t.lawyerLabel}</dt>
                <dd className="mt-0.5 font-medium text-[#1C2333]">{SUPERVISING_LAWYER || t.pendingConfig}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-[#8A919C]">{t.emailLabel}</dt>
                <dd className="mt-0.5">{CONTACT_EMAIL || t.pendingConfig}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-[#8A919C]">{t.phoneLabel}</dt>
                <dd className="mt-0.5">{CONTACT_PHONE || t.pendingConfig}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium uppercase tracking-wide text-[#8A919C]">{t.addressLabel}</dt>
                <dd className="mt-0.5">{CONTACT_ADDRESS || t.pendingConfig}</dd>
              </div>
            </dl>
          </section>

          {t.sections.map((section, i) => (
            <section key={section.title} className="bg-white border border-[#DCD7C9] rounded-lg px-6 py-5">
              <h2 className="text-lg font-semibold text-[#1C2333] mb-3">
                <span className="text-[#9C7A3C] mr-2">{i + 1}.</span>
                {section.title}
              </h2>
              <ul className="list-disc pl-5 space-y-2 text-[15px] leading-relaxed text-[#3B4252]">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}

          <p className="text-sm text-[#5B6472]">
            <Link href="/privacy" className="text-[#9C7A3C] underline hover:text-[#7D612E]">
              {PRIVACY[lang].linkLabel} →
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
