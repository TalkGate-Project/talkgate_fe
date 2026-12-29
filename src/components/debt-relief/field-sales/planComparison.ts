import { getSelectedProjectId } from "@/lib/project";

export type PlanKey = "A" | "B";

/** 상담 직원이 정하는 값. 총 변제액은 저장하지 않고 항상 월 변제액 × 변제 기간으로 계산한다. */
export type PlanTerms = {
  /** null이면 직원이 아직 정하지 않은 상태로, 무담보 채무 전액을 변제 기간으로 나눈 금액을 쓴다. */
  monthlyRepaymentWon: number | null;
  rehabilitationMonths: number;
  repaymentMonths: number;
  feeMonthlyWon: number;
  feeMonths: number;
};

export type PlanComparisonTerms = Record<PlanKey, PlanTerms>;

export const PLAN_KEYS: PlanKey[] = ["A", "B"];

export const DEFAULT_PLAN_TERMS: PlanComparisonTerms = {
  A: { monthlyRepaymentWon: null, rehabilitationMonths: 3, repaymentMonths: 32, feeMonthlyWon: 500_000, feeMonths: 5 },
  B: { monthlyRepaymentWon: null, rehabilitationMonths: 6, repaymentMonths: 96, feeMonthlyWon: 990_000, feeMonths: 10 },
};

export const PLAN_TERM_LIMITS: Record<keyof PlanTerms, { min: number; max: number }> = {
  monthlyRepaymentWon: { min: 1, max: 999_999_999 },
  rehabilitationMonths: { min: 0, max: 60 },
  repaymentMonths: { min: 1, max: 120 },
  feeMonthlyWon: { min: 0, max: 100_000_000 },
  feeMonths: { min: 1, max: 60 },
};

export function isValidPlanTerm(field: keyof PlanTerms, value: unknown): value is number {
  const { min, max } = PLAN_TERM_LIMITS[field];
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

/** 월 변제액 항목이 생기기 전에 저장된 값도 읽을 수 있도록 없으면 null로 채운다. */
function parsePlanTerms(value: unknown): PlanTerms | null {
  if (typeof value !== "object" || value === null) return null;
  const terms = { monthlyRepaymentWon: null, ...value } as PlanTerms;
  const isValid = (Object.keys(PLAN_TERM_LIMITS) as (keyof PlanTerms)[]).every(
    (field) =>
      (field === "monthlyRepaymentWon" && terms[field] === null) ||
      isValidPlanTerm(field, terms[field])
  );
  return isValid ? terms : null;
}

export function calculateTotalRepayment(
  debtWon: number,
  monthlyWon: number,
  repaymentMonths: number
) {
  const totalRepaymentWon = monthlyWon * repaymentMonths;
  return {
    totalRepaymentWon,
    repaymentPercent: Math.round((totalRepaymentWon / debtWon) * 100),
  };
}

/** 이자는 포함하지 않는다. */
export function calculatePlan(debtWon: number, terms: PlanTerms) {
  const monthlyWon = terms.monthlyRepaymentWon ?? Math.round(debtWon / terms.repaymentMonths);
  return {
    monthlyWon,
    ...calculateTotalRepayment(debtWon, monthlyWon, terms.repaymentMonths),
    totalFeeWon: terms.feeMonthlyWon * terms.feeMonths,
    totalMonths: terms.rehabilitationMonths + terms.repaymentMonths,
  };
}

function buildStorageKey(analysisId: number): string {
  return `tg_debt_plan_comparison:${getSelectedProjectId() ?? "none"}:${analysisId}`;
}

export function loadPlanTerms(analysisId: number): PlanComparisonTerms {
  try {
    const stored = JSON.parse(localStorage.getItem(buildStorageKey(analysisId)) ?? "null");
    const planA = parsePlanTerms(stored?.A);
    const planB = parsePlanTerms(stored?.B);
    if (planA && planB) return { A: planA, B: planB };
  } catch (error) {
    console.error("Failed to load plan comparison terms:", error);
  }
  return DEFAULT_PLAN_TERMS;
}

export function savePlanTerms(analysisId: number, terms: PlanComparisonTerms): void {
  try {
    localStorage.setItem(buildStorageKey(analysisId), JSON.stringify(terms));
  } catch (error) {
    console.error("Failed to save plan comparison terms:", error);
  }
}
