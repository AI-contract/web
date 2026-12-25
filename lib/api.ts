// Central API client.
//
// Base URL comes from NEXT_PUBLIC_API_URL (set in .env.local).
// Falls back to localhost only for local dev convenience.
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

// Fail fast in production if the env var was forgotten — better to
// see a loud console error at startup than have every request
// silently try (and fail) to hit localhost in prod.
if (
  process.env.NODE_ENV === "production" &&
  !process.env.NEXT_PUBLIC_API_URL
) {
  // eslint-disable-next-line no-console
  console.error(
    "[api] NEXT_PUBLIC_API_URL is not set in a production build — " +
      "falling back to http://127.0.0.1:8000, which is almost " +
      "certainly wrong. Set NEXT_PUBLIC_API_URL in the deploy env."
  );
}

const TOKEN_KEY = "contract_ai_token";

// ---------------------------------------------------------------
// Token storage
// ---------------------------------------------------------------
export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  window.localStorage.removeItem(TOKEN_KEY);
}

// ---------------------------------------------------------------
// Low-level request helper
// ---------------------------------------------------------------
class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();

  const headers: Record<string, string> = {
    ...(options.body instanceof URLSearchParams ||
    options.body instanceof FormData
      ? {}
      : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers as Record<string, string> | undefined),
  };

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.detail || detail;
    } catch {
      // response wasn't JSON — keep statusText
    }
    throw new ApiError(res.status, detail);
  }

  // 204 / empty body responses
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

// ---------------------------------------------------------------
// Types matching backend Pydantic schemas
// ---------------------------------------------------------------
export interface UserOut {
  id: number;
  email: string;
  plan: string;
  requests_used: number;
  requests_limit: number;
}

export interface UserMe {
  email: string;
  plan: string;
  requests_used: number;
  requests_limit: number;
  review_used: number;
  review_limit: number;
  // true = gói FREE không giới hạn lượt SOẠN THẢO hợp đồng (chế độ demo; review và tra cứu vẫn giới hạn). Optional để tương thích
  // với backend cũ chưa trả trường này.
  usage_unlimited?: boolean;
}

export interface Token {
  access_token: string;
  token_type: string;
}

export interface ContractOut {
  id: number;
  user_id: number;
  file_name: string;
  analysis_result: string;
  created_at: string;
}

export interface ContractReviewOut {
  id: number;
  user_id: number;
  original_filename: string;
  extracted_text: string;
  analysis_result: string;
  revised_contract_text: string | null;
  revised_contract_type: string | null;
  revised_contract_title: string | null;
  detected_contract_type: string | null;
  title_mismatch_warning: string | null;
  created_at: string;
}

// Một bên trong hợp đồng, nhận diện từ phần mở đầu (vd { role: "Party A", name: "Công ty X" }).
export interface ContractParty {
  role: string;
  name: string;
}

// Ưu tiên luật áp dụng / nơi giải quyết tranh chấp khi review.
export type LawPreference = "keep" | "vn" | "counterparty" | "neutral";

// Kết quả bước phân loại loại hợp đồng, chạy TRƯỚC khi review đầy đủ
// (xem POST /review-contract/classify) — dùng để hiển thị bước xác nhận
// "Hệ thống nhận diện đây là: <loại>, bạn có xác nhận không?" trước khi
// người dùng bấm "Phân tích hợp đồng", tránh review bị áp nhầm khung pháp
// lý của một loại hợp đồng khác.
export interface ContractClassifyOut {
  contract_type: string;
  type_label: string;
  title_in_document: string | null;
  title_mismatch: boolean;
  reason: string;
  // key (contract_type) -> nhãn hiển thị tiếng Việt, dùng để dựng dropdown
  // cho người dùng tự chọn lại nếu AI đoán sai.
  valid_types: Record<string, string>;
  // Các bên nhận diện được từ phần mở đầu hợp đồng (rỗng nếu không nhận diện được).
  // Optional để tương thích backend cũ chưa trả trường này.
  parties?: ContractParty[];
}

export interface ContractTypeFields {
  contract_type: string;
  title: string;
  required_fields: string[];
  // Nhãn tiếng Việt từng field do backend trả (chỉ có ở bản backend mới;
  // bản cũ không có khóa này nên để optional).
  field_labels?: Record<string, string>;
}

export interface BillingStatus {
  plan: string;
  requests_used: number;
  requests_limit: number;
  is_pro: boolean;
}

// SePay checkout/init CHỈ chấp nhận HTML form POST — không phải GET
// redirect với query string. Backend trả về action_url (nơi submit form)
// + fields (các input ẩn, đã bao gồm "signature"), thay vì một
// checkout_url để redirect trực tiếp.
export interface CheckoutResponse {
  action_url: string;
  fields: Record<string, string>;
  order_invoice_number: string;
}

// Yêu cầu review lưu theo tài khoản (mục tiêu review đã chọn +
// văn bản pháp luật/yêu cầu riêng do người dùng tự nhập). Backend
// cần trả về { goals: [], custom_instructions: "" } cho tài khoản
// chưa từng lưu gì (không phải lỗi 404).
export interface ReviewPreferences {
  goals: string[];
  custom_instructions: string;
}

