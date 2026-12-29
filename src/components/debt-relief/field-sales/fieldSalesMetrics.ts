import type { AnalysisDebtBreakdown } from "@/types/analysis";
import { wonToManwon } from "@/components/debt-relief/format";
import { RECOMMENDED_PROCEDURE_LABEL } from "@/types/debtRelief";
import type {
  AnalysisFieldSales,
  FieldSalesProcedure,
  FieldSalesRepayment,
} from "@/types/analysisFieldSales";

type ProcedureWithPlan = FieldSalesProcedure & { repayment: FieldSalesRepayment };

/** 월 변제액이 0원이면 "산정 불가" 케이스라 계획이 없는 것으로 본다(내부 결과 화면과 동일 기준). */
export function hasRepaymentPlan(item: FieldSalesProcedure): item is ProcedureWithPlan {
  return item.repayment !== null && item.repayment.monthlyPayment > 0;
}

/** 0~100 정수 비율. 유리하게 보이지 않도록 내림하되, 원 단위 절사로 생긴 54.9999% 같은 오차는 55%로 본다. */
export function toPercent(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.min(100, Math.max(0, Math.floor(Math.round((part / whole) * 10_000) / 100)));
}

/** 월 납입액은 만원 반올림 오차가 고객에게 크게 느껴지므로 원 단위까지 그대로 표시한다. */
export function formatMonthlyWon(won: number): string {
  return `${Math.round(won).toLocaleString("ko-KR")}원`;
}

/** "1.3억원"처럼 줄이면 뺄셈 결과가 맞지 않아 보이므로 만원 단위까지 모두 표시한다. */
export function formatExactDebtWon(won: number): string {
  const manwon = wonToManwon(won);
  const eok = Math.floor(manwon / 10_000);
  const remainder = manwon % 10_000;
  if (eok === 0) return `${remainder.toLocaleString("ko-KR")}만원`;
  if (remainder === 0) return `${eok.toLocaleString("ko-KR")}억원`;
  return `${eok.toLocaleString("ko-KR")}억 ${remainder.toLocaleString("ko-KR")}만원`;
}

/** 진행 중인 절차도 희망 진행 절차도 없을 때 메인으로 보여줄 순서. 상담 주력인 신용회복위원회 절차를 앞에 둔다. */
const DEFAULT_MAIN_PROCEDURES: FieldSalesProcedure["procedure"][] = [
  "personal_workout",
  "pre_workout",
  "speedy_debt_adjustment",
];

/** 희망 절차와 다른 절차로 진행 중일 수 있어 진행 중인 절차가 먼저다. 분석 대상이 아니면(신청 자격 미달 등) 보여줄 값이 없으므로 기본 순서로 대체한다. */
export function resolveMainProcedure(
  analysis: Pick<AnalysisFieldSales, "trackingProcedure" | "desiredProcedure" | "procedures">
): FieldSalesProcedure | null {
  const { trackingProcedure, desiredProcedure, procedures } = analysis;
  for (const name of [trackingProcedure, desiredProcedure, ...DEFAULT_MAIN_PROCEDURES]) {
    const matched = procedures.find((item) => item.procedure === name);
    if (matched) return matched;
  }
  return procedures[0] ?? null;
}

const BREAKDOWN_LABEL: Record<keyof AnalysisDebtBreakdown, string> = {
  bankLoan: "은행대출",
  cardDebt: "카드론",
  creditCard: "신용카드",
  capitalLoan: "캐피탈/저축은행",
  privateDebt: "대부업체",
  personalBorrowing: "개인차용",
};

function listDebtComposition(breakdown: AnalysisDebtBreakdown) {
  // 신용카드를 따로 집계하지 않던 과거 데이터는 cardDebt에 둘이 섞여 있어 카드론이라고 부를 수 없다.
  const labels =
    breakdown.creditCard === undefined
      ? { ...BREAKDOWN_LABEL, cardDebt: "카드" }
      : BREAKDOWN_LABEL;
  return (Object.keys(labels) as (keyof AnalysisDebtBreakdown)[])
    .map((key) => ({ key, label: labels[key], amountWon: breakdown[key] ?? 0 }))
    .filter((item) => item.amountWon > 0)
    .sort((a, b) => b.amountWon - a.amountWon);
}

/** 금액이 큰 순서대로 쓰는 색. 상위 3개는 파랑, 나머지는 회청색으로 물러나게 한다. */
const DEBT_COLORS = ["#2563eb", "#6b9bf9", "#a9c4fc", "#64748b", "#94a3b8", "#cbd5e1"];

/** 총 채무 원 그래프의 한 조각. ratio는 총 채무에서 차지하는 비중(0~1) */
export type DebtSlice = {
  key: string;
  label: string;
  amountWon: number;
  color: string;
  ratio: number;
};

export function buildDebtSlices(analysis: {
  totalDebt: number;
  debtBreakdown: AnalysisDebtBreakdown;
}): DebtSlice[] {
  const composition = listDebtComposition(analysis.debtBreakdown);
  const composedWon = composition.reduce((sum, item) => sum + item.amountWon, 0);
  const wholeWon = Math.max(analysis.totalDebt, composedWon);
  return composition.map((item, index) => ({
    ...item,
    color: DEBT_COLORS[index],
    ratio: item.amountWon / wholeWon,
  }));
}

/**
 * 메인 절차가 다른 절차보다 실제로 나은 점만 문장으로 만든다.
 * 고객에게 보여주는 문구이므로 수치로 앞서지 않는 항목은 만들지 않는다.
 */
export function describeStrengths(
  main: FieldSalesProcedure,
  others: FieldSalesProcedure[]
): string[] {
  if (!hasRepaymentPlan(main)) return [];
  // 채무가 바뀌기 전과 후에 계산한 계획은 기준 원금이 달라 서로 비교할 수 없다.
  const othersWithPlan = others
    .filter(hasRepaymentPlan)
    .filter((item) => item.repayment.isOutdated === main.repayment.isOutdated);
  if (othersWithPlan.length === 0) return [];

  const strengths: string[] = [];
  const findBest = (isBetter: (a: FieldSalesRepayment, b: FieldSalesRepayment) => boolean) =>
    othersWithPlan.reduce((best, item) => (isBetter(item.repayment, best.repayment) ? item : best));

  const lowestMonthly = findBest((a, b) => a.monthlyPayment < b.monthlyPayment);
  const monthlyGap = lowestMonthly.repayment.monthlyPayment - main.repayment.monthlyPayment;
  if (monthlyGap > 0) {
    strengths.push(
      `${RECOMMENDED_PROCEDURE_LABEL[lowestMonthly.procedure]}보다 매달 ${formatMonthlyWon(monthlyGap)} 적게 내요`
    );
  }

  const shortestPeriod = findBest((a, b) => a.periodMonths < b.periodMonths);
  const periodGap = shortestPeriod.repayment.periodMonths - main.repayment.periodMonths;
  if (periodGap > 0) {
    strengths.push(
      `${RECOMMENDED_PROCEDURE_LABEL[shortestPeriod.procedure]}보다 ${periodGap}개월 빨리 끝나요`
    );
  }
  return strengths;
}
