"use client";

import { Fragment, type ReactNode, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FileText, ScanSearch, LogOut, Loader2, Upload, Scale, BookOpen, Info, Bot, X, Send, Phone, Mail, MapPin, Calendar, Clock, Percent, Wallet, Landmark, Hash, Briefcase, Building2, User, UserCheck, CreditCard, Package, Truck, ShieldCheck, FileSignature, CheckCircle2, Languages, Menu, FolderKanban, GitBranch } from "lucide-react";
import {
  ApiError,
  askAssistant,
  ChatMessage,
  ContractOut,
  ContractClassifyOut,
  ContractReviewOut,
  LawPreference,
  SavedContractTemplate,
  UserMe,
  classifyContract,
  clearToken,
  downloadContractDocx,
  downloadContractPdf,
  downloadRevisedContractDocx,
  downloadRevisedContractDocxTrackChanges,
  downloadRevisedContractDocxCompare,
  downloadRevisedContractPdf,
  createSavedTemplate,
  deleteSavedTemplate,
  generateContract,
  getContractTypeFields,
  getMe,
  getPartyAProfile,
  getPartyBProfile,
  getReviewPreferences,
  getSampleContractFile,
  isSafeCheckoutUrl,
  listSavedTemplates,
  myContracts,
  myContractReviews,
  reviewContract,
  savePartyAProfile,
  savePartyBProfile,
  saveReviewPreferences,
  startCheckout,
  updateSavedTemplate,
  submitSepayCheckoutForm,
} from "@/lib/api";
import DiffView from "@/app/components/DiffView";
import ReviewChat from "@/app/components/ReviewChat";
import { EXTRA_FEATURE_GUIDES, type FeatureGuide } from "@/app/components/feature-guides";
import IntroVideoSection from "@/app/components/IntroVideoSection";
import { useLang, type Lang } from "@/lib/lang";
import { PRIVACY } from "@/lib/privacy";

// ---- ngôn ngữ giao diện (menu/nhãn chính) - KHÔNG áp dụng cho
// FIELD_LABELS/FIELD_LABEL_OVERRIDES_BY_TYPE, vì văn bản hợp đồng
// luôn được soạn bằng tiếng Việt theo quy định pháp luật. ----
// Kiểu Lang và hook useLang dùng chung nằm ở lib/lang.ts (lưu lựa chọn
// vào localStorage để các trang khác cùng đọc); re-export để các file
// đang import Lang từ trang này vẫn chạy bình thường.
export type { Lang };

const LANG_OPTIONS: { value: Lang; label: string }[] = [
  { value: "vi", label: "VI" },
  { value: "en", label: "EN" },
  { value: "zh", label: "中文" },
  { value: "ko", label: "한국어" },
  { value: "ja", label: "日本語" },
];

const LOCALE_MAP: Record<Lang, string> = {
  vi: "vi-VN",
  en: "en-US",
  zh: "zh-CN",
  ko: "ko-KR",
  ja: "ja-JP",
};

// ---- preset "mục tiêu review" - chọn nhanh, có thể chọn nhiều ----
// (danh sách gợi ý; người dùng vẫn có thể ghi thêm yêu cầu/căn cứ
// pháp luật riêng ở ô văn bản tự do bên dưới)
// LƯU Ý: "value" luôn giữ nguyên tiếng Việt vì đây là nội dung được
// gửi cho AI để căn cứ khi review hợp đồng (hợp đồng & pháp luật VN
// đều bằng tiếng Việt) - chỉ "label" (hiển thị trên nút) được dịch.
const REVIEW_GOAL_PRESETS: { value: string; label: Record<Lang, string> }[] = [
  {
    value: "Bảo vệ quyền lợi Bên A",
    label: {
      vi: "Bảo vệ quyền lợi Bên A",
      en: "Protect Party A's interests",
      zh: "保护甲方权益",
      ko: "갑(A) 당사자 권익 보호",
      ja: "甲（A）当事者の利益を保護",
    },
  },
  {
    value: "Bảo vệ quyền lợi Bên B",
    label: {
      vi: "Bảo vệ quyền lợi Bên B",
      en: "Protect Party B's interests",
      zh: "保护乙方权益",
      ko: "을(B) 당사자 권익 보호",
      ja: "乙（B）当事者の利益を保護",
    },
  },
  {
    value: "Bảo vệ quyền lợi Bên mua",
    label: {
      vi: "Bảo vệ quyền lợi Bên mua",
      en: "Protect the Buyer's interests",
      zh: "保护买方权益",
      ko: "매수인 권익 보호",
      ja: "買主の利益を保護",
    },
  },
  {
    value: "Bảo vệ quyền lợi Bên bán",
    label: {
      vi: "Bảo vệ quyền lợi Bên bán",
      en: "Protect the Seller's interests",
      zh: "保护卖方权益",
      ko: "매도인 권익 보호",
      ja: "売主の利益を保護",
    },
  },
  {
    value: "Hạn chế rủi ro pháp lý cho Bên A",
    label: {
      vi: "Hạn chế rủi ro pháp lý cho Bên A",
      en: "Minimize legal risk for Party A",
      zh: "降低甲方的法律风险",
      ko: "갑(A)의 법적 리스크 최소화",
      ja: "甲（A）の法的リスクを最小化",
    },
  },
  {
    value: "Hạn chế rủi ro pháp lý cho Bên B",
    label: {
      vi: "Hạn chế rủi ro pháp lý cho Bên B",
      en: "Minimize legal risk for Party B",
      zh: "降低乙方的法律风险",
      ko: "을(B)의 법적 리스크 최소화",
      ja: "乙（B）の法的リスクを最小化",
    },
  },
];

// ---- contract types available ----
// (the set of contract_type identifiers is fixed by the backend's
// VALID_CONTRACT_TYPES — only the *fields* for each type are fetched
// dynamically, since those change whenever the clause library does)
// "value" is the identifier sent to the backend and never changes;
// only "label" (what the user sees in the dropdown/lists) is
// translated.
const CONTRACT_TYPES: { value: string; label: Record<Lang, string> }[] = [
  {
    value: "service",
    label: {
      vi: "Hợp đồng dịch vụ",
      en: "Service Contract",
      zh: "服务合同",
      ko: "용역 계약서",
      ja: "サービス契約書",
    },
  },
  {
    value: "labor",
    label: {
      vi: "Hợp đồng lao động",
      en: "Labor Contract",
      zh: "劳动合同",
      ko: "근로 계약서",
      ja: "労働契約書",
    },
  },
  {
    value: "nda",
    label: {
      vi: "Thỏa thuận bảo mật (NDA)",
      en: "Non-Disclosure Agreement (NDA)",
      zh: "保密协议（NDA）",
      ko: "비밀유지계약서 (NDA)",
      ja: "秘密保持契約書（NDA）",
    },
  },
  {
    value: "sale",
    label: {
      vi: "Hợp đồng mua bán",
      en: "Sale Contract",
      zh: "买卖合同",
      ko: "매매 계약서",
      ja: "売買契約書",
    },
  },
  {
    value: "probation",
    label: {
      vi: "Hợp đồng thử việc",
      en: "Probation Contract",
      zh: "试用合同",
      ko: "수습 계약서",
      ja: "試用契約書",
    },
  },
  {
    value: "land_use_transfer",
    label: {
      vi: "Hợp đồng chuyển nhượng quyền sử dụng đất",
      en: "Land Use Right Transfer Contract",
      zh: "土地使用权转让合同",
      ko: "토지사용권 양도 계약서",
      ja: "土地使用権譲渡契約書",
    },
  },
  {
    value: "lease",
    label: {
      vi: "Hợp đồng thuê tài sản",
      en: "Asset Lease Contract",
      zh: "财产租赁合同",
      ko: "자산 임대차 계약서",
      ja: "資産賃貸借契約書",
    },
  },
  {
    value: "house_lease",
    label: {
      vi: "Hợp đồng thuê nhà",
      en: "House Lease Contract",
      zh: "房屋租赁合同",
      ko: "주택 임대차 계약서",
      ja: "住宅賃貸借契約書",
    },
  },
  {
    value: "factory_lease",
    label: {
      vi: "Hợp đồng cho thuê nhà xưởng",
      en: "Factory Lease Contract",
      zh: "厂房租赁合同",
      ko: "공장 임대차 계약서",
      ja: "工場賃貸借契約書",
    },
  },
  {
    value: "share_transfer",
    label: {
      vi: "Hợp đồng mua bán cổ phần / chuyển nhượng vốn",
      en: "Share / Capital Transfer Agreement",
      zh: "股权/出资转让合同",
      ko: "주식·지분 양도 계약서",
      ja: "株式・持分譲渡契約書",
    },
  },
  {
    value: "dpa",
    label: {
      vi: "Thỏa thuận xử lý dữ liệu cá nhân (DPA)",
      en: "Data Processing Agreement (DPA)",
      zh: "个人数据处理协议 (DPA)",
      ko: "개인정보 처리 위탁 계약서 (DPA)",
      ja: "個人データ処理契約 (DPA)",
    },
  },
  {
    value: "ip_license",
    label: {
      vi: "Hợp đồng cấp phép / chuyển nhượng SHTT",
      en: "IP License / Assignment Agreement",
      zh: "知识产权许可/转让合同",
      ko: "지식재산권 라이선스·양도 계약서",
      ja: "知的財産権ライセンス・譲渡契約書",
    },
  },
  {
    value: "deposit",
    label: {
      vi: "Hợp đồng đặt cọc",
      en: "Deposit Contract",
      zh: "定金合同",
      ko: "계약금 계약서",
      ja: "手付金契約書",
    },
  },
  {
    value: "capital_contribution",
    label: {
      vi: "Hợp đồng góp vốn",
      en: "Capital Contribution Contract",
      zh: "出资合同",
      ko: "출자 계약서",
      ja: "出資契約書",
    },
  },
  {
    value: "cooperation",
    label: {
      vi: "Hợp đồng hợp tác",
      en: "Cooperation Contract",
      zh: "合作合同",
      ko: "협력 계약서",
      ja: "協力契約書",
    },
  },
  {
    value: "processing",
    label: {
      vi: "Hợp đồng gia công",
      en: "Processing Contract",
      zh: "加工合同",
      ko: "가공 계약서",
      ja: "加工契約書",
    },
  },
  {
    value: "admin_poa",
    label: {
      vi: "Hợp đồng ủy quyền thực hiện thủ tục hành chính",
      en: "Power of Attorney for Administrative Procedures",
      zh: "行政手续委托合同",
      ko: "행정절차 위임 계약서",
      ja: "行政手続委任契約書",
    },
  },
];

function contractTypeLabel(value: string, lang: Lang): string {
  return (
    CONTRACT_TYPES.find((t) => t.value === value)?.label[lang] || value
  );
}

// ---- friendly labels for known field keys ----
// Falls back to a humanized version of the key (FIELD_KEY -> "Field
// Key") for any field the backend adds later that isn't listed here,
// so a new clause variable never breaks the form — it just shows a
// slightly less polished label until someone adds a proper entry.
const FIELD_LABELS: Record<string, string> = {
  SIGNING_DATE: "Ngày ký hợp đồng",
  SIGNING_LOCATION: "Địa điểm ký hợp đồng",
  PARTY_A_NAME: "Tên Bên A",
  PARTY_A_REPRESENTATIVE: "Người đại diện Bên A",
  PARTY_A_ADDRESS: "Địa chỉ trụ sở chính Bên A",
  PARTY_A_PHONE: "Số điện thoại Bên A",
  PARTY_A_POSITION: "Chức vụ Người đại diện Bên A",
  PARTY_A_BUSINESS_REG_NUMBER: "Mã số doanh nghiệp/Mã số thuế Bên A",
  PARTY_B_NAME: "Tên / Họ tên Bên B",
  PARTY_B_REPRESENTATIVE: "Người đại diện Bên B",
  PARTY_B_ADDRESS: "Địa chỉ Bên B",
  PARTY_B_PHONE: "Số điện thoại Bên B",
  PARTY_B_POSITION: "Chức vụ Người đại diện Bên B",
  PARTY_B_BUSINESS_REG_NUMBER: "Mã số doanh nghiệp/Mã số thuế Bên B",
  PARTY_B_DOB: "Ngày sinh Bên B",
  PARTY_B_ID_NUMBER: "Số CCCD/CMND Bên B",
  PARTY_B_ID_ISSUE_DATE: "Ngày cấp CCCD/CMND",
  PARTY_B_ID_ISSUE_PLACE: "Nơi cấp CCCD/CMND",
  PURPOSE: "Mục đích",
  SERVICE_DESCRIPTION: "Nội dung dịch vụ",
  CONFIDENTIALITY_PERIOD: "Thời hạn bảo mật",
  EFFECTIVE_PERIOD: "Thời hạn hiệu lực hợp đồng",
  PENALTY_RATE: "Mức phạt vi phạm (%)",
  CONTRACT_VALUE: "Giá trị hợp đồng",
  PAYMENT_METHOD: "Hình thức thanh toán",
  PAYMENT_TERM: "Thời hạn thanh toán",
  BANK_ACCOUNT: "Số tài khoản ngân hàng",
  NOTICE_DAYS: "Số ngày báo trước (chấm dứt HĐ)",
  GOODS_NAME: "Tên hàng hóa",
  QUANTITY: "Số lượng",
  SPECIFICATIONS: "Quy cách, chất lượng",
  DELIVERY_LOCATION: "Địa điểm giao hàng",
  DELIVERY_TERM: "Thời hạn giao hàng",
  WARRANTY_PERIOD: "Thời hạn bảo hành",
  JOB_TITLE: "Vị trí / chức danh",
  JOB_DESCRIPTION: "Mô tả công việc",
  WORK_LOCATION: "Địa điểm làm việc",
  SALARY: "Lương",
  ALLOWANCES: "Phụ cấp",

  // ---- new fields (added with the expanded clause_library) ----
  CONTRACT_TERM_TYPE: "Loại hợp đồng (xác định/không xác định thời hạn)",
  START_DATE: "Ngày bắt đầu hợp đồng",
  END_DATE: "Ngày kết thúc hợp đồng",
  PROBATION_DAYS: "Số ngày thử việc",
  PROBATION_SALARY_PERCENT: "Lương thử việc (% lương chính thức)",
  FINAL_PAYMENT_DAYS: "Số ngày thanh toán sau khi chấm dứt HĐ",
  WORKING_HOURS_PER_DAY: "Số giờ làm việc/ngày",
  WORKING_HOURS_PER_WEEK: "Số giờ làm việc/tuần",
  DISPUTE_LOCATION: "Nơi giải quyết tranh chấp",
  PENALTY_CAP_PERCENT: "Mức phạt tối đa (% giá trị hợp đồng)",
  CONTRACT_TERM_MONTHS: "Thời hạn hợp đồng",
  MAX_LIABILITY_AMOUNT: "Mức trách nhiệm bồi thường tối đa (VNĐ)",
  ADVANCE_PAYMENT_AMOUNT: "Số tiền tạm ứng",
};

// Fields long enough to deserve a <textarea> instead of a one-line
// <input>. Same fallback philosophy: an unknown field just renders
// as a single-line input, which is never wrong, just not ideal.
const LONG_TEXT_FIELDS = new Set([
  "PURPOSE",
  "SERVICE_DESCRIPTION",
  "JOB_DESCRIPTION",
  "SPECIFICATIONS",
  // ---- loại hợp đồng mới ----
  "ASSET_DESCRIPTION",
  "ASSET_CONDITION",
  "ATTACHED_ASSETS",
  "HOUSE_FURNITURE_CONDITION",
  "FACTORY_FACILITIES_CONDITION",
  "RENT_ADJUSTMENT_TERMS",
  "CAPITAL_PURPOSE",
  "CAPITAL_CONTRIBUTION_SCHEDULE",
  "COOPERATION_SUBJECT",
  "COOPERATION_SCOPE",
  "CONTRIBUTION_SCHEDULE",
  "PARTY_A_CONTRIBUTION",
  "PARTY_B_CONTRIBUTION",
  "PRODUCT_DESCRIPTION",
  "PRODUCT_SPECIFICATIONS",
  "MATERIAL_DESCRIPTION",
  "ADMIN_PROCEDURE",
  "PROCEDURE_SUBJECT",
  "POA_PURPOSE",
  "POA_SPECIFIC_POWERS",
  "SUB_DELEGATION_TERMS",
]);

// Fields that must hold a bare number or percentage — nothing else.
// These get a placeholder showing the expected format so people
// don't type e.g. "45 ngày." into a field that's later combined
// with a fixed unit already written in the clause template (which
// used to produce duplicated text like "45 ngày. ngày, trừ...").
const NUMERIC_HINT_FIELDS: Record<string, Record<Lang, string>> = {
  NOTICE_DAYS: {
    vi: "Chỉ nhập số, ví dụ: 45",
    en: "Numbers only, e.g.: 45",
    zh: "仅填数字，例如：45",
    ko: "숫자만 입력, 예: 45",
    ja: "数字のみ入力、例：45",
  },
  PENALTY_RATE: {
    vi: "Chỉ nhập số, ví dụ: 8",
    en: "Numbers only, e.g.: 8",
    zh: "仅填数字，例如：8",
    ko: "숫자만 입력, 예: 8",
    ja: "数字のみ入力、例：8",
  },
  PROBATION_DAYS: {
    vi: "Chỉ nhập số, ví dụ: 30",
    en: "Numbers only, e.g.: 30",
    zh: "仅填数字，例如：30",
    ko: "숫자만 입력, 예: 30",
    ja: "数字のみ入力、例：30",
  },
  PROBATION_SALARY_PERCENT: {
    vi: "Chỉ nhập số, ví dụ: 85",
    en: "Numbers only, e.g.: 85",
    zh: "仅填数字，例如：85",
    ko: "숫자만 입력, 예: 85",
    ja: "数字のみ入力、例：85",
  },
  FINAL_PAYMENT_DAYS: {
    vi: "Chỉ nhập số, ví dụ: 7",
    en: "Numbers only, e.g.: 7",
    zh: "仅填数字，例如：7",
    ko: "숫자만 입력, 예: 7",
    ja: "数字のみ入力、例：7",
  },
  WORKING_HOURS_PER_DAY: {
    vi: "Chỉ nhập số, ví dụ: 8",
    en: "Numbers only, e.g.: 8",
    zh: "仅填数字，例如：8",
    ko: "숫자만 입력, 예: 8",
    ja: "数字のみ入力、例：8",
  },
  WORKING_HOURS_PER_WEEK: {
    vi: "Chỉ nhập số, ví dụ: 48",
    en: "Numbers only, e.g.: 48",
    zh: "仅填数字，例如：48",
    ko: "숫자만 입력, 예: 48",
    ja: "数字のみ入力、例：48",
  },
  PENALTY_CAP_PERCENT: {
    vi: "Chỉ nhập số, ví dụ: 20",
    en: "Numbers only, e.g.: 20",
    zh: "仅填数字，例如：20",
    ko: "숫자만 입력, 예: 20",
    ja: "数字のみ入力、例：20",
  },
  CONTRACT_TERM_MONTHS: {
    vi: "VD: 01 năm; 01 tháng",
    en: "E.g.: 1 year; 1 month",
    zh: "例如：1 年；1 个月",
    ko: "예: 1년; 1개월",
    ja: "例：1年；1ヶ月",
  },
};

