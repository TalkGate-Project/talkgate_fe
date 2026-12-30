import { formatDebtWon } from "@/components/debt-relief/format";
import {
  addMonths,
  BUCKET_SUMMARY,
  formatYearMonth,
} from "@/components/debt-relief/result/SectionRepaymentPlan";
import { RECOMMENDED_PROCEDURE_LABEL } from "@/types/debtRelief";
import type {
  AnalysisFieldSales,
  FieldSalesProcedure,
  FieldSalesRepayment,
} from "@/types/analysisFieldSales";
import {
  describeStrengths,
  formatExactDebtWon,
  formatMonthlyWon,
  hasRepaymentPlan,
  toPercent,
} from "./fieldSalesMetrics";
import type { DebtProjection } from "./fieldSalesProjection";
import { calculatePlan, type PlanTerms } from "./planComparison";

// 화면과 PDF가 같은 문구·수치를 쓰도록 표시용 값을 여기서만 만든다.

export type FactRow = { label: string; value: string };

export const ESTIMATE_DISCLAIMER =
  "입력한 정보로 계산한 예상치예요. 실제 결과는 신용회복위원회 심사, 채권자 동의, 법원 결정에 따라 달라질 수 있어요.";

export const OUTDATED_PLAN_NOTICE =
  "채무가 바뀌기 전 금액으로 계산한 결과예요. 다시 계산하면 달라질 수 있어요.";

