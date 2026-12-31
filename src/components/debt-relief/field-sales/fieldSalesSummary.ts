import { formatDebtWon } from "@/components/debt-relief/format";
import {
  addMonths,
  BUCKET_SUMMARY,
  formatYearMonth,
} from "@/components/debt-relief/result/SectionRepaymentPlan";
import { calculateInstallment, type DebtProjection } from "./fieldSalesProjection";
import { RECOMMENDED_PROCEDURE_LABEL } from "@/types/debtRelief";
import type {
  AnalysisFieldSales,
  FieldSalesProcedure,
  FieldSalesRepayment,
} from "@/types/analysisFieldSales";
import {
  formatExactDebtWon,
  formatMonthlyWon,
  hasRepaymentPlan,
  toPercent,
} from "./fieldSalesMetrics";
import { calculatePlan, type PlanTerms } from "./planComparison";

// 화면과 PDF가 같은 문구·수치를 쓰도록 표시용 값을 여기서만 만든다.

export type FactRow = { label: string; value: string };

export const ESTIMATE_DISCLAIMER =
  "입력한 정보로 계산한 예상치예요. 실제 결과는 신용회복위원회 심사, 채권자 동의, 법원 결정에 따라 달라질 수 있어요.";

/** 카드마다 맨 아래에 작게 적는 참고용 안내 */
export const REFERENCE_NOTICE = {
  hero: "위 내용은 참고용 자료이며, 개인회생·신용회복 등의 결과를 확정하는 것이 아니에요.",
  procedures: "위 비교는 참고용이며, 실제 신청 자격은 심사 결과에 따라 달라질 수 있어요.",
  plans: "위 금액은 참고용 계산이며, 실제 납부 금액과 기간은 확정된 것이 아니에요.",
  successCases: "위 내용은 참고용 예시이며, 같은 결과를 보장하지 않아요.",
  guide: "위 절차와 기간은 참고용이며, 법원이나 신용회복위원회의 진행 상황에 따라 달라질 수 있어요.",
};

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
      caption: "채무조정 예상 월 변제액",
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
  return { caption: "채무조정 예상 월 변제액", headline: "산정 불가", facts: [] };
}

/** 그래프에 적는 감면액. detail은 이자를 합쳤을 때의 내역 */
export type ReductionLabel = { caption: string; amount: string; detail: string | null };

function buildReductionLabel({ reducedWon, interestWon }: DebtChange): ReductionLabel | null {
  if (reducedWon <= 0) return null;
  const amount = `−${formatExactDebtWon(reducedWon)}`;
  if (interestWon === 0) return { caption: "원금 감면", amount, detail: null };
  if (reducedWon <= interestWon) return { caption: "이자 감면", amount, detail: null };
  return {
    caption: "이자 포함 감면",
    amount,
    detail: `원금 ${formatExactDebtWon(reducedWon - interestWon)} + 이자 ${formatExactDebtWon(interestWon)}`,
  };
}