function humanizeFieldKey(key: string): string {
  return key
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

// Nhãn field khác nhau tùy loại hợp đồng, dùng khi cùng 1 tên field
// (PARTY_A_NAME, PARTY_B_ADDRESS...) cần hiển thị khác nhau tùy ngữ
// cảnh - vd "BÊN A"/"BÊN B" chỉ áp dụng cho service/nda/sale (không
// áp dụng cho labor/probation, nơi vẫn giữ "Tên Bên A"/"Tên/Họ tên
// Bên B" cho rõ ràng vì Bên B là cá nhân); "Địa chỉ trụ sở chính"
// cho nhóm Bên B là công ty, "Địa chỉ cư trú" cho nhóm Bên B là cá
// nhân. Không khớp type nào thì rơi về FIELD_LABELS mặc định.
const FIELD_LABEL_OVERRIDES_BY_TYPE: Record<
  string,
  Record<string, string>
> = {
  service: {
    PARTY_A_NAME: "BÊN A",
    PARTY_B_NAME: "BÊN B",
    PARTY_B_ADDRESS: "Địa chỉ trụ sở chính Bên B",
  },
  nda: {
    PARTY_A_NAME: "BÊN A",
    PARTY_B_NAME: "BÊN B",
    PARTY_B_ADDRESS: "Địa chỉ trụ sở chính Bên B",
  },
  sale: {
    PARTY_A_NAME: "BÊN A",
    PARTY_B_NAME: "BÊN B",
    PARTY_B_ADDRESS: "Địa chỉ trụ sở chính Bên B",
  },
  labor: {
    PARTY_A_NAME: "NGƯỜI SỬ DỤNG LAO ĐỘNG (BÊN A)",
    PARTY_B_NAME: "NGƯỜI LAO ĐỘNG (BÊN B)",
    PARTY_B_ADDRESS: "Địa chỉ cư trú Bên B",
  },
  probation: {
    PARTY_A_NAME: "NGƯỜI SỬ DỤNG LAO ĐỘNG (BÊN A)",
    PARTY_B_NAME: "NGƯỜI LAO ĐỘNG (BÊN B)",
    PARTY_B_ADDRESS: "Địa chỉ cư trú Bên B",
  },
};

// Nhãn Bên A/Bên B cho các loại hợp đồng mới: mỗi loại có vai trò riêng
// (bên cho thuê/bên thuê, bên đặt cọc/bên nhận đặt cọc...). `individual`
// = cả hai bên là cá nhân (Ông/Bà, CCCD, nơi cư trú); ngược lại là
// doanh nghiệp/tổ chức (mã số thuế, người đại diện, trụ sở chính).
function partyOverrides(
  roleA: string,
  roleB: string,
  individual: boolean
): Record<string, string> {
  const addr = individual ? "Nơi cư trú" : "Địa chỉ trụ sở chính";
  return {
    PARTY_A_NAME: `${roleA} (BÊN A)`,
    PARTY_B_NAME: `${roleB} (BÊN B)`,
    PARTY_A_ADDRESS: `${addr} Bên A`,
    PARTY_B_ADDRESS: `${addr} Bên B`,
    ...(individual
      ? {
          PARTY_A_DOB: "Ngày tháng năm sinh Bên A",
          PARTY_A_ID_NUMBER: "Số CCCD Bên A",
          PARTY_A_ID_ISSUE_DATE: "Ngày cấp CCCD Bên A",
          PARTY_A_ID_ISSUE_PLACE: "Nơi cấp CCCD Bên A",
          PARTY_B_DOB: "Ngày tháng năm sinh Bên B",
          PARTY_B_ID_NUMBER: "Số CCCD Bên B",
          PARTY_B_ID_ISSUE_DATE: "Ngày cấp CCCD Bên B",
          PARTY_B_ID_ISSUE_PLACE: "Nơi cấp CCCD Bên B",
        }
      : {}),
  };
}

Object.assign(FIELD_LABEL_OVERRIDES_BY_TYPE, {
  land_use_transfer: partyOverrides("BÊN CHUYỂN NHƯỢNG", "BÊN NHẬN CHUYỂN NHƯỢNG", true),
  lease: partyOverrides("BÊN CHO THUÊ", "BÊN THUÊ", true),
  house_lease: partyOverrides("BÊN CHO THUÊ", "BÊN THUÊ", true),
  factory_lease: partyOverrides("BÊN CHO THUÊ", "BÊN THUÊ", false),
  deposit: partyOverrides("BÊN ĐẶT CỌC", "BÊN NHẬN ĐẶT CỌC", true),
  capital_contribution: partyOverrides("BÊN GÓP VỐN", "BÊN NHẬN GÓP VỐN", true),
  cooperation: partyOverrides("BÊN HỢP TÁC THỨ NHẤT", "BÊN HỢP TÁC THỨ HAI", false),
  processing: partyOverrides("BÊN ĐẶT GIA CÔNG", "BÊN NHẬN GIA CÔNG", false),
  admin_poa: partyOverrides("BÊN ỦY QUYỀN", "BÊN ĐƯỢC ỦY QUYỀN", true),
  share_transfer: partyOverrides("BÊN CHUYỂN NHƯỢNG", "BÊN NHẬN CHUYỂN NHƯỢNG", false),
  dpa: partyOverrides("BÊN KIỂM SOÁT DỮ LIỆU", "BÊN XỬ LÝ DỮ LIỆU", false),
  ip_license: partyOverrides("BÊN GIAO QUYỀN SHTT", "BÊN NHẬN QUYỀN SHTT", false),
});

function renderBoldText(text?: string | null): ReactNode {
  if (!text) return null;
  const parts = text.split(/(\*\*[^*\n]+?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-[#16213E]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part.replace(/\*\*/g, "");
  });
}

const EXTRA_REVIEW_TYPE_LABELS: Record<string, Record<Lang, string>> = {
  other: {
    vi: "Loại hợp đồng khác",
    en: "Other contract type",
    ja: "その他の契約書",
    zh: "其他合同类型",
    ko: "기타 계약서",
  },
};

function reviewContractTypeLabel(key: string, backendLabel: string, lang: Lang): string {
  const fromList = CONTRACT_TYPES.find((t) => t.value === key)?.label[lang];
  if (fromList) return fromList;
  const fromExtra = EXTRA_REVIEW_TYPE_LABELS[key]?.[lang];
  if (fromExtra) return fromExtra;
  return backendLabel || humanizeFieldKey(key);
}

const FIELD_LABELS_I18N: Record<string, Partial<Record<Lang, string>>> = {
  SIGNING_DATE: { en: "Signing date", ja: "契約締結日", zh: "签署日期", ko: "계약 체결일" },
  SIGNING_LOCATION: { en: "Signing location", ja: "契約締結地", zh: "签署地点", ko: "계약 체결 장소" },
  PARTY_A_NAME: { en: "Party A Name", ja: "甲（Party A）の名称", zh: "甲方名称", ko: "갑(Party A) 명칭" },
  PARTY_A_REPRESENTATIVE: { en: "Party A Representative", ja: "甲の代表者", zh: "甲方代表人", ko: "갑 대표자" },
  PARTY_A_ADDRESS: { en: "Party A Head Office Address", ja: "甲の本店所在地", zh: "甲方住所地", ko: "갑 본점 소재지" },
  PARTY_A_PHONE: { en: "Party A Phone", ja: "甲の電話番号", zh: "甲方电话", ko: "갑 전화번호" },
  PARTY_A_POSITION: { en: "Party A Representative Title", ja: "甲代表者の役職", zh: "甲方代表职务", ko: "갑 대표자 직위" },
  PARTY_A_BUSINESS_REG_NUMBER: { en: "Party A Tax / Enterprise Code", ja: "甲の企業登録番号・税コード", zh: "甲方企业注册号/税号", ko: "갑 사업자등록번호/세무코드" },
  PARTY_A_DOB: { en: "Party A Date of Birth", ja: "甲の生年月日", zh: "甲方出生日期", ko: "갑 생년월일" },
  PARTY_A_ID_NUMBER: { en: "Party A ID / Passport Number", ja: "甲の身分証・パスポート番号", zh: "甲方身份证/护照号", ko: "갑 신분증/여권 번호" },
  PARTY_A_ID_ISSUE_DATE: { en: "Party A ID Issue Date", ja: "甲の身分証発行日", zh: "甲方证件签发日期", ko: "갑 신분증 발급일" },
  PARTY_A_ID_ISSUE_PLACE: { en: "Party A ID Issue Place", ja: "甲の身分証発行機関", zh: "甲方证件签发机关", ko: "갑 신분증 발급기관" },
  PARTY_B_NAME: { en: "Party B Name", ja: "乙（Party B）の名称・氏名", zh: "乙方名称/姓名", ko: "을(Party B) 명칭/성명" },
  PARTY_B_REPRESENTATIVE: { en: "Party B Representative", ja: "乙の代表者", zh: "乙方代表人", ko: "을 대표자" },
  PARTY_B_ADDRESS: { en: "Party B Address", ja: "乙の住所・所在地", zh: "乙方地址", ko: "을 주소" },
  PARTY_B_PHONE: { en: "Party B Phone", ja: "乙の電話番号", zh: "乙方电话", ko: "을 전화번호" },
  PARTY_B_POSITION: { en: "Party B Representative Title", ja: "乙代表者の役職", zh: "乙方代表职务", ko: "을 대표자 직위" },
  PARTY_B_BUSINESS_REG_NUMBER: { en: "Party B Tax / Enterprise Code", ja: "乙の企業登録番号・税コード", zh: "乙方企业注册号/税号", ko: "을 사업자등록번호/세무코드" },
  PARTY_B_DOB: { en: "Party B Date of Birth", ja: "乙の生年月日", zh: "乙方出生日期", ko: "을 생년월일" },
  PARTY_B_ID_NUMBER: { en: "Party B ID / Passport Number", ja: "乙の身分証・パスポート番号", zh: "乙方身份证/护照号", ko: "을 신분증/여권 번호" },
  PARTY_B_ID_ISSUE_DATE: { en: "Party B ID Issue Date", ja: "乙の身分証発行日", zh: "乙方证件签发日期", ko: "을 신분증 발급일" },
  PARTY_B_ID_ISSUE_PLACE: { en: "Party B ID Issue Place", ja: "乙の身分証発行機関", zh: "乙方证件签发机关", ko: "을 신분증 발급기관" },
  PURPOSE: { en: "Purpose", ja: "目的", zh: "目的", ko: "목적" },
  SERVICE_DESCRIPTION: { en: "Service Description", ja: "業務・サービス内容", zh: "服务内容", ko: "서비스 내용" },
  CONFIDENTIALITY_PERIOD: { en: "Confidentiality Period", ja: "秘密保持期間", zh: "保密期限", ko: "비밀유지 기간" },
  EFFECTIVE_PERIOD: { en: "Contract Effective Period", ja: "契約有効期間", zh: "合同有效期限", ko: "계약 유효기간" },
  PENALTY_RATE: { en: "Penalty Rate (%)", ja: "違約罰則率（%）", zh: "违约金比例（%）", ko: "위약금 비율 (%)" },
  CONTRACT_VALUE: { en: "Contract Value", ja: "契約金額", zh: "合同金额", ko: "계약 금액" },
  PAYMENT_METHOD: { en: "Payment Method", ja: "支払方法", zh: "付款方式", ko: "지급 방법" },
  PAYMENT_TERM: { en: "Payment Term", ja: "支払期限", zh: "付款期限", ko: "지급 기한" },
  BANK_ACCOUNT: { en: "Bank Account Number", ja: "銀行口座番号", zh: "银行账号", ko: "은행 계좌번호" },
  NOTICE_DAYS: { en: "Prior Notice Days (Termination)", ja: "解除の事前通知日数", zh: "解除提前通知天数", ko: "해지 사전 통지 일수" },
  GOODS_NAME: { en: "Goods Name", ja: "商品名", zh: "货物名称", ko: "상품명" },
  QUANTITY: { en: "Quantity", ja: "数量", zh: "数量", ko: "수량" },
  SPECIFICATIONS: { en: "Specifications & Quality", ja: "仕様・品質", zh: "规格与质量", ko: "규격 및 품질" },
  DELIVERY_LOCATION: { en: "Delivery Location", ja: "納品場所", zh: "交货地点", ko: "납품 장소" },
  DELIVERY_TERM: { en: "Delivery Term", ja: "納期", zh: "交货期限", ko: "납품 기한" },
  WARRANTY_PERIOD: { en: "Warranty Period", ja: "保証期間", zh: "质保期", ko: "보증 기간" },
  JOB_TITLE: { en: "Job Title / Position", ja: "職種・役職", zh: "职位名称", ko: "직위 / 직무" },
  JOB_DESCRIPTION: { en: "Job Description", ja: "職務内容", zh: "工作内容", ko: "직무 내용" },
  WORK_LOCATION: { en: "Work Location", ja: "勤務地", zh: "工作地点", ko: "근무 장소" },
  SALARY: { en: "Salary", ja: "給与", zh: "薪资", ko: "급여" },
  ALLOWANCES: { en: "Allowances", ja: "諸手当", zh: "津贴补助", ko: "수당" },
  CONTRACT_TERM_TYPE: { en: "Contract Term Type (fixed / indefinite)", ja: "契約期間の種類（有期／無期）", zh: "合同期限类型（固定/无固定）", ko: "계약 기간 유형 (기간제/무기한)" },
  START_DATE: { en: "Start Date", ja: "開始日", zh: "开始日期", ko: "시작일" },
  END_DATE: { en: "End Date", ja: "終了日", zh: "结束日期", ko: "종료일" },
  PROBATION_DAYS: { en: "Probation Days", ja: "試用期間（日数）", zh: "试用期天数", ko: "수습 일수" },
  PROBATION_SALARY_PERCENT: { en: "Probation Salary (%)", ja: "試用期間給与割合（%）", zh: "试用期薪资比例（%）", ko: "수습 급여 비율 (%)" },
  FINAL_PAYMENT_DAYS: { en: "Final Payment Days After Termination", ja: "契約終了後の最終支払日数", zh: "终止后结算天数", ko: "종료 후 최종 지급 일수" },
  WORKING_HOURS_PER_DAY: { en: "Working Hours / Day", ja: "1日の労働時間", zh: "每日工作小时", ko: "1일 근무 시간" },
  WORKING_HOURS_PER_WEEK: { en: "Working Hours / Week", ja: "1週間の労働時間", zh: "每周工作小时", ko: "주당 근무 시간" },
  DISPUTE_LOCATION: { en: "Dispute Resolution Forum", ja: "紛争解決地", zh: "争议解决地", ko: "분쟁 해결 장소" },
  PENALTY_CAP_PERCENT: { en: "Maximum Penalty Cap (%)", ja: "違約罰則上限（%）", zh: "最高违约金比例（%）", ko: "최대 위약금 상한 (%)" },
  CONTRACT_TERM_MONTHS: { en: "Contract Term", ja: "契約期間", zh: "合同期限", ko: "계약 기간" },
  MAX_LIABILITY_AMOUNT: { en: "Maximum Liability Amount (VND)", ja: "損害賠償責任上限額（VND）", zh: "最高赔偿责任限额（VND）", ko: "최대 배상 책임 한도 (VND)" },
  ADVANCE_PAYMENT_AMOUNT: { en: "Advance Payment Amount", ja: "前払金額", zh: "预付款金额", ko: "선급금" },
};

// Thứ tự ưu tiên nhãn: (1) nhãn riêng theo loại hợp đồng, (2) nhãn tĩnh
// đã có sẵn, (3) nhãn tiếng Việt backend trả kèm (field_labels) - giúp
// mọi field của loại hợp đồng mới đều có nhãn, (4) tự sinh từ tên field.
function labelForField(
  key: string,
  contractType: string,
  backendLabels?: Record<string, string>,
  lang: Lang = "vi"
): string {
  if (lang !== "vi") {
    return (
      FIELD_LABELS_I18N[key]?.[lang] ||
      FIELD_LABELS_I18N[key]?.en ||
      humanizeFieldKey(key)
    );
  }
  return (
    FIELD_LABEL_OVERRIDES_BY_TYPE[contractType]?.[key] ||
    FIELD_LABELS[key] ||
    backendLabels?.[key] ||
    humanizeFieldKey(key)
  );
}

// Icon minh họa đặt bên trong ô nhập, chọn theo từ khóa trong tên field -
// thứ tự kiểm tra từ cụ thể đến chung chung, dừng ở match đầu tiên.
function iconForField(key: string) {
  if (key === "PARTY_A_NAME") return Building2;
  if (key === "PARTY_B_NAME") return User;
  if (key.includes("PHONE")) return Phone;
  if (key.includes("EMAIL")) return Mail;
  if (key.includes("ADDRESS")) return MapPin;
  if (key.includes("REPRESENTATIVE")) return UserCheck;
  if (key.includes("POSITION") || key.includes("JOB_TITLE"))
    return Briefcase;
  if (key.includes("BUSINESS_REG_NUMBER")) return Hash;
  if (key.includes("ID_NUMBER")) return CreditCard;
  if (key.includes("BANK_ACCOUNT")) return Landmark;
  if (key.includes("PAYMENT_METHOD")) return CreditCard;
  if (key.includes("GOODS_NAME")) return Package;
  if (key.includes("QUANTITY")) return Hash;
  if (key.includes("WARRANTY")) return ShieldCheck;
  if (key.includes("DELIVERY_TERM")) return Truck;
  if (key.includes("LOCATION")) return MapPin;
  if (
    key.includes("VALUE") ||
    key.includes("SALARY") ||
    key.includes("ALLOWANCES") ||
    key.includes("AMOUNT")
  )
    return Wallet;
  if (key.includes("PERCENT") || key === "PENALTY_RATE") return Percent;
  if (key.includes("DATE") || key === "PARTY_B_DOB") return Calendar;
  if (
    key.includes("DAYS") ||
    key.includes("MONTHS") ||
    key.includes("TERM") ||
    key.includes("PERIOD") ||
    key.includes("HOURS")
  )
    return Clock;
  return FileText;
}

// ---- nhãn menu sidebar cho 4 mục mở trang riêng (Tra cứu pháp lý,
// Thư viện điều khoản, Nhắc hạn hợp đồng, Workspace) - dịch đủ 5 ngôn ngữ ----
const NAV_EXTRA: Record<
  Lang,
  {
    legalLookup: string;
    dossier: string;
    workflows: string;
    clauseLibrary: string;
    deadlines: string;
    workspace: string;
  }
> = {
  vi: {
    legalLookup: "Tra cứu pháp lý",
    dossier: "Phân tích hồ sơ",
    workflows: "Quy trình pháp chế",
    clauseLibrary: "Thư viện điều khoản",
    deadlines: "Nhắc hạn hợp đồng",
    workspace: "Workspace (Enterprise)",
  },
  en: {
    legalLookup: "Legal Research",
    dossier: "Dossier Analysis",
    workflows: "Legal Workflows",
    clauseLibrary: "Clause Library",
    deadlines: "Contract Deadline Reminders",
    workspace: "Workspace (Enterprise)",
  },
  zh: {
    legalLookup: "法律检索",
    dossier: "案件材料分析",
    workflows: "法务流程",
    clauseLibrary: "条款库",
    deadlines: "合同到期提醒",
    workspace: "工作区（企业版）",
  },
  ko: {
    legalLookup: "법률 검색",
    dossier: "서류 일괄 분석",
    workflows: "법무 워크플로우",
    clauseLibrary: "조항 라이브러리",
    deadlines: "계약 기한 알림",
    workspace: "워크스페이스 (엔터프라이즈)",
  },
  ja: {
    legalLookup: "法令・判例検索",
    dossier: "資料一括分析",
    workflows: "法務ワークフロー",
    clauseLibrary: "条項ライブラリ",
    deadlines: "契約期限リマインダー",
    workspace: "ワークスペース（エンタープライズ）",
  },
};

// ---- dòng gợi ý mặc định của ô chọn loại hợp đồng (trang Tạo hợp đồng) ----
const PICK_CONTRACT_TYPE_TEXT: Record<Lang, string> = {
  vi: "Chọn loại hợp đồng cần tạo",
  en: "Select the contract type to create",
  zh: "请选择要创建的合同类型",
  ko: "작성할 계약서 유형을 선택하세요",
  ja: "作成する契約書の種類を選択",
};

// ---- văn bản tĩnh của giao diện (menu/nhãn chính, tiêu đề, nút
// bấm, trợ lý AI...), dịch đủ VI/EN/中文. KHÔNG bao gồm nhãn field
// hợp đồng (xem FIELD_LABELS / FIELD_LABEL_OVERRIDES_BY_TYPE ở trên)
// vì văn bản hợp đồng luôn phải bằng tiếng Việt. ----
const UI_TEXT: Record<Lang, {
  navIntro: string;
  navGenerate: string;
  navReview: string;
  scalesAlt: string;
  lawBookAlt: string;
  planLabel: string;
  contractsUsed: (used: number, limit: number) => string;
  reviewUnavailableFree: string;
  reviewUsed: (used: number, limit: number) => string;
  redirecting: string;
  upgradePro: string;
  upgradeEnterprise: string;
  billingMonthly: string;
  billingYearly: string;
  upgradeProMonthly: string;
  upgradeProYearly: string;
  upgradeEnterpriseMonthly: string;
  upgradeEnterpriseYearly: string;
  logout: string;

  generateTitleDefault: string;
  generateTitlePrefix: string;
  generateSubtitle: string;
  contractTypeLabel: string;
  loadingFieldsText: string;
  signingInfoHeader: string;
  partyAHeader: string;
  partyBHeader: string;
  savePartyACheckbox: string;
  savePartyBCheckbox: string;
  generatingBtn: string;
  createBtn: string;
  justGeneratedTitle: (fileName: string) => string;
  downloadDocx: string;
  downloadPdf: string;
  myContractsTitle: string;
  loadingText: string;
  noContracts: string;
  docxBtn: string;
  pdfBtn: string;

  reviewTitle: string;
  reviewSubtitle: string;
  reviewBlockedFree: string;
  reviewLimitReached: string;
  chooseFileLabel: string;
  reviewRequestLabel: string;
  savedAsDefault: string;
  reviewRequestDesc: string;
  instructionsPlaceholder: string;
  savingBtn: string;
  saveDefaultBtn: string;
  analyzingBtn: string;
  analyzeBtn: string;
  analyzingHint: string;
  resultTitle: (fileName: string) => string;
  riskTabBtn: string;
  revisedTabBtn: string;
  diffTabBtn: string;
  historyTitle: string;
  noReviews: string;
  viewBtn: string;

  heroTag: string;
  heroTitle: string;
  heroSubtitle: string;
  featuresTitle: string;
  featuresList: string[];
  generateSectionTitle: string;
  generateSectionDesc: string;
  generateSteps: { title: string; desc: string }[];
  reviewSectionTitle: string;
  reviewSectionDesc: string;
  reviewSteps: { title: string; desc: string }[];
  pricingTitle: string;
  pricingDesc: string;
  planPrefix: string;
  perMonth: string;
  yearlySubscribe: string;
  perYear: string;
  proSavings: string;
  entSavings: string;

  assistantHeaderTitle: string;
  closeAria: string;
  assistantGreeting: string;
  inputPlaceholder: string;
  sendAria: string;
  floatingLabel: string;
  floatingAria: string;
  assistantErrorFallback: string;

  errLoadFields: string;
  errGenerate: string;
  errReview: string;
  errCheckoutInvalid: string;
  errCheckoutStart: string;
}> = {
  vi: {
    navIntro: "Giới thiệu về Legal AI",
    navGenerate: "Tạo hợp đồng",
    navReview: "Review hợp đồng",
    scalesAlt: "Cán cân công lý",
    lawBookAlt: "Sách luật",
    planLabel: "Gói",
    contractsUsed: (used, limit) => `${used}/${limit} lượt tạo hợp đồng/tháng`,
    reviewUnavailableFree: "Review: không khả dụng (gói FREE)",
    reviewUsed: (used, limit) => `${used}/${limit} lượt review/tháng`,
    redirecting: "Đang chuyển hướng...",
    upgradePro: "Nâng cấp PRO",
    upgradeEnterprise: "Nâng cấp ENTERPRISE",
    billingMonthly: "Tháng",
    billingYearly: "Năm",
    upgradeProMonthly: "Nâng cấp PRO — 500.000đ/tháng",
    upgradeProYearly: "Nâng cấp PRO — 5.000.000đ/năm",
    upgradeEnterpriseMonthly: "Nâng cấp ENTERPRISE — 1.000.000đ/tháng",
    upgradeEnterpriseYearly: "Nâng cấp ENTERPRISE — 10.000.000đ/năm",
    logout: "Đăng xuất",

    generateTitleDefault: "Tạo hợp đồng",
    generateTitlePrefix: "Tạo",
    generateSubtitle: "Điền thông tin để AI tạo hợp đồng từ thư viện điều khoản.",
    contractTypeLabel: "Loại hợp đồng",
    loadingFieldsText: "Đang tải danh sách trường thông tin...",
    signingInfoHeader: "Thông tin ký kết",
    partyAHeader: "Thông tin Bên A",
    partyBHeader: "Thông tin Bên B",
    savePartyACheckbox: "Lưu thông tin Bên A này cho các lần tạo hợp đồng sau",
    savePartyBCheckbox: "Lưu thông tin Bên B này cho các lần tạo hợp đồng sau",
    generatingBtn: "Đang tạo...",
    createBtn: "Tạo hợp đồng",
    justGeneratedTitle: (fileName) => `Hợp đồng vừa tạo: ${fileName}`,
    downloadDocx: "Tải DOCX",
    downloadPdf: "Tải PDF",
    myContractsTitle: "Hợp đồng của tôi",
    loadingText: "Đang tải...",
    noContracts: "Chưa có hợp đồng nào.",
    docxBtn: "DOCX",
    pdfBtn: "PDF",

    reviewTitle: "Review hợp đồng",
    reviewSubtitle:
      "Tải lên hợp đồng (PDF hoặc DOCX) để Legal AI đánh giá rủi ro pháp lý và soạn bản đề xuất.",
    reviewBlockedFree:
      "Tính năng review hợp đồng chỉ dành cho gói PRO trở lên. Nâng cấp để sử dụng.",
    reviewLimitReached:
      "Bạn đã dùng hết lượt review hợp đồng trong tháng này. Vui lòng thử lại vào tháng sau.",
    chooseFileLabel: "Chọn file hợp đồng (PDF hoặc DOCX, tối đa 10MB)",
    reviewRequestLabel: "Yêu cầu review",
    savedAsDefault: "Đã lưu làm mặc định",
    reviewRequestDesc:
      "Chọn mục tiêu review và/hoặc ghi rõ văn bản pháp luật, yêu cầu riêng để AI căn cứ vào đó khi đánh giá hợp đồng. Có thể lưu làm mặc định để áp dụng cho các lần review sau.",
    instructionsPlaceholder:
      "Ví dụ: Căn cứ Bộ luật Lao động 2019, Nghị định 145/2020; ưu tiên chỉ ra điều khoản bất lợi cho Bên A về nghĩa vụ bồi thường...",
    savingBtn: "Đang lưu...",
    saveDefaultBtn: "Lưu làm mặc định cho tài khoản",
    analyzingBtn: "Đang phân tích...",
    analyzeBtn: "Phân tích hợp đồng",
    analyzingHint:
      "Có thể mất khoảng 1-2 phút vì AI cần đọc, đánh giá rủi ro, và soạn lại toàn văn hợp đồng.",
    resultTitle: (fileName) => `Kết quả: ${fileName}`,
    riskTabBtn: "Đánh giá rủi ro",
    revisedTabBtn: "Bản đã chỉnh sửa",
    diffTabBtn: "So sánh thay đổi",
    historyTitle: "Lịch sử review",
    noReviews: "Chưa có review nào.",
    viewBtn: "Xem",

    heroTag: "Nền tảng AI pháp lý",
    heroTitle: "Tra cứu pháp lý, Soạn thảo & Review hợp đồng, Phân tích hồ sơ theo quy định pháp luật Việt Nam",
    heroSubtitle:
      "Tra cứu pháp lý; Soạn thảo hợp đồng (hỗ trợ song ngữ Việt–Anh, Việt–Nhật); Rà soát rủi ro, phân tích hồ sơ đa tài liệu và tự động hóa quy trình pháp chế.",
    featuresTitle: "Tính năng nổi bật của Legal AI",
    featuresList: [
      "Tra cứu pháp lý: Legal AI tra cứu các câu hỏi/tình huống pháp lý từ nguồn luật đang có hiệu lực, kết hợp với phân tích IRAC - Tổng hợp kết quả chi tiết về vấn đề pháp lý mà người dùng đang cần tra cứu — hỗ trợ 5 ngôn ngữ.",
      "Soạn thảo 17 loại hợp đồng chuẩn (Dịch vụ, Lao động, Mua bán, NDA, Thử việc, Thuê nhà, Đặt cọc, Góp vốn, DPA, Chuyển nhượng vốn, SHTT...) và xuất bản song ngữ Việt–Anh / Việt–Nhật.",
      "Rà soát rủi ro hợp đồng theo mục tiêu bảo vệ Bên A/B, sinh bản chỉnh sửa kèm Diff/Track Changes và chat hỏi đáp trực tiếp trên hợp đồng vừa review.",
      "Phân tích hồ sơ nhiều tài liệu (PDF, DOCX, ảnh scan OCR): lập dòng thời gian sự kiện, phát hiện mâu thuẫn và đánh giá rủi ro toàn hồ sơ.",
      "Tự động hóa quy trình pháp chế (Legal Workflows) nhiều bước theo mẫu chuẩn: thẩm định Due Diligence, rà soát HĐLĐ, thu hồi công nợ, xử lý vi phạm.",
      "Nhắc hạn hợp đồng & Cảnh báo sớm khi có văn bản luật mới thay đổi hoặc bãi bỏ quy định ảnh hưởng đến hợp đồng.",
      "Thư viện điều khoản chuẩn, lưu hồ sơ Bên A/Bên B tự động điền sẵn và Trợ lý AI hỗ trợ trực tiếp 24/7.",
      "Workspace (Enterprise) cho phép mời thành viên, phân quyền và dùng chung kho hợp đồng, kết quả review.",
    ],
    generateSectionTitle: "Tạo hợp đồng",
    generateSectionDesc:
      "Soạn nhanh 17 loại hợp đồng (Dịch vụ, Lao động, Mua bán, NDA, Thử việc, Thuê nhà, Đặt cọc, Góp vốn, DPA, SHTT...) từ thư viện điều khoản chuẩn, hỗ trợ xuất song ngữ VN–EN / VN–JP.",
    generateSteps: [
      {
        title: "Chọn loại hợp đồng & ngôn ngữ",
        desc: 'Ở mục "Loại hợp đồng", chọn loại bạn cần soạn trong 17 loại (hỗ trợ tiếng Việt hoặc song ngữ Việt–Anh / Việt–Nhật kèm lưu ý pháp luật Nhật Bản).',
      },
      {
        title: "Điền thông tin hai bên và các điều khoản",
        desc: "Form sẽ tự hiển thị đúng các trường cần thiết cho loại hợp đồng đã chọn (thông tin Bên A/Bên B, giá trị, thời hạn, các điều khoản riêng...).",
      },
      {
        title: 'Nhấn "Tạo hợp đồng"',
        desc: "AI sẽ ghép thông tin bạn nhập vào đúng thứ tự Điều khoản chuẩn của thư viện, tạo thành văn bản hợp đồng hoàn chỉnh.",
      },
      {
        title: "Tải về hoặc xem lại",
        desc: 'Tải file DOCX/PDF ngay sau khi tạo, hoặc xem lại bất kỳ lúc nào trong mục "Hợp đồng của tôi" bên dưới form.',
      },
    ],
    reviewSectionTitle: "Review hợp đồng",
    reviewSectionDesc:
      "Tải lên hợp đồng có sẵn để AI rà soát rủi ro pháp lý và đề xuất bản chỉnh sửa. Gói FREE được review miễn phí trong bản demo (số lượt có giới hạn theo tháng — xem ở thanh bên).",
    reviewSteps: [
      {
        title: "Tải lên hợp đồng",
        desc: "Chọn file hợp đồng cần rà soát, định dạng PDF hoặc DOCX.",
      },
      {
        title: 'Nhấn "Phân tích hợp đồng"',
        desc: "AI đọc toàn bộ nội dung, đối chiếu với quy định pháp luật và các rủi ro thường gặp trong loại hợp đồng đó.",
      },
      {
        title: 'Xem "Đánh giá rủi ro"',
        desc: "Các điều khoản có vấn đề (thiếu chặt chẽ, bất lợi, trái quy định...) được liệt kê kèm giải thích cụ thể.",
      },
      {
        title: 'Xem và tải "Bản đã chỉnh sửa"',
        desc: "AI đề xuất phiên bản đã sửa lại các điều khoản rủi ro; tải về DOCX hoặc PDF để sử dụng ngay.",
      },
    ],
    pricingTitle: "Bảng giá",
    pricingDesc: "Phí đăng ký gói PRO và ENTERPRISE, kèm ưu đãi khi đăng ký theo năm.",
    planPrefix: "Gói",
    perMonth: "/tháng",
    yearlySubscribe: "Đăng ký theo năm",
    perYear: "/năm",
    proSavings: "Tiết kiệm 1.000.000đ/năm — tương đương 2 tháng miễn phí",
    entSavings: "Tiết kiệm 2.000.000đ/năm — tương đương 2 tháng miễn phí",

    assistantHeaderTitle: "Trợ lý Legal AI",
    closeAria: "Đóng",
    assistantGreeting:
      "Xin chào! Mình có thể giúp bạn về cách tạo hợp đồng, review hợp đồng, hoặc bảng giá các gói. Bạn cần hỏi gì?",
    inputPlaceholder: "Nhập câu hỏi...",
    sendAria: "Gửi",
    floatingLabel: "Trợ lý AI",
    floatingAria: "Trợ lý AI",
    assistantErrorFallback:
      "Xin lỗi, trợ lý đang gặp sự cố. Bạn thử lại sau ít phút nhé.",

    errLoadFields: "Không thể tải danh sách trường thông tin",
    errGenerate: "Không thể tạo hợp đồng",
    errReview: "Không thể review hợp đồng",
    errCheckoutInvalid:
      "Liên kết thanh toán không hợp lệ. Vui lòng thử lại hoặc liên hệ hỗ trợ.",
    errCheckoutStart: "Không thể khởi tạo thanh toán, thử lại sau.",
  },
  en: {
    navIntro: "About Legal AI",
    navGenerate: "Generate Contract",
    navReview: "Review Contract",
    scalesAlt: "Scales of justice",
    lawBookAlt: "Law book",
    planLabel: "Plan",
    contractsUsed: (used, limit) => `${used}/${limit} contracts generated this month`,
    reviewUnavailableFree: "Review: unavailable (FREE plan)",
    reviewUsed: (used, limit) => `${used}/${limit} reviews this month`,
    redirecting: "Redirecting...",
    upgradePro: "Upgrade to PRO",
    upgradeEnterprise: "Upgrade to ENTERPRISE",
    billingMonthly: "Monthly",
    billingYearly: "Yearly",
    upgradeProMonthly: "Upgrade to PRO — 500,000đ/month",
    upgradeProYearly: "Upgrade to PRO — 5,000,000đ/year",
    upgradeEnterpriseMonthly: "Upgrade to ENTERPRISE — 1,000,000đ/month",
    upgradeEnterpriseYearly: "Upgrade to ENTERPRISE — 10,000,000đ/year",
    logout: "Log out",

    generateTitleDefault: "Generate Contract",
    generateTitlePrefix: "Generate",
    generateSubtitle: "Fill in the details for AI to generate a contract from the clause library.",
    contractTypeLabel: "Contract type",
    loadingFieldsText: "Loading required fields...",
    signingInfoHeader: "Signing details",
    partyAHeader: "Party A details",
    partyBHeader: "Party B details",
    savePartyACheckbox: "Save this Party A information for future contracts",
    savePartyBCheckbox: "Save this Party B information for future contracts",
    generatingBtn: "Generating...",
    createBtn: "Generate contract",
    justGeneratedTitle: (fileName) => `Contract just generated: ${fileName}`,
    downloadDocx: "Download DOCX",
    downloadPdf: "Download PDF",
    myContractsTitle: "My Contracts",
    loadingText: "Loading...",
    noContracts: "No contracts yet.",
    docxBtn: "DOCX",
    pdfBtn: "PDF",

    reviewTitle: "Review Contract",
    reviewSubtitle:
      "Upload a contract (PDF or DOCX) for Legal AI to assess legal risks and draft a proposed version.",
    reviewBlockedFree:
      "The contract review feature is available on the PRO plan and above. Upgrade to use it.",
    reviewLimitReached:
      "You've used all your contract reviews for this month. Please try again next month.",
    chooseFileLabel: "Choose a contract file (PDF or DOCX, max 10MB)",
    reviewRequestLabel: "Review request",
    savedAsDefault: "Saved as default",
    reviewRequestDesc:
      "Select review goals and/or specify the legal basis or particular requirements for the AI to use when assessing the contract. You can save this as the default for future reviews.",
    instructionsPlaceholder:
      "E.g.: Based on the 2019 Labor Code, Decree 145/2020; prioritize flagging clauses unfavorable to Party A regarding compensation obligations...",
    savingBtn: "Saving...",
    saveDefaultBtn: "Save as account default",
    analyzingBtn: "Analyzing...",
    analyzeBtn: "Analyze contract",
    analyzingHint:
      "This may take about 1-2 minutes as the AI reads the document, assesses risks, and drafts the full revised text.",
    resultTitle: (fileName) => `Result: ${fileName}`,
    riskTabBtn: "Risk assessment",
    revisedTabBtn: "Revised version",
    diffTabBtn: "Compare changes",
    historyTitle: "Review history",
    noReviews: "No reviews yet.",
    viewBtn: "View",

    heroTag: "AI Legal Platform",
    heroTitle: "Legal Research, Contract Drafting & Review, and Dossier Analysis under Vietnamese Law",
    heroSubtitle:
      "Legal research; contract drafting (with bilingual VN–EN & VN–JP support); risk review, multi-document dossier analysis, and legal workflow automation.",
    featuresTitle: "Legal AI's standout features",
    featuresList: [
      "Legal Research: Legal AI researches legal questions and scenarios from in-force statutes combined with IRAC analysis — synthesizing detailed results on the legal issue you need to look up — supports 5 languages.",
      "Draft 17 standard contract types (Service, Labor, Sale, NDA, Probation, Lease, Deposit, Capital Contribution, DPA, Share Transfer, IP...) with VN–EN and VN–JP bilingual editions.",
      "Contract risk review by Party A/B goals, automated Diff/Track Changes revisions, and direct Q&A chat on the reviewed contract.",
      "Multi-document Dossier Analysis (PDF, DOCX, OCR scans): chronological timeline, cross-document contradiction detection, and overall risk scoring.",
      "Legal Workflow Automation: standardized multi-step playbooks for Due Diligence, labor audits, debt recovery, and breach handling.",
      "Contract deadline reminders & early law-change alerts when upcoming legislation repeals or amends relevant rules.",
      "Standard Clause Library, reusable Party A/B profiles, and 24/7 AI platform assistant.",
      "Enterprise Workspace to invite team members, assign roles, and share contracts and review reports.",
    ],
    generateSectionTitle: "Generate contract",
    generateSectionDesc:
      "Quickly draft 17 contract types (Service, Labor, Sale, NDA, Probation, Lease, Deposit, Capital contribution, DPA, IP...) with optional VN–EN / VN–JP bilingual output.",
    generateSteps: [
      {
        title: "Choose a contract type & language",
        desc: 'In "Contract type", choose from 17 types and optionally select Vietnamese–English or Vietnamese–Japanese bilingual output (with Japanese law notes).',
      },
      {
        title: "Fill in both parties' details and the clauses",
        desc: "The form automatically shows the exact fields required for the selected contract type (Party A/Party B details, value, term, specific clauses...).",
      },
      {
        title: 'Click "Generate contract"',
        desc: "The AI assembles the information you entered into the correct order of standard clauses from the library, producing a complete contract document.",
      },
      {
        title: "Download or review later",
        desc: 'Download the DOCX/PDF right away, or come back any time under "My Contracts" below the form.',
      },
    ],
    reviewSectionTitle: "Review contract",
    reviewSectionDesc:
      "Upload an existing contract for the AI to review legal risks and propose a revised version. The FREE plan includes free reviews during the demo (monthly limit applies — see the sidebar for your usage).",
    reviewSteps: [
      {
        title: "Upload the contract",
        desc: "Choose the contract file to review, in PDF or DOCX format.",
      },
      {
        title: 'Click "Analyze contract"',
        desc: "The AI reads the full content and checks it against legal regulations and risks commonly found in that contract type.",
      },
      {
        title: 'View "Risk assessment"',
        desc: "Problematic clauses (loosely worded, unfavorable, non-compliant...) are listed with a specific explanation.",
      },
      {
        title: 'View and download the "Revised version"',
        desc: "The AI proposes a version with the risky clauses rewritten; download it as DOCX or PDF to use right away.",
      },
    ],
    pricingTitle: "Pricing",
    pricingDesc: "PRO and ENTERPRISE subscription fees, with a discount for annual billing.",
    planPrefix: "Plan",
    perMonth: "/month",
    yearlySubscribe: "Annual billing",
    perYear: "/year",
    proSavings: "Save 1,000,000đ/year — equivalent to 2 free months",
    entSavings: "Save 2,000,000đ/year — equivalent to 2 free months",

    assistantHeaderTitle: "Legal AI Assistant",
    closeAria: "Close",
    assistantGreeting:
      "Hi! I can help you with generating contracts, reviewing contracts, or plan pricing. What would you like to ask?",
    inputPlaceholder: "Type your question...",
    sendAria: "Send",
    floatingLabel: "AI Assistant",
    floatingAria: "AI Assistant",
    assistantErrorFallback:
      "Sorry, the assistant is having trouble right now. Please try again in a few minutes.",

    errLoadFields: "Couldn't load the list of required fields",
    errGenerate: "Couldn't generate the contract",
    errReview: "Couldn't review the contract",
    errCheckoutInvalid:
      "Invalid checkout link. Please try again or contact support.",
    errCheckoutStart: "Couldn't start checkout, please try again later.",
  },
  zh: {
    navIntro: "关于 Legal AI",
    navGenerate: "生成合同",
    navReview: "审查合同",
    scalesAlt: "正义天平",
    lawBookAlt: "法律书籍",
    planLabel: "套餐",
    contractsUsed: (used, limit) => `本月已生成 ${used}/${limit} 份合同`,
    reviewUnavailableFree: "审查功能：不可用（FREE 套餐）",
    reviewUsed: (used, limit) => `本月已使用 ${used}/${limit} 次审查`,
    redirecting: "正在跳转...",
    upgradePro: "升级至 PRO",
    upgradeEnterprise: "升级至 ENTERPRISE",
    billingMonthly: "月付",
    billingYearly: "年付",
    upgradeProMonthly: "升级至 PRO — 500,000越南盾/月",
    upgradeProYearly: "升级至 PRO — 5,000,000越南盾/年",
    upgradeEnterpriseMonthly: "升级至 ENTERPRISE — 1,000,000越南盾/月",
    upgradeEnterpriseYearly: "升级至 ENTERPRISE — 10,000,000越南盾/年",
    logout: "退出登录",

    generateTitleDefault: "生成合同",
    generateTitlePrefix: "生成",
    generateSubtitle: "填写信息，AI 将根据条款库为您生成合同。",
    contractTypeLabel: "合同类型",
    loadingFieldsText: "正在加载所需字段...",
    signingInfoHeader: "签署信息",
    partyAHeader: "甲方信息",
    partyBHeader: "乙方信息",
    savePartyACheckbox: "保存此甲方信息，供以后生成合同时自动填写",
    savePartyBCheckbox: "保存此乙方信息，供以后生成合同时自动填写",
    generatingBtn: "正在生成...",
    createBtn: "生成合同",
    justGeneratedTitle: (fileName) => `刚生成的合同：${fileName}`,
    downloadDocx: "下载 DOCX",
    downloadPdf: "下载 PDF",
    myContractsTitle: "我的合同",
    loadingText: "正在加载...",
    noContracts: "暂无合同。",
    docxBtn: "DOCX",
    pdfBtn: "PDF",

    reviewTitle: "审查合同",
    reviewSubtitle: "上传合同（PDF 或 DOCX），Legal AI 将评估法律风险并拟定建议版本。",
    reviewBlockedFree: "合同审查功能仅限 PRO 及以上套餐使用，请升级后使用。",
    reviewLimitReached: "您本月的合同审查次数已用完，请下月再试。",
    chooseFileLabel: "选择合同文件（PDF 或 DOCX，最大 10MB）",
    reviewRequestLabel: "审查要求",
    savedAsDefault: "已保存为默认设置",
    reviewRequestDesc:
      "选择审查目标和/或注明具体法律依据、特殊要求，供 AI 在评估合同时参考。可保存为默认设置，供以后审查使用。",
    instructionsPlaceholder:
      "例如：依据 2019 年劳动法典、第 145/2020 号议定；优先指出对甲方不利的赔偿义务条款……",
    savingBtn: "正在保存...",
    saveDefaultBtn: "保存为账户默认设置",
    analyzingBtn: "正在分析...",
    analyzeBtn: "分析合同",
    analyzingHint: "此过程可能需要 1-2 分钟，因为 AI 需要阅读、评估风险并重新撰写整份合同。",
    resultTitle: (fileName) => `结果：${fileName}`,
    riskTabBtn: "风险评估",
    revisedTabBtn: "修订版本",
    diffTabBtn: "对比修改",
    historyTitle: "审查历史",
    noReviews: "暂无审查记录。",
    viewBtn: "查看",

    heroTag: "AI 法律平台",
    heroTitle: "依据越南法律进行法律检索、合同起草审查与案卷分析",
    heroSubtitle:
      "法律检索；合同起草（支持越英/越日双语）；风险审查、多文件案卷分析与法务流程自动化。",
    featuresTitle: "Legal AI 主要功能",
    featuresList: [
      "法律检索：Legal AI 基于现行有效法律法规检索法律问题与实务情形，结合 IRAC 分析——为您所需的法律问题汇总详尽结果 — 支持 5 种语言。",
      "快速起草 17 种标准合同（服务、劳动、买卖、保密协议、试用、租赁、定金、出资、DPA、股权转让、知识产权等），支持越英/越日双语版。",
      "按甲方/乙方目标审查合同风险，自动生成 Diff 修订痕迹版并支持针对合同直接问答。",
      "多文件案卷综合分析（PDF、DOCX、扫描件 OCR）：梳理时间线、交叉排查矛盾并评估全案风险。",
      "法务流程自动化：按标准模板运行尽职调查、劳动合规、催收及违约处理等多步骤流程。",
      "合同到期提醒与新法变更预警，及时提示即将生效或废止的法规影响。",
      "标准条款库、甲方/乙方档案自动填充及 24 小时 AI 助手。",
      "企业工作区支持邀请成员、权限管理及共享合同与审查报告。",
    ],
    generateSectionTitle: "生成合同",
    generateSectionDesc: "通过标准条款库快速起草 17 种合同，支持越英 / 越日双语输出。",
    generateSteps: [
      {
        title: "选择合同类型与语言",
        desc: "在“合同类型”中选择 17 种常见类型之一，并可选越英或越日双语输出（附日本法差异提示）。",
      },
      {
        title: "填写双方信息及各项条款",
        desc: "表单会自动显示所选合同类型所需的字段（甲方/乙方信息、金额、期限、具体条款等）。",
      },
      {
        title: "点击“生成合同”",
        desc: "AI 会将您输入的信息按条款库的标准顺序组合，生成完整的合同文本。",
      },
      {
        title: "下载或查看",
        desc: "生成后立即下载 DOCX/PDF 文件，或随时在表单下方的“我的合同”中查看。",
      },
    ],
    reviewSectionTitle: "审查合同",
    reviewSectionDesc: "上传现有合同，由 AI 审查法律风险并提出修订建议。演示版中 FREE 套餐可免费审查（每月次数有限，用量见侧边栏）。",
    reviewSteps: [
      {
        title: "上传合同",
        desc: "选择需要审查的合同文件，格式为 PDF 或 DOCX。",
      },
      {
        title: "点击“分析合同”",
        desc: "AI 将阅读全部内容，并对照法律法规及该类合同常见的风险进行核对。",
      },
      {
        title: "查看“风险评估”",
        desc: "存在问题的条款（表述不严谨、不利、违反规定等）将逐条列出并附具体说明。",
      },
      {
        title: "查看并下载“修订版本”",
        desc: "AI 提出已修改风险条款的版本；下载 DOCX 或 PDF 即可立即使用。",
      },
    ],
    pricingTitle: "价格",
    pricingDesc: "PRO 与 ENTERPRISE 套餐订阅费用，按年订阅可享优惠。",
    planPrefix: "套餐",
    perMonth: "/月",
    yearlySubscribe: "按年订阅",
    perYear: "/年",
    proSavings: "每年节省 1,000,000 越南盾——相当于 2 个月免费",
    entSavings: "每年节省 2,000,000 越南盾——相当于 2 个月免费",

    assistantHeaderTitle: "Legal AI 助手",
    closeAria: "关闭",
    assistantGreeting: "您好！我可以帮您了解如何生成合同、审查合同或套餐价格。请问需要咨询什么？",
    inputPlaceholder: "请输入您的问题...",
    sendAria: "发送",
    floatingLabel: "AI 助手",
    floatingAria: "AI 助手",
    assistantErrorFallback: "抱歉，助手暂时出现问题，请稍后再试。",

    errLoadFields: "无法加载字段列表",
    errGenerate: "无法生成合同",
    errReview: "无法审查合同",
    errCheckoutInvalid: "支付链接无效，请重试或联系客服。",
    errCheckoutStart: "无法发起支付，请稍后再试。",
  },
  ko: {
    navIntro: "Legal AI 소개",
    navGenerate: "계약서 생성",
    navReview: "계약서 검토",
    scalesAlt: "정의의 저울",
    lawBookAlt: "법률 서적",
    planLabel: "요금제",
    contractsUsed: (used, limit) => `이번 달 계약서 생성 ${used}/${limit}회`,
    reviewUnavailableFree: "검토: 이용 불가 (FREE 요금제)",
    reviewUsed: (used, limit) => `이번 달 검토 ${used}/${limit}회`,
    redirecting: "이동 중...",
    upgradePro: "PRO로 업그레이드",
    upgradeEnterprise: "ENTERPRISE로 업그레이드",
    billingMonthly: "월간",
    billingYearly: "연간",
    upgradeProMonthly: "PRO로 업그레이드 — 500,000동/월",
    upgradeProYearly: "PRO로 업그레이드 — 5,000,000동/년",
    upgradeEnterpriseMonthly: "ENTERPRISE로 업그레이드 — 1,000,000동/월",
    upgradeEnterpriseYearly: "ENTERPRISE로 업그레이드 — 10,000,000동/년",
    logout: "로그아웃",

    generateTitleDefault: "계약서 생성",
    generateTitlePrefix: "생성:",
    generateSubtitle: "정보를 입력하면 AI가 조항 라이브러리를 기반으로 계약서를 생성합니다.",
    contractTypeLabel: "계약서 유형",
    loadingFieldsText: "필요한 항목을 불러오는 중...",
    signingInfoHeader: "서명 정보",
    partyAHeader: "갑(A) 당사자 정보",
    partyBHeader: "을(B) 당사자 정보",
    savePartyACheckbox: "이 갑(A) 당사자 정보를 다음 계약서 생성 시에도 저장",
    savePartyBCheckbox: "이 을(B) 당사자 정보를 다음 계약서 생성 시에도 저장",
    generatingBtn: "생성 중...",
    createBtn: "계약서 생성",
    justGeneratedTitle: (fileName) => `방금 생성된 계약서: ${fileName}`,
    downloadDocx: "DOCX 다운로드",
    downloadPdf: "PDF 다운로드",
    myContractsTitle: "내 계약서",
    loadingText: "불러오는 중...",
    noContracts: "아직 생성된 계약서가 없습니다.",
    docxBtn: "DOCX",
    pdfBtn: "PDF",

    reviewTitle: "계약서 검토",
    reviewSubtitle:
      "계약서(PDF 또는 DOCX)를 업로드하면 Legal AI가 법적 리스크를 평가하고 제안본을 작성합니다.",
    reviewBlockedFree:
      "계약서 검토 기능은 PRO 요금제 이상에서만 이용할 수 있습니다. 업그레이드 후 이용해 주세요.",
    reviewLimitReached:
      "이번 달 계약서 검토 횟수를 모두 사용하셨습니다. 다음 달에 다시 시도해 주세요.",
    chooseFileLabel: "계약서 파일 선택 (PDF 또는 DOCX, 최대 10MB)",
    reviewRequestLabel: "검토 요청",
    savedAsDefault: "기본값으로 저장됨",
    reviewRequestDesc:
      "검토 목표를 선택하거나 참고할 법적 근거·요청 사항을 직접 작성하면 AI가 계약서를 평가할 때 반영합니다. 이후 검토에도 적용되도록 기본값으로 저장할 수 있습니다.",
    instructionsPlaceholder:
      "예: 2019년 노동법, 시행령 145/2020호에 근거하여, 갑(A)에게 불리한 배상 의무 조항을 우선적으로 지적해 주세요...",
    savingBtn: "저장 중...",
    saveDefaultBtn: "계정 기본값으로 저장",
    analyzingBtn: "분석 중...",
    analyzeBtn: "계약서 분석",
    analyzingHint:
      "AI가 문서를 읽고 리스크를 평가한 뒤 전체 계약서를 다시 작성하므로 약 1~2분이 소요될 수 있습니다.",
    resultTitle: (fileName) => `결과: ${fileName}`,
    riskTabBtn: "리스크 평가",
    revisedTabBtn: "수정본",
    diffTabBtn: "변경 비교",
    historyTitle: "검토 기록",
    noReviews: "아직 검토 기록이 없습니다.",
    viewBtn: "보기",

    heroTag: "AI 법률 플랫폼",
    heroTitle: "베트남 법률에 따른 법률 검색, 계약서 작성·검토 및 서류 분석",
    heroSubtitle:
      "법률 검색, 계약서 작성(베트남어-영어/일본어 병기 지원), 리스크 검토, 다중 서류 분석 및 법무 워크플로우 자동화를 제공합니다.",
    featuresTitle: "Legal AI의 주요 기능",
    featuresList: [
      "법률 검색: Legal AI가 현행 유효 법령을 바탕으로 법률 질문·사례를 검색하고 IRAC 분석을 결합해 사용자가 찾는 법적 쟁점에 대한 상세 결과를 종합 제공합니다 — 5개 언어 지원.",
      "17종 표준 계약서(용역, 근로, 매매, NDA, 수습, 임대차, 계약금, 출자, DPA, 지분양도, 지식재산권 등) 작성 및 영문/일문 이중언어 출력.",
      "갑/을 보호 목표별 리스크 검토, Diff 수정본 자동 생성 및 계약서 기반 직접 Q&A 채팅 지원.",
      "다중 서류 일괄 분석(PDF, DOCX, 스캔 OCR): 타임라인 정리, 문서 간 모순 탐지 및 종합 리스크 평가.",
      "법무 워크플로우 자동화: 실사(Due Diligence), 근로계약 점검, 채권 추심, 계약 위반 대응 등 다단계 프로세스 실행.",
      "계약 기한 알림 및 신법 시행·개정 조기 경보 제공.",
      "표준 조항 라이브러리, 갑/을 프로필 자동 입력 및 24시간 AI 어시스턴트 지원.",
      "Enterprise 워크스페이스로 팀원 초대 및 계약서·검토 보고서 공동 관리.",
    ],
    generateSectionTitle: "계약서 생성",
    generateSectionDesc:
      "표준 조항 라이브러리로 17종 계약서를 빠르게 작성하며 베트남어-영어/일본어 병기를 지원합니다.",
    generateSteps: [
      {
        title: "계약서 유형 및 언어 선택",
        desc: "'계약서 유형'에서 17종 중 선택하고 필요 시 영문/일문 이중언어(일본법 차이점 안내 포함)를 지정하세요.",
      },
      {
        title: "양 당사자 정보 및 조항 입력",
        desc: "선택한 계약서 유형에 필요한 항목(갑/을 정보, 금액, 기간, 세부 조항 등)이 폼에 자동으로 표시됩니다.",
      },
      {
        title: "'계약서 생성' 클릭",
        desc: "AI가 입력한 정보를 라이브러리의 표준 조항 순서대로 조합하여 완성된 계약서 문서를 만듭니다.",
      },
      {
        title: "다운로드 또는 나중에 확인",
        desc: "생성 즉시 DOCX/PDF를 다운로드하거나, 폼 아래 '내 계약서'에서 언제든지 다시 확인할 수 있습니다.",
      },
    ],
    reviewSectionTitle: "계약서 검토",
    reviewSectionDesc:
      "기존 계약서를 업로드하면 AI가 법적 리스크를 검토하고 수정안을 제안합니다. 데모 버전에서 FREE 요금제는 무료로 검토할 수 있습니다(월별 횟수 제한, 사용량은 사이드바에서 확인).",
    reviewSteps: [
      {
        title: "계약서 업로드",
        desc: "검토할 계약서 파일을 PDF 또는 DOCX 형식으로 선택하세요.",
      },
      {
        title: "'계약서 분석' 클릭",
        desc: "AI가 전체 내용을 읽고 법률 규정 및 해당 계약서 유형에서 흔히 발생하는 리스크와 대조합니다.",
      },
      {
        title: "'리스크 평가' 확인",
        desc: "문제가 있는 조항(표현이 느슨하거나, 불리하거나, 규정에 위배되는 등)을 구체적인 설명과 함께 나열합니다.",
      },
      {
        title: "'수정본' 확인 및 다운로드",
        desc: "AI가 리스크 조항을 수정한 버전을 제안합니다. DOCX 또는 PDF로 다운로드해 바로 사용하세요.",
      },
    ],
    pricingTitle: "요금제",
    pricingDesc: "PRO 및 ENTERPRISE 구독료이며, 연간 결제 시 할인이 적용됩니다.",
    planPrefix: "요금제",
    perMonth: "/월",
    yearlySubscribe: "연간 결제",
    perYear: "/년",
    proSavings: "연 1,000,000동 절약 — 2개월 무료 혜택과 동일",
    entSavings: "연 2,000,000동 절약 — 2개월 무료 혜택과 동일",

    assistantHeaderTitle: "Legal AI 어시스턴트",
    closeAria: "닫기",
    assistantGreeting:
      "안녕하세요! 계약서 생성, 검토 방법이나 요금제에 대해 도와드릴 수 있습니다. 무엇을 도와드릴까요?",
    inputPlaceholder: "질문을 입력하세요...",
    sendAria: "전송",
    floatingLabel: "AI 어시스턴트",
    floatingAria: "AI 어시스턴트",
    assistantErrorFallback:
      "죄송합니다. 어시스턴트에 일시적인 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.",

    errLoadFields: "필요한 항목 목록을 불러올 수 없습니다",
    errGenerate: "계약서를 생성할 수 없습니다",
    errReview: "계약서를 검토할 수 없습니다",
    errCheckoutInvalid: "결제 링크가 유효하지 않습니다. 다시 시도하거나 고객센터에 문의해 주세요.",
    errCheckoutStart: "결제를 시작할 수 없습니다. 잠시 후 다시 시도해 주세요.",
  },
  ja: {
    navIntro: "Legal AIについて",
    navGenerate: "契約書を作成",
    navReview: "契約書をレビュー",
    scalesAlt: "正義の天秤",
    lawBookAlt: "法律書",
    planLabel: "プラン",
    contractsUsed: (used, limit) => `今月の契約書作成 ${used}/${limit}回`,
    reviewUnavailableFree: "レビュー：利用不可（FREEプラン）",
    reviewUsed: (used, limit) => `今月のレビュー ${used}/${limit}回`,
    redirecting: "移動中...",
    upgradePro: "PROにアップグレード",
    upgradeEnterprise: "ENTERPRISEにアップグレード",
    billingMonthly: "月払い",
    billingYearly: "年払い",
    upgradeProMonthly: "PROにアップグレード — 500,000ドン/月",
    upgradeProYearly: "PROにアップグレード — 5,000,000ドン/年",
    upgradeEnterpriseMonthly: "ENTERPRISEにアップグレード — 1,000,000ドン/月",
    upgradeEnterpriseYearly: "ENTERPRISEにアップグレード — 10,000,000ドン/年",
    logout: "ログアウト",

    generateTitleDefault: "契約書を作成",
    generateTitlePrefix: "作成：",
    generateSubtitle: "情報を入力すると、AIが条項ライブラリから契約書を作成します。",
    contractTypeLabel: "契約書の種類",
    loadingFieldsText: "必要な項目を読み込み中...",
    signingInfoHeader: "署名情報",
    partyAHeader: "甲（当事者A）情報",
    partyBHeader: "乙（当事者B）情報",
    savePartyACheckbox: "この甲（当事者A）情報を次回の契約書作成にも保存する",
    savePartyBCheckbox: "この乙（当事者B）情報を次回の契約書作成にも保存する",
    generatingBtn: "作成中...",
    createBtn: "契約書を作成",
    justGeneratedTitle: (fileName) => `作成された契約書：${fileName}`,
    downloadDocx: "DOCXをダウンロード",
    downloadPdf: "PDFをダウンロード",
    myContractsTitle: "マイ契約書",
    loadingText: "読み込み中...",
    noContracts: "まだ契約書がありません。",
    docxBtn: "DOCX",
    pdfBtn: "PDF",

    reviewTitle: "契約書をレビュー",
    reviewSubtitle:
      "契約書（PDFまたはDOCX）をアップロードすると、Legal AIが法的リスクを評価し、提案版を作成します。",
    reviewBlockedFree:
      "契約書レビュー機能はPROプラン以上でご利用いただけます。アップグレードしてご利用ください。",
    reviewLimitReached:
      "今月のレビュー利用回数の上限に達しました。来月あらためてお試しください。",
    chooseFileLabel: "契約書ファイルを選択（PDFまたはDOCX、最大10MB）",
    reviewRequestLabel: "レビュー要件",
    savedAsDefault: "デフォルトとして保存済み",
    reviewRequestDesc:
      "レビューの目的を選択するか、AIが契約書を評価する際に参照する法的根拠・独自の要件を記載してください。今後のレビューにも適用されるようデフォルトとして保存できます。",
    instructionsPlaceholder:
      "例：2019年労働法、政令145/2020号に基づき、甲に不利な賠償義務条項を優先的に指摘してください...",
    savingBtn: "保存中...",
    saveDefaultBtn: "アカウントのデフォルトとして保存",
    analyzingBtn: "分析中...",
    analyzeBtn: "契約書を分析",
    analyzingHint:
      "AIが文書を読み込み、リスクを評価し、契約書全文を書き直すため、1〜2分ほどかかる場合があります。",
    resultTitle: (fileName) => `結果：${fileName}`,
    riskTabBtn: "リスク評価",
    revisedTabBtn: "修正版",
    diffTabBtn: "変更点を比較",
    historyTitle: "レビュー履歴",
    noReviews: "まだレビュー履歴がありません。",
    viewBtn: "表示",

    heroTag: "AI法務プラットフォーム",
    heroTitle: "ベトナム法に基づく法令検索、契約書作成・レビュー、法務資料分析",
    heroSubtitle:
      "法令検索、契約書作成（越英・越日バイリンガル対応）、リスクレビュー、複数資料分析、法務ワークフロー自動化を実現します。",
    featuresTitle: "Legal AIの主な機能",
    featuresList: [
      "法令検索：Legal AIが現行有効法令に基づき法的質問・事例を検索し、IRAC分析を組み合わせてお客様が必要とする法的論点の詳細な結果をまとめて提供します — 5言語対応。",
      "17種類の標準契約書（業務委託、雇用、売買、NDA、試用、賃貸、手付金、出資、DPA、持分譲渡、知財など）の作成＆越英・越日バイリンガル出力。",
      "甲・乙の保護目的に応じたリスクレビュー、差分(Diff)付き修正案の自動生成、契約書に関する直接Q&Aチャットに対応。",
      "複数資料の一括分析（PDF・DOCX・スキャン画像OCR）：時系列整理、書類間の矛盾検出、全体リスク評価を実行。",
      "法務ワークフロー自動化：デューデリジェンス、雇用契約監査、債権回収、契約違反対応などの多段階プロセスを標準テンプレートで実行。",
      "契約期限リマインダー＆新法施行・規定廃止の事前アラート通知。",
      "標準条項ライブラリ、甲・乙プロフィールの自動入力、24時間AIアシスタントを搭載。",
      "Enterpriseワークスペースでメンバー招待・契約書・レビュー結果の共有が可能。",
    ],
    generateSectionTitle: "契約書を作成",
    generateSectionDesc:
      "標準条項ライブラリから17種類の契約書を素早く作成でき、越英・越日バイリンガル出力にも対応しています。",
    generateSteps: [
      {
        title: "契約書の種類と言語を選択",
        desc: "「契約書の種類」から17種類を選択し、必要に応じて越英または越日バイリンガル（日本法との相違点メモ付き）を指定します。",
      },
      {
        title: "双方の情報と条項を入力",
        desc: "選択した契約書の種類に必要な項目（甲・乙の情報、金額、期間、個別条項など）がフォームに自動表示されます。",
      },
      {
        title: "「契約書を作成」をクリック",
        desc: "AIが入力内容をライブラリの標準条項の正しい順序で組み合わせ、完全な契約書を作成します。",
      },
      {
        title: "ダウンロードまたは後で確認",
        desc: "作成後すぐにDOCX/PDFをダウンロードするか、フォーム下の「マイ契約書」からいつでも確認できます。",
      },
    ],
    reviewSectionTitle: "契約書をレビュー",
    reviewSectionDesc:
      "既存の契約書をアップロードすると、AIが法的リスクをレビューし修正案を提案します。デモ版ではFREEプランで無料レビューできます（月ごとに回数制限あり。使用状況はサイドバーで確認）。",
    reviewSteps: [
      {
        title: "契約書をアップロード",
        desc: "レビューしたい契約書ファイルをPDFまたはDOCX形式で選択します。",
      },
      {
        title: "「契約書を分析」をクリック",
        desc: "AIが全文を読み込み、法令やその契約書の種類でよくあるリスクと照合します。",
      },
      {
        title: "「リスク評価」を確認",
        desc: "問題のある条項（表現が曖昧、不利、規定違反など）を具体的な説明とともに一覧表示します。",
      },
      {
        title: "「修正版」を確認・ダウンロード",
        desc: "AIがリスク条項を修正した版を提案します。DOCXまたはPDFでダウンロードしてすぐに使用できます。",
      },
    ],
    pricingTitle: "料金",
    pricingDesc: "PROおよびENTERPRISEプランの購読料。年払いには割引が適用されます。",
    planPrefix: "プラン",
    perMonth: "/月",
    yearlySubscribe: "年払い",
    perYear: "/年",
    proSavings: "年額1,000,000ドンお得 — 2ヶ月分無料に相当",
    entSavings: "年額2,000,000ドンお得 — 2ヶ月分無料に相当",

    assistantHeaderTitle: "Legal AIアシスタント",
    closeAria: "閉じる",
    assistantGreeting:
      "こんにちは！契約書の作成方法やレビュー方法、プランの料金についてお手伝いできます。何かご質問はありますか？",
    inputPlaceholder: "質問を入力してください...",
    sendAria: "送信",
    floatingLabel: "AIアシスタント",
    floatingAria: "AIアシスタント",
    assistantErrorFallback:
      "申し訳ございません。アシスタントに一時的な問題が発生しています。しばらくしてから再度お試しください。",

    errLoadFields: "必要な項目の一覧を読み込めませんでした",
    errGenerate: "契約書を作成できませんでした",
    errReview: "契約書をレビューできませんでした",
    errCheckoutInvalid: "決済リンクが無効です。もう一度お試しいただくか、サポートまでお問い合わせください。",
    errCheckoutStart: "決済を開始できませんでした。しばらくしてから再度お試しください。",
  },
};

// ---- văn bản của khối "Mẫu hợp đồng đã lưu" (tách riêng khỏi UI_TEXT
// để không phải sửa 5 khối ngôn ngữ dài; văn bản hợp đồng vẫn tiếng Việt).
const TEMPLATE_TEXT: Record<Lang, {
  title: string; none: string; use: string; namePlaceholder: string;
  saveNew: string; update: string; rename: string; del: string;
  confirmDel: string; needName: string; savedOk: string; updatedOk: string;
  renamedOk: string; deletedOk: string; loadedOk: string; err: string;
  hint: string;
}> = {
  vi: {
    title: "Mẫu hợp đồng đã lưu", none: "— Chọn mẫu đã lưu —", use: "Dùng mẫu",
    namePlaceholder: "Tên mẫu, vd: Thuê nhà quận 1", saveNew: "Lưu thành mẫu mới",
    update: "Cập nhật mẫu này", rename: "Đổi tên", del: "Xóa mẫu",
    confirmDel: "Xóa mẫu này? Thao tác không thể hoàn tác.",
    needName: "Vui lòng nhập tên mẫu", savedOk: "Đã lưu mẫu", updatedOk: "Đã cập nhật mẫu",
    renamedOk: "Đã đổi tên mẫu", deletedOk: "Đã xóa mẫu", loadedOk: "Đã điền sẵn từ mẫu",
    err: "Có lỗi xảy ra với mẫu hợp đồng",
    hint: "Lưu toàn bộ nội dung đang điền để dùng lại cho các hợp đồng sau.",
  },
  en: {
    title: "Saved contract templates", none: "— Select a saved template —", use: "Use template",
    namePlaceholder: "Template name, e.g. Downtown lease", saveNew: "Save as new template",
    update: "Update this template", rename: "Rename", del: "Delete",
    confirmDel: "Delete this template? This cannot be undone.",
    needName: "Please enter a template name", savedOk: "Template saved", updatedOk: "Template updated",
    renamedOk: "Template renamed", deletedOk: "Template deleted", loadedOk: "Form filled from template",
    err: "Something went wrong with the template",
    hint: "Save everything you have filled in to reuse for future contracts.",
  },
  zh: {
    title: "已保存的合同模板", none: "— 选择已保存模板 —", use: "使用模板",
    namePlaceholder: "模板名称", saveNew: "另存为新模板",
    update: "更新此模板", rename: "重命名", del: "删除",
    confirmDel: "确定删除此模板？此操作无法撤销。",
    needName: "请输入模板名称", savedOk: "模板已保存", updatedOk: "模板已更新",
    renamedOk: "已重命名", deletedOk: "模板已删除", loadedOk: "已按模板填写",
    err: "模板操作出错",
    hint: "保存当前填写的全部内容，方便以后重复使用。",
  },
  ko: {
    title: "저장된 계약서 템플릿", none: "— 저장된 템플릿 선택 —", use: "템플릿 사용",
    namePlaceholder: "템플릿 이름", saveNew: "새 템플릿으로 저장",
    update: "이 템플릿 업데이트", rename: "이름 변경", del: "삭제",
    confirmDel: "이 템플릿을 삭제할까요? 되돌릴 수 없습니다.",
    needName: "템플릿 이름을 입력하세요", savedOk: "템플릿이 저장되었습니다", updatedOk: "템플릿이 업데이트되었습니다",
    renamedOk: "이름이 변경되었습니다", deletedOk: "템플릿이 삭제되었습니다", loadedOk: "템플릿으로 채웠습니다",
    err: "템플릿 처리 중 오류가 발생했습니다",
    hint: "입력한 내용을 저장해 다음 계약서에 재사용하세요.",
  },
  ja: {
    title: "保存済みの契約書テンプレート", none: "— 保存済みテンプレートを選択 —", use: "テンプレートを使う",
    namePlaceholder: "テンプレート名", saveNew: "新規テンプレートとして保存",
    update: "このテンプレートを更新", rename: "名前を変更", del: "削除",
    confirmDel: "このテンプレートを削除しますか？元に戻せません。",
    needName: "テンプレート名を入力してください", savedOk: "テンプレートを保存しました", updatedOk: "テンプレートを更新しました",
    renamedOk: "名前を変更しました", deletedOk: "テンプレートを削除しました", loadedOk: "テンプレートで入力しました",
    err: "テンプレートの処理でエラーが発生しました",
    hint: "入力内容を保存して、次回以降の契約書で再利用できます。",
  },
};

// ---- top-level tab ----
type Tab = "generate" | "review" | "intro";

// Nhãn hiển thị ở sidebar khi gói FREE không giới hạn lượt (chế độ demo —
// user.usage_unlimited từ /auth/me). Tách riêng khỏi UI_TEXT để không phải
// sửa 5 khối ngôn ngữ dài.
const UNLIMITED_TEXT: Record<Lang, { contracts: string; reviews: string }> = {
  vi: {
    contracts: "Tạo hợp đồng: không giới hạn",
    reviews: "Review hợp đồng: không giới hạn",
  },
  en: {
    contracts: "Contract generation: unlimited",
    reviews: "Contract review: unlimited",
  },
  zh: { contracts: "生成合同：不限次数", reviews: "审查合同：不限次数" },
  ko: { contracts: "계약서 생성: 무제한", reviews: "계약서 검토: 무제한" },
  ja: { contracts: "契約書作成：無制限", reviews: "契約書レビュー：無制限" },
};

// Backend trả số này khi gói không giới hạn (ENTERPRISE_REVIEW_LIMIT, PRO_PLAN_LIMIT...).
const UNLIMITED_FROM = 999999;

export default function Home() {
  const router = useRouter();

  const [user, setUser] = useState<UserMe | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  // Cột menu ở các trang khác (vd Tra cứu pháp lý) link về /dashboard?tab=intro|generate|review.
  // Đọc ngay lúc khởi tạo state (không dùng effect). An toàn với hydration vì lần render đầu
  // luôn là màn hình chờ xác thực (authChecked = false), chưa hiển thị nội dung theo tab.
  const [tab, setTab] = useState<Tab>(() => {
    if (typeof window === "undefined") return "generate";
    const t = new URLSearchParams(window.location.search).get("tab");
    return t === "intro" || t === "generate" || t === "review" ? t : "generate";
  });
  const [lang, setLang] = useLang();
  const ui = UI_TEXT[lang];

  // Liên kết sâu từ "Tư vấn pháp lý AI": /dashboard?tab=generate&type=labor chọn sẵn loại hợp đồng.
  // Chỉ nhận mã có trong CONTRACT_TYPES; mã lạ bị bỏ qua (giữ hành vi cũ: chưa chọn loại nào).
  const [contractType, setContractType] = useState<string>(() => {
    if (typeof window === "undefined") return "service";
    const t = new URLSearchParams(window.location.search).get("type");
    return CONTRACT_TYPES.some((c) => c.value === t) ? (t as string) : "service";
  });
  // false = người dùng chưa chọn loại hợp đồng: ô chọn hiện dòng gợi ý và
  // form bên dưới được ẩn cho tới khi chọn.
  const [typeChosen, setTypeChosen] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    const t = new URLSearchParams(window.location.search).get("type");
    return CONTRACT_TYPES.some((c) => c.value === t);
  });
  const [contractLangMode, setContractLangMode] = useState<"vi" | "vi_en" | "vi_ja">("vi");
  const [includeJpNotes, setIncludeJpNotes] = useState<boolean>(false);
  // Chuyển trang mềm (bấm <Link> từ trang khác, vd "Nâng cấp gói" hoặc "Tạo ngay hợp đồng" từ Tư vấn pháp lý AI):
  // lúc state ở trên được khởi tạo, window.location vẫn là URL của trang cũ nên ?tab=/?type= bị bỏ qua
  // (19/11/2026, lỗi thấy khi nghiệm thu L2). Effect chạy SAU khi URL mới đã cập nhật nên đọc lại ở đây.
  // Chỉ nhận giá trị hợp lệ; không có tham số thì giữ nguyên trạng thái hiện tại.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("tab");
    if (t === "intro" || t === "generate" || t === "review") setTab(t);
    const ty = params.get("type");
    if (ty && CONTRACT_TYPES.some((c) => c.value === ty)) {
      setContractType(ty);
      setTypeChosen(true);
    }
  }, []);
  const [form, setForm] = useState<Record<string, string>>({});
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [lastContract, setLastContract] = useState<ContractOut | null>(
    null
  );

  // ---- hồ sơ Bên A: lưu lại để tự điền cho các lần tạo hợp đồng sau
  // (dùng chung được cho mọi loại hợp đồng vì tên field PARTY_A_* giống nhau) ----
  const [partyAProfile, setPartyAProfile] = useState<Record<string, string>>(
    {}
  );
  const partyAProfileRef = useRef<Record<string, string>>({});
  const [savePartyA, setSavePartyA] = useState(false);

  useEffect(() => {
    partyAProfileRef.current = partyAProfile;
  }, [partyAProfile]);

  // ---- hồ sơ Bên B: cùng cơ chế với Bên A ở trên. Lưu ý: bộ field
  // Bên B khác nhau giữa nhóm hợp đồng có Bên B là công ty (service/
  // nda/sale) và nhóm có Bên B là cá nhân (labor/probation) - chỉ
  // những field thực sự xuất hiện ở loại hợp đồng đang chọn mới được
  // tự điền, nhưng NAME/PHONE/ADDRESS trùng tên ở cả 2 nhóm nên có
  // thể tự điền chéo không đúng ngữ cảnh - vẫn sửa lại được như thường.
  const [partyBProfile, setPartyBProfile] = useState<Record<string, string>>(
    {}
  );
  const partyBProfileRef = useRef<Record<string, string>>({});
  const [savePartyB, setSavePartyB] = useState(false);

  useEffect(() => {
    partyBProfileRef.current = partyBProfile;
  }, [partyBProfile]);

  // ---- mẫu hợp đồng đã lưu (theo tài khoản + loại hợp đồng đang chọn) ----
  const [savedTemplates, setSavedTemplates] = useState<SavedContractTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | "">("");
  const [templateName, setTemplateName] = useState("");
  const [templateBusy, setTemplateBusy] = useState(false);
  const [templateMsg, setTemplateMsg] = useState<
    { kind: "ok" | "err"; text: string } | null
  >(null);
  const tt = TEMPLATE_TEXT[lang];

  const [contracts, setContracts] = useState<ContractOut[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  const [upgrading, setUpgrading] = useState(false);
  const [upgradeError, setUpgradeError] = useState<string | null>(null);
  // Menu dạng ngăn kéo trên điện thoại (cột menu trái được ẩn dưới màn hình md).
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  // Chu kỳ thanh toán đang chọn ở sidebar nâng cấp gói — quyết định
  // plan_key gửi lên /billing/sepay/checkout là "..._MONTHLY" hay
  // "..._YEARLY" (xem sepay_service.PLANS ở backend).
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">(
    "monthly"
  );

  // ---- fields for the currently selected contract type ----
  // Fetched fresh from the backend every time contractType changes,
  // so the form always reflects whatever fields the clause library
  // actually requires right now.
  const [currentFields, setCurrentFields] = useState<string[]>([]);
  const [contractTitle, setContractTitle] = useState<string>("");
  const [fieldLabelsFromApi, setFieldLabelsFromApi] = useState<Record<string, string>>({});
  const [loadingFields, setLoadingFields] = useState(false);
  const [fieldsError, setFieldsError] = useState<string | null>(null);

  // ---- contract review state ----
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loadingSample, setLoadingSample] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [lastReview, setLastReview] = useState<ContractReviewOut | null>(
    null
  );
  const [reviewResultTab, setReviewResultTab] = useState<
    "analysis" | "revised" | "diff" | "chat"
  >("analysis");

  const [reviews, setReviews] = useState<ContractReviewOut[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);

  // ---- bước xác nhận loại hợp đồng (chạy TRƯỚC khi review đầy đủ) ----
  // Gọi ngay sau khi người dùng chọn file, để hiển thị "Hệ thống nhận
  // diện đây là: <loại>, bạn có xác nhận không?" — người dùng có thể tự
  // chọn lại nếu AI đoán sai, TRƯỚC KHI bấm "Phân tích hợp đồng". Đây là
  // bước khắc phục trực tiếp rủi ro "review nhầm loại hợp đồng" (vd hợp
  // đồng mua bán quyền sử dụng đất bị review theo khung mua bán hàng hóa).
  const [classifying, setClassifying] = useState(false);
  const [classifyResult, setClassifyResult] =
    useState<ContractClassifyOut | null>(null);
  const [classifyError, setClassifyError] = useState<string | null>(null);
  const [confirmedContractType, setConfirmedContractType] = useState<
    string | null
  >(null);

  // ---- bên mà người dùng đại diện (BẮT BUỘC chọn trước khi phân tích) và
  // ưu tiên luật áp dụng / nơi giải quyết tranh chấp ----
  // partyChoice: "" = chưa chọn; "neutral" = không chỉ định bên nào;
  // "__custom__" = tự nhập tên bên (customParty); còn lại = "Party A – Tên" lấy
  // từ kết quả nhận diện của bước phân loại.
  const [partyChoice, setPartyChoice] = useState<string>("");
  const [customParty, setCustomParty] = useState<string>("");
  const [lawPreference, setLawPreference] = useState<LawPreference>("keep");
  // "deep" chỉ có hiệu lực khi backend bật REVIEW_DEEP_ENABLED và tài khoản không ở gói FREE.
  const [reviewDepth, setReviewDepth] = useState<"standard" | "deep">("standard");
  const representedPartyValue =
    partyChoice === "__custom__" ? customParty.trim() : partyChoice;

  const runClassify = async (file: File) => {
    setClassifying(true);
    setClassifyError(null);
    setClassifyResult(null);
    setConfirmedContractType(null);
    setPartyChoice("");
    setCustomParty("");
    try {
      const result = await classifyContract(file);
      setClassifyResult(result);
      setConfirmedContractType(result.contract_type);
      // Không nhận diện được bên nào từ phần mở đầu: chuyển sẵn sang ô tự nhập tên bên
      // (người dùng vẫn có thể đổi sang "Trung lập"), thay vì để danh sách chỉ còn 2 lựa chọn chung chung.
      if (!(result.parties ?? []).length) setPartyChoice("__custom__");
    } catch (err) {
      // Phân loại lỗi => cũng không có danh sách bên: dùng ô tự nhập để không chặn người dùng.
      setPartyChoice("__custom__");
      const message =
        err instanceof ApiError
          ? err.message
          : lang === "vi"
          ? "Không phân loại được loại hợp đồng. Bạn vẫn có thể tiếp tục review, hệ thống sẽ tự phân loại lại khi phân tích."
          : lang === "ja"
          ? "契約書の種類を自動判定できませんでした。このままレビューを続行でき、分析時に自動で再判定されます。"
          : lang === "zh"
          ? "无法自动识别合同类型。您仍可继续审查，系统将在分析时自动重新识别。"
          : lang === "ko"
          ? "계약서 유형을 자동 분류하지 못했습니다. 계속 검토를 진행할 수 있으며 분석 시 자동으로 다시 분류됩니다."
          : "Could not classify the contract type. You can still continue reviewing and the system will re-classify during analysis.";
      setClassifyError(message);
    } finally {
      setClassifying(false);
    }
  };

  // ---- yêu cầu review: mục tiêu (chọn nhanh) + văn bản pháp luật/
  // yêu cầu riêng (tự do) - tải mặc định đã lưu theo tài khoản khi
  // vào trang, nhưng vẫn sửa được cho từng lần review cụ thể ----
  const [reviewGoals, setReviewGoals] = useState<string[]>([]);
  const [reviewInstructions, setReviewInstructions] = useState("");
  const [savingReviewPrefs, setSavingReviewPrefs] = useState(false);
  const [reviewPrefsSaved, setReviewPrefsSaved] = useState(false);

  const toggleReviewGoal = (goal: string) => {
    setReviewPrefsSaved(false);
    setReviewGoals((prev) =>
      prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]
    );
  };

  const handleSaveReviewPrefs = async () => {
    setSavingReviewPrefs(true);
    setReviewPrefsSaved(false);
    try {
      await saveReviewPreferences({
        goals: reviewGoals,
        custom_instructions: reviewInstructions,
      });
      setReviewPrefsSaved(true);
    } catch {
      // non-fatal — mặc định chỉ áp dụng cho lần review này thôi
    } finally {
      setSavingReviewPrefs(false);
    }
  };

  // ---- trợ lý ảo (widget góc dưới phải) ----
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantMessages, setAssistantMessages] = useState<ChatMessage[]>(
    []
  );
  const [assistantInput, setAssistantInput] = useState("");
  const [assistantSending, setAssistantSending] = useState(false);
  const assistantEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!assistantOpen) return;
    assistantEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [assistantMessages, assistantOpen]);

  const handleAssistantSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const question = assistantInput.trim();
    if (!question || assistantSending) return;

    const nextMessages: ChatMessage[] = [
      ...assistantMessages,
      { role: "user", content: question },
    ];
    setAssistantMessages(nextMessages);
    setAssistantInput("");
    setAssistantSending(true);

    try {
      const res = await askAssistant(nextMessages);
      setAssistantMessages((prev) => [
        ...prev,
        { role: "assistant", content: res.reply },
      ]);
    } catch (err) {
      // 429 = hết hạn mức trợ lý (mỗi người/ngày hoặc trần hệ thống): hiện đúng thông báo của backend thay vì
      // câu "trợ lý gặp sự cố" chung chung.
      setAssistantMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            err instanceof ApiError && err.status === 429
              ? err.message
              : ui.assistantErrorFallback,
        },
      ]);
    } finally {
      setAssistantSending(false);
    }
  };

  const loadFieldsFor = (type: string, cancelledRef: { current: boolean }) => {
    setLoadingFields(true);
    setFieldsError(null);

    getContractTypeFields(type)
      .then((data) => {
        if (cancelledRef.current) return;
        setCurrentFields(data.required_fields);
        setFieldLabelsFromApi(data.field_labels ?? {});
        setContractTitle(data.title);

        // Tự điền các field PARTY_A_*/PARTY_B_* từ hồ sơ đã lưu (nếu
        // có) - chỉ điền vào field đang trống, không ghi đè gì người
        // dùng đã gõ.
        setForm((prev) => {
          const next = { ...prev };
          for (const key of data.required_fields) {
            if (key.startsWith("PARTY_A_") && !next[key]) {
              if (partyAProfileRef.current[key]) {
                next[key] = partyAProfileRef.current[key];
              }
            } else if (key.startsWith("PARTY_B_") && !next[key]) {
              if (partyBProfileRef.current[key]) {
                next[key] = partyBProfileRef.current[key];
              }
            }
          }
          return next;
        });
      })
      .catch((err) => {
        if (cancelledRef.current) return;
        const message =
          err instanceof ApiError
            ? err.message
            : ui.errLoadFields;
        setFieldsError(message);
        setCurrentFields([]);
      })
      .finally(() => {
        if (!cancelledRef.current) setLoadingFields(false);
      });
  };

  useEffect(() => {
    if (!authChecked) return;

    const cancelledRef = { current: false };
    loadFieldsFor(contractType, cancelledRef);

    return () => {
      cancelledRef.current = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contractType, authChecked]);

  // ---- tải danh sách mẫu đã lưu của loại hợp đồng đang chọn ----
  // (đợi promise resolve rồi mới setState, không gọi setState đồng bộ
  // ngay đầu effect — tránh lỗi lint react-hooks/set-state-in-effect)
  useEffect(() => {
    if (!authChecked) return;
    let cancelled = false;
    listSavedTemplates(contractType)
      .then((list) => {
        if (cancelled) return;
        setSavedTemplates(list);
        setSelectedTemplateId("");
      })
      .catch(() => {
        if (cancelled) return;
        // non-fatal — không tải được thì ẩn danh sách, form vẫn dùng bình thường
        setSavedTemplates([]);
        setSelectedTemplateId("");
      });
    return () => {
      cancelled = true;
    };
  }, [contractType, authChecked]);

  const templateErr = (err: unknown) =>
    setTemplateMsg({
      kind: "err",
      text: err instanceof ApiError ? err.message : tt.err,
    });

  // Chỉ lưu các field thuộc loại hợp đồng đang chọn và không rỗng.
  const currentFormData = () => {
    const data: Record<string, string> = {};
    for (const key of currentFields) {
      if (form[key] && form[key].trim()) data[key] = form[key];
    }
    return data;
  };

  const handleUseTemplate = () => {
    const tpl = savedTemplates.find((t) => t.id === selectedTemplateId);
    if (!tpl) return;
    setForm({ ...tpl.data });
    setTemplateName(tpl.name);
    setGenError(null);
    setTemplateMsg({ kind: "ok", text: tt.loadedOk });
  };

  const handleSaveTemplateNew = async () => {
    const name = templateName.trim();
    if (!name) {
      setTemplateMsg({ kind: "err", text: tt.needName });
      return;
    }
    setTemplateBusy(true);
    setTemplateMsg(null);
    try {
      const created = await createSavedTemplate(contractType, name, currentFormData());
      setSavedTemplates((prev) => [created, ...prev]);
      setSelectedTemplateId(created.id);
      setTemplateMsg({ kind: "ok", text: tt.savedOk });
    } catch (err) {
      templateErr(err);
    } finally {
      setTemplateBusy(false);
    }
  };

  const handleUpdateTemplate = async () => {
    if (selectedTemplateId === "") return;
    setTemplateBusy(true);
    setTemplateMsg(null);
    try {
      const updated = await updateSavedTemplate(selectedTemplateId, {
        data: currentFormData(),
      });
      setSavedTemplates((prev) =>
        prev.map((t) => (t.id === updated.id ? updated : t))
      );
      setTemplateMsg({ kind: "ok", text: tt.updatedOk });
    } catch (err) {
      templateErr(err);
    } finally {
      setTemplateBusy(false);
    }
  };

  const handleRenameTemplate = async () => {
    if (selectedTemplateId === "") return;
    const name = templateName.trim();
    if (!name) {
      setTemplateMsg({ kind: "err", text: tt.needName });
      return;
    }
    setTemplateBusy(true);
    setTemplateMsg(null);
    try {
      const updated = await updateSavedTemplate(selectedTemplateId, { name });
      setSavedTemplates((prev) =>
        prev.map((t) => (t.id === updated.id ? updated : t))
      );
      setTemplateMsg({ kind: "ok", text: tt.renamedOk });
    } catch (err) {
      templateErr(err);
    } finally {
      setTemplateBusy(false);
    }
  };

  const handleDeleteTemplate = async () => {
    if (selectedTemplateId === "") return;
    if (!window.confirm(tt.confirmDel)) return;
    setTemplateBusy(true);
    setTemplateMsg(null);
    try {
      await deleteSavedTemplate(selectedTemplateId);
      setSavedTemplates((prev) => prev.filter((t) => t.id !== selectedTemplateId));
      setSelectedTemplateId("");
      setTemplateName("");
      setTemplateMsg({ kind: "ok", text: tt.deletedOk });
    } catch (err) {
      templateErr(err);
    } finally {
      setTemplateBusy(false);
    }
  };

  // ---- auth check on mount ----
  useEffect(() => {
    getMe()
      .then((me) => {
        setUser(me);
        setAuthChecked(true);
      })
      .catch(() => {
        router.push("/login");
      });
  }, [router]);

  // ---- tải yêu cầu review đã lưu mặc định cho tài khoản (nếu có) ----
  useEffect(() => {
    if (!authChecked) return;
    getReviewPreferences()
      .then((prefs) => {
        setReviewGoals(prefs.goals ?? []);
        setReviewInstructions(prefs.custom_instructions ?? "");
      })
      .catch(() => {
        // non-fatal — chưa từng lưu mặc định thì cứ để trống
      });
  }, [authChecked]);

  // ---- tải hồ sơ Bên A đã lưu cho tài khoản (nếu có) ----
  useEffect(() => {
    if (!authChecked) return;
    getPartyAProfile()
      .then((profile) => {
        setPartyAProfile(profile.fields ?? {});
      })
      .catch(() => {
        // non-fatal — chưa từng lưu thì cứ để form trống như cũ
      });
  }, [authChecked]);

  // ---- tải hồ sơ Bên B đã lưu cho tài khoản (nếu có) ----
  useEffect(() => {
    if (!authChecked) return;
    getPartyBProfile()
      .then((profile) => {
        setPartyBProfile(profile.fields ?? {});
      })
      .catch(() => {
        // non-fatal — chưa từng lưu thì cứ để form trống như cũ
      });
  }, [authChecked]);

  const refreshContracts = () => {
    setLoadingList(true);
    myContracts()
      .then(setContracts)
      .catch(() => {
        // non-fatal — just show empty list
      })
      .finally(() => setLoadingList(false));
  };

  const refreshUser = () => {
    getMe()
      .then(setUser)
      .catch(() => {
        // non-fatal — sidebar just keeps showing the last known values
      });
  };

  const refreshReviews = () => {
    setLoadingReviews(true);
    myContractReviews()
      .then(setReviews)
      .catch(() => {
        // non-fatal — just show empty list
      })
      .finally(() => setLoadingReviews(false));
  };

  // ---- load contract list once authed ----
  useEffect(() => {
    if (!authChecked) return;
    refreshContracts();
    refreshReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authChecked]);

  const handleLogout = () => {
    clearToken();
    router.push("/login");
  };

  const handleChange = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleContractTypeChange = (value: string) => {
    setTypeChosen(value !== "");
    if (value === "") return;
    setContractType(value);
    setForm({}); // reset form data when switching contract type
    setGenError(null);
    setTemplateName("");
    setTemplateMsg(null);
    // Xóa ngay danh sách mẫu của loại cũ (thay vì chờ effect tải xong
    // mẫu của loại mới) để không hiện nhầm mẫu loại khác trong lúc chờ.
    setSavedTemplates([]);
    setSelectedTemplateId("");
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenError(null);
    setGenerating(true);

    try {
      const payload = {
        contract_type: contractType,
        language_mode: contractLangMode,
        include_jp_law_notes: contractLangMode === "vi_ja" ? true : includeJpNotes,
        ...form,
      };
      const contract = await generateContract(payload);
      setLastContract(contract);
      refreshContracts();
      refreshUser();

      // Lưu hồ sơ Bên A nếu người dùng có tick chọn - không chặn kết
      // quả tạo hợp đồng nếu bước lưu này lỗi (chỉ là tiện ích phụ).
      if (savePartyA) {
        const partyAFields: Record<string, string> = {};
        for (const key of currentFields) {
          if (key.startsWith("PARTY_A_") && form[key]) {
            partyAFields[key] = form[key];
          }
        }
        try {
          const saved = await savePartyAProfile(partyAFields);
          setPartyAProfile(saved.fields);
        } catch {
          // non-fatal
        }
      }

      // Lưu hồ sơ Bên B nếu người dùng có tick chọn - cùng cơ chế.
      if (savePartyB) {
        const partyBFields: Record<string, string> = {};
        for (const key of currentFields) {
          if (key.startsWith("PARTY_B_") && form[key]) {
            partyBFields[key] = form[key];
          }
        }
        try {
          const saved = await savePartyBProfile(partyBFields);
          setPartyBProfile(saved.fields);
        } catch {
          // non-fatal
        }
      }
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : ui.errGenerate;
      setGenError(message);
    } finally {
      setGenerating(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setSelectedFile(file);
    setReviewError(null);
    setClassifyResult(null);
    setClassifyError(null);
    setConfirmedContractType(null);
    setPartyChoice("");
    setCustomParty("");
    if (file) {
      runClassify(file);
    }
  };

  const handleTrySampleContract = async () => {
    setLoadingSample(true);
    setReviewError(null);
    setClassifyResult(null);
    setClassifyError(null);
    setConfirmedContractType(null);
    setPartyChoice("");
    setCustomParty("");
    try {
      const sampleFile = await getSampleContractFile();
      setSelectedFile(sampleFile);
      runClassify(sampleFile);
    } catch {
      setReviewError(
        lang === "vi"
          ? "Không thể tải hợp đồng mẫu lúc này."
          : lang === "ja"
          ? "サンプル契約書を読み込めませんでした。"
          : lang === "zh"
          ? "暂时无法加载示例合同。"
          : lang === "ko"
          ? "샘플 계약서를 불러올 수 없습니다."
          : "Could not load sample contract."
      );
    } finally {
      setLoadingSample(false);
    }
  };

  const handleReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    setReviewError(null);
    setReviewing(true);

    try {
      const review = await reviewContract(selectedFile, {
        goals: reviewGoals,
        custom_instructions: reviewInstructions,
        // Loại hợp đồng người dùng đã xác nhận (hoặc tự chọn lại) ở bước
        // phân loại phía trên — nếu vì lý do gì đó bước phân loại chưa
        // chạy xong/lỗi, để trống và để backend tự phân loại nội bộ
        // (kém an toàn hơn, chỉ là phương án dự phòng).
        contract_type: confirmedContractType ?? undefined,
        // Giá trị AI đề xuất BAN ĐẦU, lấy từ classifyResult (KHÔNG đổi
        // theo dropdown) — tách biệt với contract_type ở trên (có thể đã
        // bị người dùng sửa lại), để backend lưu đúng tín hiệu phục vụ đo
        // lường độ chính xác phân loại.
        ai_detected_contract_type: classifyResult?.contract_type ?? undefined,
        // Bên đại diện (bắt buộc chọn; "neutral" = review trung lập) và ưu tiên
        // luật / nơi giải quyết tranh chấp — xem khối chọn phía trên nút phân tích.
        represented_party: representedPartyValue || undefined,
        law_preference: lawPreference,
        review_depth: user && user.plan !== "FREE" ? reviewDepth : "standard",
      });
      setLastReview(review);
      setReviewResultTab("analysis");
      setSelectedFile(null);
      setClassifyResult(null);
      setConfirmedContractType(null);
      setPartyChoice("");
      setCustomParty("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      refreshReviews();
      refreshUser();
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : ui.errReview;
      setReviewError(message);
    } finally {
      setReviewing(false);
    }
  };

  const handleUpgrade = async (planKey: string) => {
    setUpgradeError(null);
    setUpgrading(true);
    try {
      const { action_url, fields } = await startCheckout(planKey);

      // FIX: don't blindly trust whatever URL the backend returned —
      // only submit the form if it points to a known SePay checkout
      // host over HTTPS. Protects against a compromised/tampered
      // backend response silently sending a paying user to a
      // phishing page.
      if (!isSafeCheckoutUrl(action_url)) {
        setUpgrading(false);
        setUpgradeError(
          ui.errCheckoutInvalid
        );
        return;
      }

      // SePay chỉ chấp nhận POST form (kèm chữ ký), không phải GET
      // redirect — dựng form ẩn và submit sang trang thanh toán.
      submitSepayCheckoutForm(action_url, fields);
    } catch (err) {
      setUpgrading(false);
      const message =
        err instanceof ApiError
          ? err.message
          : ui.errCheckoutStart;
      setUpgradeError(message);
    }
  };

  if (!authChecked) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#FAF8F3]">
        <Loader2 className="animate-spin" size={32} />
      </main>
    );
  }

  const reviewLimitReached =
    !!user && user.review_used >= user.review_limit;
  // Không còn khóa cứng review theo gói: mọi tài khoản đều được review, chỉ bị chặn khi hết hạn mức
  // tháng (user.review_limit từ /auth/me = settings.review_user_limit ở backend; backend còn có trần toàn hệ thống
  // nên có thể trả 429 dù sidebar vẫn còn lượt). Các chuỗi reviewBlockedFree bên trên hiện không được dùng.
  const reviewBlockedForFree = false;

  return (
    <main className="min-h-screen bg-[#FAF8F3] flex">
      {/* Sidebar */}
      {/* Trên điện thoại: nút Menu nổi + lớp nền mờ; cột menu trượt ra như ngăn kéo. Trên máy tính giữ nguyên. */}
      <button
        type="button"
        aria-label="Menu"
        onClick={() => setMobileNavOpen(true)}
        className="md:hidden fixed bottom-4 left-4 z-30 flex items-center gap-2 rounded-full bg-[#16213E] text-white px-4 py-3 shadow-lg border border-white/10"
      >
        <Menu size={20} />
        <span className="text-sm font-medium">Menu</span>
      </button>
      {mobileNavOpen && (
        <div
          className="md:hidden fixed inset-0 z-30 bg-black/50"
          onClick={() => setMobileNavOpen(false)}
        />
      )}
      <aside
        className={`w-72 shrink-0 bg-[#16213E] text-white p-6 flex flex-col border-r border-black/20 fixed inset-y-0 left-0 z-40 overflow-y-auto transition-transform duration-200 ${
          mobileNavOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0 md:static md:z-auto md:overflow-visible`}
      >
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setMobileNavOpen(false)}
          className="md:hidden absolute top-3 right-3 text-slate-300 hover:text-white"
        >
          <X size={20} />
        </button>
        <div className="mb-10">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-[#9C7A3C]/15 border border-[#9C7A3C]/40">
              <Scale size={18} className="text-[#C6A15C]" strokeWidth={1.75} />
            </span>
            <h1 className="text-2xl font-serif font-semibold tracking-tight">Legal AI</h1>
          </div>
          <div className="mt-3 h-px w-10 bg-[#9C7A3C]" />
        </div>

        {/* Bộ chọn ngôn ngữ giao diện */}
        <div className="flex flex-wrap items-center gap-1 mb-6">
          <Languages size={14} className="text-slate-400 mr-1" />
          {LANG_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setLang(opt.value)}
              className={`text-xs px-2 py-1 rounded-md border whitespace-nowrap transition ${
                lang === opt.value
                  ? "bg-[#9C7A3C] border-[#9C7A3C] text-white"
                  : "border-white/20 text-slate-300 hover:text-white hover:border-white/40"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <nav className="space-y-1" onClick={() => setMobileNavOpen(false)}>
          <button
            onClick={() => setTab("intro")}
            className={`w-full flex items-center gap-3 border-l-2 px-3 py-2.5 text-left transition ${
              tab === "intro"
                ? "border-[#9C7A3C] bg-white/5 text-white"
                : "border-transparent text-slate-300 hover:bg-white/5 hover:text-white"
            }`}
          >
            <Info size={20} />
            <span className="text-base">{ui.navIntro}</span>
          </button>
          <Link
            href="/legal-lookup"
            className="w-full flex items-center gap-3 border-l-2 border-transparent px-3 py-2.5 text-left transition text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <Scale size={20} />
            <span className="text-base font-bold">{NAV_EXTRA[lang].legalLookup}</span>
          </Link>
          <button
            onClick={() => setTab("generate")}
            className={`w-full flex items-center gap-3 border-l-2 px-3 py-2.5 text-left transition ${
              tab === "generate"
                ? "border-[#9C7A3C] bg-white/5 text-white"
                : "border-transparent text-slate-300 hover:bg-white/5 hover:text-white"
            }`}
          >
            <FileText size={20} />
            <span className="text-base font-bold">{ui.navGenerate}</span>
          </button>
          <button
            onClick={() => setTab("review")}
            className={`w-full flex items-center gap-3 border-l-2 px-3 py-2.5 text-left transition ${
              tab === "review"
                ? "border-[#9C7A3C] bg-white/5 text-white"
                : "border-transparent text-slate-300 hover:bg-white/5 hover:text-white"
            }`}
          >
            <ScanSearch size={20} />
            <span className="text-base font-bold">{ui.navReview}</span>
          </button>

          {/* Các tính năng mới: mở trang riêng (không dùng chung state
              `tab` ở trên) — giữ style border-l-2 nhất quán với các
              mục nav khác. */}
          <Link
            href="/dossier"
            className="w-full flex items-center gap-3 border-l-2 border-transparent px-3 py-2.5 text-left transition text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <FolderKanban size={20} />
            <span className="text-base">{NAV_EXTRA[lang].dossier}</span>
          </Link>
          <Link
            href="/workflows"
            className="w-full flex items-center gap-3 border-l-2 border-transparent px-3 py-2.5 text-left transition text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <GitBranch size={20} />
            <span className="text-base">{NAV_EXTRA[lang].workflows}</span>
          </Link>
          <Link
            href="/clause-library"
            className="w-full flex items-center gap-3 border-l-2 border-transparent px-3 py-2.5 text-left transition text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <BookOpen size={20} />
            <span className="text-base">{NAV_EXTRA[lang].clauseLibrary}</span>
          </Link>
          <Link
            href="/deadlines"
            className="w-full flex items-center gap-3 border-l-2 border-transparent px-3 py-2.5 text-left transition text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <Calendar size={20} />
            <span className="text-base">{NAV_EXTRA[lang].deadlines}</span>
          </Link>
          <Link
            href="/workspace"
            className="w-full flex items-center gap-3 border-l-2 border-transparent px-3 py-2.5 text-left transition text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <Building2 size={20} />
            <span className="text-base">{NAV_EXTRA[lang].workspace}</span>
          </Link>
        </nav>

        {/* Ảnh minh họa gốc (SVG tự vẽ, không phải ảnh stock nên
            không phát sinh vấn đề bản quyền) - đặt 2 file .svg vào
            frontend/public/images/ */}
        <div className="flex-1 flex flex-col justify-center gap-4 py-6">
          <div className="rounded-md overflow-hidden">
            <img
              src="/images/scales-of-justice.svg"
              alt={ui.scalesAlt}
              className="w-full h-28 object-cover"
            />
          </div>
          <div className="rounded-md overflow-hidden">
            <img
              src="/images/law-book.svg"
              alt={ui.lawBookAlt}
              className="w-full h-28 object-cover"
            />
          </div>
        </div>

        <Link
          href="/privacy"
          className="flex items-center gap-2 text-sm text-slate-300 hover:text-white mb-4"
        >
          <ShieldCheck size={16} /> {PRIVACY[lang].linkLabel}
        </Link>

        {user && (
          <div className="border-t border-white/10 pt-4 text-sm text-slate-300 space-y-2">
            <div>{user.email}</div>
            <div>
              {ui.planLabel}:{" "}
              <span className="font-semibold text-white">
                {user.plan}
              </span>
            </div>
            <div>
              {user.usage_unlimited || user.requests_limit >= UNLIMITED_FROM
                ? UNLIMITED_TEXT[lang].contracts
                : ui.contractsUsed(user.requests_used, user.requests_limit)}
            </div>
            <div>
              {user.review_limit >= UNLIMITED_FROM
                ? UNLIMITED_TEXT[lang].reviews
                : ui.reviewUsed(user.review_used, user.review_limit)}
            </div>
            {upgradeError && (
              <p className="text-red-400 text-xs mt-1">{upgradeError}</p>
            )}
            {false && (user?.plan === "FREE" || user?.plan === "PRO") && (
              <>
                {/* Chọn chu kỳ thanh toán: Tháng / Năm — quyết định
                    plan_key ("..._MONTHLY" hay "..._YEARLY") gửi lên
                    /billing/sepay/checkout khi bấm nút nâng cấp bên dưới. */}
                <div className="flex mt-2 rounded-md border border-white/20 overflow-hidden text-xs">
                  <button
                    type="button"
                    onClick={() => setBillingCycle("monthly")}
                    className={`flex-1 py-1.5 font-medium transition ${
                      billingCycle === "monthly"
                        ? "bg-[#9C7A3C] text-white"
                        : "bg-transparent text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {ui.billingMonthly}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingCycle("yearly")}
                    className={`flex-1 py-1.5 font-medium transition ${
                      billingCycle === "yearly"
                        ? "bg-[#9C7A3C] text-white"
                        : "bg-transparent text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {ui.billingYearly}
                  </button>
                </div>

                {/* FIX: dùng user?.plan thay vì user.plan để TypeScript
                    không báo "'user' is possibly 'null'" (khối này nằm
                    sau `false &&` nên TS không thu hẹp kiểu của user). */}
                {user?.plan === "FREE" && (
                  <button
                    onClick={() =>
                      handleUpgrade(
                        billingCycle === "monthly"
                          ? "PRO_MONTHLY"
                          : "PRO_YEARLY"
                      )
                    }
                    disabled={upgrading}
                    className="w-full bg-[#9C7A3C] hover:bg-[#8A6B34] text-white rounded-md py-2 mt-2 font-medium disabled:opacity-50 transition"
                  >
                    {upgrading
                      ? ui.redirecting
                      : billingCycle === "monthly"
                      ? ui.upgradeProMonthly
                      : ui.upgradeProYearly}
                  </button>
                )}
                <button
                  onClick={() =>
                    handleUpgrade(
                      billingCycle === "monthly"
                        ? "ENTERPRISE_MONTHLY"
                        : "ENTERPRISE_YEARLY"
                    )
                  }
                  disabled={upgrading}
                  className="w-full bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-md py-2 mt-2 font-medium disabled:opacity-50 transition"
                >
                  {upgrading
                    ? ui.redirecting
                    : billingCycle === "monthly"
                    ? ui.upgradeEnterpriseMonthly
                    : ui.upgradeEnterpriseYearly}
                </button>
              </>
            )}
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 text-slate-400 hover:text-white mt-2"
            >
              <LogOut size={16} /> {ui.logout}
            </button>
          </div>
        )}
      </aside>

      {/* Main */}
      <section className="flex-1 min-w-0 p-4 sm:p-6 md:p-10">
        <div className="max-w-5xl mx-auto">
          {tab === "generate" ? (
            <>
              <div className="mb-10">
                <div className="flex items-center gap-3 mb-3">
                  <BookOpen size={28} className="text-[#9C7A3C]" strokeWidth={1.5} />
                  <h2 className="text-4xl font-bold text-[#1C2333] tracking-tight">
                    {ui.generateTitleDefault.toUpperCase()}
                  </h2>
                </div>
                <p className="text-[#5B6472] text-lg">{ui.generateSubtitle}</p>
              </div>

              {/* Generate form */}
              <form
                onSubmit={handleGenerate}
                className="bg-white rounded-lg border border-[#DCD7C9] shadow-sm p-8 mb-10"
              >
                {/* Contract type selector */}
                <div className="mb-6">
                  <label className="block text-sm font-bold mb-1">
                    {ui.contractTypeLabel}
                  </label>
                  <select
                    value={typeChosen ? contractType : ""}
                    onChange={(e) => handleContractTypeChange(e.target.value)}
                    className="w-full md:w-1/2 border border-[#DCD7C9] rounded-md px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#9C7A3C]/30 focus:border-[#9C7A3C]"
                  >
                    <option value="" disabled hidden>
                      {PICK_CONTRACT_TYPE_TEXT[lang]}
                    </option>
                    {CONTRACT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label[lang]}
                      </option>
                    ))}
                  </select>
                </div>

                {typeChosen && (
                <>
                {/* Ngôn ngữ hợp đồng & ghi chú pháp luật Nhật Bản */}
                <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                  <div>
                    <label className="block text-sm font-bold mb-1 text-[#1C2333]">
                      Ngôn ngữ hợp đồng / Contract Language
                    </label>
                    <select
                      value={contractLangMode}
                      onChange={(e) => {
                        const val = e.target.value as "vi" | "vi_en" | "vi_ja";
                        setContractLangMode(val);
                        if (val === "vi_ja") setIncludeJpNotes(true);
                      }}
                      className="w-full border border-[#DCD7C9] rounded-md px-3 py-2 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#9C7A3C]/30 focus:border-[#9C7A3C]"
                    >
                      <option value="vi">Tiếng Việt (Chuẩn pháp luật VN)</option>
                      <option value="vi_en">Song ngữ Việt - Anh (Vietnamese - English)</option>
                      <option value="vi_ja">Song ngữ Việt - Nhật (ベトナム語・日本語)</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-[#3B4252] pb-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={contractLangMode === "vi_ja" ? true : includeJpNotes}
                      disabled={contractLangMode === "vi_ja"}
                      onChange={(e) => setIncludeJpNotes(e.target.checked)}
                      className="h-4 w-4 accent-[#9C7A3C]"
                    />
                    <span>Kèm ghi chú điểm khác biệt với pháp luật Nhật Bản (日本法との相違点)</span>
                  </label>
                </div>

                {/* Mẫu hợp đồng đã lưu (cá nhân hóa theo tài khoản) */}
                <div className="mb-6 rounded-md border border-[#DCD7C9] bg-[#FAF8F3] p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <FileSignature size={16} className="text-[#9C7A3C]" />
                    <span className="text-sm font-semibold text-[#1C2333]">
                      {tt.title}
                    </span>
                  </div>
                  <p className="text-xs text-[#5B6472] mb-3">{tt.hint}</p>

                  {savedTemplates.length > 0 && (
                    <div className="flex flex-col md:flex-row gap-2 mb-3">
                      <select
                        value={selectedTemplateId}
                        onChange={(e) => {
                          const v = e.target.value === "" ? "" : Number(e.target.value);
                          setSelectedTemplateId(v);
                          const t = savedTemplates.find((x) => x.id === v);
                          if (t) setTemplateName(t.name);
                        }}
                        className="flex-1 border border-[#DCD7C9] rounded-md px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#9C7A3C]/30 focus:border-[#9C7A3C]"
                      >
                        <option value="">{tt.none}</option>
                        {savedTemplates.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleUseTemplate}
                        disabled={selectedTemplateId === "" || templateBusy}
                        className="px-4 py-2 rounded-md bg-[#16213E] hover:bg-[#0E1629] text-white text-sm font-medium disabled:opacity-50 transition"
                      >
                        {tt.use}
                      </button>
                    </div>
                  )}

                  <div className="flex flex-col md:flex-row gap-2">
                    <input
                      value={templateName}
                      onChange={(e) => setTemplateName(e.target.value)}
                      placeholder={tt.namePlaceholder}
                      maxLength={255}
                      className="flex-1 border border-[#DCD7C9] rounded-md px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#9C7A3C]/30 focus:border-[#9C7A3C]"
                    />
                    <button
                      type="button"
                      onClick={handleSaveTemplateNew}
                      disabled={templateBusy || loadingFields}
                      className="px-4 py-2 rounded-md border border-[#9C7A3C] text-[#9C7A3C] hover:bg-[#9C7A3C]/10 text-sm font-medium disabled:opacity-50 transition"
                    >
                      {tt.saveNew}
                    </button>
                  </div>

                  {selectedTemplateId !== "" && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      <button
                        type="button"
                        onClick={handleUpdateTemplate}
                        disabled={templateBusy}
                        className="px-3 py-1.5 rounded-md border border-[#DCD7C9] bg-white text-sm hover:border-[#9C7A3C] disabled:opacity-50 transition"
                      >
                        {tt.update}
                      </button>
                      <button
                        type="button"
                        onClick={handleRenameTemplate}
                        disabled={templateBusy}
                        className="px-3 py-1.5 rounded-md border border-[#DCD7C9] bg-white text-sm hover:border-[#9C7A3C] disabled:opacity-50 transition"
                      >
                        {tt.rename}
                      </button>
                      <button
                        type="button"
                        onClick={handleDeleteTemplate}
                        disabled={templateBusy}
                        className="px-3 py-1.5 rounded-md border border-red-200 bg-white text-sm text-red-600 hover:bg-red-50 disabled:opacity-50 transition"
                      >
                        {tt.del}
                      </button>
                    </div>
                  )}

                  {templateMsg && (
                    <p
                      className={`text-sm mt-2 ${
                        templateMsg.kind === "ok" ? "text-green-700" : "text-red-600"
                      }`}
                    >
                      {templateMsg.text}
                    </p>
                  )}
                </div>

                {loadingFields && (
                  <p className="text-[#5B6472] text-sm flex items-center gap-2 mb-4">
                    <Loader2 size={16} className="animate-spin" />
                    {ui.loadingFieldsText}
                  </p>
                )}

                {fieldsError && !loadingFields && (
                  <p className="text-red-600 text-sm mb-4">{fieldsError}</p>
                )}

                {!loadingFields && !fieldsError && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {currentFields.map((key, index) => {
                      const isFirstPartyAField =
                        key.startsWith("PARTY_A_") &&
                        (index === 0 ||
                          !currentFields[index - 1].startsWith("PARTY_A_"));
                      const isSigningInfoField = key === "SIGNING_DATE";
                      const isFirstPartyBField =
                        key.startsWith("PARTY_B_") &&
                        (index === 0 ||
                          !currentFields[index - 1].startsWith("PARTY_B_"));
                      const isLastPartyAField =
                        key.startsWith("PARTY_A_") &&
                        (index === currentFields.length - 1 ||
                          !currentFields[index + 1].startsWith("PARTY_A_"));
                      const isLastPartyBField =
                        key.startsWith("PARTY_B_") &&
                        (index === currentFields.length - 1 ||
                          !currentFields[index + 1].startsWith("PARTY_B_"));

                      const Icon = iconForField(key);

                      const fieldEl = LONG_TEXT_FIELDS.has(key) ? (
                        <div className="md:col-span-2">
                          <label className="block text-sm font-medium mb-1">
                            {labelForField(key, contractType, fieldLabelsFromApi, lang)}
                          </label>
                          <div className="relative">
                            <Icon
                              size={16}
                              className="absolute left-3 top-3 text-[#9C7A3C]/70 pointer-events-none"
                            />
                            <textarea
                              value={form[key] || ""}
                              onChange={(e) =>
                                handleChange(key, e.target.value)
                              }
                              rows={3}
                              className="w-full border border-[#DCD7C9] rounded-md pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#9C7A3C]/30 focus:border-[#9C7A3C]"
                            />
                          </div>
                        </div>
                      ) : (
                        <div>
                          <label className="block text-sm font-medium mb-1">
                            {labelForField(key, contractType, fieldLabelsFromApi, lang)}
                          </label>
                          <div className="relative">
                            <Icon
                              size={16}
                              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9C7A3C]/70 pointer-events-none"
                            />
                            <input
                              value={form[key] || ""}
                              onChange={(e) =>
                                handleChange(key, e.target.value)
                              }
                              placeholder={NUMERIC_HINT_FIELDS[key]?.[lang]}
                              className="w-full border border-[#DCD7C9] rounded-md pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#9C7A3C]/30 focus:border-[#9C7A3C]"
                            />
                          </div>
                        </div>
                      );

                      return (
                        <Fragment key={key}>
                          {isSigningInfoField && (
                            <div className="md:col-span-2 flex items-center gap-2 pb-1">
                              <Calendar size={16} className="text-[#9C7A3C]" />
                              <span className="text-xs font-semibold tracking-wide uppercase text-[#9C7A3C]">
                                {ui.signingInfoHeader}
                              </span>
                            </div>
                          )}
                          {isFirstPartyAField && (
                            <div className="md:col-span-2 flex items-center gap-2 pt-2 pb-1 border-t border-[#DCD7C9] first:border-t-0 first:pt-0">
                              <Building2
                                size={16}
                                className="text-[#9C7A3C]"
                              />
                              <span className="text-xs font-semibold tracking-wide uppercase text-[#9C7A3C]">
                                {ui.partyAHeader}
                              </span>
                            </div>
                          )}
                          {isFirstPartyBField && (
                            <div className="md:col-span-2 flex items-center gap-2 pt-4 pb-1 border-t border-[#DCD7C9]">
                              <User size={16} className="text-[#9C7A3C]" />
                              <span className="text-xs font-semibold tracking-wide uppercase text-[#9C7A3C]">
                                {ui.partyBHeader}
                              </span>
                            </div>
                          )}
                          {fieldEl}
                          {isLastPartyAField && (
                            <div className="md:col-span-2 -mt-1">
                              <label className="flex items-center gap-2 text-sm text-[#5B6472] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={savePartyA}
                                  onChange={(e) =>
                                    setSavePartyA(e.target.checked)
                                  }
                                  className="rounded border-[#DCD7C9] text-[#16213E] focus:ring-[#9C7A3C]"
                                />
                                {ui.savePartyACheckbox}
                              </label>
                            </div>
                          )}
                          {isLastPartyBField && (
                            <div className="md:col-span-2 -mt-1">
                              <label className="flex items-center gap-2 text-sm text-[#5B6472] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={savePartyB}
                                  onChange={(e) =>
                                    setSavePartyB(e.target.checked)
                                  }
                                  className="rounded border-[#DCD7C9] text-[#16213E] focus:ring-[#9C7A3C]"
                                />
                                {ui.savePartyBCheckbox}
                              </label>
                            </div>
                          )}
                        </Fragment>
                      );
                    })}
                  </div>
                )}

                {genError && (
                  <p className="text-red-600 text-sm mt-4">{genError}</p>
                )}

                <button
                  type="submit"
                  disabled={generating || loadingFields || !!fieldsError}
                  className="mt-6 bg-[#16213E] hover:bg-[#0E1629] text-white px-8 py-3 rounded-md font-medium disabled:opacity-50 flex items-center gap-2 transition"
                >
                  {generating && (
                    <Loader2 size={18} className="animate-spin" />
                  )}
                  {generating ? ui.generatingBtn : ui.createBtn}
                </button>
                </>
                )}
              </form>

              {/* Just-generated result */}
              {lastContract && (
                <div className="bg-white rounded-lg border border-[#DCD7C9] shadow-sm p-6 mb-10">
                  <h3 className="text-xl font-semibold mb-4 text-[#1C2333]">
                    {ui.justGeneratedTitle(lastContract.file_name)}
                  </h3>
                  <div className="bg-[#FAF8F3] rounded-md border border-[#DCD7C9] p-4 text-sm whitespace-pre-wrap max-h-96 overflow-y-auto">
                    {renderBoldText(lastContract.analysis_result)}
                  </div>
                  <div className="flex gap-3 mt-4">
                    <button
                      onClick={() =>
                        downloadContractDocx(
                          lastContract.id,
                          lastContract.file_name
                        )
                      }
                      className="border border-[#DCD7C9] rounded-md px-4 py-2 text-sm hover:bg-[#FAF8F3] transition"
                    >
                      {ui.downloadDocx}
                    </button>
                    <button
                      onClick={() =>
                        downloadContractPdf(
                          lastContract.id,
                          lastContract.file_name
                        )
                      }
                      className="border border-[#DCD7C9] rounded-md px-4 py-2 text-sm hover:bg-[#FAF8F3] transition"
                    >
                      {ui.downloadPdf}
                    </button>
                  </div>
                </div>
              )}

              {/* Contract list */}
              <div>
                <h3 className="text-2xl font-semibold mb-4 text-[#1C2333]">
                  {ui.myContractsTitle}
                </h3>

                {loadingList && (
                  <p className="text-[#5B6472]">{ui.loadingText}</p>
                )}

                {!loadingList && contracts.length === 0 && (
                  <p className="text-[#5B6472]">{ui.noContracts}</p>
                )}

                <div className="space-y-3">
                  {contracts.map((c) => (
                    <div
                      key={c.id}
                      className="bg-white rounded-md border border-[#DCD7C9] p-4 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#9C7A3C]/10 border border-[#9C7A3C]/30">
                          <FileSignature size={16} className="text-[#9C7A3C]" />
                        </span>
                        <div>
                          <div className="font-medium">
                            {CONTRACT_TYPES.find((t) => t.value === c.file_name)
                              ?.label[lang] || c.file_name}
                          </div>
                          <div className="text-sm text-[#5B6472]">
                            {new Date(c.created_at).toLocaleString(LOCALE_MAP[lang])}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() =>
                            downloadContractDocx(c.id, c.file_name)
                          }
                          className="border border-[#DCD7C9] rounded-md px-3 py-1.5 text-sm hover:bg-[#FAF8F3] transition"
                        >
                          {ui.docxBtn}
                        </button>
                        <button
                          onClick={() =>
                            downloadContractPdf(c.id, c.file_name)
                          }
                          className="border border-[#DCD7C9] rounded-md px-3 py-1.5 text-sm hover:bg-[#FAF8F3] transition"
                        >
                          {ui.pdfBtn}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : tab === "review" ? (
            <>
              <div className="mb-10">
                <div className="flex items-center gap-3 mb-3">
                  <Scale size={28} className="text-[#9C7A3C]" strokeWidth={1.5} />
                  <h2 className="text-4xl font-semibold text-[#1C2333] tracking-tight">
                    {ui.reviewTitle}
                  </h2>
                </div>
                <p className="text-[#5B6472] text-lg">{ui.reviewSubtitle}</p>
              </div>

              {reviewBlockedForFree && (
                <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-md p-4 mb-6 text-sm">
                  {ui.reviewBlockedFree}
                </div>
              )}

              {!reviewBlockedForFree && reviewLimitReached && (
                <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-md p-4 mb-6 text-sm">
                  {ui.reviewLimitReached}
                </div>
              )}

              {/* Upload form */}
              <form
                onSubmit={handleReview}
                className="bg-white rounded-lg border border-[#DCD7C9] shadow-sm p-8 mb-10"
              >
                <label className="block text-sm font-medium mb-2">
                  {ui.chooseFileLabel}
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx"
                  onChange={handleFileChange}
                  disabled={reviewBlockedForFree || reviewLimitReached}
                  className="block w-full text-sm border rounded-lg px-3 py-2 bg-white disabled:opacity-50"
                />

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleTrySampleContract}
                    disabled={reviewBlockedForFree || reviewLimitReached || loadingSample || classifying || reviewing}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#9C7A3C] bg-[#FAF8F3] px-3 py-1.5 text-xs font-medium text-[#16213E] hover:bg-[#EFECE3] disabled:opacity-50"
                  >
                    {loadingSample ? <Loader2 size={14} className="animate-spin" /> : <FileText size={14} />}
                    {lang === "vi"
                      ? "Thử với Hợp đồng mẫu (không cần tải file thật)"
                      : lang === "ja"
                      ? "サンプル契約書で試す（実ファイルのアップロード不要）"
                      : lang === "zh"
                      ? "使用示例合同试用（无需上传真实文件）"
                      : lang === "ko"
                      ? "샘플 계약서로 체험하기 (실제 파일 업로드 불필요)"
                      : "Try with Sample Contract (no real file needed)"}
                  </button>
                  {selectedFile && (
                    <span className="text-xs text-[#5B6472]">
                      {selectedFile.name}
                    </span>
                  )}
                </div>

                <div className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 leading-relaxed">
                  {lang === "vi"
                    ? "Lưu ý bảo mật dữ liệu: Tính năng tự động ẩn thông tin cá nhân/bí mật kinh doanh (masking) hiện chưa khả dụng. Vui lòng xóa hoặc che các thông tin nhạy cảm (CCCD, số tài khoản, bí mật thương mại) trước khi tải hợp đồng thật lên."
                    : lang === "ja"
                    ? "個人情報・機密情報の注意：自動マスキング機能はまだ利用できません。実際の契約書をアップロードする前に、個人情報（身分証番号、口座番号、営業秘密など）を削除または伏せてください。"
                    : lang === "zh"
                    ? "数据隐私提示：自动脱敏功能尚未上线。上传真实合同前，请先删除或遮蔽个人身份信息、银行账号及商业机密。"
                    : lang === "ko"
                    ? "개인정보 보호 안내: 자동 마스킹 기능이 아직 준비되지 않았습니다. 실제 계약서를 업로드하기 전에 주민등록번호, 계좌번호, 영업비밀 등 민감 정보를 삭제하거나 가려 주세요."
                    : "Privacy notice: Automatic data masking is not available yet. Please remove or redact personal IDs, bank details, and trade secrets before uploading a real contract."}
                </div>

                {/* Bước xác nhận loại hợp đồng — chạy TRƯỚC khi review
                    đầy đủ, để tránh áp nhầm khung pháp lý của loại hợp
                    đồng khác (vd hợp đồng mua bán quyền sử dụng đất bị
                    review theo khung mua bán hàng hóa). */}
                {selectedFile && (
                  <div className="mt-4 border border-[#DCD7C9] rounded-md p-4 bg-[#FAF8F3]">
                    {classifying && (
                      <div className="flex items-center gap-2 text-sm text-[#5B6472]">
                        <Loader2 size={16} className="animate-spin" />
                        {lang === "vi"
                          ? "Đang nhận diện loại hợp đồng..."
                          : lang === "ja"
                          ? "契約書の種類を判定しています..."
                          : lang === "zh"
                          ? "正在识别合同类型..."
                          : lang === "ko"
                          ? "계약서 유형을 판별하고 있습니다..."
                          : "Detecting contract type..."}
                      </div>
                    )}

                    {!classifying && classifyError && (
                      <p className="text-sm text-amber-700">
                        {classifyError}
                      </p>
                    )}

                    {!classifying && classifyResult && (
                      <div>
                        {classifyResult.title_mismatch && (
                          <div className="bg-amber-50 border border-amber-300 text-amber-900 rounded-md p-3 mb-3 text-sm">
                            <strong>
                              {lang === "vi"
                                ? "Cảnh báo:"
                                : lang === "ja"
                                ? "警告："
                                : lang === "zh"
                                ? "警告："
                                : lang === "ko"
                                ? "경고:"
                                : "Warning:"}
                            </strong>{" "}
                            {lang === "vi"
                              ? `Tên hợp đồng ghi trong file${classifyResult.title_in_document ? ` ("${classifyResult.title_in_document}")` : ""} có thể KHÔNG khớp với bản chất nội dung.`
                              : lang === "ja"
                              ? `ファイル内の契約書タイトル${classifyResult.title_in_document ? `（「${classifyResult.title_in_document}」）` : ""}は、実際の内容と一致しない可能性があります。`
                              : lang === "zh"
                              ? `文件中的合同名称${classifyResult.title_in_document ? `（“${classifyResult.title_in_document}”）` : ""}可能与实质内容不符。`
                              : lang === "ko"
                              ? `파일에 기재된 계약서 제목${classifyResult.title_in_document ? `("${classifyResult.title_in_document}")` : ""}이 실제 내용과 일치하지 않을 수 있습니다.`
                              : `The contract title in the file${classifyResult.title_in_document ? ` ("${classifyResult.title_in_document}")` : ""} may NOT match its actual substance.`}{" "}
                            {classifyResult.reason}
                          </div>
                        )}

                        <label className="block text-sm font-medium mb-1 text-[#1C2333]">
                          {lang === "vi" ? (
                            <>
                              Hệ thống nhận diện đây là:{" "}
                              <span className="font-semibold">
                                {reviewContractTypeLabel(classifyResult.contract_type, classifyResult.type_label, lang)}
                              </span>
                              . Bạn có xác nhận không?
                            </>
                          ) : lang === "ja" ? (
                            <>
                              検出された契約書の種類：{" "}
                              <span className="font-semibold">
                                {reviewContractTypeLabel(classifyResult.contract_type, classifyResult.type_label, lang)}
                              </span>
                              。こちらでよろしいですか？
                            </>
                          ) : lang === "zh" ? (
                            <>
                              系统识别为：{" "}
                              <span className="font-semibold">
                                {reviewContractTypeLabel(classifyResult.contract_type, classifyResult.type_label, lang)}
                              </span>
                              。请确认是否正确？
                            </>
                          ) : lang === "ko" ? (
                            <>
                              시스템이 판별한 계약 유형:{" "}
                              <span className="font-semibold">
                                {reviewContractTypeLabel(classifyResult.contract_type, classifyResult.type_label, lang)}
                              </span>
                              . 맞는지 확인해 주세요.
                            </>
                          ) : (
                            <>
                              Detected contract type:{" "}
                              <span className="font-semibold">
                                {reviewContractTypeLabel(classifyResult.contract_type, classifyResult.type_label, lang)}
                              </span>
                              . Please confirm?
                            </>
                          )}
                        </label>
                        <p className="text-xs text-[#5B6472] mb-2">
                          {lang === "vi"
                            ? "Nếu không đúng, vui lòng chọn lại loại hợp đồng chính xác trước khi phân tích."
                            : lang === "ja"
                            ? "異なる場合は、分析前に正しい契約書の種類を選択してください。"
                            : lang === "zh"
                            ? "如果不准确，请在分析前重新选择正确的合同类型。"
                            : lang === "ko"
                            ? "정확하지 않은 경우 분석 전에 올바른 계약 유형을 다시 선택해 주세요."
                            : "If incorrect, please select the right contract type before analyzing."}
                        </p>

                        <select
                          value={confirmedContractType ?? ""}
                          onChange={(e) =>
                            setConfirmedContractType(e.target.value)
                          }
                          className="w-full sm:w-auto border border-[#DCD7C9] rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#9C7A3C]/30 focus:border-[#9C7A3C]"
                        >
                          {Object.entries(classifyResult.valid_types).map(
                            ([key, label]) => (
                              <option key={key} value={key}>
                                {reviewContractTypeLabel(key, label, lang)}
                              </option>
                            )
                          )}
                        </select>
                      </div>
                    )}
                  </div>
                )}

                {/* Bên đại diện (BẮT BUỘC) + ưu tiên luật / nơi giải quyết
                    tranh chấp: review đứng trên lập trường của bên được chọn. */}
                {selectedFile && (
                  <div className="mt-6 pt-6 border-t border-[#DCD7C9]">
                    <label className="block text-sm font-medium mb-1 text-[#1C2333]">
                      {lang === "vi"
                        ? "Bạn đại diện bên nào? (bắt buộc)"
                        : lang === "ja"
                        ? "どちらの当事者を代理しますか？（必須）"
                        : lang === "zh"
                        ? "您代表哪一方？（必填）"
                        : lang === "ko"
                        ? "어느 당사자를 대리하시나요? (필수)"
                        : "Which party do you represent? (required)"}
                    </label>
                    <p className="text-xs text-[#5B6472] mb-2">
                      {lang === "vi"
                        ? "Đánh giá và mọi đề xuất chỉnh sửa sẽ đứng trên lập trường của bên bạn chọn. Chọn trung lập nếu bạn không đại diện bên nào."
                        : lang === "ja"
                        ? "リスク評価および修正提案は選択した当事者の立場で行われます。特定の当事者を代理しない場合は「中立」を選択してください。"
                        : lang === "zh"
                        ? "评估和所有修改建议都将站在您所选一方的立场上进行。如不代表任何一方，请选择中立。"
                        : lang === "ko"
                        ? "검토 및 모든 수정 제안은 선택한 당사자의 입장에서 작성됩니다. 어느 쪽도 대리하지 않으면 중립을 선택하세요."
                        : "The review and every proposed change will be made from this party's point of view. Choose neutral if you do not represent either side."}
                    </p>
                    <select
                      value={partyChoice}
                      onChange={(e) => setPartyChoice(e.target.value)}
                      className="w-full sm:w-auto border border-[#DCD7C9] rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#9C7A3C]/30 focus:border-[#9C7A3C]"
                    >
                      <option value="" disabled>
                        {lang === "vi"
                          ? "— Chọn bên bạn đại diện —"
                          : lang === "ja"
                          ? "— 代理する当事者を選択 —"
                          : lang === "zh"
                          ? "— 请选择您代表的一方 —"
                          : lang === "ko"
                          ? "— 대리할 당사자 선택 —"
                          : "— Select a party —"}
                      </option>
                      {(classifyResult?.parties ?? []).map((p) => {
                        const value = `${p.role} – ${p.name}`;
                        return (
                          <option key={value} value={value}>
                            {value}
                          </option>
                        );
                      })}
                      <option value="__custom__">
                        {lang === "vi"
                          ? "Khác (tự nhập tên bên)"
                          : lang === "ja"
                          ? "その他（当事者名を手入力）"
                          : lang === "zh"
                          ? "其他（手动输入名称）"
                          : lang === "ko"
                          ? "기타 (당사자 이름 직접 입력)"
                          : "Other (enter the party name)"}
                      </option>
                      <option value="neutral">
                        {lang === "vi"
                          ? "Trung lập (không đại diện bên nào)"
                          : lang === "ja"
                          ? "中立（どちらの当事者も代理しない）"
                          : lang === "zh"
                          ? "中立（不代表任何一方）"
                          : lang === "ko"
                          ? "중립 (어느 쪽도 대리하지 않음)"
                          : "Neutral (no party)"}
                      </option>
                    </select>
                    {!classifying && (classifyResult?.parties ?? []).length === 0 && (
                      <p className="text-xs text-[#5B6472] mt-2">
                        {lang === "vi"
                          ? "Hệ thống chưa nhận diện được các bên từ phần mở đầu hợp đồng. Hãy nhập tên bên bạn đại diện ở ô bên dưới (vd: \"Bên A – Công ty TNHH ABC\"), hoặc chọn Trung lập."
                          : lang === "ja"
                          ? "契約書冒頭から当事者を自動検出できませんでした。下の欄に代理する当事者名を入力するか（例：「甲 – ABC株式会社」）、中立を選択してください。"
                          : lang === "zh"
                          ? "系统未能从合同开头识别出各方。请在下方输入您代表的一方名称（例如：“甲方 – ABC有限公司”），或选择中立。"
                          : lang === "ko"
                          ? "계약서 서두에서 당사자를 자동 인식하지 못했습니다. 아래 입력란에 대리할 당사자명을 입력하거나(예: \"갑 – ABC 유한회사\"), 중립을 선택해 주세요."
                          : "The system could not detect the parties from the opening of this contract. Type the party you represent below (e.g. \"Party A – ABC Co., Ltd\"), or choose Neutral."}
                      </p>
                    )}
                    {partyChoice === "__custom__" && (
                      <input
                        type="text"
                        value={customParty}
                        onChange={(e) => setCustomParty(e.target.value)}
                        maxLength={120}
                        placeholder={
                          lang === "vi"
                            ? "vd: Bên A – Công ty TNHH ABC"
                            : lang === "ja"
                            ? "例：甲 – ABC株式会社"
                            : lang === "zh"
                            ? "例如：甲方 – ABC有限公司"
                            : lang === "ko"
                            ? "예: 갑 – ABC 유한회사"
                            : "e.g. Party A – ABC Co., Ltd"
                        }
                        className="mt-2 w-full border border-[#DCD7C9] rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#9C7A3C]/30 focus:border-[#9C7A3C]"
                      />
                    )}
                    {!representedPartyValue && (
                      <p className="text-xs text-amber-700 mt-2">
                        {lang === "vi"
                          ? "Vui lòng chọn bên bạn đại diện trước khi phân tích."
                          : lang === "ja"
                          ? "分析前に代理する当事者を選択してください。"
                          : lang === "zh"
                          ? "分析前请先选择您代表的一方。"
                          : lang === "ko"
                          ? "분석 전에 대리할 당사자를 선택해 주세요."
                          : "Please select the party you represent before analysing."}
                      </p>
                    )}

                    <label className="block text-sm font-medium mt-5 mb-1 text-[#1C2333]">
                      {lang === "vi"
                        ? "Ưu tiên luật áp dụng / nơi giải quyết tranh chấp (hợp đồng có yếu tố nước ngoài)"
                        : lang === "ja"
                        ? "準拠法・紛争解決地の優先設定（国際契約向け）"
                        : lang === "zh"
                        ? "适用法律/争议解决地偏好（涉外合同）"
                        : lang === "ko"
                        ? "준거법 / 분쟁 해결지 우선순위 (국제 계약)"
                        : "Governing law / dispute forum (cross-border contracts)"}
                    </label>
                    <select
                      value={lawPreference}
                      onChange={(e) =>
                        setLawPreference(e.target.value as LawPreference)
                      }
                      className="w-full sm:w-auto border border-[#DCD7C9] rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#9C7A3C]/30 focus:border-[#9C7A3C]"
                    >
                      <option value="keep">
                        {lang === "vi"
                          ? "Giữ nguyên lựa chọn hiện có trong hợp đồng"
                          : lang === "ja"
                          ? "契約書内の既存の選択を維持する"
                          : lang === "zh"
                          ? "保留合同中的现有约定"
                          : lang === "ko"
                          ? "계약서에 기재된 기존 선택 유지"
                          : "Keep what the parties chose"}
                      </option>
                      <option value="vn">
                        {lang === "vi"
                          ? "Ưu tiên luật Việt Nam"
                          : lang === "ja"
                          ? "ベトナム法を優先する"
                          : lang === "zh"
                          ? "优先适用越南法律"
                          : lang === "ko"
                          ? "베트남 법 우선 적용"
                          : "Vietnamese law"}
                      </option>
                      <option value="counterparty">
                        {lang === "vi"
                          ? "Chấp nhận luật của bên kia"
                          : lang === "ja"
                          ? "相手方の準拠法を受け入れる"
                          : lang === "zh"
                          ? "接受对方国家的法律"
                          : lang === "ko"
                          ? "상대방 국가의 법 수용"
                          : "Counterparty's law"}
                      </option>
                      <option value="neutral">
                        {lang === "vi"
                          ? "Luật và trọng tài trung lập"
                          : lang === "ja"
                          ? "中立的な準拠法および仲裁"
                          : lang === "zh"
                          ? "中立法律与仲裁"
                          : lang === "ko"
                          ? "중립적 준거법 및 중재"
                          : "Neutral law and arbitration"}
                      </option>
                    </select>
                  </div>
                )}

                {selectedFile && user && user.plan !== "FREE" && (
                  <div className="mt-6 pt-6 border-t border-[#DCD7C9]">
                    <label className="block text-sm font-medium mb-1 text-[#1C2333]">
                      {lang === "vi"
                        ? "Mức độ review"
                        : lang === "ja"
                        ? "レビュー深度"
                        : lang === "zh"
                        ? "审查深度"
                        : lang === "ko"
                        ? "검토 깊이"
                        : "Review depth"}
                    </label>
                    <select
                      value={reviewDepth}
                      onChange={(e) =>
                        setReviewDepth(e.target.value as "standard" | "deep")
                      }
                      className="w-full sm:w-auto border border-[#DCD7C9] rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#9C7A3C]/30 focus:border-[#9C7A3C]"
                    >
                      <option value="standard">
                        {lang === "vi"
                          ? "Tiêu chuẩn"
                          : lang === "ja"
                          ? "標準"
                          : lang === "zh"
                          ? "标准"
                          : lang === "ko"
                          ? "표준"
                          : "Standard"}
                      </option>
                      <option value="deep">
                        {lang === "vi"
                          ? "Review sâu (mô hình mạnh hơn, chậm hơn)"
                          : lang === "ja"
                          ? "詳細レビュー（高精度モデル・処理時間やや長め）"
                          : lang === "zh"
                          ? "深度审查（更强模型，耗时稍长）"
                          : lang === "ko"
                          ? "심층 검토 (고성능 모델, 시간 다소 소요)"
                          : "Deep (stronger model, slower)"}
                      </option>
                    </select>
                  </div>
                )}

                <div className="mt-6 pt-6 border-t border-[#DCD7C9]">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium text-[#1C2333]">
                      {ui.reviewRequestLabel}
                    </label>
                    {reviewPrefsSaved && (
                      <span className="text-xs text-[#9C7A3C]">
                        {ui.savedAsDefault}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#5B6472] mb-3">
                    {ui.reviewRequestDesc}
                  </p>

                  <div className="flex flex-wrap gap-2 mb-3">
                    {REVIEW_GOAL_PRESETS.map((goal) => (
                      <button
                        key={goal.value}
                        type="button"
                        onClick={() => toggleReviewGoal(goal.value)}
                        className={`px-3 py-1.5 rounded-full text-xs border transition ${
                          reviewGoals.includes(goal.value)
                            ? "bg-[#16213E] text-white border-[#16213E]"
                            : "bg-white text-[#5B6472] border-[#DCD7C9] hover:bg-[#FAF8F3]"
                        }`}
                      >
                        {goal.label[lang]}
                      </button>
                    ))}
                  </div>

                  <textarea
                    value={reviewInstructions}
                    onChange={(e) => {
                      setReviewPrefsSaved(false);
                      setReviewInstructions(e.target.value);
                    }}
                    placeholder={ui.instructionsPlaceholder}
                    rows={3}
                    className="w-full border border-[#DCD7C9] rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#9C7A3C]/30 focus:border-[#9C7A3C]"
                  />

                  <button
                    type="button"
                    onClick={handleSaveReviewPrefs}
                    disabled={savingReviewPrefs}
                    className="mt-3 border border-[#DCD7C9] rounded-md px-3 py-1.5 text-xs hover:bg-[#FAF8F3] transition disabled:opacity-50"
                  >
                    {savingReviewPrefs ? ui.savingBtn : ui.saveDefaultBtn}
                  </button>
                </div>

                {reviewError && (
                  <p className="text-red-600 text-sm mt-4">{reviewError}</p>
                )}

                <button
                  type="submit"
                  disabled={
                    reviewing ||
                    !selectedFile ||
                    classifying ||
                    !representedPartyValue ||
                    reviewBlockedForFree ||
                    reviewLimitReached
                  }
                  className="mt-6 bg-[#16213E] hover:bg-[#0E1629] text-white px-8 py-3 rounded-md font-medium disabled:opacity-50 flex items-center gap-2 transition"
                >
                  {reviewing ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Upload size={18} />
                  )}
                  {reviewing ? ui.analyzingBtn : ui.analyzeBtn}
                </button>
                {reviewing && (
                  <p className="text-[#5B6472] text-sm mt-3">
                    {ui.analyzingHint}
                  </p>
                )}
              </form>

              {/* Just-reviewed result */}
              {lastReview && (
                <div className="bg-white rounded-lg border border-[#DCD7C9] shadow-sm p-6 mb-10">
                  <h3 className="text-xl font-semibold mb-4 text-[#1C2333]">
                    {ui.resultTitle(lastReview.original_filename)}
                  </h3>

                  {lastReview.title_mismatch_warning && (
                    <div className="bg-amber-50 border border-amber-300 text-amber-900 rounded-md p-3 mb-4 text-sm">
                      <strong>
                        {lang === "vi"
                          ? "Cảnh báo:"
                          : lang === "ja"
                          ? "警告："
                          : lang === "zh"
                          ? "警告："
                          : lang === "ko"
                          ? "경고:"
                          : "Warning:"}
                      </strong>{" "}
                      {lastReview.title_mismatch_warning}
                    </div>
                  )}

                  <div className="flex gap-2 mb-4">
                    <button
                      onClick={() => setReviewResultTab("analysis")}
                      className={`px-4 py-2 rounded-lg text-sm font-medium ${
                        reviewResultTab === "analysis"
                          ? "bg-[#16213E] text-white"
                          : "bg-[#FAF8F3] text-[#5B6472] hover:bg-[#F0EDE4] border border-[#DCD7C9]"
                      }`}
                    >
                      {ui.riskTabBtn}
                    </button>
                    <button
                      onClick={() => setReviewResultTab("revised")}
                      disabled={!lastReview.revised_contract_text}
                      className={`px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 ${
                        reviewResultTab === "revised"
                          ? "bg-[#16213E] text-white"
                          : "bg-[#FAF8F3] text-[#5B6472] hover:bg-[#F0EDE4] border border-[#DCD7C9]"
                      }`}
                    >
                      {ui.revisedTabBtn}
                    </button>
                    <button
                      onClick={() => setReviewResultTab("diff")}
                      disabled={!lastReview.revised_contract_text}
                      className={`px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 ${
                        reviewResultTab === "diff"
                          ? "bg-[#16213E] text-white"
                          : "bg-[#FAF8F3] text-[#5B6472] hover:bg-[#F0EDE4] border border-[#DCD7C9]"
                      }`}
                    >
                      {ui.diffTabBtn}
                    </button>
                    <button
                      onClick={() => setReviewResultTab("chat")}
                      className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 ${
                        reviewResultTab === "chat"
                          ? "bg-[#16213E] text-white"
                          : "bg-[#FAF8F3] text-[#5B6472] hover:bg-[#F0EDE4] border border-[#DCD7C9]"
                      }`}
                    >
                      <Bot size={14} />
                      {lang === "vi"
                        ? "Hỏi đáp"
                        : lang === "ja"
                        ? "Q&A"
                        : lang === "zh"
                        ? "问答"
                        : lang === "ko"
                        ? "질의응답"
                        : "Q&A"}
                    </button>
                  </div>

                  {reviewResultTab === "diff" ? (
                    <>
                      <DiffView
                        originalText={lastReview.extracted_text}
                        revisedText={lastReview.revised_contract_text || ""}
                        lang={lang}
                      />
                      {lastReview.revised_contract_text && (
                        <div className="flex gap-3 mt-4">
                          <button
                            onClick={() =>
                              downloadRevisedContractDocxTrackChanges(
                                lastReview.id
                              )
                            }
                            className="border border-[#DCD7C9] rounded-md px-4 py-2 text-sm hover:bg-[#FAF8F3] transition"
                          >
                            Tải DOCX kèm Track Changes
                          </button>
                          <button
                            onClick={() =>
                              downloadRevisedContractDocxCompare(
                                lastReview.id
                              ).catch(() =>
                                alert(
                                  "Bản so sánh màu chỉ có với hợp đồng review từ file Word (.docx)."
                                )
                              )
                            }
                            className="border border-[#DCD7C9] rounded-md px-4 py-2 text-sm hover:bg-[#FAF8F3] transition"
                          >
                            Tải DOCX so sánh (màu)
                          </button>
                        </div>
                      )}
                    </>
                  ) : reviewResultTab === "chat" ? (
                    <ReviewChat reviewId={lastReview.id} />
                  ) : (
                    <div className="bg-[#FAF8F3] rounded-md border border-[#DCD7C9] p-4 text-sm whitespace-pre-wrap max-h-96 overflow-y-auto">
                      {renderBoldText(
                        reviewResultTab === "analysis"
                          ? lastReview.analysis_result
                          : lastReview.revised_contract_text
                      )}
                    </div>
                  )}

                  {reviewResultTab === "revised" &&
                    lastReview.revised_contract_text && (
                      <div className="flex gap-3 mt-4">
                        <button
                          onClick={() =>
                            downloadRevisedContractDocx(lastReview.id)
                          }
                          className="border border-[#DCD7C9] rounded-md px-4 py-2 text-sm hover:bg-[#FAF8F3] transition"
                        >
                          {ui.downloadDocx}
                        </button>
                        <button
                          onClick={() =>
                            downloadRevisedContractPdf(lastReview.id)
                          }
                          className="border border-[#DCD7C9] rounded-md px-4 py-2 text-sm hover:bg-[#FAF8F3] transition"
                        >
                          {ui.downloadPdf}
                        </button>
                      </div>
                    )}
                </div>
              )}

              {/* Review list */}
              <div>
                <h3 className="text-2xl font-semibold mb-4 text-[#1C2333]">
                  {ui.historyTitle}
                </h3>

                {loadingReviews && (
                  <p className="text-[#5B6472]">{ui.loadingText}</p>
                )}

                {!loadingReviews && reviews.length === 0 && (
                  <p className="text-[#5B6472]">{ui.noReviews}</p>
                )}

                <div className="space-y-3">
                  {reviews.map((r) => (
                    <div
                      key={r.id}
                      className="bg-white rounded-md border border-[#DCD7C9] p-4 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#9C7A3C]/10 border border-[#9C7A3C]/30">
                          <ScanSearch size={16} className="text-[#9C7A3C]" />
                        </span>
                        <div>
                          <div className="font-medium">
                            {r.revised_contract_title || r.original_filename}
                          </div>
                          <div className="text-sm text-[#5B6472]">
                            {new Date(r.created_at).toLocaleString(LOCALE_MAP[lang])}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setLastReview(r);
                            setReviewResultTab("analysis");
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="border border-[#DCD7C9] rounded-md px-3 py-1.5 text-sm hover:bg-[#FAF8F3] transition"
                        >
                          {ui.viewBtn}
                        </button>
                        {r.revised_contract_text && (
                          <>
                            <button
                              onClick={() =>
                                downloadRevisedContractDocx(r.id)
                              }
                              className="border border-[#DCD7C9] rounded-md px-3 py-1.5 text-sm hover:bg-[#FAF8F3] transition"
                            >
                              {ui.docxBtn}
                            </button>
                            <button
                              onClick={() =>
                                downloadRevisedContractPdf(r.id)
                              }
                              className="border border-[#DCD7C9] rounded-md px-3 py-1.5 text-sm hover:bg-[#FAF8F3] transition"
                            >
                              {ui.pdfBtn}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Hero banner */}
              <div className="relative overflow-hidden rounded-lg bg-gradient-to-br from-[#1B2745] to-[#0E1629] text-white p-8 md:p-12 mb-10">
                <div className="relative grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                  <div>
                    <p className="text-[#C6A15C] text-sm font-semibold tracking-wide uppercase mb-3">
                      {ui.heroTag}
                    </p>
                    <h2 className="text-2xl md:text-[28px] font-semibold mb-4 leading-snug">
                      {ui.heroTitle}
                    </h2>
                    <p className="text-slate-300 text-base md:text-lg">{ui.heroSubtitle}</p>
                  </div>
                  <div className="hidden md:block">
                    <img
                      src="/images/hero-illustration.svg"
                      alt={ui.heroTitle}
                      className="w-full max-w-xs mx-auto"
                    />
                  </div>
                </div>
              </div>

              {/* Video hướng dẫn nhanh */}
              <IntroVideoSection lang={lang} variant="dashboard" />

              {/* Tính năng nổi bật */}
              <div className="bg-white rounded-lg border border-[#DCD7C9] shadow-sm p-8 mb-8">
                <h3 className="text-2xl font-semibold mb-5 text-[#1C2333]">
                  {ui.featuresTitle}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                  {ui.featuresList.map((feature, i) => (
                    <div key={i} className="flex items-start gap-2.5">
                      <CheckCircle2
                        size={18}
                        className="text-[#9C7A3C] shrink-0 mt-0.5"
                      />
                      <span className="text-[#1C2333]">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Hướng dẫn Tra cứu pháp lý */}
              {EXTRA_FEATURE_GUIDES[lang]
                .filter((g) => g.id === "legalLookup")
                .map((guide) => (
                  <div key={guide.id} className="bg-white rounded-lg border border-[#DCD7C9] shadow-sm p-8 mb-8">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                      <h3 className="text-2xl font-semibold text-[#1C2333] flex items-center gap-2.5">
                        <Scale size={22} className="text-[#9C7A3C]" strokeWidth={1.75} />
                        {guide.title}
                      </h3>
                      <Link
                        href={guide.href}
                        className="text-sm font-medium text-[#9C7A3C] hover:underline"
                      >
                        {guide.title} →
                      </Link>
                    </div>
                    <p className="text-[#5B6472] mb-6">{guide.desc}</p>
                    <ol className="space-y-5">
                      {guide.steps.map((step, i) => (
                        <li key={i} className="flex gap-4">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#9C7A3C]/50 text-[#9C7A3C] text-sm font-serif font-semibold">
                            {i + 1}
                          </span>
                          <div>
                            <p className="font-medium text-[#1C2333]">{step.title}</p>
                            <p className="text-sm text-[#5B6472] mt-0.5">{step.desc}</p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}

              <div className="bg-white rounded-lg border border-[#DCD7C9] shadow-sm p-8 mb-8">
                <h3 className="text-2xl font-semibold mb-2 text-[#1C2333] flex items-center gap-2.5">
                  <BookOpen size={22} className="text-[#9C7A3C]" strokeWidth={1.75} />
                  {ui.generateSectionTitle}
                </h3>
                <p className="text-[#5B6472] mb-6">{ui.generateSectionDesc}</p>
                <ol className="space-y-5">
                  {ui.generateSteps.map((step, i) => (
                    <li key={i} className="flex gap-4">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#9C7A3C]/50 text-[#9C7A3C] text-sm font-serif font-semibold">
                        {i + 1}
                      </span>
                      <div>
                        <p className="font-medium text-[#1C2333]">{step.title}</p>
                        <p className="text-sm text-[#5B6472] mt-0.5">{step.desc}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="bg-white rounded-lg border border-[#DCD7C9] shadow-sm p-8 mb-8">
                <h3 className="text-2xl font-semibold mb-2 text-[#1C2333] flex items-center gap-2.5">
                  <Scale size={22} className="text-[#9C7A3C]" strokeWidth={1.75} />
                  {ui.reviewSectionTitle}
                </h3>
                <p className="text-[#5B6472] mb-6">{ui.reviewSectionDesc}</p>
                <ol className="space-y-5">
                  {ui.reviewSteps.map((step, i) => (
                    <li key={i} className="flex gap-4">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#9C7A3C]/50 text-[#9C7A3C] text-sm font-serif font-semibold">
                        {i + 1}
                      </span>
                      <div>
                        <p className="font-medium text-[#1C2333]">{step.title}</p>
                        <p className="text-sm text-[#5B6472] mt-0.5">{step.desc}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Hướng dẫn Thư viện điều khoản, Nhắc hạn hợp đồng, Workspace */}
              {EXTRA_FEATURE_GUIDES[lang]
                .filter((g) => g.id !== "legalLookup")
                .map((guide: FeatureGuide) => {
                  const GuideIcon =
                    guide.id === "clauseLibrary"
                      ? BookOpen
                      : guide.id === "deadlines"
                        ? Calendar
                        : guide.id === "dossier"
                          ? FolderKanban
                          : guide.id === "workflows"
                            ? GitBranch
                            : Building2;
                  return (
                    <div key={guide.id} className="bg-white rounded-lg border border-[#DCD7C9] shadow-sm p-8 mb-8">
                      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                        <h3 className="text-2xl font-semibold text-[#1C2333] flex items-center gap-2.5">
                          <GuideIcon size={22} className="text-[#9C7A3C]" strokeWidth={1.75} />
                          {guide.title}
                        </h3>
                        <Link
                          href={guide.href}
                          className="text-sm font-medium text-[#9C7A3C] hover:underline"
                        >
                          {guide.title} →
                        </Link>
                      </div>
                      <p className="text-[#5B6472] mb-6">{guide.desc}</p>
                      <ol className="space-y-5">
                        {guide.steps.map((step, i) => (
                          <li key={i} className="flex gap-4">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#9C7A3C]/50 text-[#9C7A3C] text-sm font-serif font-semibold">
                              {i + 1}
                            </span>
                            <div>
                              <p className="font-medium text-[#1C2333]">{step.title}</p>
                              <p className="text-sm text-[#5B6472] mt-0.5">{step.desc}</p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>
                  );
                })}

              {/* Bảng giá tạm ẩn vì bản này đang chạy demo — bọc trong
                  {false && (...)} thay vì xoá hẳn để dễ bật lại khi mở bán
                  chính thức, chỉ cần đổi `false` thành `true`. */}
              {false && (
                <div className="bg-white rounded-lg border border-[#DCD7C9] shadow-sm p-8 mb-10">
                  <h3 className="text-2xl font-semibold mb-2 text-[#1C2333] flex items-center gap-2.5">
                    <Scale size={22} className="text-[#9C7A3C]" strokeWidth={1.75} />
                    {ui.pricingTitle}
                  </h3>
                  <p className="text-[#5B6472] mb-6">{ui.pricingDesc}</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {[
                      {
                        name: "PRO",
                        monthly: "500.000đ",
                        yearly: "5.000.000đ",
                        savings: ui.proSavings,
                      },
                      {
                        name: "ENTERPRISE",
                        monthly: "1.000.000đ",
                        yearly: "10.000.000đ",
                        savings: ui.entSavings,
                      },
                    ].map((plan) => (
                      <div
                        key={plan.name}
                        className="rounded-md border border-[#DCD7C9] p-6"
                      >
                        <p className="text-sm font-medium text-[#9C7A3C] tracking-wide uppercase mb-1">
                          {ui.planPrefix} {plan.name}
                        </p>
                        <p className="text-3xl font-semibold text-[#1C2333]">
                          {plan.monthly}
                          <span className="text-base font-normal text-[#5B6472]">
                            {" "}
                            {ui.perMonth}
                          </span>
                        </p>
                        <div className="mt-4 pt-4 border-t border-[#DCD7C9]">
                          <p className="text-sm text-[#5B6472]">
                            {ui.yearlySubscribe}
                          </p>
                          <p className="text-xl font-semibold text-[#1C2333]">
                            {plan.yearly}
                            <span className="text-sm font-normal text-[#5B6472]">
                              {" "}
                              {ui.perYear}
                            </span>
                          </p>
                          <p className="text-xs text-[#9C7A3C] mt-1">
                            {plan.savings}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Trợ lý ảo - widget góc dưới bên phải */}
      <div className="fixed bottom-6 right-6 z-50">
        {assistantOpen && (
          <div className="mb-3 w-80 sm:w-96 h-[28rem] bg-white rounded-lg border border-[#DCD7C9] shadow-xl flex flex-col overflow-hidden">
            <div className="bg-[#16213E] text-white px-4 py-3 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#9C7A3C]/20 border border-[#9C7A3C]/50">
                  <Bot size={15} className="text-[#C6A15C]" />
                </span>
                <span className="font-serif font-semibold">
                  {ui.assistantHeaderTitle}
                </span>
              </div>
              <button
                onClick={() => setAssistantOpen(false)}
                className="text-slate-300 hover:text-white"
                aria-label={ui.closeAria}
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAF8F3]">
              {assistantMessages.length === 0 && (
                <p className="text-sm text-[#5B6472]">
                  {ui.assistantGreeting}
                </p>
              )}
              {assistantMessages.map((m, i) => (
                <div
                  key={i}
                  className={`flex items-end gap-2 ${
                    m.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {m.role === "assistant" && (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#9C7A3C]/20 border border-[#9C7A3C]/50">
                      <Bot size={13} className="text-[#C6A15C]" />
                    </span>
                  )}
                  <div
                    className={`max-w-[80%] rounded-md px-3 py-2 text-sm whitespace-pre-wrap ${
                      m.role === "user"
                        ? "bg-[#16213E] text-white"
                        : "bg-white border border-[#DCD7C9] text-[#1C2333]"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {assistantSending && (
                <div className="flex items-end gap-2 justify-start">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#9C7A3C]/20 border border-[#9C7A3C]/50">
                    <Bot size={13} className="text-[#C6A15C]" />
                  </span>
                  <div className="bg-white border border-[#DCD7C9] rounded-md px-3 py-2">
                    <Loader2
                      size={16}
                      className="animate-spin text-[#9C7A3C]"
                    />
                  </div>
                </div>
              )}
              <div ref={assistantEndRef} />
            </div>

            <form
              onSubmit={handleAssistantSend}
              className="border-t border-[#DCD7C9] p-3 flex gap-2 bg-white shrink-0"
            >
              <input
                value={assistantInput}
                onChange={(e) => setAssistantInput(e.target.value)}
                placeholder={ui.inputPlaceholder}
                className="flex-1 border border-[#DCD7C9] rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#9C7A3C]/30 focus:border-[#9C7A3C]"
              />
              <button
                type="submit"
                disabled={assistantSending || !assistantInput.trim()}
                className="bg-[#16213E] hover:bg-[#0E1629] text-white rounded-md px-3 disabled:opacity-50 transition"
                aria-label={ui.sendAria}
              >
                <Send size={16} />
              </button>
            </form>
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          {!assistantOpen && (
            <span className="bg-white text-[#16213E] text-sm font-medium px-3 py-1.5 rounded-full shadow-md border border-[#DCD7C9] whitespace-nowrap">
              {ui.floatingLabel}
            </span>
          )}

          <button
            onClick={() => setAssistantOpen((v) => !v)}
            className="relative h-14 w-14 rounded-full bg-gradient-to-br from-[#233457] to-[#0E1629] hover:from-[#2A3E68] hover:to-[#16213E] text-white shadow-lg hover:shadow-xl flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 shrink-0"
            aria-label={ui.floatingAria}
          >
            {!assistantOpen && assistantMessages.length === 0 && (
              <span className="absolute inset-0 rounded-full bg-[#9C7A3C]/50 animate-ping" />
            )}
            {assistantOpen ? (
              <X size={22} />
            ) : (
              <Bot size={24} strokeWidth={1.75} />
            )}
            {!assistantOpen && (
              <span className="absolute -top-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-emerald-400 border-2 border-[#0E1629]">
                <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping" />
              </span>
            )}
          </button>
        </div>
      </div>
    </main>
  );
}
