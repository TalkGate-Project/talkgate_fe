import { formatDebtWon } from "@/components/debt-relief/format";
import {
  addMonths,
  BUCKET_SUMMARY,
  formatYearMonth,
} from "@/components/debt-relief/result/SectionRepaymentPlan";
import { RECOMMENDED_PROCEDURE_LABEL } from "@/types/debtRelief";
import type { AnalysisFieldSales, FieldSalesProcedure } from "@/types/analysisFieldSales";
import { describeStrengths, formatMonthlyWon, hasRepaymentPlan } from "./fieldSalesMetrics";
import {
  calculatePlan,
  type PlanComparisonTerms,
  type PlanKey,
  type PlanTerms,
} from "./planComparison";

// 화면과 PDF가 같은 문구·수치를 쓰도록 표시용 값을 여기서만 만든다.

export type FactRow = { label: string; value: string };

export const ESTIMATE_DISCLAIMER =
  "입력한 정보로 계산한 예상치예요. 실제 결과는 신용회복위원회 심사, 채권자 동의, 법원 결정에 따라 달라질 수 있어요.";

type HeroSummary = { caption: string; headline: string; facts: FactRow[] };

export function buildHeroSummary(main: FieldSalesProcedure): HeroSummary {
  const procedureLabel = RECOMMENDED_PROCEDURE_LABEL[main.procedure];
  if (hasRepaymentPlan(main)) {
    const { monthlyPayment, periodMonths, totalPayment } = main.repayment;
    return {
      caption: `${procedureLabel} 예상 월 변제액`,
      headline: formatMonthlyWon(monthlyPayment),
      facts: [
        { label: "변제 기간", value: `${periodMonths}개월` },
        { label: "총 변제액", value: formatDebtWon(totalPayment) },
        { label: "완료 예정", value: formatYearMonth(addMonths(new Date(), periodMonths)) },
      ],
    };
  }
  const summaryRows = BUCKET_SUMMARY[main.procedure]?.rows;
  if (summaryRows) {
    return { caption: "진행 절차", headline: procedureLabel, facts: summaryRows };
  }
  return { caption: `${procedureLabel} 예상 월 변제액`, headline: "산정 불가", facts: [] };
}

const CREDIT_RECOVERY_TRAIT = "법원이 아닌 신용회복위원회에서 진행해요";

/** 분석 결과와 무관하게 제도 자체에 해당하는 특징 */
const PROCEDURE_TRAITS: Partial<Record<FieldSalesProcedure["procedure"], string[]>> = {
  personal_workout: [
    CREDIT_RECOVERY_TRAIT,
    "신청하면 다음 날부터 협약 금융회사의 추심이 멈춰요",
  ],
  pre_workout: [CREDIT_RECOVERY_TRAIT],
  speedy_debt_adjustment: [CREDIT_RECOVERY_TRAIT],
};

export function buildProcedureFacts(item: FieldSalesProcedure): FactRow[] {
  if (hasRepaymentPlan(item)) {
    return [
      { label: "월 변제액", value: formatMonthlyWon(item.repayment.monthlyPayment) },
      { label: "변제 기간", value: `${item.repayment.periodMonths}개월` },
      { label: "예상 감면액", value: formatDebtWon(item.repayment.expectedExemption) },
    ];
  }
  return BUCKET_SUMMARY[item.procedure]?.rows ?? [{ label: "월 변제액", value: "산정 불가" }];
}

export function listMainStrengths(
  main: FieldSalesProcedure,
  others: FieldSalesProcedure[]
): string[] {
  return [...describeStrengths(main, others), ...(PROCEDURE_TRAITS[main.procedure] ?? [])];
}

export function buildCustomerFacts(analysis: AnalysisFieldSales): FactRow[] {
  return [
    { label: "월 소득", value: formatDebtWon(analysis.monthlyIncome) },
    { label: "채권자", value: `${analysis.creditorCount}곳` },
    { label: "연체", value: analysis.overdueMonths > 0 ? `${analysis.overdueMonths}개월` : "없음" },
  ];
}

export function describeDebtBasis(totalDebtWon: number, unsecuredDebtWon: number): string {
  return totalDebtWon > unsecuredDebtWon
    ? "이자와 담보대출처럼 조정 대상이 아닌 채무는 뺀 예상 금액이에요."
    : "이자를 뺀 원금 기준 예상 금액이에요.";
}

export function describeMonthlyChange(reducedWon: number): string {
  if (reducedWon === 0) return "지금과 같아요";
  const difference = formatMonthlyWon(Math.abs(reducedWon));
  return reducedWon > 0 ? `매달 ${difference} 줄어요` : `매달 ${difference} 늘어요`;
}

export function describeMonthlyDifference(debtWon: number, terms: PlanComparisonTerms): string {
  const monthlyA = calculatePlan(debtWon, terms.A).monthlyWon;
  const monthlyB = calculatePlan(debtWon, terms.B).monthlyWon;
  if (monthlyA === monthlyB) return "두 플랜의 월 변제액이 같아요";
  const lowerPlan: PlanKey = monthlyA < monthlyB ? "A" : "B";
  return `플랜 ${lowerPlan}가 매달 ${formatMonthlyWon(Math.abs(monthlyA - monthlyB))} 적어요`;
}

export function buildPlanRows(debtWon: number, terms: PlanTerms): FactRow[] {
  const { totalRepaymentWon, repaymentPercent, totalFeeWon } = calculatePlan(debtWon, terms);
  return [
    { label: "총 변제액", value: formatDebtWon(totalRepaymentWon) },
    { label: "채무 대비", value: `${repaymentPercent}%` },
    {
      label: "수임료",
      value: `월 ${formatMonthlyWon(terms.feeMonthlyWon)} × ${terms.feeMonths}개월`,
    },
    { label: "수임료 합계", value: formatMonthlyWon(totalFeeWon) },
  ];
}

export function describePlanBasis(debtWon: number): string {
  return `무담보 채무 ${formatDebtWon(debtWon)} 기준으로 가정한 금액이에요. 이자는 포함하지 않았고, 실제 변제액은 심사 결과에 따라 달라져요.`;
}
