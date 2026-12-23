"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader2, CheckCircle2 } from "lucide-react";
import { getBillingStatus, BillingStatus } from "@/lib/api";
import { useLang, type Lang } from "@/lib/lang";

const PAY_TEXT: Record<
  Lang,
  {
    title: string;
    subtitle: string;
    orderLabel: string;
    checking: string;
    upgraded: string;
    pending: string;
    home: string;
  }
> = {
  vi: {
    title: "Thanh toán thành công",
    subtitle: "Cảm ơn bạn. Thanh toán của bạn đang được xác nhận qua SePay.",
    orderLabel: "Mã đơn hàng:",
    checking: "Đang xác nhận thanh toán với hệ thống...",
    upgraded: "Tài khoản của bạn đã được nâng cấp.",
    pending:
      "Hệ thống chưa xác nhận thanh toán. Nếu bạn đã thanh toán thành công, vui lòng đợi thêm ít phút rồi tải lại trang chủ — hệ thống có thể cần thêm thời gian xử lý.",
    home: "Về trang chủ",
  },
  en: {
    title: "Payment Successful",
    subtitle: "Thank you. Your payment is being verified via SePay.",
    orderLabel: "Order ID:",
    checking: "Verifying payment with the system...",
    upgraded: "Your account has been upgraded.",
    pending:
      "Payment is not confirmed yet. If you have completed the transfer, please wait a few minutes and reload the homepage — processing may take a moment.",
    home: "Back to Home",
  },
  zh: {
    title: "支付成功",
    subtitle: "感谢您。系统正在通过 SePay 确认您的付款。",
    orderLabel: "订单号：",
    checking: "正在与系统确认付款...",
    upgraded: "您的账户已成功升级。",
    pending: "系统尚未确认付款。如您已完成支付，请稍候几分钟后刷新首页。",
    home: "返回首页",
  },
  ko: {
    title: "결제 완료",
    subtitle: "감사합니다. SePay를 통해 결제를 확인하고 있습니다.",
    orderLabel: "주문 번호:",
    checking: "시스템에서 결제를 확인하는 중...",
    upgraded: "계정이 성공적으로 업그레이드되었습니다.",
    pending: "아직 결제가 확인되지 않았습니다. 송금을 완료하셨다면 몇 분 후 홈페이지를 새로고침해 주세요.",
    home: "홈으로 돌아가기",
  },
  ja: {
    title: "お支払い完了",
    subtitle: "ありがとうございます。SePay経由でお支払いを確認しています。",
    orderLabel: "注文番号:",
    checking: "システムでお支払いを確認中...",
    upgraded: "アカウントがアップグレードされました。",
    pending: "お支払いの確認がまだ完了していません。送金済みの場合は数分後にトップページを再読み込みしてください。",
    home: "トップページへ戻る",
  },
};

// useSearchParams() bắt buộc phải nằm trong <Suspense> ở App Router,
// nếu không `next build` sẽ báo lỗi và dừng build.
export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <main
          style={{
            maxWidth: "720px",
            margin: "80px auto",
            padding: "24px",
            textAlign: "center",
          }}
        >
          <Loader2 className="animate-spin" size={24} />
        </main>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const orderInvoiceNumber = searchParams.get("order");
  const [lang] = useLang();
  const t = PAY_TEXT[lang];

  const [status, setStatus] = useState<BillingStatus | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    // IPN SePay có thể xử lý chậm hơn vài giây so với
    // lúc user quay lại trang này, nên thử poll vài lần.
    let attempts = 0;
    const maxAttempts = 6;

    const poll = async () => {
      try {
        const s = await getBillingStatus();
        setStatus(s);
        attempts += 1;
        if (!s.is_pro && attempts < maxAttempts) {
          setTimeout(poll, 2000);
        } else {
          setChecking(false);
        }
      } catch {
        setChecking(false);
      }
    };

    poll();
  }, []);

  return (
    <main
      style={{
        maxWidth: "720px",
        margin: "80px auto",
        padding: "24px",
        textAlign: "center",
      }}
    >
      <h1>{t.title}</h1>

      <p>{t.subtitle}</p>

      {orderInvoiceNumber && (
        <p>
          <strong>{t.orderLabel}</strong> {orderInvoiceNumber}
        </p>
      )}

      <div style={{ margin: "24px 0" }}>
        {checking && (
          <p style={{ display: "flex", justifyContent: "center", gap: 8 }}>
            <Loader2 className="animate-spin" size={18} />
            {t.checking}
          </p>
        )}

        {!checking && status?.is_pro && (
          <p
            style={{
              color: "#16a34a",
              display: "flex",
              justifyContent: "center",
              gap: 8,
            }}
          >
            <CheckCircle2 size={18} /> {t.upgraded}
          </p>
        )}

        {!checking && status && !status.is_pro && <p>{t.pending}</p>}
      </div>

      <Link href="/" style={{ display: "inline-block", marginTop: "24px" }}>
        {t.home}
      </Link>
    </main>
  );
}