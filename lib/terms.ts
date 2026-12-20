// lib/terms.ts
// Điều khoản sử dụng, thông tin đơn vị vận hành, luật sư phụ trách và liên hệ (5 ngôn ngữ).

import type { Lang } from "@/lib/lang";

export const TERMS_UPDATED = "12/2026";
export const OPERATOR_NAME = (process.env.NEXT_PUBLIC_OPERATOR_NAME || "").trim();
export const SUPERVISING_LAWYER = (process.env.NEXT_PUBLIC_SUPERVISING_LAWYER || "").trim();
export const CONTACT_EMAIL = (process.env.NEXT_PUBLIC_PRIVACY_EMAIL || "").trim();
export const CONTACT_PHONE = (process.env.NEXT_PUBLIC_CONTACT_PHONE || "").trim();
export const CONTACT_ADDRESS = (process.env.NEXT_PUBLIC_CONTACT_ADDRESS || "").trim();

export interface TermsSection {
  title: string;
  items: string[];
}

export interface TermsText {
  linkLabel: string;
  pageTitle: string;
  back: string;
  updatedLabel: string;
  intro: string;
  operatorTitle: string;
  operatorLabel: string;
  lawyerLabel: string;
  emailLabel: string;
  phoneLabel: string;
  addressLabel: string;
  pendingConfig: string;
  sections: TermsSection[];
}

const vi: TermsText = {
  linkLabel: "Điều khoản sử dụng",
  pageTitle: "Điều khoản sử dụng & Thông tin pháp lý",
  back: "Quay lại",
  updatedLabel: "Cập nhật lần cuối",
  intro:
    "Khi đăng ký và sử dụng nền tảng Legal AI (legalai.com.vn), bạn đồng ý tuân thủ các điều khoản sử dụng dưới đây.",
  operatorTitle: "Đơn vị vận hành, Luật sư phụ trách & Liên hệ",
  operatorLabel: "Đơn vị vận hành",
  lawyerLabel: "Luật sư phụ trách chuyên môn",
  emailLabel: "Email liên hệ",
  phoneLabel: "Điện thoại",
  addressLabel: "Địa chỉ",
  pendingConfig: "Đang cập nhật bởi đơn vị vận hành (liên hệ quản trị viên qua mục Hỗ trợ).",
  sections: [
    {
      title: "Phạm vi dịch vụ & tính chất tham khảo",
      items: [
        "Legal AI cung cấp công cụ AI hỗ trợ tra cứu văn bản pháp luật Việt Nam, soạn thảo và rà soát hợp đồng mẫu/hợp đồng do người dùng tải lên.",
        "Mọi kết quả phân tích và nội dung tham khảo từ hệ thống chỉ phục vụ mục đích hỗ trợ nghiên cứu, KHÔNG thay thế ý kiến tư vấn pháp lý chính thức của luật sư đối với vụ việc cụ thể.",
      ],
    },
    {
      title: "Tài khoản & trách nhiệm người dùng",
      items: [
        "Người dùng có trách nhiệm bảo mật thông tin đăng nhập (mật khẩu tối thiểu 8 ký tự) và chịu trách nhiệm đối với mọi hoạt động phát sinh từ tài khoản của mình.",
        "Không sử dụng nền tảng vào mục đích vi phạm pháp luật, phát tán mã độc, tấn công hệ thống hoặc khai thác trái phép hạn mức dịch vụ.",
      ],
    },
    {
      title: "Cập nhật kho văn bản & xử lý dữ liệu",
      items: [
        "Kho văn bản quy phạm pháp luật được đồng bộ tự động hằng đêm từ các cổng thông tin chính thức (phapluat.gov.vn, vbpl.vn) và bổ sung tức thời theo truy vấn, bao gồm các văn bản ban hành năm 2025–2026.",
        "Việc thu thập, xử lý và chuyển dữ liệu qua API AI (OpenAI, Google Gemini) được thực hiện theo Cam kết bảo mật (/privacy) và Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15.",
      ],
    },
    {
      title: "Giới hạn trách nhiệm & quyền sở hữu trí tuệ",
      items: [
        "Người dùng tự chịu trách nhiệm đối chiếu lại điều khoản hợp đồng và văn bản gốc trước khi ký kết hoặc áp dụng trên thực tế.",
        "Giao diện, mã nguồn, quy trình xử lý và hệ thống dữ liệu của Legal AI thuộc quyền sở hữu của đơn vị vận hành; người dùng giữ toàn quyền đối với hợp đồng và tài liệu do mình tải lên.",
      ],
    },
  ],
};

