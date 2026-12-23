"use client";

import { useEffect, useRef, useState } from "react";
import { PlayCircle, Subtitles } from "lucide-react";
import type { Lang } from "@/lib/lang";

const VIDEO_LABELS: Record<
  Lang,
  {
    tag: string;
    title: string;
    desc: string;
    subLabel: string;
    subVi: string;
    subEn: string;
    subOff: string;
  }
> = {
  vi: {
    tag: "Video hướng dẫn",
    title: "Xem tổng quan 60 giây về Legal AI",
    desc: "Khám phá từng tính năng: tra cứu pháp lý IRAC, soạn hợp đồng song ngữ, rà soát rủi ro, phân tích hồ sơ OCR, quy trình pháp chế và nhắc hạn hợp đồng.",
    subLabel: "Phụ đề",
    subVi: "Tiếng Việt",
    subEn: "English",
    subOff: "Tắt",
  },
  en: {
    tag: "Walkthrough Video",
    title: "60-Second Legal AI Overview",
    desc: "Explore each feature step by step: IRAC legal research, bilingual contract drafting, risk review, OCR dossier analysis, legal workflows, and deadline alerts.",
    subLabel: "Subtitles",
    subVi: "Tiếng Việt",
    subEn: "English",
    subOff: "Off",
  },
  zh: {
    tag: "视频指南",
    title: "60 秒快速了解 Legal AI",
    desc: "分步了解各项核心功能：IRAC 法律检索、双语合同起草、风险审查、OCR 案卷分析、法务流程自动化与合同到期预警。",
    subLabel: "字幕",
    subVi: "Tiếng Việt",
    subEn: "English",
    subOff: "关闭",
  },
  ko: {
    tag: "가이드 영상",
    title: "60초 만에 보는 Legal AI 핵심 기능",
    desc: "IRAC 법률 검색, 이중언어 계약서 작성, 리스크 검토, OCR 서류 분석, 법무 워크플로우 및 기한 알림을 단계별로 확인하세요.",
    subLabel: "자막",
    subVi: "Tiếng Việt",
    subEn: "English",
    subOff: "끄기",
  },
  ja: {
    tag: "ガイド動画",
    title: "60秒でわかる Legal AI 概要",
    desc: "IRAC法令検索、バイリンガル契約書作成、リスクレビュー、OCR資料分析、法務ワークフロー、期限アラートを順にご紹介します。",
    subLabel: "字幕",
    subVi: "Tiếng Việt",
    subEn: "English",
    subOff: "オフ",
  },
};

export default function IntroVideoSection({
  lang,
  variant = "landing",
}: {
  lang: Lang;
  variant?: "landing" | "dashboard";
}) {
  const [subLang, setSubLang] = useState<"vi" | "en" | "off">(lang === "vi" ? "vi" : "en");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const vt = VIDEO_LABELS[lang];

  useEffect(() => {
    setSubLang(lang === "vi" ? "vi" : "en");
  }, [lang]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    const syncTracks = () => {
      const tracks = vid.textTracks;
      for (let i = 0; i < tracks.length; i++) {
        const tr = tracks[i];
        tr.mode = subLang !== "off" && tr.language === subLang ? "showing" : "hidden";
      }
    };
    syncTracks();
    vid.addEventListener("loadedmetadata", syncTracks);
    return () => vid.removeEventListener("loadedmetadata", syncTracks);
  }, [subLang]);

  const card = (
    <div className="rounded-xl overflow-hidden border border-[#DCD7C9] bg-[#0E1629] shadow-lg">
      <video
        ref={videoRef}
        controls
        playsInline
        preload="metadata"
        poster="/videos/legalai-intro-poster.jpg?v=2"
        className="w-full aspect-video block bg-[#0E1629]"
      >
        <source src="/videos/legalai-intro.mp4?v=2" type="video/mp4" />
        <track
          kind="subtitles"
          src="/videos/legalai-intro-vi.vtt?v=2"
          srcLang="vi"
          label="Tiếng Việt"
          default={subLang === "vi"}
        />
        <track
          kind="subtitles"
          src="/videos/legalai-intro-en.vtt?v=2"
          srcLang="en"
          label="English"
          default={subLang === "en"}
        />
      </video>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#16213E] text-white text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <Subtitles size={15} className="text-[#C6A15C]" />
          <span>{vt.subLabel}:</span>
        </div>
        <div className="flex items-center gap-1.5">
          {(
            [
              { key: "vi", label: vt.subVi },
              { key: "en", label: vt.subEn },
              { key: "off", label: vt.subOff },
            ] as const
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setSubLang(opt.key)}
              className={`px-2.5 py-1 rounded border transition ${
                subLang === opt.key
                  ? "bg-[#9C7A3C] border-[#9C7A3C] text-white font-medium"
                  : "border-white/20 text-slate-300 hover:text-white"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  if (variant === "dashboard") {
    return (
      <div className="bg-white rounded-lg border border-[#DCD7C9] shadow-sm p-8 mb-8">
        <div className="mb-5">
          <p className="inline-flex items-center gap-1.5 text-[#9C7A3C] text-xs font-semibold tracking-wide uppercase mb-1.5">
            <PlayCircle size={15} />
            {vt.tag}
          </p>
          <h3 className="text-2xl font-semibold text-[#1C2333] mb-1.5">{vt.title}</h3>
          <p className="text-sm text-[#5B6472]">{vt.desc}</p>
        </div>
        {card}
      </div>
    );
  }

  return (
    <section id="video-huong-dan" className="bg-white border-b border-[#DCD7C9]">
      <div className="max-w-5xl mx-auto px-6 py-16">
        <div className="text-center mb-8">
          <p className="inline-flex items-center gap-1.5 text-[#9C7A3C] text-sm font-semibold tracking-wide uppercase mb-2">
            <PlayCircle size={16} />
            {vt.tag}
          </p>
          <h2 className="text-3xl font-semibold text-[#1C2333] mb-3">{vt.title}</h2>
          <p className="text-sm md:text-base text-[#5B6472] max-w-2xl mx-auto">{vt.desc}</p>
        </div>
        {card}
      </div>
    </section>
  );
}