function describeUnadjusted(
  { unadjustedPayment }: DebtProjection,
  interestRate: number | null
): string | null {
  if (!unadjustedPayment) return null;
  const { won, termMonths } = unadjustedPayment;
  const term = termMonths === null ? "" : `(${describeTerm(termMonths)} 분할)`;
  return `기존: 연 ${interestRate}%, 매달 ${formatMonthlyWon(won)}${term}씩 낼 때 남는 금액 예상치`;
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
  /** 줄어드는 금액이 없으면 null */
  reduction: ReductionLabel | null;
  note: string | null;
} {
  const { periodMonths, totalPayment, expectedExemption, principal, isOutdated } = repayment;
  const interest = resolveInterest(analysis, main.procedure, repayment);
  const notes = [
    describeUnadjusted(projection, analysis.averageInterestRate),
    interest?.isEstimated ? `감면 이자는 ${describeTerm(periodMonths)} 분할 상환 기준` : null,
  ].filter((note) => note !== null);
  return {
    caption: "채무조정 예상 계획",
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

type ProcedureProfile = { agency: string; target: string; method: string };

/** 분석 결과와 무관한 제도 소개. 절차 비교에는 고객별 금액·기간·감면액을 넣지 않는다. */
const PROCEDURE_PROFILE: Record<FieldSalesProcedure["procedure"], ProcedureProfile> = {
  individual_rehabilitation: {
    agency: "법원",
    target: "꾸준한 소득이 있는 분",
    method: "소득에 맞춰 나눠 갚기",
  },
  bankruptcy: {
    agency: "법원",
    target: "소득·재산으로 갚기 어려운 분",
    method: "재산 정리 후 면책 심사",
  },
  fresh_start_fund: {
    agency: "한국자산관리공사",
    target: "사업을 하거나 했던 분",
    method: "금리·상환 조건 조정",
  },
  speedy_debt_adjustment: {
    agency: "신용회복위원회",
    target: "연체 전이거나 짧은 분",
    method: "이자율·상환 일정 조정",
  },
  pre_workout: {
    agency: "신용회복위원회",
    target: "연체 초기인 분",
    method: "이자율·상환 일정 조정",
  },
  personal_workout: {
    agency: "신용회복위원회",
    target: "연체가 길어진 분",
    method: "채무 조정 후 나눠 갚기",
  },
};

/** 첫 카드 제목 아래에서 번갈아 보여주는 문장. 항상 전환되도록 모든 고객에게 있는 값으로만 만든다. */
export function buildHeroSentences(
  { totalDebt }: Pick<AnalysisFieldSales, "totalDebt">,
  { procedure }: FieldSalesProcedure,
  repayment: FieldSalesRepayment | null
): string[] {
  if (repayment) {
    return [
      `채무 ${formatExactDebtWon(repayment.principal)}을 기준으로 계산했어요`,
      `${repayment.periodMonths}개월 동안 나눠 갚는 계획이에요`,
    ];
  }
  return [
    `총 채무 ${formatExactDebtWon(totalDebt)}을 기준으로 살펴봤어요`,
    `${PROCEDURE_PROFILE[procedure].agency}에서 진행하는 절차예요`,
  ];
}

export function buildProcedureProfile({ procedure }: FieldSalesProcedure): FactRow[] {
  const { agency, target, method } = PROCEDURE_PROFILE[procedure];
  return [
    { label: "진행 기관", value: agency },
    { label: "대상", value: target },
    { label: "진행 방식", value: method },
  ];
}

/** 고객마다 달라지지 않는 섹션의 제목 */
export const SECTION_COPY = {
  procedures: { name: "절차 비교", headline: "절차마다 이렇게 달라요" },
  plans: { name: "플랜 비교", headline: "최종 납부 금액을 비교해보세요" },
  successCases: { name: "성공사례", headline: "이렇게 달라질 수 있어요" },
};

export function buildDebtTitle({
  creditorCount,
  totalDebt,
}: Pick<AnalysisFieldSales, "creditorCount" | "totalDebt">) {
  const creditors = creditorCount > 0 ? `채권자 ${creditorCount}곳에 ` : "";
  return { name: "채무 현황", headline: `${creditors}총 ${formatExactDebtWon(totalDebt)}이 있어요` };
}

export function buildGuideTitle(procedureLabel: string, totalSteps: number) {
  return { name: "절차 안내", headline: `${procedureLabel}은 ${totalSteps}단계로 진행돼요` };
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

export type MonthlyComparison = {
  caption: string;
  headline: string;
  beforeLabel: string;
  beforeWon: number;
  /** 실제 납입액이 아니라 계산한 값일 때, 어떻게 계산했는지에 대한 안내 */
  basis: string | null;
};

function describeTerm(months: number): string {
  return months % 12 === 0 ? `${months / 12}년` : `${months}개월`;
}

type InterestSource = Pick<AnalysisFieldSales, "averageInterestRate" | "remainingInterest">;

type ExpectedInterest = {
  won: number;
  label: string;
  /** 조정하지 않을 때를 어떻게 놓고 계산했는지 */
  basis: string;
  isEstimated: boolean;
};

/**
 * 조정하지 않을 때 내야 할 이자. 조정 후와 기간이 다르면 견줄 수 없으므로 항상 같은 변제 기간으로 계산한다.
 * 감면액과 월 부담 비교가 서로 맞도록 둘 다 이 값을 쓴다.
 */
function estimateInterest(
  { averageInterestRate, remainingInterest }: InterestSource,
  { principal, periodMonths, isOutdated }: FieldSalesRepayment
): ExpectedInterest | null {
  const term = describeTerm(periodMonths);
  // 예전 채무로 계산한 원금에 지금 채무의 잔여이자를 더하면 맞지 않는다.
  if (remainingInterest !== null && !isOutdated) {
    return {
      won: remainingInterest,
      label: "남은 이자",
      basis: `남은 이자까지 ${term} 분할 상환 가정`,
      isEstimated: false,
    };
  }
  if (averageInterestRate === null || averageInterestRate <= 0) return null;
  return {
    won:
      calculateInstallment(principal, averageInterestRate, periodMonths) * periodMonths - principal,
    label: "예상 이자",
    basis: `연 ${averageInterestRate}%로 ${term} 분할 상환 가정`,
    isEstimated: true,
  };
}

/**
 * 월 변제액을 견줄 비교값. 실제 납입액을 모르면 이자를 포함해 같은 변제 기간 동안 나눠 갚는 금액과 비교한다.
 * 고객이 지금 내는 돈으로 오해하지 않도록 이 값은 절대 "지금"이라고 부르지 않는다.
 */
export function buildMonthlyComparison(
  analysis: InterestSource & Pick<AnalysisFieldSales, "currentMonthlyPayment">,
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
  const { principal, periodMonths, monthlyPayment } = repayment;
  const term = describeTerm(periodMonths);
  const interest = estimateInterest(analysis, repayment);
  const installmentWon = Math.round((principal + (interest?.won ?? 0)) / periodMonths);
  if (installmentWon <= Math.round(monthlyPayment)) return null;
  return {
    caption: "월 부담 예상 비교",
    headline: `매달 ${formatMonthlyWon(installmentWon - Math.round(monthlyPayment))} 적어요`,
    beforeLabel: `${term} 분할 시`,
    beforeWon: installmentWon,
    basis: interest
      ? `${interest.basis} · 이자 ${formatExactDebtWon(interest.won)} 포함`
      : `이자 없이 ${term} 분할 상환 가정`,
  };
}

/** 조정된 금액을 갚는 동안 이자가 붙지 않는 절차. 새출발기금은 조정 후에도 이자가 있을 수 있어 넣지 않는다. */
const INTEREST_FREE_PROCEDURES: FieldSalesProcedure["procedure"][] = [
  "personal_workout",
  "individual_rehabilitation",
];

/** 줄어드는 금액에 넣을 수 있는 이자 */
function resolveInterest(
  analysis: InterestSource,
  procedure: FieldSalesProcedure["procedure"],
  repayment: FieldSalesRepayment
): ExpectedInterest | null {
  // 예전 채무로 계산한 원금에 지금 채무의 이자를 더하면 맞지 않는다.
  if (repayment.isOutdated || !INTEREST_FREE_PROCEDURES.includes(procedure)) return null;
  return estimateInterest(analysis, repayment);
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

function describeInterestBasis({ basis, isEstimated }: ExpectedInterest): string | null {
  return isEstimated ? `예상 이자는 ${basis}` : null;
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
    interest ? describeInterestBasis(interest) : "이자를 뺀 원금 기준",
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
  const totalMonths = terms.rehabilitationMonths + terms.repaymentMonths;
  return [
    ...(totalMonths > 0
      ? [{ label: "완료 예상 시점", value: describeCompletion(totalMonths) }]
      : []),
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
      { label: "변제 금액", value: formatFullWon(shownBalanceWon) },
    ] satisfies FactRow[],
    label: "최종 납부 금액",
    value: formatFullWon(totalFeeWon + shownBalanceWon),
  };
}
