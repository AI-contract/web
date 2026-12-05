/**
 * frontend/app/components/feature-guides.ts
 *
 * Hướng dẫn sử dụng đầy đủ cho các tính năng trên Legal AI (5 ngôn ngữ),
 * dùng chung cho phần "Giới thiệu về Legal AI" (dashboard) và phần "Tính năng" (landing page).
 */

import type { Lang } from "@/lib/lang";

export interface GuideStep {
  title: string;
  desc: string;
}

export interface FeatureGuide {
  id: "legalLookup" | "clauseLibrary" | "deadlines" | "workspace";
  href: string;
  title: string;
  desc: string;
  steps: GuideStep[];
}

export const EXTRA_FEATURE_GUIDES: Record<Lang, FeatureGuide[]> = {
  vi: [
    {
      id: "legalLookup",
      href: "/legal-lookup",
      title: "Tra cứu pháp lý",
      desc: "Tra cứu pháp lý theo tình huống hoặc từ khóa với cấu trúc IRAC, trích dẫn nguyên văn điều luật còn hiệu lực và xuất báo cáo DOCX/PDF.",
      steps: [
        {
          title: "Nhập tình huống hoặc câu hỏi pháp lý",
          desc: 'Vào mục "Tra cứu pháp lý", mô tả tình huống thực tế hoặc nhập từ khóa, số hiệu điều luật (hỗ trợ 5 ngôn ngữ: Việt, Anh, Trung, Hàn, Nhật).',
        },
        {
          title: "Xem phân tích IRAC & đối chiếu nguyên văn điều luật",
          desc: 'Hệ thống trả về phân tích theo 4 phần (Issue – Rule – Application – Conclusion) kèm danh sách điều luật còn hiệu lực ở cột bên phải; bấm vào thẻ trích dẫn để cuộn tới nguyên văn.',
        },
        {
          title: "Xuất báo cáo hoặc chuyển sang tạo hợp đồng",
          desc: 'Bấm "Tải DOCX" / "Tải PDF" để lưu bản tra cứu kèm phụ lục điều luật, hoặc bấm nút gợi ý chuyển sang "Tạo hợp đồng" phù hợp.',
        },
      ],
    },
    {
      id: "clauseLibrary",
      href: "/clause-library",
      title: "Thư viện điều khoản",
      desc: "Xem trước các điều khoản hợp đồng chuẩn được phân nhóm theo từng loại hợp đồng để tham khảo và tái sử dụng.",
      steps: [
        {
          title: "Chọn ngành / loại hợp đồng",
          desc: 'Vào mục "Thư viện điều khoản", chọn loại hợp đồng bạn quan tâm (Lao động, Dịch vụ, Mua bán, NDA, Thuê nhà, Đặt cọc...).',
        },
        {
          title: "Chọn điều khoản cần xem",
          desc: "Duyệt danh sách các điều khoản chuẩn thuộc loại hợp đồng đó ở khung danh mục.",
        },
        {
          title: "Đọc nội dung mẫu và áp dụng",
          desc: "Xem toàn văn điều khoản chuẩn để tham chiếu khi thương lượng, chỉnh sửa hoặc soạn thảo hợp đồng mới.",
        },
      ],
    },
    {
      id: "deadlines",
      href: "/deadlines",
      title: "Nhắc hạn hợp đồng",
      desc: "Theo dõi các mốc thời hạn quan trọng của hợp đồng (gia hạn, nghiệm thu, thanh toán, chấm dứt) để không bỏ lỡ hạn xử lý.",
      steps: [
        {
          title: "Thêm mốc nhắc hạn mới",
          desc: 'Vào mục "Nhắc hạn hợp đồng", nhập tiêu đề, chọn loại mốc hạn, ngày đến hạn và ghi chú liên quan.',
        },
        {
          title: "Theo dõi số ngày còn lại",
          desc: "Danh sách sắp xếp tự động theo ngày đến hạn gần nhất và hiển thị số ngày còn lại hoặc quá hạn.",
        },
        {
          title: "Đánh dấu hoàn thành",
          desc: 'Khi đã xử lý xong nghĩa vụ hợp đồng, bấm đánh dấu hoàn thành để chuyển mốc hạn sang danh sách đã xử lý.',
        },
      ],
    },
    {
      id: "workspace",
      href: "/workspace",
      title: "Workspace (Enterprise)",
      desc: "Không gian làm việc nhóm dành cho doanh nghiệp (gói Enterprise): mời thành viên, phân quyền và dùng chung kho hợp đồng, kết quả review.",
      steps: [
        {
          title: "Tạo Workspace doanh nghiệp",
          desc: 'Vào mục "Workspace (Enterprise)" và đặt tên không gian làm việc cho công ty/nhóm pháp chế (yêu cầu tài khoản chủ sở hữu gói Enterprise).',
        },
        {
          title: "Mời thành viên qua email",
          desc: "Nhập email nhân sự để gửi lời mời tham gia; thành viên dùng chung workspace mà không cần nâng cấp gói cá nhân.",
        },
        {
          title: "Quản lý kho hợp đồng & review chung",
          desc: "Xem danh sách hợp đồng đã tạo và các bản review dùng chung trong nhóm, đồng bộ ngữ cảnh làm việc giữa các thành viên.",
        },
      ],
    },
  ],
  en: [
    {
      id: "legalLookup",
      href: "/legal-lookup",
      title: "Legal Research",
      desc: "Look up Vietnamese law by situation or keyword in IRAC format with verbatim in-force statutes and DOCX/PDF export.",
      steps: [
        {
          title: "Describe your situation or legal question",
          desc: 'Open "Legal Research" and enter your scenario, keyword, or article number (supports Vietnamese, English, Chinese, Korean, and Japanese).',
        },
        {
          title: "Review IRAC analysis & verify verbatim articles",
          desc: "Read the 4-part IRAC breakdown and click citation badges to jump directly to the in-force statutory text on the right panel.",
        },
        {
          title: "Export report or draft a contract",
          desc: 'Download the research report with statutory appendix as DOCX/PDF, or jump straight to "Generate Contract".',
        },
      ],
    },
    {
      id: "clauseLibrary",
      href: "/clause-library",
      title: "Clause Library",
      desc: "Browse standard contract clauses organized by contract type for quick reference and drafting.",
      steps: [
        {
          title: "Select a contract category",
          desc: 'Open "Clause Library" and pick a contract type (Labor, Service, Sale, NDA, Lease, Deposit, etc.).',
        },
        {
          title: "Choose a clause",
          desc: "Select any standard clause from the category list to inspect its structure.",
        },
        {
          title: "Read and apply",
          desc: "Review the full standard wording to reference during negotiation or contract drafting.",
        },
      ],
    },
    {
      id: "deadlines",
      href: "/deadlines",
      title: "Contract Deadline Reminders",
      desc: "Track key contract milestones (renewal, acceptance, payment, termination) so nothing is missed.",
      steps: [
        {
          title: "Add a new deadline",
          desc: 'Open "Contract Deadline Reminders", enter the title, deadline type, due date, and optional notes.',
        },
        {
          title: "Monitor remaining days",
          desc: "Deadlines are sorted by earliest due date with remaining or overdue day counters.",
        },
        {
          title: "Mark as resolved",
          desc: "Mark completed milestones as resolved to keep your active reminder list focused.",
        },
      ],
    },
    {
      id: "workspace",
      href: "/workspace",
      title: "Workspace (Enterprise)",
      desc: "Team collaboration space for Enterprise accounts: invite members, manage roles, and share contracts & reviews.",
      steps: [
        {
          title: "Create your team Workspace",
          desc: 'Open "Workspace (Enterprise)" and create a workspace for your company or legal team (requires an Enterprise owner account).',
        },
        {
          title: "Invite team members by email",
          desc: "Send email invitations so colleagues can join and collaborate using the shared workspace.",
        },
        {
          title: "Share contracts & reviews",
          desc: "Access shared generated contracts and review reports across your organization.",
        },
      ],
    },
  ],
  zh: [
    {
      id: "legalLookup",
      href: "/legal-lookup",
      title: "法律检索",
      desc: "按情况或关键词以 IRAC 结构检索现行有效越南法律，引用法条原文并支持导出 DOCX/PDF。",
      steps: [
        {
          title: "输入法律情况或问题",
          desc: "进入“法律检索”，描述具体情形或输入关键词、条文编号（支持越、英、中、韩、日 5 种语言）。",
        },
        {
          title: "查看 IRAC 分析与法条原文对照",
          desc: "系统按 IRAC 四部分作答，点击引用标签即可在右侧栏对照现行有效法条原文。",
        },
        {
          title: "导出报告或跳转生成合同",
          desc: "点击下载 DOCX/PDF 保存含法条附录的检索报告，或直接跳转生成对应合同。",
        },
      ],
    },
    {
      id: "clauseLibrary",
      href: "/clause-library",
      title: "条款库",
      desc: "按合同类型浏览标准合同条款，方便谈判参考与起草使用。",
      steps: [
        {
          title: "选择合同类别",
          desc: "进入“条款库”，选择需要查看的合同类型（劳动、服务、买卖、保密协议、租赁等）。",
        },
        {
          title: "选择具体条款",
          desc: "在列表中点击需要查看的标准条款名称。",
        },
        {
          title: "阅读并参考应用",
          desc: "查看完整标准条款文本，用于合同谈判或新合同起草。",
        },
      ],
    },
    {
      id: "deadlines",
      href: "/deadlines",
      title: "合同到期提醒",
      desc: "集中跟踪合同续签、验收、付款与终止等关键时间节点。",
      steps: [
        {
          title: "新增提醒事项",
          desc: "进入“合同到期提醒”，填写标题、提醒类型、到期日期及备注。",
        },
        {
          title: "查看剩余天数",
          desc: "系统按最近到期时间排序并显示剩余天数或逾期状态。",
        },
        {
          title: "标记已完成",
          desc: "事项处理完成后可一键标记为已解决。",
        },
      ],
    },
    {
      id: "workspace",
      href: "/workspace",
      title: "Workspace（企业版）",
      desc: "面向企业团队的协作空间：邀请成员并共享合同与审查记录。",
      steps: [
        {
          title: "创建企业工作区",
          desc: "进入“Workspace（企业版）”，为公司或法务团队创建工作区（需企业版主账号）。",
        },
        {
          title: "通过邮箱邀请成员",
          desc: "输入同事邮箱发送邀请，成员加入后即可共享工作区。",
        },
        {
          title: "共享合同与审查结果",
          desc: "在团队内统一查看已生成的合同与风险审查报告。",
        },
      ],
    },
  ],
  ko: [
    {
      id: "legalLookup",
      href: "/legal-lookup",
      title: "법률 검색",
      desc: "상황 또는 키워드로 현행 유효 베트남 법령을 IRAC 구조로 검색하고 원문 대조 및 DOCX/PDF 내보내기를 지원합니다.",
      steps: [
        {
          title: "상황 또는 법률 질문 입력",
          desc: "‘법률 검색’ 메뉴에서 구체적인 상황이나 키워드, 조문 번호를 입력하세요(5개 언어 지원).",
        },
        {
          title: "IRAC 분석 및 법조문 원문 확인",
          desc: "4단계 IRAC 분석 결과를 읽고 인용 배지를 클릭해 오른쪽 패널에서 현행 법조문 원문을 대조합니다.",
        },
        {
          title: "보고서 내보내기 또는 계약서 생성",
          desc: "조문 부록이 포함된 DOCX/PDF 보고서를 내려받거나 바로 계약서 생성으로 이동할 수 있습니다.",
        },
      ],
    },
    {
      id: "clauseLibrary",
      href: "/clause-library",
      title: "조항 라이브러리",
      desc: "계약 유형별로 정리된 표준 계약 조항을 미리 보고 참고할 수 있습니다.",
      steps: [
        {
          title: "계약 유형 선택",
          desc: "‘조항 라이브러리’에서 근로, 서비스, 매매, NDA, 임대차 등 원하는 유형을 선택합니다.",
        },
        {
          title: "조항 선택",
          desc: "목록에서 확인할 표준 조항을 클릭합니다.",
        },
        {
          title: "전문 확인 및 활용",
          desc: "표준 조항 전문을 확인해 협상 및 계약서 작성에 참고합니다.",
        },
      ],
    },
    {
      id: "deadlines",
      href: "/deadlines",
      title: "계약 만료 알림",
      desc: "계약 갱신, 검수, 대금 지급, 해지 등 주요 일정을 한눈에 관리합니다.",
      steps: [
        {
          title: "새 마감 일정 추가",
          desc: "‘계약 만료 알림’에서 제목, 유형, 마감일 및 메모를 입력합니다.",
        },
        {
          title: "남은 일수 확인",
          desc: "마감일이 가까운 순으로 정렬되며 남은 일수 또는 경과 일수가 표시됩니다.",
        },
        {
          title: "완료 처리",
          desc: "처리가 끝난 일정은 완료로 표시해 관리할 수 있습니다.",
        },
      ],
    },
    {
      id: "workspace",
      href: "/workspace",
      title: "Workspace (Enterprise)",
      desc: "기업 팀을 위한 협업 공간: 구성원 초대 및 계약서·검토 결과 공유.",
      steps: [
        {
          title: "기업 워크스페이스 생성",
          desc: "‘Workspace (Enterprise)’에서 회사 또는 법무팀 워크스페이스를 생성합니다(Enterprise 계정 필요).",
        },
        {
          title: "이메일로 구성원 초대",
          desc: "팀원 이메일을 입력해 초대장을 보내고 공동 작업에 참여시킵니다.",
        },
        {
          title: "공유 계약서 및 검토 관리",
          desc: "팀 내에서 생성된 계약서와 검토 보고서를 함께 확인합니다.",
        },
      ],
    },
  ],
  ja: [
    {
      id: "legalLookup",
      href: "/legal-lookup",
      title: "法令検索",
      desc: "状況やキーワードから現行有効なベトナム法令をIRAC形式で検索し、条文原文の照合とDOCX/PDF出力に対応します。",
      steps: [
        {
          title: "状況や法的質問を入力",
          desc: "「法令検索」を開き、具体的な状況やキーワード、条文番号を入力します（5言語対応）。",
        },
        {
          title: "IRAC分析と条文原文の照合",
          desc: "IRACの4部構成の回答を確認し、引用バッジをクリックして右パネルで現行条文の原文を確認します。",
        },
        {
          title: "レポート出力または契約書作成",
          desc: "条文付録付きのDOCX/PDFをダウンロードするか、そのまま契約書作成画面へ進めます。",
        },
      ],
    },
    {
      id: "clauseLibrary",
      href: "/clause-library",
      title: "条項ライブラリ",
      desc: "契約類型ごとに整理された標準契約条項を閲覧し、作成や交渉の参考にできます。",
      steps: [
        {
          title: "契約類型を選択",
          desc: "「条項ライブラリ」で労働、サービス、売買、NDA、賃貸借などの類型を選びます。",
        },
        {
          title: "条項を選択",
          desc: "一覧から確認したい標準条項を選択します。",
        },
        {
          title: "条文を確認して活用",
          desc: "標準条文の全文を確認し、契約書の作成や交渉時に参照します。",
        },
      ],
    },
    {
      id: "deadlines",
      href: "/deadlines",
      title: "契約期限リマインダー",
      desc: "更新、検収、支払、解除などの重要な契約期限を一元管理します。",
      steps: [
        {
          title: "新しい期限を登録",
          desc: "「契約期限リマインダー」で件名、種別、期日、メモを入力します。",
        },
        {
          title: "残日数を確認",
          desc: "期日が近い順に自動整理され、残日数や期限超過が表示されます。",
        },
        {
          title: "完了としてマーク",
          desc: "対応が完了した期限は完了済みに切り替えられます。",
        },
      ],
    },
    {
      id: "workspace",
      href: "/workspace",
      title: "Workspace (Enterprise)",
      desc: "企業チーム向けの共有ワークスペース：メンバー招待と契約書・レビュー結果の共有。",
      steps: [
        {
          title: "ワークスペースを作成",
          desc: "「Workspace (Enterprise)」で会社・法務チームのワークスペースを作成します（Enterpriseプランが必要）。",
        },
        {
          title: "メールでメンバーを招待",
          desc: "メンバーのメールアドレスを入力して招待を送信します。",
        },
        {
          title: "契約書・レビューをチームで共有",
          desc: "作成した契約書やレビュー結果を組織内で共有・確認できます。",
        },
      ],
    },
  ],
};
