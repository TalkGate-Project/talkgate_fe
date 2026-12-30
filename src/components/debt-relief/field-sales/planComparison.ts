import { getSelectedProjectId } from "@/lib/project";
import type { AnalysisFieldSales, FieldSalesProcedure } from "@/types/analysisFieldSales";
import { hasRepaymentPlan, toPercent } from "./fieldSalesMetrics";

export type PlanKey = "A" | "B";

/** 상담 직원이 플랜마다 정하는 값. 월 변제액은 저장하지 않고 항상 남은 금액 ÷ 변제 기간으로 계산한다. */
export type PlanTerms = {
  rehabilitationMonths: number;
  repaymentMonths: number;
  feeMonthlyWon: number;
  feeMonths: number;
};

export type PlanComparisonTerms = Record<PlanKey, PlanTerms> & {
  /** 탕감 후 남은 금액. 두 플랜이 함께 쓴다. null이면 직원이 정하지 않은 상태로, 첫 카드의 총 변제액을 따라간다. */
  balanceWon: number | null;
};

export const PLAN_KEYS: PlanKey[] = ["A", "B"];

export const DEFAULT_PLAN_TERMS: PlanComparisonTerms = {
  balanceWon: null,
  A: { rehabilitationMonths: 3, repaymentMonths: 32, feeMonthlyWon: 500_000, feeMonths: 5 },
  B: { rehabilitationMonths: 6, repaymentMonths: 96, feeMonthlyWon: 990_000, feeMonths: 10 },
};

type NumberLimit = { min: number; max: number };

export const PLAN_BALANCE_LIMIT: NumberLimit = { min: 1, max: 9_999_999_999 };

export const PLAN_TERM_LIMITS: Record<keyof PlanTerms, NumberLimit> = {
  rehabilitationMonths: { min: 0, max: 60 },
  repaymentMonths: { min: 1, max: 120 },
  feeMonthlyWon: { min: 0, max: 100_000_000 },
  feeMonths: { min: 1, max: 60 },
};

export function isWithinLimit(value: unknown, { min, max }: NumberLimit): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

function parsePlanTerms(value: unknown): PlanTerms | null {
  if (typeof value !== "object" || value === null) return null;
  const { rehabilitationMonths, repaymentMonths, feeMonthlyWon, feeMonths } = value as PlanTerms;
  const terms = { rehabilitationMonths, repaymentMonths, feeMonthlyWon, feeMonths };
  const isValid = (Object.keys(PLAN_TERM_LIMITS) as (keyof PlanTerms)[]).every((field) =>
    isWithinLimit(terms[field], PLAN_TERM_LIMITS[field])
  );
  return isValid ? terms : null;
}

/** 직원이 남은 금액을 정하지 않았을 때의 값. 첫 카드에 변제 계획이 있으면 그 총 변제액과 맞춘다. */
export function resolveDefaultBalance(
  analysis: Pick<AnalysisFieldSales, "unsecuredDebt">,
  main: FieldSalesProcedure
): number {
  if (!hasRepaymentPlan(main) || main.repayment.isOutdated) return analysis.unsecuredDebt;
  return Math.round(main.repayment.totalPayment) || analysis.unsecuredDebt;
}

/** 채무 중 남은 금액의 비율. 첫 카드의 원금 감면율과 더하면 100%가 되도록 감면율을 뺀 값으로 구한다. */
export function toBalancePercent(balanceWon: number, debtWon: number): number {
  if (balanceWon > debtWon) return Math.round((balanceWon / debtWon) * 100);
  return 100 - toPercent(debtWon - balanceWon, debtWon);
}

export const LONG_TERM_MONTHS = 96;

/** 이자는 포함하지 않는다. */
export function calculatePlan(balanceWon: number, terms: PlanTerms) {
  const monthlyWon = balanceWon / terms.repaymentMonths;
  return {
    monthlyWon: Math.round(monthlyWon),
    /** 상담 자료의 "8년간 총 변제금액". 기간이 다른 플랜도 같은 월 변제액을 8년 낸다고 놓은 값이라 실제 총 변제액이 아니다. */
    longTermWon: Math.round(monthlyWon * LONG_TERM_MONTHS),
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
    const balanceWon = isWithinLimit(stored?.balanceWon, PLAN_BALANCE_LIMIT)
      ? stored.balanceWon
      : null;
    if (planA && planB) return { balanceWon, A: planA, B: planB };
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
