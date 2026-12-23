"use client";

import { useEffect, useRef, useState } from "react";
import {
  Scale,
  ScanSearch,
  Search,
  CheckCircle2,
  Menu,
  X,
  Bot,
  FileSignature,
  Phone,
  Languages,
  BookOpen,
  Calendar,
  Building2,
  FolderKanban,
  GitBranch,
  BellRing,
  PlayCircle,
  Subtitles,
} from "lucide-react";
import { EXTRA_FEATURE_GUIDES } from "@/app/components/feature-guides";

const HOTLINE = "0972.44.15.66";
const HOTLINE_TEL = "tel:+84972441566";

type Lang = "vi" | "en" | "zh" | "ko" | "ja";

const LANG_LABELS: Record<Lang, string> = {
  vi: "VI",
  en: "EN",
  zh: "中文",
  ko: "한국어",
  ja: "日本語",
};

const LANG_OPTIONS: Lang[] = ["vi", "en", "zh", "ko", "ja"];

// ---- văn bản tĩnh, chuyển ngữ Việt/Anh/Trung ----
const T: Record<Lang, Record<string, string>> = {
  vi: {
    navFeatures: "Tính năng",
    navHow: "Cách hoạt động",
    navPricing: "Bảng giá",
    login: "Đăng nhập",
    tryFree: "Dùng thử miễn phí",
    heroTag: "Nền tảng AI pháp lý",
    heroTitle:
      "Tra cứu pháp lý, Soạn thảo & Review hợp đồng, Phân tích hồ sơ chuẩn pháp luật Việt Nam",
    heroSubtitle:
      "Tra cứu pháp lý kết hợp kho luật hiệu lực & Google Search thời gian thực; Soạn thảo 17 loại hợp đồng (hỗ trợ song ngữ Việt–Anh, Việt–Nhật); Rà soát rủi ro, phân tích hồ sơ đa tài liệu và tự động hóa quy trình pháp chế.",
    ctaLearnFeatures: "Tìm hiểu tính năng",
    featuresTag: "Tính năng",
    featuresTitle: "Tính năng nổi bật của Legal AI",
    howTag: "Cách hoạt động",
    howTitle: "Chỉ 4 bước đơn giản",
    pricingTag: "Bảng giá",
    pricingTitle: "Chọn gói phù hợp với bạn",
    pricingPausedNote:
      "Hiện tại chỉ hỗ trợ gói FREE. Các gói PRO và ENTERPRISE tạm thời chưa mở đăng ký.",
    ctaStart: "Bắt đầu ngay",
    ctaBottomTitle: "Bắt đầu tạo hợp đồng đầu tiên ngay hôm nay",
    ctaBottomSubtitle:
      "Miễn phí soạn thảo hợp đồng trong giai đoạn demo, không cần thẻ thanh toán.",
    footerTagline: "Nền tảng AI hỗ trợ soạn thảo & rà soát hợp đồng.",
    hotline: "Hotline",
  },
  en: {
    navFeatures: "Features",
    navHow: "How it works",
    navPricing: "Pricing",
    login: "Log in",
    tryFree: "Try for free",
    heroTag: "AI Legal Platform",
    heroTitle: "Legal Research, Contract Drafting & Review, and Dossier Analysis under Vietnamese Law",
    heroSubtitle:
      "Real-time legal research combining in-force statutes & Google Search; draft 17 contract types (with bilingual VN-EN & VN-JP); review risks, analyze multi-document dossiers, and automate legal workflows.",
    ctaLearnFeatures: "Explore features",
    featuresTag: "Features",
    featuresTitle: "Legal AI's standout features",
    howTag: "How it works",
    howTitle: "Just 4 simple steps",
    pricingTag: "Pricing",
    pricingTitle: "Choose the plan that fits you",
    pricingPausedNote:
      "Only the FREE plan is currently available. PRO and ENTERPRISE are temporarily not open for signup.",
    ctaStart: "Get started",
    ctaBottomTitle: "Create your first contract today",
    ctaBottomSubtitle: "Free contract drafting during the demo period, no payment card required.",
    footerTagline: "AI platform for drafting & reviewing contracts.",
    hotline: "Hotline",
  },
  zh: {
    navFeatures: "功能",
    navHow: "使用流程",
    navPricing: "价格",
    login: "登录",
    tryFree: "免费试用",
    heroTag: "AI 法律平台",
    heroTitle: "符合越南法律的智能法律检索、合同起草审查与案卷分析平台",
    heroSubtitle:
      "结合现行法规库与实时 Google 搜索的法律检索；快速生成 17 种标准合同（支持越英/越日双语）；审查合同风险、多文件案卷分析并自动化法务流程。",
    ctaLearnFeatures: "了解功能",
    featuresTag: "功能",
    featuresTitle: "Legal AI 主要功能",
    howTag: "使用流程",
    howTitle: "只需简单 4 步",
    pricingTag: "价格",
    pricingTitle: "选择适合您的套餐",
    pricingPausedNote: "目前仅支持 FREE 套餐。PRO 与 ENTERPRISE 暂未开放注册。",
    ctaStart: "立即开始",
    ctaBottomTitle: "今天就创建您的第一份合同",
    ctaBottomSubtitle: "演示期间免费起草合同，无需支付卡信息。",
    footerTagline: "AI 平台，助您起草与审查合同。",
    hotline: "热线",
  },
  ko: {
    navFeatures: "기능",
    navHow: "이용 방법",
    navPricing: "요금제",
    login: "로그인",
    tryFree: "무료로 체험하기",
    heroTag: "AI 법률 플랫폼",
    heroTitle: "베트남 법률 기반 AI 법률 검색, 계약서 작성·검토 및 서류 분석",
    heroSubtitle:
      "현행 법령 DB와 실시간 Google 검색을 결합한 법률 검색, 17종 표준 계약서(베트남어-영어/일본어 병기) 작성, 리스크 검토, 다중 서류 분석 및 법무 워크플로우 자동화를 제공합니다.",
    ctaLearnFeatures: "기능 알아보기",
    featuresTag: "기능",
    featuresTitle: "Legal AI의 주요 기능",
    howTag: "이용 방법",
    howTitle: "간단한 4단계",
    pricingTag: "요금제",
    pricingTitle: "나에게 맞는 요금제를 선택하세요",
    pricingPausedNote:
      "현재 FREE 요금제만 제공됩니다. PRO 및 ENTERPRISE는 일시적으로 신청이 열려 있지 않습니다.",
    ctaStart: "지금 시작하기",
    ctaBottomTitle: "오늘 첫 계약서를 만들어보세요",
    ctaBottomSubtitle: "데모 기간 동안 무료 계약서 작성 지원, 결제 카드 등록 불필요.",
    footerTagline: "계약서 작성 및 검토를 지원하는 AI 플랫폼.",
    hotline: "핫라인",
  },
  ja: {
    navFeatures: "機能",
    navHow: "使い方",
    navPricing: "料金",
    login: "ログイン",
    tryFree: "無料で試す",
    heroTag: "AI法務プラットフォーム",
    heroTitle: "ベトナム法に準拠した法令検索、契約書作成・レビュー、法務資料分析",
    heroSubtitle:
      "現行法令DBとリアルタイムGoogle検索を組み合わせた法令検索、17種類の契約書作成（越英・越日バイリンガル対応）、リスクレビュー、複数資料分析、法務ワークフロー自動化を実現。",
    ctaLearnFeatures: "機能を見る",
    featuresTag: "機能",
    featuresTitle: "Legal AIの主な機能",
    howTag: "使い方",
    howTitle: "簡単4ステップ",
    pricingTag: "料金",
    pricingTitle: "ご自身に合ったプランを選択",
    pricingPausedNote:
      "現在はFREEプランのみご利用いただけます。PRO・ENTERPRISEは一時的に申し込みを停止しています。",
    ctaStart: "今すぐ始める",
    ctaBottomTitle: "今日、最初の契約書を作成しましょう",
    ctaBottomSubtitle: "デモ期間中、契約書作成を無料で体験可能、クレジットカード登録不要。",
    footerTagline: "契約書の作成・レビューを支援するAIプラットフォーム。",
    hotline: "ホットライン",
  },
};

