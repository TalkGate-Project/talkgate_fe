"use client";

import { useRouter } from "next/navigation";
import { useFieldSalesAccess } from "@/hooks/useFieldSales";

/**
 * 외부 미팅용 요약 화면(간편 보기) 진입 버튼. 열람 권한이 없으면 아무것도 그리지 않는다.
 * 고객이 화면을 함께 볼 수 있어 용도를 드러내는 문구 없이 아이콘만 둔다.
 */
export default function FieldSalesLinkButton({
  analysisId,
  customerName,
}: {
  analysisId: string;
  customerName: string;
}) {
  const router = useRouter();
  const { canView } = useFieldSalesAccess();
  if (!canView) return null;

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        router.push(`/debt-relief/${analysisId}/summary`);
      }}
      onKeyDown={(event) => event.stopPropagation()}
      title="간편 보기"
      aria-label={`${customerName} 간편 보기`}
      className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-[8px] text-neutral-50 transition-colors hover:bg-neutral-20 hover:text-neutral-80"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
        <rect x="4" y="3" width="16" height="18" rx="4" stroke="currentColor" strokeWidth="2" />
        <path
          d="M8.5 16V13M12 16V8M15.5 16V11"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
