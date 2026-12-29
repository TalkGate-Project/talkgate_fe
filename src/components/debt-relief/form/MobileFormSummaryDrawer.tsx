"use client";

import { useEffect, useState } from "react";
import type { DiagnosisDerivedValues, DiagnosisFormState } from "@/types/debtRelief";
import type { FormStepMeta } from "./steps";
import FormCustomerSummary from "./FormCustomerSummary";
import FormFinancialSummary from "./FormFinancialSummary";
import FormStepChecklist from "./FormStepChecklist";

function ChevronIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden
      className={`transition-transform ${expanded ? "rotate-180" : ""}`}
    >
      <path d="M5 7.5l5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type Props = {
  form: DiagnosisFormState;
  derived: DiagnosisDerivedValues;
  steps: FormStepMeta[];
  currentIndex: number;
  onSelectStep: (index: number) => void;
  /** 실제 고객 레코드와 연동된 데이터면 이름 옆에 연동 아이콘을 붙인다. */
  isCustomerConnected?: boolean;
  linkedCustomerName?: string;
  linkedCustomerContact?: string;
  onCustomerLink?: () => void;
  onCustomerInfo?: () => void;
  onCustomerUnlink?: () => void;
};

// 전역 헤더 54px + 하단 FormMobileActionBar(~69px + safe-area)를 제외한 높이.
const DRAWER_MAX_H = "max-h-[calc(100dvh-54px-69px-env(safe-area-inset-bottom))]";

// 모바일 전용 상단 요약 드로어. 데스크톱 FormSidebar와 달리 상시 펼침이 아니라
// collapsed / expanded 로컬 상태를 갖는 별개 컴포넌트.
export default function MobileFormSummaryDrawer({
  form,
  derived,
  steps,
  currentIndex,
  onSelectStep,
  isCustomerConnected = false,
  linkedCustomerName,
  linkedCustomerContact,
  onCustomerLink,
  onCustomerInfo,
  onCustomerUnlink,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const step = steps[currentIndex];

  useEffect(() => {
    setExpanded(false);
  }, [currentIndex]);

  const handleSelectStep = (index: number) => {
    if (index === currentIndex) return;
    onSelectStep(index);
  };

  return (
    <div
      className={`lg:hidden sticky top-[54px] z-30 surface flex flex-col ${
        expanded ? DRAWER_MAX_H : ""
      }`}
    >
      {/* Figma: 헤더 영역 57px — 단계/제목을 세로 가운데 정렬, 하단 구분선+화살표 겹침 */}
      <div className="relative shrink-0 h-[57px]">
        <div className="flex items-center gap-2 px-6 h-full">
          <span className="shrink-0 inline-flex items-center justify-center h-7 px-2.5 rounded-full bg-neutral-20 text-[13px] font-semibold text-neutral-60">
            {currentIndex + 1}/{steps.length}
          </span>
          <h2 className="flex-1 min-w-0 truncate text-[16px] font-bold leading-[19px] text-foreground">
            {step.label}
          </h2>
        </div>

        <div className="absolute inset-x-0 bottom-0 h-0 flex justify-center pointer-events-none">
          <div role="separator" className="absolute inset-x-0 top-0 h-px bg-neutral-20" />
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-label={expanded ? "요약 접기" : "요약 펼치기"}
            className="pointer-events-auto relative z-10 cursor-pointer w-6 h-6 grid place-items-center rounded-full bg-card text-neutral-50 border border-neutral-30 hover:text-neutral-70 -translate-y-1/2"
          >
            <ChevronIcon expanded={expanded} />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-neutral-10 px-6 pt-3 pb-5 flex flex-col gap-4">
          <FormCustomerSummary
            form={form}
            isCustomerConnected={isCustomerConnected}
            linkedCustomerName={linkedCustomerName}
            linkedCustomerContact={linkedCustomerContact}
            onCustomerLink={onCustomerLink}
            onCustomerInfo={onCustomerInfo}
            onCustomerUnlink={onCustomerUnlink}
          />
          <FormFinancialSummary derived={derived} className="bg-card" />
          <FormStepChecklist
            steps={steps}
            currentIndex={currentIndex}
            onSelectStep={handleSelectStep}
            form={form}
          />
        </div>
      )}
    </div>
  );
}