const NAV_LINKS = (t: Record<string, string>) => [
  { href: "#tinh-nang", label: t.navFeatures },
  { href: "#cach-hoat-dong", label: t.navHow },
  { href: "#bang-gia", label: t.navPricing },
];

const FEATURES: Record<
  Lang,
  { icon: typeof FileSignature; title: string; desc: string }[]
> = {
  vi: [
    {
      icon: Search,
      title: "Tra cứu pháp lý IRAC & Google Search thời gian thực",
      desc: "Kết hợp kho luật hiệu lực PostgreSQL và Gemini Google Search Grounding; phân tích IRAC, bảng so sánh phương án hợp pháp, đối chiếu nguyên văn điều luật và xuất DOCX/PDF căn đều (Justify) — hỗ trợ 5 ngôn ngữ.",
    },
    {
      icon: FileSignature,
      title: "Soạn thảo 17 loại hợp đồng & Bản song ngữ (VN–EN / VN–JP)",
      desc: "Tạo nhanh hợp đồng Dịch vụ, Lao động, Mua bán, NDA, Thử việc, Thuê nhà, Đặt cọc, Góp vốn, DPA, Chuyển nhượng vốn, SHTT... từ thư viện điều khoản chuẩn; hỗ trợ xuất song ngữ Việt–Anh, Việt–Nhật kèm lưu ý khác biệt pháp luật Nhật Bản.",
    },
    {
      icon: ScanSearch,
      title: "Rà soát rủi ro, Diff đối chiếu & Hỏi đáp hợp đồng",
      desc: "Tải hợp đồng lên để AI nhận diện loại hợp đồng, chỉ ra điều khoản rủi ro/thiếu sót, tự sinh bản chỉnh sửa kèm đối chiếu thay đổi (Diff/Track Changes) và cho phép chat hỏi đáp trực tiếp trên hợp đồng vừa review.",
    },
    {
      icon: Scale,
      title: "Yêu cầu review theo mục tiêu & căn cứ riêng",
      desc: "Chọn mục tiêu bảo vệ quyền lợi Bên A/B hoặc hạn chế rủi ro pháp lý, nêu rõ căn cứ pháp luật ưu tiên để AI phân tích bám sát chiến lược thương lượng.",
    },
    {
      icon: FolderKanban,
      title: "Phân tích hồ sơ nhiều tài liệu & OCR ảnh scan",
      desc: "Tải lên đồng thời nhiều file PDF, DOCX, ảnh chụp chứng từ; AI tự động OCR, lập dòng thời gian sự kiện, phát hiện mâu thuẫn giữa các tài liệu và đánh giá rủi ro toàn bộ hồ sơ.",
    },
    {
      icon: GitBranch,
      title: "Tự động hóa quy trình pháp chế (Legal Workflows)",
      desc: "Thực thi quy trình pháp chế nhiều bước theo mẫu chuẩn (thẩm định Due Diligence, rà soát hợp đồng lao động, thu hồi công nợ, xử lý vi phạm hợp đồng...), theo dõi tiến độ và lưu kết quả từng bước.",
    },
    {
      icon: BellRing,
      title: "Nhắc hạn hợp đồng & Cảnh báo thay đổi pháp luật",
      desc: "Theo dõi các mốc gia hạn, nghiệm thu, thanh toán và nhận cảnh báo sớm khi có văn bản luật mới sắp có hiệu lực hoặc bãi bỏ quy định ảnh hưởng đến hợp đồng đang hiệu lực.",
    },
    {
      icon: Bot,
      title: "Trợ lý AI, Thư viện điều khoản & Workspace doanh nghiệp",
      desc: "Tra cứu thư viện điều khoản mẫu, hỏi đáp trợ lý AI 24/7 và làm việc nhóm trên Workspace (Enterprise) để phân quyền, chia sẻ kho hợp đồng và báo cáo review.",
    },
  ],
  en: [
    {
      icon: Search,
      title: "IRAC Legal Research & Real-Time Google Search",
      desc: "Combines our in-force statute database with Gemini Google Search Grounding; delivers IRAC analysis, lawful structuring tables, verbatim statutory citations, and justified DOCX/PDF exports in 5 languages.",
    },
    {
      icon: FileSignature,
      title: "Draft 17 Contract Types & Bilingual Editions (VN–EN / VN–JP)",
      desc: "Quickly draft Service, Labor, Sale, NDA, Probation, Lease, Deposit, Capital Contribution, DPA, Share Transfer, and IP contracts from standard clauses — with Vietnamese–English and Vietnamese–Japanese bilingual output plus Japanese law comparison notes.",
    },
    {
      icon: ScanSearch,
      title: "Contract Risk Review, Diff Tracking & Interactive Q&A",
      desc: "Upload any contract to detect contract type, flag risky or missing clauses, generate a revised version with Diff / Track Changes, and chat directly about the reviewed contract.",
    },
    {
      icon: Scale,
      title: "Goal-Driven Review & Custom Legal Basis",
      desc: "Prioritize Party A/B protection or risk minimization and specify governing statutes so AI tailors its review to your negotiation strategy.",
    },
    {
      icon: FolderKanban,
      title: "Multi-Document Dossier Analysis & OCR",
      desc: "Upload multiple PDFs, DOCX files, and scanned images together; AI runs OCR, builds an event timeline, detects cross-document contradictions, and evaluates overall dossier risk.",
    },
    {
      icon: GitBranch,
      title: "Legal Workflow Automation",
      desc: "Run standardized multi-step legal playbooks (Due Diligence, labor contract audits, debt recovery, breach handling) with step-by-step tracking and structured outputs.",
    },
    {
      icon: BellRing,
      title: "Contract Deadlines & Law-Change Alerts",
      desc: "Track renewal, acceptance, and payment milestones while receiving early alerts when upcoming legislation repeals or modifies rules affecting your contracts.",
    },
    {
      icon: Bot,
      title: "AI Assistant, Clause Library & Enterprise Workspace",
      desc: "Browse standard clause templates, get 24/7 AI platform support, and collaborate in Enterprise Workspaces with shared contracts and review reports.",
    },
  ],
  zh: [
    {
      icon: Search,
      title: "IRAC 智能法律检索与实时 Google 搜索",
      desc: "结合现行法规库与 Gemini Google Search Grounding，提供 IRAC 法律分析、合法方案对比表、法条原文对照及两端对齐 DOCX/PDF 导出，支持 5 种语言。",
    },
    {
      icon: FileSignature,
      title: "17 种标准合同起草与双语版本（越英 / 越日）",
      desc: "通过标准条款库快速生成服务、劳动、买卖、保密协议、试用、租赁、定金、出资、DPA、股权转让、知识产权等合同，支持越英/越日双语及日本法差异提示。",
    },
    {
      icon: ScanSearch,
      title: "合同风险审查、修订对比与在线问答",
      desc: "上传合同即可自动识别类型、标出风险与缺失条款、生成修订版及 Diff 修订痕迹，并支持针对该合同直接提问。",
    },
    {
      icon: Scale,
      title: "按目标与指定法律依据定制审查",
      desc: "选择保护甲方/乙方权益或降低法律风险等目标，并指定优先依据的法律法规。",
    },
    {
      icon: FolderKanban,
      title: "多文件案卷综合分析与扫描件 OCR",
      desc: "同时上传多份 PDF、DOCX 及图片扫描件，AI 自动 OCR、梳理时间线、排查文件间矛盾并评估全案风险。",
    },
    {
      icon: GitBranch,
      title: "法务流程自动化 (Legal Workflows)",
      desc: "按标准模板运行尽职调查、劳动合同合规、催收、违约处理等多步骤法务流程，跟踪进度并留存结果。",
    },
    {
      icon: BellRing,
      title: "合同到期提醒与新法变更预警",
      desc: "管理续签、验收、付款节点，并在新法规即将生效或废止旧条款时提前预警。",
    },
    {
      icon: Bot,
      title: "AI 助手、条款库与企业协作空间",
      desc: "随时查阅标准条款模板、获得 AI 助手实时答疑，并在企业工作区共享合同与审查报告。",
    },
  ],
  ko: [
    {
      icon: Search,
      title: "IRAC 법률 검색 및 실시간 Google 검색 결합",
      desc: "현행 법령 DB와 Gemini Google Search Grounding을 결합해 IRAC 분석, 합법적 대안 비교표, 원문 법조항 대조 및 DOCX/PDF 내보내기를 5개 언어로 제공합니다.",
    },
    {
      icon: FileSignature,
      title: "17종 표준 계약서 작성 및 이중언어(베트남어-영어/일본어)",
      desc: "서비스, 근로, 매매, NDA, 수습, 임대차, 계약금, 출자, DPA, 지분양도, 지식재산권 계약서를 빠르게 생성하며, 영문/일문 병기 및 일본법 차이점 안내를 지원합니다.",
    },
    {
      icon: ScanSearch,
      title: "리스크 검토, 수정 비교(Diff) 및 계약서 질의응답",
      desc: "계약서를 업로드하면 유형을 자동 판별하고 위험·누락 조항을 지적하며 Diff 수정본 생성 및 해당 계약서 기반 직접 Q&A를 제공합니다.",
    },
    {
      icon: Scale,
      title: "맞춤형 검토 목표 및 법적 근거 지정",
      desc: "갑/을 보호 또는 리스크 최소화 목표를 선택하고 우선 적용할 법적 근거를 지정해 협상 전략에 맞춰 검토합니다.",
    },
    {
      icon: FolderKanban,
      title: "다중 서류 일괄 분석 및 이미지 OCR",
      desc: "여러 PDF, DOCX, 스캔 이미지를 함께 업로드하면 AI가 OCR, 타임라인 정리, 문서 간 모순 탐지 및 종합 리스크 평가를 수행합니다.",
    },
    {
      icon: GitBranch,
      title: "법무 워크플로우 자동화 (Legal Workflows)",
      desc: "실사(Due Diligence), 근로계약 점검, 채권 추심, 계약 위반 대응 등 다단계 법무 프로세스를 표준 템플릿으로 자동 실행합니다.",
    },
    {
      icon: BellRing,
      title: "계약 기한 알림 및 법령 개정 경보",
      desc: "갱신·검수·지급 일정을 추적하고 계약에 영향을 미치는 신법 시행 또는 기존 조항 폐지 시 사전에 경고합니다.",
    },
    {
      icon: Bot,
      title: "AI 어시스턴트, 조항 라이브러리 & 기업 워크스페이스",
      desc: "표준 조항 라이브러리 열람, 24시간 AI 안내, Enterprise 워크스페이스를 통한 팀 단위 계약·검토 공유를 지원합니다.",
    },
  ],
  ja: [
    {
      icon: Search,
      title: "IRAC法令検索 & リアルタイムGoogle検索連携",
      desc: "現行法令DBとGemini Google Search Groundingを組み合わせ、IRAC分析・適法スキーム比較表・条文原文対照・両端揃えDOCX/PDF出力を5言語で提供します。",
    },
    {
      icon: FileSignature,
      title: "17種類の契約書作成 & バイリンガル対応（越英・越日）",
      desc: "業務委託、雇用、売買、NDA、試用、賃貸、手付金、出資、DPA、持分譲渡、知財などの標準契約書を迅速に作成。越英・越日バイリンガル出力と日本法との相違点メモに対応。",
    },
    {
      icon: ScanSearch,
      title: "リスクレビュー・差分(Diff)比較 & 契約書Q&Aチャット",
      desc: "契約書をアップロードすると類型を自動判定し、リスクや不足条項を指摘。差分付き修正案の生成に加え、レビュー済み契約書について直接AIに質問できます。",
    },
    {
      icon: Scale,
      title: "目的に応じたカスタムレビュー",
      desc: "甲・乙どちらの利益を保護するか、または法的リスク最小化などの目標や優先すべき法令根拠を指定してレビューできます。",
    },
    {
      icon: FolderKanban,
      title: "複数資料の一括分析 & スキャン画像OCR",
      desc: "複数のPDF・DOCX・スキャン画像をまとめてアップロードすると、AIがOCR、時系列整理、書類間の矛盾検出、全体リスク評価を実行します。",
    },
    {
      icon: GitBranch,
      title: "法務ワークフロー自動化 (Legal Workflows)",
      desc: "デューデリジェンス、雇用契約監査、債権回収、契約違反対応などの多段階法務プロセスを標準テンプレートで自動実行します。",
    },
    {
      icon: BellRing,
      title: "契約期限リマインダー & 法改正アラート",
      desc: "更新・検収・支払期日を管理し、契約に影響する新法施行や既存規定の廃止予定を事前にアラート通知します。",
    },
    {
      icon: Bot,
      title: "AIアシスタント・条項ライブラリ & 企業ワークスペース",
      desc: "標準条項ライブラリの参照、24時間AIサポート、Enterpriseワークスペースでの契約書・レビュー共有に対応しています。",
    },
  ],
};

