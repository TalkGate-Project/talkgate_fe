import { useState, type ReactNode } from "react";
import FieldSalesEditModal, { NumberField } from "./FieldSalesEditModal";
import {
  calculateMonthlyWon,
  isWithinLimit,
  PLAN_KEYS,
  PLAN_TERM_LIMITS,
  type PlanComparisonTerms,
  type PlanKey,
  type PlanTerms,
} from "./planComparison";
import { formatMonthlyWon } from "./fieldSalesMetrics";

type TermField = { name: keyof PlanTerms; label: string; unit: string };

const BALANCE_FIELD: TermField = { name: "balanceWon", label: "변제 금액", unit: "원" };

const PERIOD_FIELDS: TermField[] = [
  { name: "rehabilitationMonths", label: "개인회생 기간", unit: "개월" },
  { name: "repaymentMonths", label: "신복위 변제 기간", unit: "개월" },
];

const FEE_FIELDS: TermField[] = [
  { name: "feeMonthlyWon", label: "월 수임료", unit: "원" },
  { name: "feeMonths", label: "납부 기간", unit: "개월" },
];

const TERM_NAMES = Object.keys(PLAN_TERM_LIMITS) as (keyof PlanTerms)[];

/** 비어 있는 칸은 null이다. */
type DraftTerms = Record<PlanKey, Record<keyof PlanTerms, number | null>>;

type CompleteTerms = { [Name in keyof PlanTerms]: number };

/** 0을 넣을 수 있는 칸은 비워두면 0으로 본다. */
function allowsBlank(name: keyof PlanTerms): boolean {
  return PLAN_TERM_LIMITS[name].min === 0;
}

function readTerm(draft: DraftTerms[PlanKey], name: keyof PlanTerms): number | null {
  return draft[name] ?? (allowsBlank(name) ? 0 : null);
}

/** 0은 지우지 않고 바로 고쳐 쓸 수 있도록 빈 칸으로 보여준다. */
function toDraft(terms: PlanTerms, defaultBalanceWon: number): DraftTerms[PlanKey] {
  const draft = { ...terms, balanceWon: terms.balanceWon ?? defaultBalanceWon };
  return Object.fromEntries(
    TERM_NAMES.map((name) => [name, draft[name] === 0 ? null : draft[name]])
  ) as DraftTerms[PlanKey];
}

function toCompleteTerms(draft: DraftTerms[PlanKey]): CompleteTerms | null {
  const isComplete = TERM_NAMES.every((name) =>
    isWithinLimit(readTerm(draft, name), PLAN_TERM_LIMITS[name])
  );
  if (!isComplete) return null;
  return Object.fromEntries(
    TERM_NAMES.map((name) => [name, readTerm(draft, name)])
  ) as CompleteTerms;
}

function describeLimitError(
  value: number | null,
  limit: { min: number; max: number },
  unit: string
): string | null {
  if (isWithinLimit(value, limit)) return null;
  return `${limit.min.toLocaleString("ko-KR")}~${limit.max.toLocaleString("ko-KR")}${unit} 사이로 입력해주세요.`;
}

function MonthlyResult({ draft }: { draft: DraftTerms[PlanKey] }) {
  const balanceWon = readTerm(draft, "balanceWon");
  const rehabilitationMonths = readTerm(draft, "rehabilitationMonths");
  const repaymentMonths = readTerm(draft, "repaymentMonths");
  const isReady =
    isWithinLimit(balanceWon, PLAN_TERM_LIMITS.balanceWon) &&
    isWithinLimit(rehabilitationMonths, PLAN_TERM_LIMITS.rehabilitationMonths) &&
    isWithinLimit(repaymentMonths, PLAN_TERM_LIMITS.repaymentMonths);
  const monthlyWon = isReady
    ? calculateMonthlyWon(balanceWon, { rehabilitationMonths, repaymentMonths })
    : null;
  return (
    <div className="flex items-baseline justify-between gap-3 rounded-[12px] bg-neutral-20 px-4 py-3 leading-6">
      <span className="shrink-0 text-[14px] font-medium text-neutral-60">월 변제액</span>
      <output className="text-right text-[16px] font-bold text-foreground">
        {monthlyWon === null ? "-" : formatMonthlyWon(monthlyWon)}
      </output>
    </div>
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
  onSave,
  onClose,
}: {
  initialTerms: PlanComparisonTerms;
  /** 첫 카드의 총 변제액. 변제 금액을 이 값 그대로 저장하면 이후 변제 계획이 바뀔 때 함께 따라간다. */
  defaultBalanceWon: number;
  onSave: (terms: PlanComparisonTerms) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<DraftTerms>(() => ({
    A: toDraft(initialTerms.A, defaultBalanceWon),
    B: toDraft(initialTerms.B, defaultBalanceWon),
  }));

  const planA = toCompleteTerms(draft.A);
  const planB = toCompleteTerms(draft.B);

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
      placeholder={allowsBlank(field.name) ? "0" : undefined}
      errorMessage={describeLimitError(
        readTerm(draft[planKey], field.name),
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
      canSave={planA !== null && planB !== null}
      onClose={onClose}
      onSubmit={() => {
        if (planA && planB) onSave({ A: toSavedTerms(planA), B: toSavedTerms(planB) });
      }}
    >
      <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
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
              <MonthlyResult draft={draft[planKey]} />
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