/** 지금부터 periodMonths개월 동안 갚을 때 끝나는 달 */
export function describeCompletion(periodMonths: number): string {
  const date = addMonths(new Date(), periodMonths);
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월`;
}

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

/** 그래프에서 선이 내려앉는 자리에 적는 감면액. detail은 이자를 합쳤을 때의 내역 */
export type ReductionLabel = { caption: string; amount: string; detail: string | null };

function buildReductionLabel({ reducedWon, interestWon }: DebtChange): ReductionLabel {
  const amount = `−${formatExactDebtWon(reducedWon)}`;
  if (interestWon === 0) return { caption: "원금 감면", amount, detail: null };
  return {
    caption: "이자 포함 감면",
    amount,
    detail: `원금 ${formatExactDebtWon(reducedWon - interestWon)} + 이자 ${formatExactDebtWon(interestWon)}`,
  };
}

/** 변제 계획이 있는 절차의 첫 카드. "매달 N원이면 {endLabel}에 끝나요"와 그 아래 숫자들 */
export function buildJourneySummary(
  analysis: AnalysisFieldSales,
  main: FieldSalesProcedure,
  repayment: FieldSalesRepayment,
  projection: DebtProjection
): {
  caption: string;
  endLabel: string;
  facts: FactRow[];
  reduction: ReductionLabel;
  note: string | null;
} {
  const { periodMonths, totalPayment, expectedExemption, principal, isOutdated } = repayment;
  const comparisonNote = projection.unadjusted
    ? `기존: 같은 금액을 연 ${projection.interestRate}%로 갚을 때 남는 금액 예상치`
    : null;
  const interestNote = resolveInterest(analysis, main.procedure, repayment)?.basis ?? null;
  const notes = [comparisonNote, interestNote].filter((note) => note !== null);
  return {
    caption: `${RECOMMENDED_PROCEDURE_LABEL[main.procedure]} 예상 계획`,
    endLabel: describeCompletion(periodMonths),
    facts: [
      ...(expectedExemption > 0
        ? [{ label: "원금 감면율", value: `${toPercent(expectedExemption, principal)}%` }]
        : []),
      { label: "총 변제액", value: formatExactDebtWon(totalPayment) },
      { label: "변제 기간", value: `${periodMonths}개월` },
    ],
    reduction: buildReductionLabel(buildDebtChange(analysis, main.procedure, repayment)),
    note: isOutdated ? OUTDATED_PLAN_NOTICE : notes.join(" · ") || null,
  };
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
      { label: "원금 감면액", value: formatDebtWon(item.repayment.expectedExemption) },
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

function describePrincipalLabel(repayment: FieldSalesRepayment): string {
  return repayment.isOutdated ? "계산한 원금" : "지금 원금";
}

export function describeMonthlyChange(reducedWon: number): string {
  if (reducedWon === 0) return "지금과 같아요";
  const difference = formatMonthlyWon(Math.abs(reducedWon));
  return reducedWon > 0 ? `매달 ${difference} 줄어요` : `매달 ${difference} 늘어요`;
}

const INSTALLMENT_MONTHS = 60;

export type MonthlyComparison = {
  caption: string;
  headline: string;
  beforeLabel: string;
  beforeWon: number;
  /** 실제 납입액이 아니라 계산한 값일 때, 어떻게 계산했는지에 대한 안내 */
  basis: string | null;
};

/** 원리금균등상환의 월 납입액 */
function calculateInstallment(principalWon: number, annualRatePercent: number): number {
  const monthlyRate = annualRatePercent / 100 / 12;
  if (monthlyRate <= 0) return Math.round(principalWon / INSTALLMENT_MONTHS);
  return Math.round(
    (principalWon * monthlyRate) / (1 - (1 + monthlyRate) ** -INSTALLMENT_MONTHS)
  );
}

function describeInstallmentBasis(
  installmentWon: number,
  annualRatePercent: number,
  principalWon: number
): string {
  if (annualRatePercent <= 0) return "이자 없이 5년 분할 상환 가정";
  const interestWon = installmentWon * INSTALLMENT_MONTHS - principalWon;
  return `연 ${annualRatePercent}%로 5년 분할 상환 가정 · 이자 ${formatExactDebtWon(interestWon)} 포함`;
}

/**
 * 월 변제액을 견줄 비교값. 실제 납입액을 모르면 이자를 포함해 5년으로 나눠 갚는 금액과 비교한다.
 * 고객이 지금 내는 돈으로 오해하지 않도록 이 값은 절대 "지금"이라고 부르지 않는다.
 */
export function buildMonthlyComparison(
  analysis: Pick<AnalysisFieldSales, "currentMonthlyPayment" | "averageInterestRate">,
  repayment: FieldSalesRepayment
): MonthlyComparison | null {
  const { currentMonthlyPayment } = analysis;
  if (currentMonthlyPayment !== null) {
    return {
      caption: "월 납입액",
      headline: describeMonthlyChange(currentMonthlyPayment - repayment.monthlyPayment),
      beforeLabel: "지금",
      beforeWon: currentMonthlyPayment,
      basis: null,
    };
  }
  const interestRate = analysis.averageInterestRate ?? 0;
  const installmentWon = calculateInstallment(repayment.principal, interestRate);
  if (installmentWon <= repayment.monthlyPayment) return null;
  return {
    caption: "월 부담 예상 비교",
    headline: `매달 ${formatMonthlyWon(installmentWon - repayment.monthlyPayment)} 적어요`,
    beforeLabel: "5년 분할 시",
    beforeWon: installmentWon,
    basis: describeInstallmentBasis(installmentWon, interestRate, repayment.principal),
  };
}

/** 조정된 금액을 갚는 동안 이자가 붙지 않는 절차. 새출발기금은 조정 후에도 이자가 있을 수 있어 넣지 않는다. */
const INTEREST_FREE_PROCEDURES: FieldSalesProcedure["procedure"][] = [
  "personal_workout",
  "individual_rehabilitation",
];

type ExpectedInterest = { won: number; label: string; basis: string | null };

function resolveInterest(
  analysis: AnalysisFieldSales,
  procedure: FieldSalesProcedure["procedure"],
  repayment: FieldSalesRepayment
): ExpectedInterest | null {
  // 예전 채무로 계산한 원금에 지금 채무의 이자를 더하면 맞지 않는다.
  if (repayment.isOutdated || !INTEREST_FREE_PROCEDURES.includes(procedure)) return null;
  if (analysis.remainingInterest !== null) {
    return { won: analysis.remainingInterest, label: "남은 이자", basis: null };
  }
  const interestRate = analysis.averageInterestRate ?? 0;
  if (interestRate <= 0) return null;
  const { principal } = repayment;
  return {
    won: calculateInstallment(principal, interestRate) * INSTALLMENT_MONTHS - principal,
    label: "예상 이자",
    basis: `예상 이자는 연 ${interestRate}%로 5년 분할 상환 가정`,
  };
}

export type DebtChange = {
  headline: string;
  beforeWon: number;
  /** 조정 전 금액에 들어 있는 이자. 이자를 넣지 않았으면 0 */
  interestWon: number;
  reducedWon: number;
  afterWon: number;
  /** 조정 전 금액을 이루는 항목 (원금, 이자) */
  beforeRows: FactRow[];
  note: string | null;
};

const MANWON = 10_000;

/** 화면에 만원 단위로 적힌 숫자끼리 더하고 빼도 맞도록, 만원 단위로 맞춘 뒤 계산한다. */
function roundToManwon(won: number): number {
  return Math.round(won / MANWON) * MANWON;
}

/** 그대로 갚을 때(원금 + 이자)와 조정 후 갚을 금액의 차이 */
export function buildDebtChange(
  analysis: AnalysisFieldSales,
  procedure: FieldSalesProcedure["procedure"],
  repayment: FieldSalesRepayment
): DebtChange {
  const interest = resolveInterest(analysis, procedure, repayment);
  const principalWon = roundToManwon(repayment.principal);
  const interestWon = interest ? roundToManwon(interest.won) : 0;
  const afterWon = roundToManwon(repayment.totalPayment);
  const reducedWon = Math.max(0, principalWon + interestWon - afterWon);
  const notes = [
    interest ? interest.basis : "이자를 뺀 원금 기준",
    analysis.totalDebt > repayment.principal ? "담보대출 등 조정 대상이 아닌 채무 제외" : null,
  ].filter((note) => note !== null);
  const isPrincipalReduced = principalWon > afterWon;
  const interestPrefix = isPrincipalReduced ? "이자까지 " : "이자 ";
  return {
    headline:
      reducedWon > 0
        ? `${interest ? interestPrefix : ""}${formatExactDebtWon(reducedWon)} 줄어요`
        : "감면 없이 나눠 갚아요",
    beforeWon: principalWon + interestWon,
    interestWon,
    reducedWon,
    afterWon,
    beforeRows: [
      { label: describePrincipalLabel(repayment), value: formatExactDebtWon(principalWon) },
      ...(interest ? [{ label: interest.label, value: `+${formatExactDebtWon(interestWon)}` }] : []),
    ],
    note: repayment.isOutdated ? OUTDATED_PLAN_NOTICE : notes.join(" · ") || null,
  };
}

/** 만원으로 나누어떨어지지 않는 수임료도 합계와 맞도록 남는 금액까지 표시한다. (예: 247만 5,000원) */
function formatFullWon(won: number): string {
  if (won < MANWON) return formatMonthlyWon(won);
  const remainder = won % MANWON;
  if (remainder === 0) return formatExactDebtWon(won);
  return `${formatExactDebtWon(won - remainder).replace(/원$/, "")} ${formatMonthlyWon(remainder)}`;
}

export function buildPlanRows(terms: PlanTerms): FactRow[] {
  return [
    {
      label: "완료 예상 시점",
      value: describeCompletion(terms.rehabilitationMonths + terms.repaymentMonths),
    },
    {
      label: "수임료",
      value: `월 ${formatMonthlyWon(terms.feeMonthlyWon)} × ${terms.feeMonths}개월`,
    },
  ];
}

/** 플랜 카드 맨 아래의 정리. 고객이 플랜을 끝낼 때까지 내는 돈을 수임료와 변제액으로 나눠 보여준다. */
export function buildPlanTotal(terms: PlanTerms, defaultBalanceWon: number) {
  const { balanceWon, totalFeeWon } = calculatePlan(terms, defaultBalanceWon);
  // 변제액은 만원 단위로 표시하므로, 표시한 두 금액을 더하면 합계가 되도록 같은 단위로 맞춘 뒤 더한다.
  const shownBalanceWon = roundToManwon(balanceWon);
  return {
    rows: [
      { label: "총 수임료", value: formatFullWon(totalFeeWon) },
      { label: "변제 예상 금액", value: formatFullWon(shownBalanceWon) },
    ] satisfies FactRow[],
    label: "최종 납부 금액",
    value: formatFullWon(totalFeeWon + shownBalanceWon),
  };
}
