"use client";

import { useRouter } from "next/navigation";
import { useFieldSalesAccess } from "@/hooks/useFieldSales";

function SummaryIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="4" y="3" width="16" height="18" rx="4" stroke="currentColor" strokeWidth="2" />
      <path
        d="M8.5 16V13M12 16V8M15.5 16V11"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 외부 미팅용 요약 화면(영업용 보기) 진입 버튼. 열람 권한이 없으면 아무것도 그리지 않는다.
 * list: 목록에서 들어가는 아이콘 버튼. switch: 결과 화면과 요약 화면을 오가는 버튼으로,
 * 여러 번 오가도 뒤로 가기가 목록으로 이어지도록 방문 기록을 쌓지 않는다.
 */
export default function FieldSalesLinkButton({
  analysisId,
  customerName,
  variant = "list",
}: {
  analysisId: string;
  customerName: string;
  variant?: "list" | "switch";
}) {
  const router = useRouter();
  const { canView } = useFieldSalesAccess();
  if (!canView) return null;

  const summaryPath = `/debt-relief/${analysisId}/summary`;

  if (variant === "switch") {
    return (
      <button
        type="button"
        onClick={() => router.replace(summaryPath)}
        title="영업용 보기"
        aria-label="영업용 보기"
        className="grid size-[34px] shrink-0 cursor-pointer place-items-center rounded-[5px] border border-neutral-30 bg-neutral-0 text-foreground hover:bg-neutral-10"
      >
        <SummaryIcon />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        router.push(summaryPath);
      }}
      onKeyDown={(event) => event.stopPropagation()}
      title="영업용 보기"
      aria-label={`${customerName} 영업용 보기`}
      className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-[8px] text-neutral-50 transition-colors hover:bg-neutral-20 hover:text-neutral-80"
    >
      <SummaryIcon />
    </button>
  );
}
