import TrashOutlineIcon from "@/components/debt-relief/TrashOutlineIcon";
import FormAnalyzeButton from "./FormAnalyzeButton";
import FormSaveDraftButton from "./FormSaveDraftButton";
import FormStepNavButton from "./FormStepNavButton";

type Props = {
  isFirst: boolean;
  isLast: boolean;
  onBack: () => void;
  onNext: () => void;
  onAnalyze: () => void;
  analyzing: boolean;
  analyzeReady: boolean;
  onSaveDraft: () => void;
  savingDraft: boolean;
  draftSaved: boolean;
};

type DesktopProps = Props & {
  /** 삭제할 수 있는 작성중 건일 때만 전달한다. */
  onDelete?: () => void;
  deleting: boolean;
};

/**
 * 데스크톱 폼 카드 푸터 — 왼쪽은 문서 관리(임시저장·삭제), 오른쪽은 진행(이전·다음·분석하기).
 * 마지막 단계에서는 분석하기가 다음 자리까지 넓어져, 이전 버튼이 다음 자리로 밀려와
 * 연속 클릭 시 되돌아가는 일을 막는다. (228 = 다음 100 + 간격 8 + 분석하기 120)
 */
export function FormDesktopActionBar({
  isFirst,
  isLast,
  onBack,
  onNext,
  onAnalyze,
  analyzing,
  analyzeReady,
  onSaveDraft,
  savingDraft,
  draftSaved,
  onDelete,
  deleting,
}: DesktopProps) {
  return (
    <div className="hidden lg:flex items-center justify-between gap-4 px-7 py-4">
      <div className="flex items-center gap-1">
        <FormSaveDraftButton
          saving={savingDraft}
          saved={draftSaved}
          disabled={savingDraft || analyzing}
          onClick={onSaveDraft}
        />
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            disabled={deleting || savingDraft || analyzing}
            aria-label={deleting ? "진단 삭제 중" : "진단 삭제"}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[5px] px-3 text-[15px] font-semibold leading-[18px] tracking-[-0.02em] text-danger-40 whitespace-nowrap transition-colors cursor-pointer hover:bg-neutral-10 disabled:cursor-not-allowed disabled:opacity-50 [&>svg]:h-[18px] [&>svg]:w-[18px]"
          >
            <TrashOutlineIcon />
            {deleting ? "삭제 중" : "삭제"}
          </button>
        )}
      </div>
      <div className="flex items-center gap-2">
        {!isFirst && <FormStepNavButton direction="prev" onClick={onBack} className="w-[100px]" />}
        {!isLast && <FormStepNavButton direction="next" onClick={onNext} className="w-[100px]" />}
        <FormAnalyzeButton
          ready={analyzeReady}
          analyzing={analyzing}
          onClick={onAnalyze}
          className={isLast ? "w-[228px]" : "w-[120px]"}
        />
      </div>
    </div>
  );
}

/** 모바일 하단 고정 바 — 폼의 모든 동작을 한 줄에 모은다. 높이를 바꾸면 MobileFormSummaryDrawer의 DRAWER_MAX_H도 맞출 것. */
export function FormMobileActionBar({
  isFirst,
  isLast,
  onBack,
  onNext,
  onAnalyze,
  analyzing,
  analyzeReady,
  onSaveDraft,
  savingDraft,
  draftSaved,
}: Props) {
  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 surface border-t border-neutral-20 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center gap-2">
      <FormSaveDraftButton
        iconOnly
        saving={savingDraft}
        saved={draftSaved}
        disabled={savingDraft || analyzing}
        onClick={onSaveDraft}
      />
      {!isFirst && <FormStepNavButton iconOnly direction="prev" onClick={onBack} className="w-11 shrink-0" />}
      {!isLast && <FormStepNavButton direction="next" onClick={onNext} className="flex-1 min-w-0" />}
      <FormAnalyzeButton
        ready={analyzeReady}
        analyzing={analyzing}
        onClick={onAnalyze}
        className="flex-1 min-w-0"
      />
    </div>
  );
}