// ---------------------------------------------------------------
// Auth
// ---------------------------------------------------------------
export function register(email: string, password: string) {
  return request<UserOut>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function login(
  email: string,
  password: string
): Promise<Token> {
  // Backend uses FastAPI's OAuth2PasswordRequestForm —
  // it expects x-www-form-urlencoded fields "username" and
  // "password", NOT JSON.
  const form = new URLSearchParams();
  form.set("username", email);
  form.set("password", password);

  const token = await request<Token>("/auth/login", {
    method: "POST",
    body: form,
  });

  setToken(token.access_token);
  return token;
}

export function getMe() {
  return request<UserMe>("/auth/me");
}

// ---------------------------------------------------------------
// Contracts (tạo hợp đồng)
// ---------------------------------------------------------------
// Fetches the current required_fields + title for a contract type
// directly from the backend, so the form always matches whatever
// clauses the backend actually uses — no hardcoded field lists to
// keep in sync by hand.
export function getContractTypeFields(contractType: string) {
  return request<ContractTypeFields>(
    `/contract-types/${contractType}/fields`
  );
}

export function generateContract(payload: Record<string, unknown>) {
  return request<ContractOut>("/generate-contract", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function myContracts() {
  return request<ContractOut[]>("/my-contracts");
}

export function getContract(id: number) {
  return request<ContractOut>(`/contracts/${id}`);
}

export function deleteContract(id: number) {
  return request<{ message: string }>(`/contracts/${id}`, {
    method: "DELETE",
  });
}

// Downloads need the auth header too, so we can't just <a href>
// straight to the API — fetch as a blob and trigger the save
// ourselves.
async function downloadFile(path: string, filename: string) {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!res.ok) {
    throw new ApiError(res.status, "Download failed");
  }

  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

export function downloadContractDocx(id: number, fileName: string) {
  return downloadFile(
    `/contracts/${id}/download-docx`,
    `${fileName}.docx`
  );
}

export function downloadContractPdf(id: number, fileName: string) {
  return downloadFile(
    `/contracts/${id}/download-pdf`,
    `${fileName}.pdf`
  );
}

// ---------------------------------------------------------------
// Contract reviews (review hợp đồng đã upload)
// ---------------------------------------------------------------
// Multipart upload — can't go through the JSON-only request()
// helper above (it always sets Content-Type: application/json).
// Uses fetch directly, same auth-header + error-handling pattern.
//
// `options.goals`/`options.custom_instructions`: yêu cầu review cho
// LẦN NÀY cụ thể (có thể khác với bản đã lưu mặc định ở
// ReviewPreferences, vì người dùng có thể sửa ngay trước khi nhấn
// "Phân tích hợp đồng"). Gửi `goals` dưới dạng chuỗi JSON qua
// multipart form field — backend cần đọc field "goals" (str) rồi
// json.loads(...) thành list[str], thay vì List[str] trực tiếp
// (multipart form không hỗ trợ mảng JSON gốc).
// Bước phân loại loại hợp đồng, gọi NGAY sau khi người dùng chọn file,
// TRƯỚC khi chạy review đầy đủ — xem ContractClassifyOut ở trên. Không
// trừ quota, không lưu gì vào DB (server-side stateless).
export async function classifyContract(
  file: File
): Promise<ContractClassifyOut> {
  const token = getToken();
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_URL}/review-contract/classify`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.detail || detail;
    } catch {
      // response wasn't JSON — keep statusText
    }
    throw new ApiError(res.status, detail);
  }

  return res.json();
}

export async function getSampleContractFile(): Promise<File> {
  const res = await fetch(`${API_URL}/review-contract/sample`);
  if (!res.ok) {
    throw new ApiError(res.status, res.statusText);
  }
  const blob = await res.blob();
  return new File([blob], "sample-service-contract.docx", {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
}

export async function reviewContract(
  file: File,
  options?: {
    goals?: string[];
    custom_instructions?: string;
    // Loại hợp đồng người dùng đã XÁC NHẬN ở bước classifyContract() (hoặc
    // tự chọn lại nếu AI đoán sai) — nên LUÔN truyền để tránh review bị áp
    // nhầm khung pháp lý của loại hợp đồng khác.
    contract_type?: string;
    // Loại hợp đồng AI ĐỀ XUẤT BAN ĐẦU (nguyên giá trị classifyContract()
    // trả về, TRƯỚC KHI người dùng có thể tự sửa lại ở dropdown) — PHẢI
    // truyền tách biệt với `contract_type` ở trên. Nếu gộp chung 1 giá trị
    // (gửi contract_type rồi để backend tự suy ra "detected"), một khi
    // người dùng sửa lại loại AI đoán sai, backend sẽ mất hoàn toàn tín
    // hiệu để đo lường độ chính xác phân loại — đây là lỗi đã từng xảy ra,
    // xem CHANGELOG.
    ai_detected_contract_type?: string;
    // Bên mà người dùng đại diện (vd "Party A – Công ty X"); "neutral" = không chỉ
    // định, review trung lập. Mọi đánh giá và đề xuất đứng trên lập trường bên này.
    represented_party?: string;
    // Ưu tiên luật áp dụng / nơi giải quyết tranh chấp (hợp đồng có yếu tố nước ngoài).
    law_preference?: LawPreference;
    // "deep" chỉ có hiệu lực khi backend bật REVIEW_DEEP_ENABLED và tài khoản ở gói trả phí;
    // ngược lại backend tự dùng "standard".
    review_depth?: "standard" | "deep";
  }
): Promise<ContractReviewOut> {
  const token = getToken();
  const formData = new FormData();
  formData.append("file", file);

  if (options?.goals && options.goals.length > 0) {
    formData.append("goals", JSON.stringify(options.goals));
  }
  if (options?.custom_instructions) {
    formData.append("custom_instructions", options.custom_instructions);
  }
  if (options?.contract_type) {
    formData.append("contract_type", options.contract_type);
  }
  if (options?.ai_detected_contract_type) {
    formData.append(
      "ai_detected_contract_type",
      options.ai_detected_contract_type
    );
  }
  if (options?.represented_party) {
    formData.append("represented_party", options.represented_party);
  }
  if (options?.law_preference) {
    formData.append("law_preference", options.law_preference);
  }
  if (options?.review_depth) {
    formData.append("review_depth", options.review_depth);
  }

  const res = await fetch(`${API_URL}/review-contract`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.detail || detail;
    } catch {
      // response wasn't JSON — keep statusText
    }
    throw new ApiError(res.status, detail);
  }

  return res.json();
}

export function myContractReviews() {
  return request<ContractReviewOut[]>("/my-contract-reviews");
}

export function getContractReview(id: number) {
  return request<ContractReviewOut>(`/contract-reviews/${id}`);
}

export function downloadRevisedContractDocx(id: number) {
  return downloadFile(
    `/contract-reviews/${id}/download-docx`,
    `hop-dong-da-sua-${id}.docx`
  );
}

export function downloadRevisedContractPdf(id: number) {
  return downloadFile(
    `/contract-reviews/${id}/download-pdf`,
    `hop-dong-da-sua-${id}.pdf`
  );
}

// Bản DOCX kèm Track Changes thật (w:ins/w:del) — mở bằng Word sẽ
// thấy đúng các thay đổi ở chế độ Review, chấp nhận/từ chối được
// từng chỗ, khác với bản DOCX thường ở trên (chỉ là bản đã sửa,
// không đánh dấu thay đổi).
export function downloadRevisedContractDocxTrackChanges(id: number) {
  return downloadFile(
    `/contract-reviews/${id}/download-docx-trackchanges`,
    `hop-dong-so-sanh-track-changes-${id}.docx`
  );
}

// Bản so sánh MÀU trên chính file Word gốc (chỉ có với review từ file .docx):
// giữ nguyên font/cỡ chữ/canh lề; phần không đổi giữ màu gốc, đỏ = đề xuất
// chỉnh sửa (chữ bị bỏ gạch ngang), xanh đậm = nội dung bổ sung.
export function downloadRevisedContractDocxCompare(id: number) {
  return downloadFile(
    `/contract-reviews/${id}/download-docx-compare`,
    `hop-dong-so-sanh-mau-${id}.docx`
  );
}

// Yêu cầu review đã lưu mặc định cho tài khoản (mục tiêu + văn bản
// pháp luật/yêu cầu riêng). Áp dụng sẵn (pre-fill) mỗi khi vào tab
// Review; người dùng vẫn sửa được cho từng lần review cụ thể mà
// không ảnh hưởng tới bản đã lưu cho tới khi bấm "Lưu làm mặc định"
// lần nữa.
export function getReviewPreferences() {
  return request<ReviewPreferences>("/review-preferences");
}

export function saveReviewPreferences(prefs: ReviewPreferences) {
  return request<ReviewPreferences>("/review-preferences", {
    method: "PUT",
    body: JSON.stringify(prefs),
  });
}

// Hồ sơ Bên A lưu theo tài khoản - tự điền lại các field PARTY_A_*
// cho lần tạo hợp đồng sau (bất kể loại hợp đồng nào, vì tên field
// giống nhau ở cả 5 loại).
export interface PartyAProfile {
  fields: Record<string, string>;
}

export function getPartyAProfile() {
  return request<PartyAProfile>("/party-a-profile");
}

export function savePartyAProfile(fields: Record<string, string>) {
  return request<PartyAProfile>("/party-a-profile", {
    method: "PUT",
    body: JSON.stringify({ fields }),
  });
}

// Hồ sơ Bên B - cùng cơ chế với hồ sơ Bên A ở trên.
export interface PartyBProfile {
  fields: Record<string, string>;
}

export function getPartyBProfile() {
  return request<PartyBProfile>("/party-b-profile");
}

export function savePartyBProfile(fields: Record<string, string>) {
  return request<PartyBProfile>("/party-b-profile", {
    method: "PUT",
    body: JSON.stringify({ fields }),
  });
}

// ---------------------------------------------------------------
// Mẫu hợp đồng đã lưu (cá nhân hóa theo tài khoản)
// ---------------------------------------------------------------
export interface SavedContractTemplate {
  id: number;
  contract_type: string;
  name: string;
  data: Record<string, string>;
  created_at: string;
  updated_at: string | null;
}

export function listSavedTemplates(contractType?: string) {
  const qs = contractType
    ? `?contract_type=${encodeURIComponent(contractType)}`
    : "";
  return request<SavedContractTemplate[]>(`/saved-templates${qs}`);
}

export function createSavedTemplate(
  contractType: string,
  name: string,
  data: Record<string, string>
) {
  return request<SavedContractTemplate>("/saved-templates", {
    method: "POST",
    body: JSON.stringify({ contract_type: contractType, name, data }),
  });
}

export function updateSavedTemplate(
  id: number,
  patch: { name?: string; data?: Record<string, string> }
) {
  return request<SavedContractTemplate>(`/saved-templates/${id}`, {
    method: "PUT",
    body: JSON.stringify(patch),
  });
}

export function deleteSavedTemplate(id: number) {
  return request<{ detail: string }>(`/saved-templates/${id}`, {
    method: "DELETE",
  });
}

// ---------------------------------------------------------------
// Billing
// ---------------------------------------------------------------

// Domains SePay is allowed to redirect the browser to. Adjust this
// list to match SePay's real checkout host(s) — this is a
// defense-in-depth check on the client so that a compromised/
// tampered backend response (or a MITM on a non-HTTPS link) can't
// silently redirect a paying user to a look-alike phishing page.
// The backend must still be the source of truth: ideally it signs
// or restricts the checkout_url it generates. This is a second
// layer, not a replacement for that.
const ALLOWED_CHECKOUT_HOSTS = ["my.sepay.vn", "sepay.vn"];

export function isSafeCheckoutUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return (
      u.protocol === "https:" &&
      ALLOWED_CHECKOUT_HOSTS.some(
        (host) => u.hostname === host || u.hostname.endsWith(`.${host}`)
      )
    );
  } catch {
    return false;
  }
}

const CHECKOUT_TIMEOUT_MS = 15000;

export async function startCheckout(
  planKey: string
): Promise<CheckoutResponse> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), CHECKOUT_TIMEOUT_MS);

  try {
    return await request<CheckoutResponse>(
      `/billing/sepay/checkout?plan_key=${encodeURIComponent(planKey)}`,
      { method: "POST", signal: controller.signal }
    );
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError(0, "Yêu cầu thanh toán quá thời gian chờ, vui lòng thử lại.");
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

export function getBillingStatus() {
  return request<BillingStatus>("/billing/status");
}

// Thứ tự field phải khớp với SIGNED_FIELDS_ORDER ở backend
// (app/services/sepay_service.py) — giữ đúng thứ tự input trong form
// theo khuyến nghị của tài liệu SePay.
const SEPAY_FIELD_ORDER = [
  "order_amount",
  "merchant",
  "currency",
  "operation",
  "order_description",
  "order_invoice_number",
  "customer_id",
  "payment_method",
  "success_url",
  "error_url",
  "cancel_url",
  "signature",
];

// Dựng một <form method="POST"> ẩn với input cho từng field (theo đúng
// thứ tự), gắn vào <body>, rồi submit() để chuyển hướng sang trang
// thanh toán SePay. SePay yêu cầu POST form, không chấp nhận GET
// redirect với query string.
export function submitSepayCheckoutForm(
  actionUrl: string,
  fields: Record<string, string>
): void {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = actionUrl;
  form.style.display = "none";

  const orderedKeys = [
    ...SEPAY_FIELD_ORDER.filter((key) => key in fields),
    ...Object.keys(fields).filter((key) => !SEPAY_FIELD_ORDER.includes(key)),
  ];

  for (const key of orderedKeys) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = key;
    input.value = fields[key];
    form.appendChild(input);
  }

  document.body.appendChild(form);
  form.submit();
}

// ---------------------------------------------------------------
// Trợ lý ảo (widget góc dưới phải, hỗ trợ khách hàng dùng nền tảng)
// ---------------------------------------------------------------
export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AssistantAskResponse {
  reply: string;
}

// `history` nên bao gồm cả câu hỏi mới nhất của người dùng (widget tự
// thêm vào state trước khi gọi hàm này) — backend chỉ dùng để lấy ngữ
// cảnh, không lưu lại vào DB.
export function askAssistant(history: ChatMessage[]) {
  return request<AssistantAskResponse>("/assistant/ask", {
    method: "POST",
    body: JSON.stringify({
      message: history[history.length - 1]?.content ?? "",
      history,
    }),
  });
}

// ---------------------------------------------------------------
// Chat hỏi-đáp trên hợp đồng vừa review (khác với trợ lý ảo chung
// ở askAssistant() phía trên — phạm vi rộng hơn, có ngữ cảnh là
// chính hợp đồng đang xem, được phép nói cả về pháp luật liên quan
// nhưng phải nêu rõ nguồn).
// ---------------------------------------------------------------
export interface ReviewChatMessageOut {
  id: number;
  role: "user" | "assistant";
  content: string;
  sources_note: string | null;
  created_at: string;
}

export function getReviewChatHistory(reviewId: number) {
  return request<ReviewChatMessageOut[]>(
    `/contract-reviews/${reviewId}/chat`
  );
}

export function askReviewChat(reviewId: number, message: string) {
  return request<ReviewChatMessageOut>(
    `/contract-reviews/${reviewId}/chat`,
    {
      method: "POST",
      body: JSON.stringify({ message }),
    }
  );
}

// ---------------------------------------------------------------
// Thư viện điều khoản theo ngành
// ---------------------------------------------------------------
export interface ClauseIndustry {
  key: string;
  label: string;
  clause_count: number;
}

export interface ClauseSummary {
  clause_name: string;
  label: string;
  preview: string;
  // Số Điều (1, 2, 3...) theo đúng thứ tự dựng hợp đồng; null với mục
  // "Thông tin các bên" và các điều khoản mẫu bổ sung chưa có số Điều.
  article_number?: number | null;
}

export interface ClauseContent {
  contract_type: string;
  clause_name: string;
  content: string;
}

export function getClauseIndustries() {
  return request<{ industries: ClauseIndustry[] }>("/clause-library");
}

export function getClausesByIndustry(contractType: string) {
  return request<{ contract_type: string; clauses: ClauseSummary[] }>(
    `/clause-library/${contractType}`
  );
}

export function getClauseContent(contractType: string, clauseName: string) {
  return request<ClauseContent>(
    `/clause-library/${contractType}/${clauseName}`
  );
}

// ---------------------------------------------------------------
// Nhắc hạn hợp đồng
// ---------------------------------------------------------------
export interface ContractDeadline {
  id: number;
  title: string;
  deadline_type: string;
  due_date: string; // "YYYY-MM-DD"
  notify_offsets_days: string;
  note: string | null;
  is_resolved: boolean;
  contract_id: number | null;
  contract_review_id: number | null;
  created_at: string;
  days_remaining: number;
}

export interface ContractDeadlineIn {
  title: string;
  deadline_type?: string;
  due_date: string;
  notify_offsets_days?: string;
  note?: string;
  contract_id?: number;
  contract_review_id?: number;
}

export function listDeadlines(includeResolved = false) {
  return request<ContractDeadline[]>(
    `/deadlines?include_resolved=${includeResolved}`
  );
}

export function createDeadline(payload: ContractDeadlineIn) {
  return request<ContractDeadline>("/deadlines", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateDeadline(
  id: number,
  payload: Partial<ContractDeadlineIn & { is_resolved: boolean }>
) {
  return request<ContractDeadline>(`/deadlines/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteDeadline(id: number) {
  return request<{ message: string }>(`/deadlines/${id}`, {
    method: "DELETE",
  });
}

export interface LawChangeAlert {
  key: string;
  law_number: string;
  title: string;
  effective_date: string;
  days_until_effective: number;
  severity: "high" | "medium";
  summary: string;
  recommendation: string;
  affected_items: Array<{ kind: "contract" | "review"; id: number; name: string }>;
}

export function listLawChangeAlerts(lang = "vi") {
  return request<{ alerts: LawChangeAlert[] }>(`/deadlines/law-alerts?lang=${encodeURIComponent(lang)}`);
}

// ---------------------------------------------------------------
// Workspace nhiều người dùng (ENTERPRISE)
// ---------------------------------------------------------------
export interface OrganizationOut {
  id: number;
  name: string;
  owner_id: number;
  created_at: string;
}

export interface OrganizationMemberOut {
  id: number;
  email: string;
  user_id: number | null;
  role: "owner" | "admin" | "member";
  status: "pending" | "active" | "removed";
  invited_at: string;
  joined_at: string | null;
}

export function createOrganization(name: string) {
  return request<OrganizationOut>("/organizations", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

export function getMyOrganization() {
  return request<OrganizationOut | null>("/organizations/me");
}

export function listOrganizationMembers() {
  return request<OrganizationMemberOut[]>("/organizations/members");
}

export function inviteOrganizationMember(email: string, role: string = "member") {
  return request<{
    id: number;
    email: string;
    role: string;
    status: string;
    invite_token: string;
  }>("/organizations/invite", {
    method: "POST",
    body: JSON.stringify({ email, role }),
  });
}

export function acceptOrganizationInvite(inviteToken: string) {
  return request<OrganizationMemberOut>("/organizations/accept-invite", {
    method: "POST",
    body: JSON.stringify({ invite_token: inviteToken }),
  });
}

export function removeOrganizationMember(memberId: number) {
  return request<{ message: string }>(
    `/organizations/members/${memberId}`,
    { method: "DELETE" }
  );
}

export function leaveOrganization() {
  return request<{ message: string }>("/organizations/leave", {
    method: "POST",
  });
}

export function listOrganizationContracts() {
  return request<ContractOut[]>("/organizations/contracts");
}

export function listOrganizationContractReviews() {
  return request<ContractReviewOut[]>("/organizations/contract-reviews");
}

// ---------------------------------------------------------------
// Tra cứu pháp lý TRỰC TIẾP trên nguồn chính thống (kèm kho tự lưu kết quả đã đối chiếu)
// ---------------------------------------------------------------
export type LiveGroup = "van_ban" | "an_le" | "ban_an" | "danh_gia" | "luat_su";

// Hạng nguồn: chinh_thong = trang của cơ quan nhà nước; tham_khao = nguồn không chính thức
// (Thư viện pháp luật, LuatVietnam, website văn phòng/công ty luật...).
export type LiveSourceTier = "chinh_thong" | "tham_khao";
export type LiveMode = "keyword" | "clause";

// Tình trạng hiệu lực đã chuẩn hóa (CHỈ khi trang nguồn ghi rõ). Văn bản hết hiệu lực bị server loại nên
// "het_hieu_luc" hiếm khi xuất hiện; chỉ để giao diện đủ kiểu.
export type LiveValidity =
  | "con_hieu_luc"
  | "het_hieu_luc"
  | "het_hieu_luc_mot_phan"
  | "chua_co_hieu_luc"
  | "chua_xac_minh";

export interface LiveReference {
  title: string;
  url: string;
  source_tier?: LiveSourceTier | null;
  // Có khi chính trang nguồn ghi rõ tình trạng hiệu lực ở phần đầu; thiếu/null = chưa xác minh.
  validity?: LiveValidity | null;
}

// Số Điều AI nêu trong phân tích và kết quả đối chiếu với trang nguồn đã đọc.
export interface LiveCitedArticle {
  article: string; // vd "Điều 127"
  status: "verified" | "unverified" | "unknown";
}

export interface LiveBasis {
  text: string; // vd "Điều 127 Bộ luật Lao động 2019"
  status: "verified" | "unverified" | "unknown";
  url?: string | null;
}

export type LiveVerdict = "hop_phap" | "hop_phap_mot_phan" | "khong_hop_phap";

// Kết luận trực tiếp cho câu hỏi dạng "có đúng pháp luật không" (nhóm danh_gia).
export interface LiveConclusion {
  verdict: LiveVerdict;
  summary: string;
  // Định hướng giải quyết (1–3 câu: việc cần làm trước tiên), hiển thị ngay sau kết luận; null/thiếu = không có.
  direction?: string | null;
  // Điều kiện áp dụng: kết luận thay đổi thế nào tùy mục đích/hoàn cảnh; null/thiếu = không có.
  conditions?: string | null;
  // true = kết luận "hợp pháp một phần" nhưng chưa nêu điều kiện áp dụng (giao diện hiện cảnh báo chuẩn).
  conditions_missing?: boolean;
  basis: LiveBasis[];
  // Mức rủi ro của mục trọng tâm, đã đối chiếu nhất quán với kết luận.
  overall_risk?: "cao" | "trung_binh" | "thap" | null;
  // true = kết luận đã bị hạ xuống mức thận trọng hơn để thống nhất với mức rủi ro.
  adjusted?: boolean;
}

export interface LiveCitedDocument {
  number: string;
  // Khoá chuẩn hoá (bỏ dấu, chữ thường, không khoảng trắng) — khớp với LiveItem.number_key.
  key: string;
  // verified: số hiệu nằm trên trang nguồn đã đọc; unverified: đọc được trang nhưng không thấy;
  // unknown: không đọc được trang nào để đối chiếu.
  status: "verified" | "unverified" | "unknown";
  url: string | null;
}

export interface LiveItem {
  url: string;
  title: string;
  number: string | null;
  number_key: string | null;
  source_tier: LiveSourceTier | null;
  issuer: string | null;
  issued_on: string | null;
  effective_on: string | null;
  // Tình trạng hiệu lực CHỈ khi chính trang nguồn ghi rõ; null = chưa xác minh.
  status_text: string | null;
  category: string | null;
  // 3 nhóm van_ban/an_le/ban_an: trích nguyên văn đã đối chiếu với trang nguồn.
  // Nhóm danh_gia: issue = phân tích quy định liên quan, resolution = khuyến
  // nghị/biện pháp giảm rủi ro (do AI diễn giải, không phải trích nguyên văn).
  issue: string | null;
  resolution: string | null;
  excerpt: string | null;
  // Một câu do AI viết giải thích vì sao liên quan (không phải trích dẫn).
  relevance: string | null;
  // verified: khớp trang nguồn; unknown: chưa đối chiếu được (hoặc thuộc nhóm
  // danh_gia — không áp dụng đối chiếu); unverified: có trích dẫn không khớp
  // và đã bị ẩn (quote_removed = true).
  verification: "verified" | "unknown" | "unverified";
  quote_removed: boolean;
  // Ngày (YYYY-MM-DD) kết quả được lưu/làm mới trong kho tự lưu; null/thiếu = vừa tra cứu trực tiếp.
  stored_at?: string | null;
  // Tình trạng hiệu lực đã chuẩn hóa (nhóm van_ban).
  validity?: LiveValidity | null;
  // Chỉ dùng cho nhóm "danh_gia" (Đánh giá pháp lý & rủi ro).
  risk_level: "cao" | "trung_binh" | "thap" | null;
  references: LiveReference[];
  cited_documents: LiveCitedDocument[];
  disclaimer: string | null;
  // true = mục phân tích trực tiếp điểm mà kết luận dựa vào.
  addresses_question?: boolean;
  // Mã vấn đề pháp lý con khi câu hỏi được tách thành nhiều vấn đề.
  sub_issue?: string | null;
  // true = rủi ro đã được nâng lên để nhất quán với kết luận.
  risk_adjusted?: boolean;
  // Số Điều AI nêu + trạng thái đối chiếu với trang nguồn; article_citation_missing = phần phân tích không nêu số Điều nào.
  cited_articles?: LiveCitedArticle[];
  article_citation_missing?: boolean;
  // AI đánh dấu mục là PHƯƠNG ÁN HỢP PHÁP thay thế; số câu "hợp thức hóa" đã bị bỏ khỏi resolution (> 0 thì hiện lưu ý);
  // true = khuyến nghị có thưởng cố định/"đổi tên" mà AI chưa cảnh báo có thể bị coi là tiền lương (hiện cảnh báo chuẩn).
  lawful_alternative?: boolean;
  legitimizing_removed?: number;
  fixed_bonus_warning?: boolean;
}

export interface LiveSearchResponse {
  group: LiveGroup;
  group_label: string;
  query: string;
  mode: LiveMode;
  items: LiveItem[];
  notice: string | null;
  // Chỉ nhóm danh_gia: kết luận nhanh + câu hỏi gợi ý tiếp theo.
  overview: string | null;
  followups: string[];
  // Chỉ nhóm danh_gia với câu hỏi dạng "có đúng pháp luật không": kết luận trực tiếp kèm căn cứ.
  conclusion?: LiveConclusion | null;
  from_cache: boolean;
  // true = nhóm này được trả từ kho tự lưu (không tốn lượt tra cứu).
  from_store?: boolean;
  // Ngôn ngữ phần do AI viết (relevance, phân tích, tổng quan...): theo ngôn ngữ câu hỏi.
  // Trích dẫn nguyên văn từ trang nguồn luôn là tiếng Việt.
  lang?: "vi" | "en";
  searched_domains: string[];
  generated_at: string;
  // Số lượt còn lại trong tháng này; null = không giới hạn (quản trị viên).
  remaining_calls: number | null;
  disclaimer: string;
}

export interface LiveGroupInfo {
  value: LiveGroup;
  label: string;
  domains: string[];
}

export interface LiveHistoryItem {
  query: string;
  mode: LiveMode;
  created_at: string;
}

export interface LiveInfo {
  enabled: boolean;
  // true = tài khoản quản trị viên: chỉ admin thấy ô "Cập nhật VBPL/Án lệ/Bản án". Thiếu = không phải admin.
  is_admin?: boolean;
  groups: LiveGroupInfo[];
  // Giới hạn lời gọi mỗi THÁNG của người dùng; null = không giới hạn (quản trị viên).
  monthly_limit: number | null;
  remaining_calls: number | null;
  disclaimer: string;
  // ---- Cá nhân hoá theo tài khoản ----
  business_field: string | null;
  recent_searches: LiveHistoryItem[];
}

export function getLegalLiveInfo() {
  return request<LiveInfo>("/legal/live/info");
}

// Số liệu kho tự lưu văn bản pháp luật/án lệ/bản án (chỉ đếm).
export interface LegalStoreStats {
  enabled: boolean;
  van_ban: number;
  an_le: number;
  ban_an: number;
  total: number;
  capacity: number;
  last_updated: string | null;
}

export function getLegalStoreStats() {
  return request<LegalStoreStats>("/legal/live/store-stats");
}

// Quản lý kho tự lưu — CHỈ ADMIN (người dùng thường nhận lỗi 403).
export interface LegalStoreDocument {
  id: number;
  doc_type: "van_ban" | "an_le" | "ban_an";
  title: string;
  number: string | null;
  issuer: string | null;
  status: string | null;
  source_url: string | null;
  stored_at: string | null;
  chunk_count: number;
}

export interface LegalStoreDocumentList {
  total: number;
  page: number;
  page_size: number;
  items: LegalStoreDocument[];
}

export function listLegalStoreDocuments(params: {
  q?: string;
  docType?: "van_ban" | "an_le" | "ban_an" | "";
  page?: number;
  pageSize?: number;
}) {
  const qs = new URLSearchParams({
    page: String(params.page ?? 1),
    page_size: String(params.pageSize ?? 20),
  });
  if (params.q && params.q.trim()) qs.set("q", params.q.trim());
  if (params.docType) qs.set("doc_type", params.docType);
  return request<LegalStoreDocumentList>(`/legal/live/store/documents?${qs.toString()}`);
}

export function deleteLegalStoreDocument(id: number) {
  return request<{ deleted: number }>(`/legal/live/store/documents/${id}`, { method: "DELETE" });
}

// Mỗi lần gọi tìm trong MỘT nhóm nguồn; giao diện gọi 4 nhóm song song
// (van_ban, an_le, ban_an, danh_gia). `requestText` là nội dung ô "Yêu cầu
// tra cứu" (tuỳ chọn) — vd trình tự thủ tục, biện pháp giảm rủi ro. `lang` = ngôn ngữ
// người tìm kiếm ("en" thì phần do AI viết trả về bằng tiếng Anh; mặc định tiếng Việt).
export function searchLegalLive(
  group: LiveGroup,
  q: string,
  mode: LiveMode,
  requestText?: string,
  lang?: "vi" | "en"
) {
  const qs = new URLSearchParams({ group, q, mode });
  if (requestText && requestText.trim()) qs.set("request", requestText.trim());
  if (lang === "en") qs.set("lang", "en");
  return request<LiveSearchResponse>(`/legal/live/search?${qs.toString()}`);
}

// Xoá lịch sử tra cứu của tài khoản: truyền `query` để xoá một cụm, bỏ trống để xoá tất cả.
export function clearLegalLiveHistory(query?: string) {
  const qs = query && query.trim() ? `?${new URLSearchParams({ query: query.trim() }).toString()}` : "";
  return request<{ deleted: number }>(`/legal/live/history${qs}`, { method: "DELETE" });
}

// Lĩnh vực hoạt động khách tự khai báo — dùng làm bối cảnh cá nhân hoá cho
// tra cứu pháp lý (xem GROUP_META/business field trong app/legal-lookup).
export function saveLegalBusinessField(businessField: string) {
  return request<{ business_field: string | null }>("/legal/live/profile", {
    method: "PUT",
    body: JSON.stringify({ business_field: businessField.trim() || null }),
  });
}

// ---------------------------------------------------------------
// "Cập nhật VBPL/Án lệ/Bản án" — Admin + khách hàng dán văn bản/nguồn,
// Legal AI tự phân loại rồi lưu vào cơ sở dữ liệu tra cứu để dùng cho các
// lượt tra cứu sau (POST /legal/contribute).
// ---------------------------------------------------------------
export interface LegalContributeResult {
  id: number;
  created: boolean;
  doc_type: string;
  doc_type_label: string;
  fields: string[];
  field_labels: string[];
  topics: string[];
  title: string;
  status: string;
  status_label: string;
  chunk_count: number;
  message: string;
}

export function contributeLegalDocument(
  content: string,
  sourceName?: string,
  sourceUrl?: string
) {
  return request<LegalContributeResult>("/legal/contribute", {
    method: "POST",
    body: JSON.stringify({
      content,
      source_name: sourceName?.trim() || null,
      source_url: sourceUrl?.trim() || null,
    }),
  });
}

// ---------------------------------------------------------------
// Danh mục văn bản pháp luật theo lĩnh vực — NGƯỜI DÙNG CHỈ XEM (GET /legal/meta, /legal/search, /legal/documents/{id}).
// Admin cập nhật qua POST /legal/contribute; văn bản tự động được xếp vào lĩnh vực do Legal AI phân loại.
// ---------------------------------------------------------------
export interface LegalFieldStat {
  value: string;
  label: string;
  total: number;
  by_type: Record<string, number>;
}

export interface LegalMeta {
  total_documents: number;
  field_stats: LegalFieldStat[];
  last_updated: string | null;
}

export interface LegalCatalogItem {
  document_id: number;
  doc_type: string;
  doc_type_label: string;
  field_labels: string[];
  number: string | null;
  title: string;
  issuer: string | null;
  issued_on: string | null;
  status: string;
  status_label: string;
}

export interface LegalCatalogPage {
  total: number;
  page: number;
  page_size: number;
  items: LegalCatalogItem[];
}

export interface LegalDocumentChunk {
  id: number;
  position: number;
  locator: string | null;
  role: string;
  content: string;
}

export interface LegalDocumentDetail {
  id: number;
  doc_type_label: string;
  field_labels: string[];
  number: string | null;
  title: string;
  issuer: string | null;
  issued_on: string | null;
  effective_on: string | null;
  status_label: string;
  summary: string | null;
  source_name: string | null;
  source_url: string | null;
  data_updated_at: string | null;
  chunks: LegalDocumentChunk[];
  disclaimer: string;
}

export function getLegalMeta() {
  return request<LegalMeta>("/legal/meta");
}

// Liệt kê văn bản của một lĩnh vực (mới nhất trước). Không có từ khóa nên backend chỉ lọc + sắp xếp.
export function listLegalCatalog(field: string, page = 1, pageSize = 10) {
  const qs = new URLSearchParams({
    field,
    sort: "newest",
    page: String(page),
    page_size: String(pageSize),
  });
  return request<LegalCatalogPage>(`/legal/search?${qs.toString()}`);
}

export function getLegalDocument(id: number) {
  return request<LegalDocumentDetail>(`/legal/documents/${id}`);
}

// ---------------------------------------------------------------
// Tư vấn pháp lý AI (IRAC) — POST /legal/research, POST /legal/research/export
// Hợp đồng dữ liệu theo CLAUDE.md mục 3 (đường dẫn không có /api/v1, xem mục 7.6).
// Gọi TRỰC TIẾP FastAPI qua NEXT_PUBLIC_API_URL kèm JWT (không qua API route của
// Vercel) để không dính giới hạn timeout của Serverless Function (CLAUDE.md mục 2.5).
// ---------------------------------------------------------------
export type ResearchLang = "VI" | "EN" | "ZH" | "KO" | "JA";

// Vòng đời hiệu lực theo hợp đồng dữ liệu (ACTIVE = còn hiệu lực).
export type CitedArticleStatus = "ACTIVE" | "EXPIRED" | "AMENDED";

export interface CitedArticle {
  // Khoá dùng trong thẻ [cite:<cite_key>] của answer_markdown, vd "art_1".
  cite_key: string;
  doc_number: string;
  doc_title: string;
  article_number: string; // vd "Điều 35"
  article_title: string | null;
  // Nguyên văn Điều lấy từ PostgreSQL.
  content: string;
  status: CitedArticleStatus;
  effective_date: string | null; // "YYYY-MM-DD"
  // 1–2 câu trích nguyên văn từ content để tô sáng; null = không có.
  highlight_snippet: string | null;
  source_url?: string | null;
}

export type SuggestedContractType = "SERVICE" | "LABOR" | "SALES" | "NDA" | "PROBATION";

export interface SuggestedAction {
  type: "CREATE_CONTRACT";
  contract_type: SuggestedContractType;
  label: string;
}

export interface LegalResearchData {
  query_id: string;
  detected_language: ResearchLang;
  answer_markdown: string;
  cited_articles: CitedArticle[];
  missing_info_questions: string[];
  suggested_action: SuggestedAction | null;
}

// Pipeline gọi 2 LLM + 1 embedding nên có thể mất vài chục giây.
const RESEARCH_TIMEOUT_MS = 120000;

export async function researchLegal(
  userQuery: string,
  signal?: AbortSignal,
  outputLanguage?: string
): Promise<LegalResearchData> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), RESEARCH_TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort);
  try {
    return await request<LegalResearchData>("/legal/research", {
      method: "POST",
      body: JSON.stringify({
        user_query: userQuery,
        ...(outputLanguage ? { output_language: outputLanguage } : {}),
      }),
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      // Người dùng chủ động huỷ (gửi câu hỏi mới) thì giữ nguyên lỗi để nơi gọi bỏ qua.
      if (signal?.aborted) throw err;
      throw new ApiError(0, "Yêu cầu tư vấn quá thời gian chờ, vui lòng thử lại.");
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", onAbort);
  }
}

export type ResearchStage = "analyze" | "retrieve" | "rerank" | "synthesize";

export async function researchLegalStream(
  userQuery: string,
  options?: {
    signal?: AbortSignal;
    outputLanguage?: string;
    onStage?: (stage: ResearchStage) => void;
    onDelta?: (answerMarkdown: string) => void;
  }
): Promise<LegalResearchData> {
  const signal = options?.signal;
  const outputLanguage = options?.outputLanguage;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), RESEARCH_TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort);
  const token = getToken();
  try {
    const res = await fetch(`${API_URL}/legal/research/stream`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        user_query: userQuery,
        ...(outputLanguage ? { output_language: outputLanguage } : {}),
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      let detail = res.statusText;
      try {
        const body = await res.json();
        detail = body.detail || detail;
      } catch {
        // ignore non-JSON error body
      }
      throw new ApiError(res.status, detail);
    }
    if (!res.body) {
      return await researchLegal(userQuery, signal, outputLanguage);
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let finalData: LegalResearchData | null = null;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split("\n\n");
      buffer = parts.pop() || "";
      for (const rawBlock of parts) {
        const line = rawBlock
          .split("\n")
          .find((l) => l.startsWith("data: "));
        if (!line) continue;
        let ev: { event?: string; stage?: ResearchStage; answer_markdown?: string; data?: LegalResearchData; status?: number; detail?: string };
        try {
          ev = JSON.parse(line.slice(6));
        } catch {
          continue;
        }
        if (ev.event === "stage" && ev.stage) {
          options?.onStage?.(ev.stage);
        } else if (ev.event === "delta" && typeof ev.answer_markdown === "string") {
          options?.onDelta?.(ev.answer_markdown);
        } else if (ev.event === "error") {
          throw new ApiError(ev.status || 500, ev.detail || "Research error");
        } else if (ev.event === "done" && ev.data) {
          finalData = ev.data;
        }
      }
    }
    if (!finalData) {
      throw new ApiError(502, "Empty stream response");
    }
    return finalData;
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      if (signal?.aborted) throw err;
      throw new ApiError(0, "Yêu cầu tư vấn quá thời gian chờ, vui lòng thử lại.");
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", onAbort);
  }
}

export async function translateLegalResearch(
  data: LegalResearchData,
  targetLanguage: string
): Promise<LegalResearchData> {
  const translated = await request<{
    detected_language: LegalResearchData["detected_language"];
    answer_markdown: string;
    cited_articles?: LegalResearchData["cited_articles"];
    missing_info_questions: string[];
    suggested_action_label: string | null;
  }>("/legal/research/translate", {
    method: "POST",
    body: JSON.stringify({
      answer_markdown: data.answer_markdown,
      cited_articles: data.cited_articles || [],
      missing_info_questions: data.missing_info_questions || [],
      suggested_action_label: data.suggested_action?.label ?? null,
      target_language: targetLanguage,
    }),
  });
  return {
    ...data,
    detected_language: translated.detected_language,
    answer_markdown: translated.answer_markdown,
    cited_articles:
      translated.cited_articles && translated.cited_articles.length > 0
        ? translated.cited_articles
        : data.cited_articles,
    missing_info_questions: translated.missing_info_questions,
    suggested_action: data.suggested_action
      ? {
          ...data.suggested_action,
          label: translated.suggested_action_label || data.suggested_action.label,
        }
      : null,
  };
}

// Giống downloadFile nhưng dùng POST + thân JSON (xuất tư vấn kèm phụ lục điều luật).
async function downloadFilePost(path: string, body: unknown, filename: string) {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    let detail = "Download failed";
    try {
      const b = await res.json();
      detail = b.detail || detail;
    } catch {
      // response wasn't JSON — keep default
    }
    throw new ApiError(res.status, detail);
  }

  const blob = await res.blob();
  // Server có thể trả DOCX khi yêu cầu PDF (ZH/KO/JA; quyết định 16/11/2026): đổi đuôi tên tệp theo Content-Type thực nhận được.
  if (blob.type.includes("wordprocessingml") && filename.endsWith(".pdf")) {
    filename = filename.replace(/\.pdf$/, ".docx");
  }
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

// Thân yêu cầu của /legal/research/export (CHECKLIST 3.4, app/schemas/legal_research.py): backend không lưu kết quả tra cứu nên giao diện
// gửi lại chính kết quả tư vấn. detected_language quyết định nhãn của tệp; PDF hỗ trợ VI/EN, ZH/KO/JA yêu cầu PDF sẽ nhận DOCX.
export function exportLegalResearch(format: "docx" | "pdf", data: LegalResearchData) {
  return downloadFilePost(
    "/legal/research/export",
    {
      format,
      query_id: data.query_id,
      detected_language: data.detected_language,
      answer_markdown: data.answer_markdown,
      cited_articles: data.cited_articles,
    },
    `tu-van-phap-ly-${data.query_id.slice(0, 8)}.${format}`
  );
}

// ---------------------------------------------------------------
// Nạp văn bản từ vbpl.vn vào kho Tư vấn pháp lý AI (CHỈ quản trị viên) — app/schemas/legal_admin_ingest.py
// ---------------------------------------------------------------
export interface LegalIngestExisting {
  document_id: number;
  status: string;
  status_label: string;
  articles: number;
  embedded: number;
}

export interface LegalIngestPreview {
  url: string;
  can_apply: boolean;
  reason: string | null;
  doc_id: string;
  number: string | null;
  title: string;
  status: string;
  status_label: string;
  articles: number;
  missing_articles: string[];
  warnings: string[];
  usable_by_research: boolean;
  amended_registry_articles: number | null;
  existing: LegalIngestExisting | null;
  needs_acknowledge: boolean;
}

export interface LegalIngestJob {
  job_id: string;
  url: string;
  state: "running" | "done" | "failed";
  stage: string;
  message: string;
  number: string | null;
  title: string | null;
  status: string | null;
  articles: number | null;
  document_id: number | null;
  created: boolean | null;
  embed_done: number;
  embed_total: number;
  started_at: string;
  finished_at: string | null;
}

export interface LegalIngestAccess {
  admin: boolean;
  jobs: LegalIngestJob[];
}

// Người dùng thường nhận admin=false (HTTP 200) nên giao diện ẩn ô nạp mà không có lỗi 403 ngoài console.
export function getLegalIngestAccess() {
  return request<LegalIngestAccess>("/legal/admin/ingest/access");
}

// Xem trước: tải trang vbpl.vn, dựng văn bản, kiểm tra — KHÔNG ghi dữ liệu.
export function previewLegalIngest(url: string) {
  return request<LegalIngestPreview>("/legal/admin/ingest/preview", {
    method: "POST",
    body: JSON.stringify({ url }),
  });
}

// Bắt đầu nạp nền (202). Các trường expected_* lấy từ bản xem trước: trang nguồn đổi so với lúc xem thì server hủy, không ghi gì.
export function startLegalIngest(preview: LegalIngestPreview, acknowledgeWarnings: boolean) {
  return request<LegalIngestJob>("/legal/admin/ingest/jobs", {
    method: "POST",
    body: JSON.stringify({
      url: preview.url,
      expected_number: preview.number,
      expected_articles: preview.articles,
      expected_status: preview.status,
      acknowledge_warnings: acknowledgeWarnings,
    }),
  });
}

export function getLegalIngestJob(jobId: string) {
  return request<LegalIngestJob>(`/legal/admin/ingest/jobs/${encodeURIComponent(jobId)}`);
}

// ---------------------------------------------------------------
// U-C: Cập nhật văn bản pháp luật trên production (/legal/admin/update/*) — CHỈ quản trị viên
// ---------------------------------------------------------------
export interface LegalCoreLawOption {
  key: string;
  name: string;
  number: string;
  ingest: boolean;
}

export interface LegalUpdateDiff {
  added: string[];
  removed: string[];
  modified: string[];
  format_only: string[];
  unchanged: number;
}

export interface LegalUpdatePreview {
  kind: "core" | "vbpl" | "gov";
  key: string;
  external_id: string;
  number: string | null;
  title: string;
  filename: string | null;
  pages: number | null;
  chars: number | null;
  source_url: string | null;
  stored_source_url: string | null;
  exists: boolean;
  stored_document_id: number | null;
  stored_status: string | null;
  stored_status_label: string;
  new_status: string | null;
  new_status_label: string;
  final_status: string | null;
  final_status_label: string;
  status_kept: boolean;
  stored_articles: number;
  new_articles: number;
  diff: LegalUpdateDiff;
  source_tier?: string;
  source_tier_label?: string;
  verdict: "auto_ok" | "needs_review" | "blocked";
  verdict_label: string;
  reasons: string[];
  notes: string[];
  fingerprint: string;
  will_write: boolean;
  usable_by_research: boolean;
  can_apply: boolean;
  needs_acknowledge: boolean;
  needs_key_selection: boolean;
  detected_keys: string[];
}

export interface LegalUpdateJob {
  job_id: string;
  kind: "core" | "vbpl";
  target: string;
  state: "running" | "done" | "failed";
  stage: string;
  message: string;
  number: string | null;
  title: string | null;
  final_status: string | null;
  articles: number | null;
  document_id: number | null;
  created: boolean | null;
  embed_done: number;
  embed_total: number;
  started_at: string;
  finished_at: string | null;
}

export interface LegalUpdateAuditItem {
  id: number;
  at: string | null;
  actor: string;
  admin_id: number | null;
  kind: string;
  key: string;
  external_id: string;
  number: string | null;
  title: string | null;
  source_url: string | null;
  filename: string | null;
  state: string;
  verdict: string;
  acknowledged: boolean;
  status_from: string | null;
  status_to: string | null;
  status_kept: boolean;
  articles_before: number;
  articles_after: number;
  diff: Record<string, number> | null;
  added: string[] | null;
  removed: string[] | null;
  modified: string[] | null;
  reasons: string[] | null;
  document_id: number | null;
  embedded: number;
  embed_total: number;
  embed_error: string | null;
  fingerprint: string | null;
  message: string;
}

export interface LegalUpdateAccess {
  admin: boolean;
  core_laws: LegalCoreLawOption[];
  jobs: LegalUpdateJob[];
}

export function getLegalUpdateAccess() {
  return request<LegalUpdateAccess>("/legal/admin/update/access");
}

export function previewLegalUpdateUrl(url: string) {
  return request<LegalUpdatePreview>("/legal/admin/update/preview-url", {
    method: "POST",
    body: JSON.stringify({ url }),
  });
}

export function previewLegalUpdateFile(
  file: File,
  opts?: { coreKey?: string; sourceUrl?: string; skipNumberCheck?: boolean }
) {
  const form = new FormData();
  form.append("file", file);
  if (opts?.coreKey) form.append("core_key", opts.coreKey);
  if (opts?.sourceUrl) form.append("source_url", opts.sourceUrl);
  form.append("skip_number_check", opts?.skipNumberCheck ? "true" : "false");
  return request<LegalUpdatePreview>("/legal/admin/update/preview-file", {
    method: "POST",
    body: form,
  });
}

export function applyLegalUpdateUrl(
  url: string,
  expectedFingerprint: string,
  acknowledgeWarnings: boolean
) {
  return request<LegalUpdateJob>("/legal/admin/update/apply-url", {
    method: "POST",
    body: JSON.stringify({
      url,
      expected_fingerprint: expectedFingerprint,
      acknowledge_warnings: acknowledgeWarnings,
    }),
  });
}

export function applyLegalUpdateFile(
  file: File,
  coreKey: string,
  expectedFingerprint: string,
  opts?: { sourceUrl?: string; acknowledgeWarnings?: boolean; skipNumberCheck?: boolean }
) {
  const form = new FormData();
  form.append("file", file);
  form.append("core_key", coreKey);
  form.append("expected_fingerprint", expectedFingerprint);
  if (opts?.sourceUrl) form.append("source_url", opts.sourceUrl);
  form.append("acknowledge_warnings", opts?.acknowledgeWarnings ? "true" : "false");
  form.append("skip_number_check", opts?.skipNumberCheck ? "true" : "false");
  return request<LegalUpdateJob>("/legal/admin/update/apply-file", {
    method: "POST",
    body: form,
  });
}

export function getLegalUpdateJob(jobId: string) {
  return request<LegalUpdateJob>(`/legal/admin/update/jobs/${encodeURIComponent(jobId)}`);
}

export function getLegalUpdateHistory(limit = 30, key?: string) {
  const qs = new URLSearchParams({ limit: String(limit) });
  if (key) qs.set("key", key);
  return request<LegalUpdateAuditItem[]>(`/legal/admin/update/history?${qs.toString()}`);
}

// ---------------------------------------------------------------
// U-B: Quản lý metadata pháp lý trong DB (/legal/admin/metadata/*) — CHỈ quản trị viên
// ---------------------------------------------------------------
export interface LegalMetadataKind {
  kind: string;
  label: string;
  example: Record<string, unknown> | null;
}

export interface LegalMetadataAccess {
  admin: boolean;
  kinds: LegalMetadataKind[];
  pending: number;
}

export interface LegalMetadataEntry {
  id: number;
  kind: string;
  key: string;
  payload: Record<string, unknown> | null;
  active: boolean;
  position: number;
  pending_payload: Record<string, unknown> | null;
  pending_action: "upsert" | "retire" | null;
  pending_by: string | null;
  pending_at: string | null;
  pending_note: string | null;
  version: number;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface LegalMetadataAuditItem {
  id: number;
  at: string | null;
  actor: string;
  action: string;
  kind: string;
  key: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  note: string | null;
}

export interface LegalMetadataSeedReport {
  applied: boolean;
  total_inserted: number;
  inserted: Record<string, string[]>;
  unchanged: Record<string, number>;
  differs: Record<string, string[]>;
  db_only: Record<string, string[]>;
}

export interface LegalMetadataVerifyKind {
  missing: string[];
  differs: string[];
  extra: string[];
}

export function getLegalMetadataAccess() {
  return request<LegalMetadataAccess>("/legal/admin/metadata/access");
}

export function getLegalMetadataKinds() {
  return request<LegalMetadataKind[]>("/legal/admin/metadata/kinds");
}

export function getLegalMetadataEntries(params?: { kind?: string; key?: string; pendingOnly?: boolean }) {
  const qs = new URLSearchParams();
  if (params?.kind) qs.set("kind", params.kind);
  if (params?.key) qs.set("key", params.key);
  if (params?.pendingOnly) qs.set("pending_only", "true");
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return request<LegalMetadataEntry[]>(`/legal/admin/metadata/entries${suffix}`);
}

export function getLegalMetadataAudit(params?: { kind?: string; key?: string; limit?: number }) {
  const qs = new URLSearchParams();
  if (params?.kind) qs.set("kind", params.kind);
  if (params?.key) qs.set("key", params.key);
  if (params?.limit) qs.set("limit", String(params.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return request<LegalMetadataAuditItem[]>(`/legal/admin/metadata/audit${suffix}`);
}

export function proposeLegalMetadata(
  kind: string,
  payload: Record<string, unknown>,
  note?: string,
  expectedKey?: string
) {
  return request<LegalMetadataEntry>("/legal/admin/metadata/entries/propose", {
    method: "POST",
    body: JSON.stringify({
      kind,
      payload,
      note: note || null,
      expected_key: expectedKey || null,
    }),
  });
}

export function retireLegalMetadata(kind: string, key: string, note?: string) {
  return request<LegalMetadataEntry>("/legal/admin/metadata/entries/retire", {
    method: "POST",
    body: JSON.stringify({ kind, key, note: note || null }),
  });
}

export function approveLegalMetadata(kind: string, key: string, expectedVersion?: number) {
  return request<LegalMetadataEntry>("/legal/admin/metadata/entries/approve", {
    method: "POST",
    body: JSON.stringify({ kind, key, expected_version: expectedVersion ?? null }),
  });
}

export function rejectLegalMetadata(kind: string, key: string, note?: string) {
  return request<LegalMetadataEntry>("/legal/admin/metadata/entries/reject", {
    method: "POST",
    body: JSON.stringify({ kind, key, note: note || null }),
  });
}

export function seedLegalMetadata(apply = false) {
  return request<LegalMetadataSeedReport>(`/legal/admin/metadata/seed?apply=${apply ? "true" : "false"}`, {
    method: "POST",
  });
}

export function verifyLegalMetadata() {
  return request<Record<string, LegalMetadataVerifyKind>>("/legal/admin/metadata/verify");
}

// =====================================================================
// Admin Legal Sync Queue (S4)
// =====================================================================

export interface LegalSyncQueueItem {
  id: number;
  created_at: string;
  updated_at: string;
  number: string;
  number_key: string;
  title: string;
  kind: string;
  issue_date: string | null;
  effective_date: string | null;
  discovery_source: string;
  discovery_url: string | null;
  official_url: string | null;
  source_tier: string;
  verdict: string;
  reasons: string[] | null;
  queue_status: string;
  resolved_by: string | null;
  resolved_at: string | null;
  document_id: number | null;
  note: string | null;
}

export interface LegalSyncDiscoverReport {
  discovered_total: number;
  to_process: number;
  auto_approved: number;
  queued_review: number;
  queued_tier2: number;
  skipped_known: number;
  errors: string[];
}

export function listLegalSyncQueue(status = "pending,waiting_official", limit = 50) {
  const qs = new URLSearchParams({ status, limit: String(limit) });
  return request<LegalSyncQueueItem[]>(`/legal/admin/sync-queue?${qs.toString()}`);
}

export function attachOfficialUrlToSyncItem(itemId: number, officialUrl: string) {
  return request<LegalSyncQueueItem>(`/legal/admin/sync-queue/${itemId}/attach-url`, {
    method: "POST",
    body: JSON.stringify({ official_url: officialUrl }),
  });
}

export function approveLegalSyncItem(itemId: number) {
  return request<LegalSyncQueueItem>(`/legal/admin/sync-queue/${itemId}/approve`, {
    method: "POST",
  });
}

// ---------------------------------------------------------------
// Phân tích hồ sơ đa tài liệu (Dossiers) & Quy trình pháp chế (Workflows)
// ---------------------------------------------------------------
export interface DossierSummary {
  executive_summary: string;
  timeline: Array<{ date: string; event: string; source_doc: string }>;
  contradictions: string[];
  missing_documents: string[];
  risks: Array<{ severity: "high" | "medium" | "low"; title: string; detail: string; legal_basis: string }>;
  recommendations: string[];
}

export interface DossierDocumentItem {
  id: number;
  filename: string;
  file_ext: string;
  char_count: number;
  summary: {
    doc_role: string;
    parties: string[];
    key_dates: string[];
    key_amounts: string[];
    summary: string;
    issues_found: string[];
  } | null;
}

export interface LegalDossierItem {
  id: number;
  title: string;
  dossier_type: string;
  dossier_type_label: string;
  description: string | null;
  status: "processing" | "done" | "failed";
  error_message: string | null;
  summary: DossierSummary | null;
  report_markdown: string | null;
  document_count: number;
  created_at: string;
  documents?: DossierDocumentItem[];
}

export function listDossierTypes(lang = "vi") {
  return request<{ types: Array<{ key: string; label: string }> }>(`/dossiers/types?lang=${encodeURIComponent(lang)}`);
}

export function listDossiers(lang = "vi") {
  return request<LegalDossierItem[]>(`/dossiers?lang=${encodeURIComponent(lang)}`);
}

export function getDossier(id: number, lang = "vi") {
  return request<LegalDossierItem>(`/dossiers/${id}?lang=${encodeURIComponent(lang)}`);
}

export async function createDossier(formData: FormData): Promise<LegalDossierItem> {
  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_URL}/dossiers`, {
    method: "POST",
    headers,
    body: formData,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, data?.detail || "Không thể tạo hồ sơ.");
  }
  return data as LegalDossierItem;
}

export function deleteDossier(id: number) {
  return request<{ message: string }>(`/dossiers/${id}`, { method: "DELETE" });
}

export interface WorkflowTaskItem {
  id: number;
  step_order: number;
  title: string;
  legal_basis: string | null;
  description: string | null;
  status: "pending" | "in_progress" | "done" | "skipped";
  due_date: string | null;
  assignee_email: string | null;
  note: string | null;
}

export interface WorkflowRunItem {
  id: number;
  template_key: string;
  title: string;
  status: "active" | "completed" | "cancelled";
  dossier_id: number | null;
  progress: { done: number; total: number };
  created_at: string;
  tasks: WorkflowTaskItem[];
}

export interface WorkflowTemplateItem {
  key: string;
  name: string;
  category: string;
  description: string;
  steps: Array<{
    step_order: number;
    title: string;
    legal_basis: string;
    description: string;
    sla_days: number;
  }>;
}

export function listWorkflowTemplates(lang = "vi") {
  return request<{ templates: WorkflowTemplateItem[] }>(`/workflows/templates?lang=${encodeURIComponent(lang)}`);
}

export function listWorkflowRuns(lang = "vi") {
  return request<WorkflowRunItem[]>(`/workflows?lang=${encodeURIComponent(lang)}`);
}

export function createWorkflowRun(payload: { template_key: string; title?: string; dossier_id?: number; lang?: string }) {
  return request<WorkflowRunItem>("/workflows", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateWorkflowTask(
  taskId: number,
  payload: { status?: string; assignee_email?: string; due_date?: string; note?: string },
  lang = "vi"
) {
  return request<WorkflowRunItem>(`/workflows/tasks/${taskId}?lang=${encodeURIComponent(lang)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteWorkflowRun(runId: number) {
  return request<{ message: string }>(`/workflows/${runId}`, { method: "DELETE" });
}

export function rejectLegalSyncItem(itemId: number, note?: string) {
  return request<LegalSyncQueueItem>(`/legal/admin/sync-queue/${itemId}/reject`, {
    method: "POST",
    body: JSON.stringify({ note: note || null }),
  });
}

export function triggerLegalSyncDiscovery(lookbackDays = 14, apply = false) {
  return request<LegalSyncDiscoverReport>("/legal/admin/sync-queue/discover", {
    method: "POST",
    body: JSON.stringify({ lookback_days: lookbackDays, apply }),
  });
}

export { ApiError };