const PRICING: Record<
  Lang,
  {
    name: string;
    price: string;
    period: string;
    yearly?: string;
    desc: string;
    features: string[];
    highlight: boolean;
  }[]
> = {
  vi: [
    {
      name: "FREE",
      price: "0đ",
      period: "",
      desc: "Dùng thử tạo hợp đồng",
      features: [
        "Soạn thảo hợp đồng trong giai đoạn demo",
        "Đủ 17 loại hợp đồng",
        "Review hợp đồng: tối đa 6 lần/tháng (demo, số lượt chung toàn hệ thống có hạn)",
        "Tra cứu pháp lý IRAC: tối đa 10 lượt/tháng",
      ],
      highlight: false,
    },
    {
      name: "PRO",
      price: "500.000đ",
      period: "/tháng",
      yearly: "hoặc 5.000.000đ/năm — tiết kiệm 2 tháng",
      desc: "Cho cá nhân & doanh nghiệp nhỏ",
      features: [
        "Tạo hợp đồng không giới hạn",
        "Review hợp đồng: 20 lần/tháng",
        "Lưu hồ sơ Bên A/Bên B",
      ],
      highlight: true,
    },
    {
      name: "ENTERPRISE",
      price: "1.000.000đ",
      period: "/tháng",
      yearly: "hoặc 10.000.000đ/năm — tiết kiệm 2 tháng",
      desc: "Cho doanh nghiệp dùng thường xuyên",
      features: [
        "Tạo hợp đồng không giới hạn",
        "Review hợp đồng không giới hạn",
        "Lưu hồ sơ Bên A/Bên B",
      ],
      highlight: false,
    },
  ],
  en: [
    {
      name: "FREE",
      price: "0đ",
      period: "",
      desc: "Try out contract generation",
      features: [
        "Contract drafting during demo period",
        "All 17 contract types",
        "Contract review: up to 6x/month (demo; shared system-wide cap)",
        "Legal lookup (IRAC): up to 10/month",
      ],
      highlight: false,
    },
    {
      name: "PRO",
      price: "500,000đ",
      period: "/month",
      yearly: "or 5,000,000đ/year — save 2 months",
      desc: "For individuals & small businesses",
      features: [
        "Unlimited contract generation",
        "Contract review: 20x/month",
        "Save Party A/Party B profiles",
      ],
      highlight: true,
    },
    {
      name: "ENTERPRISE",
      price: "1,000,000đ",
      period: "/month",
      yearly: "or 10,000,000đ/year — save 2 months",
      desc: "For businesses with frequent use",
      features: [
        "Unlimited contract generation",
        "Unlimited contract review",
        "Save Party A/Party B profiles",
      ],
      highlight: false,
    },
  ],
  zh: [
    {
      name: "FREE",
      price: "0越南盾",
      period: "",
      desc: "试用生成合同",
      features: [
        "演示期免费体验起草合同",
        "支持全部 17 种合同类型",
        "合同审查：每月最多 6 次（演示期，全站次数有限）",
        "法律检索（IRAC）：每月最多 10 次",
      ],
      highlight: false,
    },
    {
      name: "PRO",
      price: "500,000越南盾",
      period: "/月",
      yearly: "或 5,000,000越南盾/年——节省 2 个月",
      desc: "适合个人及小型企业",
      features: [
        "无限次生成合同",
        "合同审查：每月 20 次",
        "保存甲方/乙方信息",
      ],
      highlight: true,
    },
    {
      name: "ENTERPRISE",
      price: "1,000,000越南盾",
      period: "/月",
      yearly: "或 10,000,000越南盾/年——节省 2 个月",
      desc: "适合经常使用的企业",
      features: [
        "无限次生成合同",
        "无限次合同审查",
        "保存甲方/乙方信息",
      ],
      highlight: false,
    },
  ],
  ko: [
    {
      name: "FREE",
      price: "0동",
      period: "",
      desc: "계약서 생성 체험",
      features: [
        "데모 기간 계약서 작성 체험",
        "17가지 계약서 유형 모두 지원",
        "계약서 검토: 월 최대 6회 (데모, 전체 이용 횟수 한도 있음)",
        "법률 검색(IRAC): 월 최대 10회",
      ],
      highlight: false,
    },
    {
      name: "PRO",
      price: "500,000동",
      period: "/월",
      yearly: "또는 5,000,000동/년 — 2개월 절약",
      desc: "개인 및 소규모 사업자용",
      features: [
        "계약서 무제한 생성",
        "계약서 검토: 월 20회",
        "갑/을 정보 저장",
      ],
      highlight: true,
    },
    {
      name: "ENTERPRISE",
      price: "1,000,000동",
      period: "/월",
      yearly: "또는 10,000,000동/년 — 2개월 절약",
      desc: "이용 빈도가 높은 기업용",
      features: [
        "계약서 무제한 생성",
        "계약서 무제한 검토",
        "갑/을 정보 저장",
      ],
      highlight: false,
    },
  ],
  ja: [
    {
      name: "FREE",
      price: "0ドン",
      period: "",
      desc: "契約書作成を試す",
      features: [
        "デモ期間中の契約書作成体験",
        "17種類の契約書すべてに対応",
        "契約書レビュー：月最大6回（デモ、全体の利用回数に上限あり）",
        "法的検索（IRAC）：月最大10回",
      ],
      highlight: false,
    },
    {
      name: "PRO",
      price: "500,000ドン",
      period: "/月",
      yearly: "または年額5,000,000ドン — 2ヶ月分お得",
      desc: "個人・小規模事業者向け",
      features: [
        "契約書作成無制限",
        "契約書レビュー：月20回",
        "甲・乙情報を保存",
      ],
      highlight: true,
    },
    {
      name: "ENTERPRISE",
      price: "1,000,000ドン",
      period: "/月",
      yearly: "または年額10,000,000ドン — 2ヶ月分お得",
      desc: "利用頻度の高い企業向け",
      features: [
        "契約書作成無制限",
        "契約書レビュー無制限",
        "甲・乙情報を保存",
      ],
      highlight: false,
    },
  ],
};