const en: TermsText = {
  linkLabel: "Terms of Use",
  pageTitle: "Terms of Use & Legal Notice",
  back: "Back",
  updatedLabel: "Last updated",
  intro:
    "By registering for and using Legal AI (legalai.com.vn), you agree to comply with the following Terms of Use.",
  operatorTitle: "Operating Entity, Supervising Lawyer & Contact",
  operatorLabel: "Operating entity",
  lawyerLabel: "Supervising lawyer",
  emailLabel: "Contact email",
  phoneLabel: "Phone",
  addressLabel: "Address",
  pendingConfig: "To be published by the operator (contact support for details).",
  sections: [
    {
      title: "Scope of service & reference nature",
      items: [
        "Legal AI provides AI-assisted Vietnamese legal research, contract drafting, and contract review tools.",
        "All outputs are for reference and research support only and do NOT constitute formal legal advice from a licensed attorney.",
      ],
    },
    {
      title: "Account & user responsibilities",
      items: [
        "You are responsible for safeguarding your login credentials (minimum 8-character password) and all activities under your account.",
        "You may not use the platform for unlawful purposes, malware distribution, or unauthorized scraping/abuse of service quotas.",
      ],
    },
    {
      title: "Legal database updates & data handling",
      items: [
        "The legal database is automatically synchronized nightly from official government portals (phapluat.gov.vn, vbpl.vn) and supplemented on demand, including laws and decrees issued in 2025–2026.",
        "Data processing and cross-border AI API transfers (OpenAI, Google Gemini) are governed by our Privacy Commitment (/privacy) and Law No. 91/2025/QH15.",
      ],
    },
    {
      title: "Limitation of liability & intellectual property",
      items: [
        "Users remain responsible for verifying final contract terms and official statutory texts before signing or relying on them.",
        "You retain full ownership of your uploaded contracts; the platform's software, UI, and curated workflows belong to the operator.",
      ],
    },
  ],
};

const zh: TermsText = {
  linkLabel: "使用条款",
  pageTitle: "使用条款与法律声明",
  back: "返回",
  updatedLabel: "最后更新",
  intro: "注册并使用 Legal AI (legalai.com.vn) 即表示您同意遵守以下使用条款。",
  operatorTitle: "运营主体、监督律师与联系方式",
  operatorLabel: "运营主体",
  lawyerLabel: "负责律师",
  emailLabel: "联系邮箱",
  phoneLabel: "联系电话",
  addressLabel: "地址",
  pendingConfig: "待运营方公布（如需协助请联系管理员）。",
  sections: en.sections,
};

const ko: TermsText = {
  linkLabel: "이용약관",
  pageTitle: "이용약관 및 법적 고지",
  back: "돌아가기",
  updatedLabel: "최종 업데이트",
  intro: "Legal AI(legalai.com.vn)에 가입하고 이용함으로써 귀하는 아래 이용약관에 동의하게 됩니다.",
  operatorTitle: "운영 회사, 담당 변호사 및 연락처",
  operatorLabel: "운영 회사",
  lawyerLabel: "감독 변호사",
  emailLabel: "문의 이메일",
  phoneLabel: "전화번호",
  addressLabel: "주소",
  pendingConfig: "운영자 정보 업데이트 중(문의는 관리자에게 연락해 주세요).",
  sections: en.sections,
};

const ja: TermsText = {
  linkLabel: "利用規約",
  pageTitle: "利用規約および法的表記",
  back: "戻る",
  updatedLabel: "最終更新",
  intro: "Legal AI (legalai.com.vn) に登録・利用することで、以下の利用規約に同意したものとみなされます。",
  operatorTitle: "運営会社・監修弁護士・お問い合わせ先",
  operatorLabel: "運営会社",
  lawyerLabel: "監修弁護士",
  emailLabel: "連絡先メール",
  phoneLabel: "電話番号",
  addressLabel: "所在地",
  pendingConfig: "運営者により更新中（詳細は管理者までお問い合わせください）。",
  sections: [
    {
      title: "サービスの性質と免責事項",
      items: [
        "Legal AI は、ベトナム法令検索、契約書作成および契約書レビューを支援する AI ツールを提供します。",
        "出力結果は調査・参考目的であり、弁護士による正式な法的助言に代わるものではありません。",
      ],
    },
    {
      title: "アカウント管理および利用者の責任",
      items: [
        "利用者はログイン情報（パスワード8文字以上）を適切に管理し、自己のアカウントにおける一切の行為に責任を負います。",
        "違法行為、システムへの不正アクセス、利用枠の不正取得等の目的で本サービスを使用してはなりません。",
      ],
    },
    {
      title: "法令データベースの更新頻度とデータ処理",
      items: [
        "法令データベースは政府公式ポータル（phapluat.gov.vn / vbpl.vn）から毎晩自動同期され、2025〜2026年公布の法令を含め随時追加されます。",
        "AI API（OpenAI、Google Gemini）への送信および国外移転を含むデータ処理は、プライバシーに関する約束（/privacy）および第91/2025/QH15号法に従います。",
      ],
    },
    {
      title: "責任の制限および知的財産権",
      items: [
        "契約締結や実務適用に先立ち、最終的な契約条項および法令原文を必ずご自身で確認してください。",
        "アップロードされた契約書の権利は利用者に帰属し、本プラットフォームのソフトウェアおよびUIの権利は運営者に帰属します。",
      ],
    },
  ],
};

export const TERMS: Record<Lang, TermsText> = { vi, en, zh, ko, ja };
