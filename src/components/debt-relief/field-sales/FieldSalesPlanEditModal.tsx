import { useId, useState } from "react";
import BaseModal from "@/components/common/BaseModal";
import { formatDebtWon } from "@/components/debt-relief/format";
import {
  calculatePlan,
  calculateTotalRepayment,
  isValidPlanTerm,
  PLAN_KEYS,
  PLAN_TERM_LIMITS,
  type PlanComparisonTerms,
  type PlanKey,
  type PlanTerms,
} from "./planComparison";

const MAX_INPUT_DIGITS = 9;

type TermField = { name: keyof PlanTerms; label: string; unit: string };

const REPAYMENT_FIELDS: TermField[] = [
  { name: "rehabilitationMonths", label: "개인회생 기간", unit: "개월" },
  { name: "monthlyRepaymentWon", label: "월 변제액", unit: "원" },
  { name: "repaymentMonths", label: "신복위 변제 기간", unit: "개월" },
];

const FEE_FIELDS: TermField[] = [
  { name: "feeMonthlyWon", label: "월 수임료", unit: "원" },
  { name: "feeMonths", label: "수임료 납부 기간", unit: "개월" },
];

const FIELDS = [...REPAYMENT_FIELDS, ...FEE_FIELDS];

/** 입력 중 비어 있는 칸을 표현하기 위해 null을 허용한다. */
type DraftTerms = Record<PlanKey, Record<keyof PlanTerms, number | null>>;

function parseDigits(text: string): number | null {
  const digits = text.replace(/\D/g, "").slice(0, MAX_INPUT_DIGITS);
  return digits === "" ? null : Number(digits);
}

function fillMonthlyRepayment(terms: PlanTerms, debtWon: number) {
  return { ...terms, monthlyRepaymentWon: calculatePlan(debtWon, terms).monthlyWon };
}

function isCompleteDraft(draft: DraftTerms): draft is PlanComparisonTerms {
  return PLAN_KEYS.every((planKey) =>
    FIELDS.every(({ name }) => isValidPlanTerm(name, draft[planKey][name]))
  );
}

function TermInput({
  label,
  unit,
  value,
  errorMessage,
  onChange,
}: {
  label: string;
  unit: string;
  value: number | null;
  errorMessage: string | null;
  onChange: (value: number | null) => void;
}) {
  const inputId = useId();
  return (
    <div>
      <label htmlFor={inputId} className="text-[14px] font-medium leading-5 text-neutral-60">
        {label}
      </label>
      <div
        className={`mt-1.5 flex h-12 items-center gap-1 rounded-[12px] border bg-background px-4 ${
          errorMessage
            ? "border-danger-40"
            : "border-transparent focus-within:border-secondary-60"
        }`}
      >
        <input
          id={inputId}
          inputMode="numeric"
          autoComplete="off"
          value={value === null ? "" : value.toLocaleString("ko-KR")}
          onChange={(event) => onChange(parseDigits(event.target.value))}
          aria-invalid={errorMessage !== null}
          className="w-full min-w-0 bg-transparent text-right text-[16px] font-bold text-foreground outline-none"
        />
        <span className="shrink-0 text-[15px] font-medium text-neutral-60">{unit}</span>
      </div>
      {errorMessage ? (
        <p className="mt-1 text-[12px] font-medium leading-4 text-danger-40">{errorMessage}</p>
      ) : null}
    </div>
  );
}

function describeTermError(field: TermField, value: number | null): string | null {
  if (isValidPlanTerm(field.name, value)) return null;
  const { min, max } = PLAN_TERM_LIMITS[field.name];
  return `${min.toLocaleString("ko-KR")}~${max.toLocaleString("ko-KR")}${field.unit} 사이로 입력해주세요.`;
}

function TotalRepayment({
  debtWon,
  monthlyWon,
  repaymentMonths,
}: {
  debtWon: number;
  monthlyWon: number | null;
  repaymentMonths: number | null;
}) {
  const total =
    monthlyWon !== null && repaymentMonths !== null
      ? calculateTotalRepayment(debtWon, monthlyWon, repaymentMonths)
      : null;
  return (
    <div className="flex items-baseline justify-between gap-3 rounded-[12px] bg-neutral-20 px-4 py-3 leading-6">
      <span className="shrink-0 text-[14px] font-medium text-neutral-60">총 변제액</span>
      <output className="text-right text-[16px] font-bold text-foreground">
        {total ? formatDebtWon(total.totalRepaymentWon) : "-"}
        {total ? (
          <span className="ml-1.5 text-[13px] font-medium text-neutral-60">
            채무의 {total.repaymentPercent}%
          </span>
        ) : null}
      </output>
    </div>
  );
}

export default function FieldSalesPlanEditModal({
  initialTerms,
  debtWon,
  onSave,
  onClose,
}: {
  initialTerms: PlanComparisonTerms;
  debtWon: number;
  onSave: (terms: PlanComparisonTerms) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<DraftTerms>(() => ({
    A: fillMonthlyRepayment(initialTerms.A, debtWon),
    B: fillMonthlyRepayment(initialTerms.B, debtWon),
  }));
  const canSave = isCompleteDraft(draft);

  const updateTerm = (planKey: PlanKey, name: keyof PlanTerms, value: number | null) => {
    setDraft((previous) => ({ ...previous, [planKey]: { ...previous[planKey], [name]: value } }));
  };

  const renderField = (planKey: PlanKey, field: TermField) => (
    <TermInput
      key={field.name}
      label={field.label}
      unit={field.unit}
      value={draft[planKey][field.name]}
      errorMessage={describeTermError(field, draft[planKey][field.name])}
      onChange={(value) => updateTerm(planKey, field.name, value)}
    />
  );

  return (
    <BaseModal
      onClose={onClose}
      ariaLabel="플랜 수정"
      overlayClassName="overflow-y-auto bg-black/40"
      disableAutoContainerSizing
      containerClassName="w-full max-w-[640px] rounded-[24px] bg-card outline-none"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (isCompleteDraft(draft)) onSave(draft);
        }}
        className="p-6 md:p-8"
      >
        <h2 className="text-[22px] font-bold leading-8 tracking-[-0.03em] text-foreground">
          플랜 수정
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-6">
          {PLAN_KEYS.map((planKey) => (
            <fieldset key={planKey} className="flex min-w-0 flex-col gap-4">
              <legend className="mb-3 text-[16px] font-bold leading-6 text-foreground">
                플랜 {planKey}
              </legend>
              {REPAYMENT_FIELDS.map((field) => renderField(planKey, field))}
              <TotalRepayment
                debtWon={debtWon}
                monthlyWon={draft[planKey].monthlyRepaymentWon}
                repaymentMonths={draft[planKey].repaymentMonths}
              />
              {FEE_FIELDS.map((field) => renderField(planKey, field))}
            </fieldset>
          ))}
        </div>
        <div className="mt-8 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-[52px] flex-1 cursor-pointer rounded-[14px] bg-neutral-20 text-[16px] font-bold text-neutral-70 transition-opacity hover:opacity-80"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={!canSave}
            className="h-[52px] flex-[2] cursor-pointer rounded-[14px] bg-secondary-60 text-[16px] font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            저장
          </button>
        </div>
      </form>
    </BaseModal>
  );
}
