import type { AnalysisFieldSales, FieldSalesRepayment } from "@/types/analysisFieldSales";

/**
 * 조정 없이 매달 같은 금액을 낼 때 months개월 뒤 남는 금액.
 * 불리하게 부풀리지 않도록, 밀린 이자에는 다시 이자가 붙지 않는 것으로 계산한다.
 */
function buildUnadjustedBalances(
  principalWon: number,
  annualRatePercent: number,
  monthlyPaymentWon: number,
  months: number
): number[] {
  const monthlyRate = annualRatePercent / 100 / 12;
  const balances = [principalWon];
  let principal = principalWon;
  let unpaidInterest = 0;
  for (let month = 1; month <= months; month += 1) {
    unpaidInterest += principal * monthlyRate;
    const interestPaid = Math.min(unpaidInterest, monthlyPaymentWon);
    unpaidInterest -= interestPaid;
    principal = Math.max(0, principal - (monthlyPaymentWon - interestPaid));
    balances.push(principal + unpaidInterest);
  }
  return balances;
}

export type DebtProjection = {
  months: number;
  principalWon: number;
  /** 조정된 금액에서 매달 낸 만큼 뺀, 월별 남은 금액 (0개월 ~ 완료) */
  adjusted: number[];
  /** 조정 없이 같은 금액을 낼 때의 월별 남은 금액. 비교할 근거가 없으면 null */
  unadjusted: number[] | null;
  interestRate: number | null;
};

export function buildDebtProjection(
  analysis: Pick<AnalysisFieldSales, "averageInterestRate">,
  repayment: FieldSalesRepayment
): DebtProjection {
  const { monthlyPayment, periodMonths, totalPayment, principal, isOutdated } = repayment;
  const adjusted = Array.from({ length: periodMonths + 1 }, (_, month) =>
    month === periodMonths ? 0 : Math.max(0, totalPayment - monthlyPayment * month)
  );
  const { averageInterestRate } = analysis;
  const unadjusted =
    // 예전 채무로 계산한 원금에 지금 채무의 금리를 적용하면 맞지 않는다.
    averageInterestRate === null || isOutdated
      ? null
      : buildUnadjustedBalances(principal, averageInterestRate, monthlyPayment, periodMonths);
  const isWorthComparing = unadjusted !== null && unadjusted[periodMonths] > monthlyPayment;
  return {
    months: periodMonths,
    principalWon: principal,
    adjusted,
    unadjusted: isWorthComparing ? unadjusted : null,
    interestRate: averageInterestRate,
  };
}

/** 월과 월 사이를 부드럽게 잇는다. */
export function readBalance(balances: number[], month: number): number {
  const lower = Math.min(balances.length - 1, Math.max(0, Math.floor(month)));
  const upper = Math.min(balances.length - 1, lower + 1);
  return balances[lower] + (balances[upper] - balances[lower]) * (month - lower);
}
