"use client";

import { useState } from "react";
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
      "Tra cứu pháp lý & Soạn thảo & Review hợp đồng chuẩn theo pháp luật Việt Nam",
    heroSubtitle:
      "Tra cứu pháp lý theo từ khóa/tình huống; Tạo nhanh các loại hợp đồng phổ biến từ thư viện điều khoản chuẩn; Rà soát rủi ro pháp lý và kèm bản chỉnh sửa — chỉ trong vài phút.",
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
    heroTitle: "Draft & Review contracts compliant with Vietnamese law",
    heroSubtitle:
      "Quickly generate 14 common contract types from a standard clause library; review legal risks and get a revised version — in minutes.",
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
    heroTitle: "起草与审查符合越南法律的合同",
    heroSubtitle:
      "通过标准条款库快速生成 14 种常见合同类型；审查法律风险并附修订版本——只需几分钟。",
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
    ctaBottomSubtitle: "演示期间免费不限次数起草合同，无需支付卡信息。",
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
    heroTitle: "베트남 법률에 맞는 계약서 작성 & 검토",
    heroSubtitle:
      "표준 조항 라이브러리로 14가지 계약서 유형을 빠르게 생성하고, 법적 리스크를 검토하여 수정본까지 몇 분 안에 받아보세요.",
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
    ctaBottomSubtitle: "데모 기간 동안 계약서 작성 무료·무제한, 결제 카드 등록 불필요.",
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
    heroTitle: "ベトナム法に準拠した契約書の作成・レビュー",
    heroSubtitle:
      "標準条項ライブラリから14種類の一般的な契約書を素早く作成。法的リスクをレビューし、修正版も数分で取得できます。",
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
    ctaBottomSubtitle: "デモ期間中、契約書作成は無料・無制限、クレジットカード登録不要。",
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
      title: "Tra cứu pháp lý theo từ khóa/tình huống",
      desc: "Mô tả tình huống, AI tra cứu theo cấu trúc IRAC, trích dẫn nguyên văn điều luật, loại bỏ văn bản hết hiệu lực — hỗ trợ 5 ngôn ngữ: Việt, Anh, Trung, Hàn, Nhật.",
    },
    {
      icon: FileSignature,
      title: "Tạo hợp đồng từ thư viện điều khoản chuẩn",
      desc: "Soạn nhanh 14 loại hợp đồng phổ biến: Dịch vụ, Lao động, Mua bán, NDA, Thử việc, Thuê nhà, Đặt cọc, Góp vốn... — điền thông tin, AI ghép đúng thứ tự Điều khoản chuẩn.",
    },
    {
      icon: ScanSearch,
      title: "Rà soát rủi ro pháp lý của hợp đồng",
      desc: "Tải hợp đồng có sẵn lên, AI chỉ ra điều khoản rủi ro, bất lợi, thiếu sót — và tự soạn lại bản đã chỉnh sửa.",
    },
    {
      icon: Scale,
      title: "Yêu cầu review theo mục tiêu riêng",
      desc: "Chọn mục tiêu (bảo vệ quyền lợi Bên A/B, hạn chế rủi ro pháp lý...) hoặc nêu rõ căn cứ pháp luật để AI ưu tiên khi đánh giá.",
    },
    {
      icon: Bot,
      title: "Trợ lý AI hỗ trợ trực tiếp",
      desc: "Giải đáp thắc mắc về cách dùng tính năng, bảng giá, tài khoản ngay trong lúc thao tác, không cần chờ hỗ trợ.",
    },
  ],
  en: [
    {
      icon: Search,
      title: "Legal lookup by keyword or situation",
      desc: "Describe your situation — AI answers in IRAC format, quotes the law verbatim, filters out expired legislation, and works in 5 languages.",
    },
    {
      icon: FileSignature,
      title: "Generate contracts from a standard clause library",
      desc: "Quickly draft 14 common contract types: Service, Labor, Sale, NDA, Probation, House lease, Deposit, Capital contribution and more — fill in your info, AI assembles the correct standard clause order.",
    },
    {
      icon: ScanSearch,
      title: "Review a contract's legal risks",
      desc: "Upload an existing contract; AI flags risky, unfavorable, or missing clauses — and drafts a revised version for you.",
    },
    {
      icon: Scale,
      title: "Custom review goals",
      desc: "Choose a goal (protect Party A/B's interests, minimize legal risk...) or state your own legal basis for AI to prioritize.",
    },
    {
      icon: Bot,
      title: "Live AI assistant",
      desc: "Get answers about features, pricing, and your account right while you work — no waiting for support.",
    },
  ],
  zh: [
    {
      icon: Search,
      title: "按关键词/情况检索法律",
      desc: "描述情况，AI 按 IRAC 结构作答，逐字引用法条原文，自动过滤已失效的法规，支持 5 种语言。",
    },
    {
      icon: FileSignature,
      title: "通过标准条款库生成合同",
      desc: "快速起草 14 种常见合同：服务、劳动、买卖、保密协议、试用、租房、定金、出资等——填写信息，AI 按标准条款顺序自动组合。",
    },
    {
      icon: ScanSearch,
      title: "审查合同的法律风险",
      desc: "上传现有合同，AI 指出存在风险、不利或缺失的条款——并自动生成修订版本。",
    },
    {
      icon: Scale,
      title: "按自定义目标审查",
      desc: "选择审查目标（保护甲方/乙方权益、降低法律风险等）或注明具体法律依据，供 AI 在评估时优先参考。",
    },
    {
      icon: Bot,
      title: "AI 助手实时支持",
      desc: "在使用过程中随时解答关于功能、价格、账户的疑问，无需等待人工支持。",
    },
  ],
  ko: [
    {
      icon: Search,
      title: "키워드/상황별 법률 검색",
      desc: "상황을 설명하면 AI가 IRAC 구조로 답변하며, 법조문 원문을 그대로 인용하고 효력이 상실된 법령은 제외합니다. 5개 언어를 지원합니다.",
    },
    {
      icon: FileSignature,
      title: "표준 조항 라이브러리로 계약서 생성",
      desc: "서비스, 근로, 매매, NDA, 수습, 주택 임대, 계약금, 출자 등 14가지 계약서를 빠르게 작성 — 정보만 입력하면 AI가 표준 조항 순서대로 조합합니다.",
    },
    {
      icon: ScanSearch,
      title: "계약서의 법적 리스크 검토",
      desc: "기존 계약서를 업로드하면 AI가 위험하거나 불리하거나 누락된 조항을 짚어내고, 수정본을 자동으로 작성합니다.",
    },
    {
      icon: Scale,
      title: "목표에 맞춘 맞춤형 검토 요청",
      desc: "보호하고 싶은 당사자(갑/을)나 법적 리스크 최소화 등 목표를 선택하거나, 참고할 법적 근거를 직접 입력해 AI가 우선 반영하도록 할 수 있습니다.",
    },
    {
      icon: Bot,
      title: "실시간 AI 어시스턴트 지원",
      desc: "사용 중 기능, 요금제, 계정 관련 궁금증을 바로 해결 — 상담원을 기다릴 필요가 없습니다.",
    },
  ],
  ja: [
    {
      icon: Search,
      title: "キーワード・状況別の法令検索",
      desc: "状況を説明すると、AIがIRAC形式で回答し、条文を原文のまま引用します。失効した法令は除外し、5言語に対応しています。",
    },
    {
      icon: FileSignature,
      title: "標準条項ライブラリから契約書を作成",
      desc: "サービス、労働、売買、NDA、試用、住宅賃貸、手付金、出資など14種類の契約書を素早く作成。情報を入力するだけでAIが標準条項の正しい順序で組み立てます。",
    },
    {
      icon: ScanSearch,
      title: "契約書の法的リスクをレビュー",
      desc: "既存の契約書をアップロードすると、AIがリスクのある条項・不利な条項・不足している条項を指摘し、修正版を自動作成します。",
    },
    {
      icon: Scale,
      title: "目的に応じたカスタムレビュー",
      desc: "甲・乙どちらの利益を保護するか、法的リスクを最小化するかなどの目的を選択、または独自の法的根拠を記載してAIに優先させることができます。",
    },
    {
      icon: Bot,
      title: "AIアシスタントによるリアルタイムサポート",
      desc: "利用中に機能・料金・アカウントに関する質問にすぐ答えます。サポート対応を待つ必要はありません。",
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
        "Soạn thảo hợp đồng không giới hạn (giai đoạn demo)",
        "Đủ 14 loại hợp đồng",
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
        "Unlimited contract drafting (demo period)",
        "All 14 contract types",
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
        "不限次数起草合同（演示期）",
        "支持全部 14 种合同类型",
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
        "계약서 작성 무제한 (데모 기간)",
        "14가지 계약서 유형 모두 지원",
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
        "契約書作成は無制限（デモ期間）",
        "14種類の契約書すべてに対応",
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
      desc: "Dịch vụ, Lao động, Mua bán, NDA, Thử việc, Thuê nhà, Đặt cọc, Góp vốn... (14 loại).",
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
      desc: "Service, Labor, Sale, NDA, Probation, House lease, Deposit, Capital contribution and more (14 types).",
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
      desc: "服务、劳动、买卖、保密协议、试用、租房、定金、出资等（共 14 种）。",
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
      desc: "서비스, 근로, 매매, NDA, 수습, 주택 임대, 계약금, 출자 등 14가지 중 선택.",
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
      desc: "サービス、労働、売買、NDA、試用、住宅賃貸、手付金、出資など14種類から選択。",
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

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lang, setLang] = useState<Lang>("vi");
  const t = T[lang];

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
