import { getSelectedProjectId } from "@/lib/project";
import type { AnalysisFieldSales, FieldSalesProcedure } from "@/types/analysisFieldSales";
import { hasRepaymentPlan } from "./fieldSalesMetrics";

export type PlanKey = "A" | "B";

/** 상담 직원이 플랜마다 정하는 값. 월 변제액은 저장하지 않고 calculatePlan에서 계산한다. */
export type PlanTerms = {
  /** 변제 금액. null이면 직원이 정하지 않은 상태로, 첫 카드의 총 변제액을 따라간다. */
  balanceWon: number | null;
  rehabilitationMonths: number;
  repaymentMonths: number;
  feeMonthlyWon: number;
  feeMonths: number;
};

export type PlanComparisonTerms = Record<PlanKey, PlanTerms>;

export const PLAN_KEYS: PlanKey[] = ["A", "B"];

export const DEFAULT_PLAN_TERMS: PlanComparisonTerms = {
  A: { balanceWon: null, rehabilitationMonths: 3, repaymentMonths: 32, feeMonthlyWon: 500_000, feeMonths: 5 },
  B: { balanceWon: null, rehabilitationMonths: 6, repaymentMonths: 96, feeMonthlyWon: 990_000, feeMonths: 10 },
};

type NumberLimit = { min: number; max: number };

export const PLAN_TERM_LIMITS: Record<keyof PlanTerms, NumberLimit> = {
  balanceWon: { min: 1, max: 9_999_999_999 },
  rehabilitationMonths: { min: 0, max: 60 },
  repaymentMonths: { min: 0, max: 120 },
  feeMonthlyWon: { min: 0, max: 100_000_000 },
  feeMonths: { min: 1, max: 60 },
};

export function isWithinLimit(value: unknown, { min, max }: NumberLimit): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

/** 두 플랜이 금액을 함께 쓰던 때 저장된 값(sharedBalance)은 각 플랜의 금액으로 읽는다. */
function parsePlanTerms(value: unknown, sharedBalance: unknown): PlanTerms | null {
  if (typeof value !== "object" || value === null) return null;
  const { rehabilitationMonths, repaymentMonths, feeMonthlyWon, feeMonths } = value as PlanTerms;
  const terms = { rehabilitationMonths, repaymentMonths, feeMonthlyWon, feeMonths };
  const isValid = (Object.keys(terms) as (keyof typeof terms)[]).every((field) =>
    isWithinLimit(terms[field], PLAN_TERM_LIMITS[field])
  );
  if (!isValid) return null;
  const balanceWon = (value as PlanTerms).balanceWon ?? sharedBalance;
  return {
    ...terms,
    balanceWon: isWithinLimit(balanceWon, PLAN_TERM_LIMITS.balanceWon) ? balanceWon : null,
  };
}

/** 직원이 변제 금액을 정하지 않았을 때의 값. 첫 카드에 변제 계획이 있으면 그 총 변제액과 맞춘다. */
export function resolveDefaultBalance(
  analysis: Pick<AnalysisFieldSales, "unsecuredDebt">,
  main: FieldSalesProcedure
): number {
  if (!hasRepaymentPlan(main) || main.repayment.isOutdated) return analysis.unsecuredDebt;
  return Math.round(main.repayment.totalPayment) || analysis.unsecuredDebt;
}

/**
 * 변제 금액을 신복위 변제 기간으로 나눈 월 변제액. 이자는 포함하지 않는다.
 * 신복위 없이 개인회생만 진행하는 플랜은 개인회생 기간으로 나누고, 기간이 모두 0이면 나눌 수 없어 null이다.
 */
export function calculateMonthlyWon(
  balanceWon: number,
  { rehabilitationMonths, repaymentMonths }: Pick<PlanTerms, "rehabilitationMonths" | "repaymentMonths">
): number | null {
  const payingMonths = repaymentMonths || rehabilitationMonths;
  return payingMonths > 0 ? Math.round(balanceWon / payingMonths) : null;
}

export function calculatePlan(terms: PlanTerms, defaultBalanceWon: number) {
  const balanceWon = terms.balanceWon ?? defaultBalanceWon;
  return {
    balanceWon,
    monthlyWon: calculateMonthlyWon(balanceWon, terms),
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
    const planA = parsePlanTerms(stored?.A, stored?.balanceWon);
    const planB = parsePlanTerms(stored?.B, stored?.balanceWon);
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