const HOW_IT_WORKS: Record<Lang, { title: string; desc: string }[]> = {
  vi: [
    {
      title: "Chọn loại hợp đồng",
      desc: "Dịch vụ, Lao động, Mua bán, NDA, Thử việc, Thuê nhà, Đặt cọc, Góp vốn, DPA... (17 loại).",
    },
    {
      title: "Điền thông tin",
      desc: "Form tự hiển thị đúng field cần thiết cho loại đã chọn.",
    },
    {
      title: "AI soạn thảo / rà soát",
      desc: "Tạo hợp đồng hoàn chỉnh, hoặc phân tích rủi ro pháp lý.",
    },
    {
      title: "Tải về sử dụng",
      desc: "Xuất file DOCX hoặc PDF, đúng chuẩn văn bản pháp lý.",
    },
  ],
  en: [
    {
      title: "Choose a contract type",
      desc: "Service, Labor, Sale, NDA, Probation, House lease, Deposit, Capital contribution, DPA and more (17 types).",
    },
    {
      title: "Fill in the details",
      desc: "The form shows exactly the fields needed for that type.",
    },
    {
      title: "AI drafts / reviews",
      desc: "Get a complete contract, or a legal risk analysis.",
    },
    {
      title: "Download & use",
      desc: "Export as DOCX or PDF, formatted to legal standards.",
    },
  ],
  zh: [
    {
      title: "选择合同类型",
      desc: "服务、劳动、买卖、保密协议、试用、租房、定金、出资、DPA 等（共 17 种）。",
    },
    {
      title: "填写信息",
      desc: "表单会自动显示所选类型所需的字段。",
    },
    {
      title: "AI 起草／审查",
      desc: "生成完整合同，或进行法律风险分析。",
    },
    {
      title: "下载使用",
      desc: "导出 DOCX 或 PDF 文件，符合法律文本规范。",
    },
  ],
  ko: [
    {
      title: "계약서 유형 선택",
      desc: "서비스, 근로, 매매, NDA, 수습, 주택 임대, 계약금, 출자 등 17가지 중 선택.",
    },
    {
      title: "정보 입력",
      desc: "선택한 유형에 필요한 항목이 폼에 자동으로 표시됩니다.",
    },
    {
      title: "AI 작성 / 검토",
      desc: "완성된 계약서를 받거나, 법적 리스크 분석을 확인하세요.",
    },
    {
      title: "다운로드하여 사용",
      desc: "법적 문서 규격에 맞춘 DOCX 또는 PDF 파일로 내보냅니다.",
    },
  ],
  ja: [
    {
      title: "契約書の種類を選択",
      desc: "サービス、労働、売買、NDA、試用、住宅賃貸、手付金、出資など17種類から選択。",
    },
    {
      title: "情報を入力",
      desc: "選択した種類に必要な項目がフォームに自動表示されます。",
    },
    {
      title: "AIが作成／レビュー",
      desc: "完成した契約書を取得、または法的リスク分析を確認できます。",
    },
    {
      title: "ダウンロードして利用",
      desc: "法的文書の規格に沿ったDOCXまたはPDFファイルを出力します。",
    },
  ],
};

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

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lang, setLang] = useState<Lang>("vi");
  const [subLang, setSubLang] = useState<"vi" | "en" | "off">("vi");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const t = T[lang];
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

  return (
    <main className="min-h-screen bg-[#FAF8F3] text-[#1C2333]">
      {/* Top nav */}
      <header className="sticky top-0 z-40 bg-[#16213E] text-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-[#9C7A3C]/15 border border-[#9C7A3C]/40">
              <Scale size={18} className="text-[#C6A15C]" strokeWidth={1.75} />
            </span>
            <span className="text-xl font-semibold tracking-tight">
              Legal AI
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-8">
            {NAV_LINKS(t).map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm text-slate-300 hover:text-white transition"
              >
                {link.label}
              </a>
            ))}
            <a
              href={HOTLINE_TEL}
              className="flex items-center gap-1.5 text-sm text-slate-300 hover:text-white transition"
            >
              <Phone size={14} />
              {t.hotline}: {HOTLINE}
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <a
              href="/login"
              className="text-sm text-slate-300 hover:text-white transition"
            >
              {t.login}
            </a>
            <a
              href="/login"
              className="bg-[#9C7A3C] hover:bg-[#8A6B34] text-white text-sm font-medium px-4 py-2 rounded-md transition"
            >
              {t.tryFree}
            </a>
            <div className="flex items-center gap-1 pl-1">
              <Languages size={14} className="text-slate-400 mr-0.5" />
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  onClick={() => setLang(opt)}
                  className={`text-xs px-2 py-1 rounded-md border transition ${
                    lang === opt
                      ? "bg-[#9C7A3C] border-[#9C7A3C] text-white"
                      : "border-white/20 text-slate-300 hover:text-white hover:border-white/40"
                  }`}
                >
                  {LANG_LABELS[opt]}
                </button>
              ))}
            </div>
          </div>

          <button
            className="md:hidden text-white"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Menu"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/10 px-6 py-4 space-y-3">
            {NAV_LINKS(t).map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="block text-sm text-slate-300 hover:text-white"
                onClick={() => setMobileMenuOpen(false)}
              >
                {link.label}
              </a>
            ))}
            <a
              href={HOTLINE_TEL}
              className="flex items-center gap-1.5 text-sm text-slate-300 hover:text-white"
            >
              <Phone size={14} />
              {t.hotline}: {HOTLINE}
            </a>
            <div className="flex items-center gap-1 flex-wrap">
              <Languages size={14} className="text-slate-400 mr-1" />
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  onClick={() => setLang(opt)}
                  className={`text-xs px-2 py-1 rounded-md border transition ${
                    lang === opt
                      ? "bg-[#9C7A3C] border-[#9C7A3C] text-white"
                      : "border-white/20 text-slate-300 hover:text-white"
                  }`}
                >
                  {LANG_LABELS[opt]}
                </button>
              ))}
            </div>
            <a
              href="/login"
              className="block text-sm text-slate-300 hover:text-white"
            >
              {t.login}
            </a>
            <a
              href="/login"
              className="block bg-[#9C7A3C] text-white text-sm font-medium px-4 py-2 rounded-md text-center"
            >
              {t.tryFree}
            </a>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-br from-[#1B2745] to-[#0E1629] text-white">
        <div className="max-w-6xl mx-auto px-6 py-20 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div>
            <p className="text-[#C6A15C] text-sm font-semibold tracking-wide uppercase mb-3">
              {t.heroTag}
            </p>
            <h1 className="text-4xl md:text-5xl font-semibold mb-5 leading-tight">
              {t.heroTitle}
            </h1>
            <p className="text-slate-300 text-lg mb-8">{t.heroSubtitle}</p>
            <div className="flex flex-wrap gap-3">
              <a
                href="/login"
                className="bg-[#9C7A3C] hover:bg-[#8A6B34] text-white font-medium px-6 py-3 rounded-md transition"
              >
                {t.tryFree}
              </a>
              <a
                href="#tinh-nang"
                className="border border-white/30 hover:bg-white/10 text-white font-medium px-6 py-3 rounded-md transition"
              >
                {t.ctaLearnFeatures}
              </a>
            </div>
          </div>

          <div className="hidden md:block">
            <img
              src="/images/hero-illustration.svg"
              alt="Legal AI illustration"
              className="w-full max-w-md mx-auto"
            />
          </div>
        </div>
      </section>

      {/* Walkthrough Video */}
      <section id="video-huong-dan" className="bg-white border-b border-[#DCD7C9]">
        <div className="max-w-5xl mx-auto px-6 py-16">
          <div className="text-center mb-8">
            <p className="inline-flex items-center gap-1.5 text-[#9C7A3C] text-sm font-semibold tracking-wide uppercase mb-2">
              <PlayCircle size={16} />
              {vt.tag}
            </p>
            <h2 className="text-3xl font-semibold text-[#1C2333] mb-3">
              {vt.title}
            </h2>
            <p className="text-sm md:text-base text-[#5B6472] max-w-2xl mx-auto">
              {vt.desc}
            </p>
          </div>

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
        </div>
      </section>

      {/* Features */}
      <section id="tinh-nang" className="max-w-6xl mx-auto px-6 py-20">
        <div className="text-center mb-12">
          <p className="text-[#9C7A3C] text-sm font-semibold tracking-wide uppercase mb-2">
            {t.featuresTag}
          </p>
          <h2 className="text-3xl md:text-4xl font-semibold text-[#1C2333]">
            {t.featuresTitle}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {FEATURES[lang].map((f, i) => {
            const Icon = f.icon;
            const items = FEATURES[lang];
            const isLastOdd =
              items.length % 2 === 1 && i === items.length - 1;
            return (
              <div
                key={i}
                className={`bg-white rounded-lg border border-[#DCD7C9] p-6 flex gap-4${
                  isLastOdd
                    ? " md:col-span-2 md:max-w-[calc(50%-0.75rem)] md:mx-auto"
                    : ""
                }`}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[#9C7A3C]/10 border border-[#9C7A3C]/30">
                  <Icon size={20} className="text-[#9C7A3C]" />
                </span>
                <div>
                  <h3 className="font-semibold text-[#1C2333] mb-1">
                    {f.title}
                  </h3>
                  <p className="text-sm text-[#5B6472]">{f.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Hướng dẫn sử dụng đầy đủ các tính năng */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
          {EXTRA_FEATURE_GUIDES[lang].map((guide) => {
            const GuideIcon =
              guide.id === "legalLookup"
                ? Scale
                : guide.id === "clauseLibrary"
                  ? BookOpen
                  : guide.id === "deadlines"
                    ? Calendar
                    : guide.id === "dossier"
                      ? FolderKanban
                      : guide.id === "workflows"
                        ? GitBranch
                        : Building2;
            return (
              <div
                key={guide.id}
                className="bg-white rounded-lg border border-[#DCD7C9] p-6"
              >
                <div className="flex items-center gap-3 mb-2">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#9C7A3C]/10 border border-[#9C7A3C]/30">
                    <GuideIcon size={18} className="text-[#9C7A3C]" />
                  </span>
                  <h3 className="font-semibold text-[#1C2333]">{guide.title}</h3>
                </div>
                <p className="text-sm text-[#5B6472] mb-4">{guide.desc}</p>
                <ol className="space-y-2.5">
                  {guide.steps.map((step, idx) => (
                    <li key={idx} className="flex gap-2.5 text-sm">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#9C7A3C]/50 text-[#9C7A3C] text-xs font-semibold mt-0.5">
                        {idx + 1}
                      </span>
                      <div>
                        <span className="font-medium text-[#1C2333]">{step.title}: </span>
                        <span className="text-[#5B6472]">{step.desc}</span>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section id="cach-hoat-dong" className="bg-white border-y border-[#DCD7C9]">
        <div className="max-w-6xl mx-auto px-6 py-20">
          <div className="text-center mb-12">
            <p className="text-[#9C7A3C] text-sm font-semibold tracking-wide uppercase mb-2">
              {t.howTag}
            </p>
            <h2 className="text-3xl md:text-4xl font-semibold text-[#1C2333]">
              {t.howTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {HOW_IT_WORKS[lang].map((step, i) => (
              <div key={i} className="text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[#9C7A3C]/50 text-[#9C7A3C] text-lg font-semibold">
                  {i + 1}
                </div>
                <h3 className="font-semibold text-[#1C2333] mb-1">
                  {step.title}
                </h3>
                <p className="text-sm text-[#5B6472]">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="bang-gia" className="max-w-6xl mx-auto px-6 py-20">
        <div className="text-center mb-12">
          <p className="text-[#9C7A3C] text-sm font-semibold tracking-wide uppercase mb-2">
            {t.pricingTag}
          </p>
          <h2 className="text-3xl md:text-4xl font-semibold text-[#1C2333]">
            {t.pricingTitle}
          </h2>
          {/* TẠM THỜI: chỉ hiển thị gói FREE, đã ẩn PRO/ENTERPRISE khỏi
              bảng giá (xem PRICING[lang].filter bên dưới) — khớp với
              BILLING_ENABLED=false ở dashboard/page.tsx. Đổi filter lại
              thành hiển thị đủ 3 gói khi muốn mở lại PRO/ENTERPRISE. */}
          <p className="text-sm text-[#9C7A3C] mt-3">{t.pricingPausedNote}</p>
        </div>

        <div className="grid grid-cols-1 gap-6 max-w-sm mx-auto">
          {PRICING[lang]
            .filter((plan) => plan.name === "FREE")
            .map((plan) => (
            <div
              key={plan.name}
              className={`rounded-lg border p-8 flex flex-col ${
                plan.highlight
                  ? "border-[#9C7A3C] bg-[#16213E] text-white shadow-lg md:-translate-y-2"
                  : "border-[#DCD7C9] bg-white"
              }`}
            >
              <p
                className={`text-sm font-semibold tracking-wide uppercase mb-2 ${
                  plan.highlight ? "text-[#C6A15C]" : "text-[#9C7A3C]"
                }`}
              >
                {plan.name}
              </p>
              <p
                className={`text-3xl font-semibold mb-1 ${
                  plan.highlight ? "text-white" : "text-[#1C2333]"
                }`}
              >
                {plan.price}
                <span
                  className={`text-base font-normal ${
                    plan.highlight ? "text-slate-300" : "text-[#5B6472]"
                  }`}
                >
                  {plan.period}
                </span>
              </p>
              {plan.yearly && (
                <p
                  className={`text-xs mb-4 ${
                    plan.highlight ? "text-[#C6A15C]" : "text-[#9C7A3C]"
                  }`}
                >
                  {plan.yearly}
                </p>
              )}
              <p
                className={`text-sm mb-6 ${
                  plan.highlight ? "text-slate-300" : "text-[#5B6472]"
                }`}
              >
                {plan.desc}
              </p>

              <ul className="space-y-3 mb-8 flex-1">
                {plan.features.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <CheckCircle2
                      size={16}
                      className={`shrink-0 mt-0.5 ${
                        plan.highlight ? "text-[#C6A15C]" : "text-[#9C7A3C]"
                      }`}
                    />
                    <span
                      className={
                        plan.highlight ? "text-slate-200" : "text-[#1C2333]"
                      }
                    >
                      {f}
                    </span>
                  </li>
                ))}
              </ul>

              <a
                href="/login"
                className={`text-center font-medium px-4 py-2.5 rounded-md transition ${
                  plan.highlight
                    ? "bg-[#9C7A3C] hover:bg-[#8A6B34] text-white"
                    : "border border-[#DCD7C9] hover:bg-[#FAF8F3] text-[#1C2333]"
                }`}
              >
                {t.ctaStart}
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-gradient-to-br from-[#1B2745] to-[#0E1629] text-white">
        <div className="max-w-4xl mx-auto px-6 py-16 text-center">
          <h2 className="text-3xl font-semibold mb-4">{t.ctaBottomTitle}</h2>
          <p className="text-slate-300 mb-8">{t.ctaBottomSubtitle}</p>
          <a
            href="/login"
            className="inline-block bg-[#9C7A3C] hover:bg-[#8A6B34] text-white font-medium px-8 py-3 rounded-md transition"
          >
            {t.tryFree}
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0E1629] text-slate-400">
        <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Scale size={16} className="text-[#9C7A3C]" />
            <span className="text-white font-medium">Legal AI</span>
          </div>
          <a
            href={HOTLINE_TEL}
            className="flex items-center gap-1.5 text-sm hover:text-white transition"
          >
            <Phone size={14} />
            {t.hotline}: {HOTLINE}
          </a>
          <p className="text-sm">
            © {new Date().getFullYear()} Legal AI. {t.footerTagline}
          </p>
        </div>
      </footer>
    </main>
  );
}
