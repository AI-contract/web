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
    title: "Xem tổng quan 42 giây về Legal AI",
    desc: "Khám phá nhanh quy trình tra cứu pháp lý IRAC, soạn hợp đồng song ngữ, rà soát rủi ro, phân tích hồ sơ OCR và nhắc hạn hợp đồng.",
    subLabel: "Phụ đề",
    subVi: "Tiếng Việt",
    subEn: "English",
    subOff: "Tắt",
  },
  en: {
    tag: "Walkthrough Video",
    title: "42-Second Legal AI Overview",
    desc: "See IRAC legal research, bilingual contract drafting, risk review, OCR dossier analysis, and deadline alerts in action.",
    subLabel: "Subtitles",
    subVi: "Tiếng Việt",
    subEn: "English",
    subOff: "Off",
  },
  zh: {
    tag: "视频指南",
    title: "42 秒快速了解 Legal AI",
    desc: "快速了解 IRAC 法律检索、双语合同起草、风险审查、多文件 OCR 案卷分析与合同到期预警。",
    subLabel: "字幕",
    subVi: "Tiếng Việt",
    subEn: "English",
    subOff: "关闭",
  },
  ko: {
    tag: "가이드 영상",
    title: "42초 만에 보는 Legal AI 핵심 기능",
    desc: "IRAC 법률 검색, 이중언어 계약서 작성, 리스크 검토, OCR 서류 분석 및 기한 알림을 한눈에 확인하세요.",
    subLabel: "자막",
    subVi: "Tiếng Việt",
    subEn: "English",
    subOff: "끄기",
  },
  ja: {
    tag: "ガイド動画",
    title: "42秒でわかる Legal AI 概要",
    desc: "IRAC法令検索、バイリンガル契約書作成、リスクレビュー、OCR資料分析、期限アラートの流れをご紹介します。",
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
        poster="/videos/legalai-intro-poster.jpg"
        className="w-full aspect-video block bg-[#0E1629]"
      >
        <source src="/videos/legalai-intro.mp4" type="video/mp4" />
        <track
          kind="subtitles"
          src="/videos/legalai-intro-vi.vtt"
          srcLang="vi"
          label="Tiếng Việt"
          default={subLang === "vi"}
        />
        <track
          kind="subtitles"
          src="/videos/legalai-intro-en.vtt"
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
