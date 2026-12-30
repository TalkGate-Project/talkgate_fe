import { useState, type ReactNode } from "react";
import FieldSalesEditModal, { NumberField } from "./FieldSalesEditModal";
import {
  isWithinLimit,
  PLAN_KEYS,
  PLAN_TERM_LIMITS,
  type PlanComparisonTerms,
  type PlanKey,
  type PlanTerms,
} from "./planComparison";
import { formatExactDebtWon, formatMonthlyWon } from "./fieldSalesMetrics";

type TermField = { name: keyof PlanTerms; label: string; unit: string };

const BALANCE_FIELD: TermField = { name: "balanceWon", label: "변제 예상 금액", unit: "원" };

const PERIOD_FIELDS: TermField[] = [
  { name: "rehabilitationMonths", label: "개인회생 기간", unit: "개월" },
  { name: "repaymentMonths", label: "신복위 변제 기간", unit: "개월" },
];

const FEE_FIELDS: TermField[] = [
  { name: "feeMonthlyWon", label: "월 수임료", unit: "원" },
  { name: "feeMonths", label: "납부 기간", unit: "개월" },
];

const TERM_NAMES = Object.keys(PLAN_TERM_LIMITS) as (keyof PlanTerms)[];

/** 입력 중 비어 있는 칸을 표현하기 위해 null을 허용한다. */
type DraftTerms = Record<PlanKey, Record<keyof PlanTerms, number | null>>;

type CompleteTerms = { [Name in keyof PlanTerms]: number };

function isCompleteDraft(draft: DraftTerms): draft is Record<PlanKey, CompleteTerms> {
  return PLAN_KEYS.every((planKey) =>
    TERM_NAMES.every((name) => isWithinLimit(draft[planKey][name], PLAN_TERM_LIMITS[name]))
  );
}

function describeLimitError(
  value: number | null,
  limit: { min: number; max: number },
  unit: string
): string | null {
  if (isWithinLimit(value, limit)) return null;
  return `${limit.min.toLocaleString("ko-KR")}~${limit.max.toLocaleString("ko-KR")}${unit} 사이로 입력해주세요.`;
}

function MonthlyResult({
  defaultBalanceWon,
  repaymentMonths,
}: {
  defaultBalanceWon: number;
  repaymentMonths: number | null;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 rounded-[12px] bg-neutral-20 px-4 py-3 leading-6">
      <span className="shrink-0 text-[14px] font-medium text-neutral-60">월 변제액</span>
      <output className="text-right text-[16px] font-bold text-foreground">
        {isWithinLimit(repaymentMonths, PLAN_TERM_LIMITS.repaymentMonths)
          ? formatMonthlyWon(defaultBalanceWon / repaymentMonths)
          : "-"}
      </output>
    </div>
  );
}

/** 두 플랜의 월 변제액을 계산하는 금액. 첫 카드의 총 변제액이라 여기서 고치면 변제 계획 자체가 바뀐다. */
function SharedBalance({
  balanceWon,
  onAdjust,
  isAdjustLoading,
}: {
  balanceWon: number;
  onAdjust: (() => void) | null;
  isAdjustLoading: boolean;
}) {
  return (
    <section className="mt-6 flex items-center justify-between gap-4 rounded-[20px] bg-background p-5">
      <div className="min-w-0">
        <h3 className="text-[14px] font-medium leading-5 text-neutral-60">공통 변제 금액</h3>
        <p className="mt-0.5 text-[24px] font-bold leading-8 tracking-[-0.03em] text-foreground">
          {formatExactDebtWon(balanceWon)}
        </p>
        <p className="mt-0.5 text-[13px] font-medium leading-5 text-neutral-60">
          플랜 A·B의 월 변제액 기준
        </p>
      </div>
      {onAdjust ? (
        <button
          type="button"
          onClick={onAdjust}
          disabled={isAdjustLoading}
          aria-label="공통 변제 금액 수정"
          className="h-9 shrink-0 cursor-pointer rounded-[10px] bg-neutral-20 px-3.5 text-[14px] font-semibold text-neutral-70 transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40"
        >
          수정
        </button>
      ) : null}
    </section>
  );
}

function FieldGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-5 flex flex-col gap-4 border-t border-border pt-5">
      <h4 className="text-[15px] font-bold leading-6 text-foreground">{title}</h4>
      {children}
    </div>
  );
}

export default function FieldSalesPlanEditModal({
  initialTerms,
  defaultBalanceWon,
  onAdjustRepayment,
  isAdjustLoading,
  onSave,
  onClose,
}: {
  initialTerms: PlanComparisonTerms;
  /** 첫 카드의 총 변제액이며 월 변제액의 기준. 변제 예상 금액을 이 값 그대로 저장하면 이후 변제 계획이 바뀔 때 함께 따라간다. */
  defaultBalanceWon: number;
  /** 변제 계획 조정 창을 이 창 위에 연다. 조정할 수 없는 절차면 null */
  onAdjustRepayment: (() => void) | null;
  isAdjustLoading: boolean;
  onSave: (terms: PlanComparisonTerms) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<DraftTerms>(() => ({
    A: { ...initialTerms.A, balanceWon: initialTerms.A.balanceWon ?? defaultBalanceWon },
    B: { ...initialTerms.B, balanceWon: initialTerms.B.balanceWon ?? defaultBalanceWon },
  }));

  // 이 창을 띄운 채 공통 금액을 고치면, 따로 정하지 않은 변제 예상 금액도 새 금액을 따라간다.
  const [followedBalanceWon, setFollowedBalanceWon] = useState(defaultBalanceWon);
  if (followedBalanceWon !== defaultBalanceWon) {
    const follow = (terms: DraftTerms[PlanKey]) =>
      terms.balanceWon === followedBalanceWon ? { ...terms, balanceWon: defaultBalanceWon } : terms;
    setFollowedBalanceWon(defaultBalanceWon);
    setDraft((previous) => ({ A: follow(previous.A), B: follow(previous.B) }));
  }

  const toSavedTerms = (terms: CompleteTerms): PlanTerms => ({
    ...terms,
    balanceWon: terms.balanceWon === defaultBalanceWon ? null : terms.balanceWon,
  });

  const updateTerm = (planKey: PlanKey, name: keyof PlanTerms, value: number | null) => {
    setDraft((previous) => ({ ...previous, [planKey]: { ...previous[planKey], [name]: value } }));
  };

  const renderField = (planKey: PlanKey, field: TermField) => (
    <NumberField
      key={field.name}
      label={field.label}
      unit={field.unit}
      value={draft[planKey][field.name]}
      errorMessage={describeLimitError(
        draft[planKey][field.name],
        PLAN_TERM_LIMITS[field.name],
        field.unit
      )}
      onChange={(value) => updateTerm(planKey, field.name, value)}
    />
  );

  return (
    <FieldSalesEditModal
      title="플랜 수정"
      widthClassName="max-w-[760px]"
      canSave={isCompleteDraft(draft)}
      onClose={onClose}
      onSubmit={() => {
        if (!isCompleteDraft(draft)) return;
        onSave({ A: toSavedTerms(draft.A), B: toSavedTerms(draft.B) });
      }}
    >
      <SharedBalance
        balanceWon={defaultBalanceWon}
        onAdjust={onAdjustRepayment}
        isAdjustLoading={isAdjustLoading}
      />
      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
        {PLAN_KEYS.map((planKey) => (
          <div
            key={planKey}
            role="group"
            aria-label={`플랜 ${planKey}`}
            className="min-w-0 rounded-[20px] border border-border p-5"
          >
            <h3 className="text-[18px] font-bold leading-7 text-secondary-60 dark:text-secondary-20">
              플랜 {planKey}
            </h3>
            <FieldGroup title="변제">
              {renderField(planKey, BALANCE_FIELD)}
              <div className="grid grid-cols-2 gap-3">
                {PERIOD_FIELDS.map((field) => renderField(planKey, field))}
              </div>
              <MonthlyResult
                defaultBalanceWon={defaultBalanceWon}
                repaymentMonths={draft[planKey].repaymentMonths}
              />
            </FieldGroup>
            <FieldGroup title="수임료">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-3">
                {FEE_FIELDS.map((field) => renderField(planKey, field))}
              </div>
            </FieldGroup>
          </div>
        ))}
      </div>
    </FieldSalesEditModal>
  );
}
