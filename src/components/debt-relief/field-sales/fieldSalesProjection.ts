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

/** 원리금균등상환의 월 납입액 */
export function calculateInstallment(
  principalWon: number,
  annualRatePercent: number,
  months: number
): number {
  const monthlyRate = annualRatePercent / 100 / 12;
  return Math.round((principalWon * monthlyRate) / (1 - (1 + monthlyRate) ** -months));
}

/** 조정 전 월 납입액. termMonths는 실제 납입액을 몰라 몇 개월로 나눠 갚는다고 가정했는지 */
export type UnadjustedPayment = { won: number; termMonths: number | null };

/** 조정 전에는 변제 기간의 몇 배로 나눠 갚는다고 볼지 */
const UNADJUSTED_TERM_RATIO = 2;

/**
 * 실제 납입액을 모르면 변제 기간의 2배로 나눠 갚는 금액을 낸다고 본다.
 * 이자보다는 많고 기간 안에 끝낼 금액보다는 적어, 빚이 줄지만 완료 시점까지 다 갚지는 못한다.
 */
function resolveUnadjustedPayment(
  { principal, periodMonths, monthlyPayment }: FieldSalesRepayment,
  annualRatePercent: number,
  currentMonthlyPayment: number | null
): UnadjustedPayment {
  if (currentMonthlyPayment !== null) return { won: currentMonthlyPayment, termMonths: null };
  const termMonths = periodMonths * UNADJUSTED_TERM_RATIO;
  const installmentWon = calculateInstallment(principal, annualRatePercent, termMonths);
  // 조정 후보다 적게 내는 것으로 두면 불리하게 견주는 셈이라, 적어도 같은 금액은 낸다고 본다.
  return installmentWon > monthlyPayment
    ? { won: installmentWon, termMonths }
    : { won: monthlyPayment, termMonths: null };
}

export type DebtProjection = {
  months: number;
  principalWon: number;
  /** 조정된 금액에서 매달 낸 만큼 뺀, 월별 남은 금액 (0개월 ~ 완료) */
  adjusted: number[];
  /** 조정하지 않을 때의 월별 남은 금액. 비교할 근거가 없거나 기간 안에 다 갚으면 null */
  unadjusted: number[] | null;
  unadjustedPayment: UnadjustedPayment | null;
};

export function buildDebtProjection(
  {
    averageInterestRate,
    currentMonthlyPayment,
  }: Pick<AnalysisFieldSales, "averageInterestRate" | "currentMonthlyPayment">,
  repayment: FieldSalesRepayment
): DebtProjection {
  const { monthlyPayment, periodMonths, totalPayment, principal, isOutdated } = repayment;
  const adjustedOnly: DebtProjection = {
    months: periodMonths,
    principalWon: principal,
    adjusted: Array.from({ length: periodMonths + 1 }, (_, month) =>
      month === periodMonths ? 0 : Math.max(0, totalPayment - monthlyPayment * month)
    ),
    unadjusted: null,
    unadjustedPayment: null,
  };
  // 예전 채무로 계산한 원금에 지금 채무의 금리를 적용하면 맞지 않는다.
  if (averageInterestRate === null || averageInterestRate <= 0 || isOutdated) return adjustedOnly;

  const payment = resolveUnadjustedPayment(repayment, averageInterestRate, currentMonthlyPayment);
  const unadjusted = buildUnadjustedBalances(
    principal,
    averageInterestRate,
    payment.won,
    periodMonths
  );
  if (unadjusted[periodMonths] <= payment.won) return adjustedOnly;
  return { ...adjustedOnly, unadjusted, unadjustedPayment: payment };
}

/** 월과 월 사이를 부드럽게 잇는다. */
export function readBalance(balances: number[], month: number): number {
  const lower = Math.min(balances.length - 1, Math.max(0, Math.floor(month)));
  const upper = Math.min(balances.length - 1, lower + 1);
  return balances[lower] + (balances[upper] - balances[lower]) * (month - lower);
}
