import type { RecommendedProcedure } from "@/types/debtRelief";
import { formatExactDebtWon, toPercent } from "./fieldSalesMetrics";
import type { FactRow } from "./fieldSalesSummary";

export type SuccessCase = {
  person: string;
  procedure: RecommendedProcedure;
  debtBeforeWon: number;
  debtAfterWon: number;
  monthlyBeforeWon: number;
  periodMonths: number;
};

// TODO: 화면 확인용으로 지어낸 값이다. 운영에 배포하기 전에 실제 사례로 바꿔야 한다.
export const SUCCESS_CASES: SuccessCase[] = [
  {
    person: "40대 자영업자",
    procedure: "personal_workout",
    debtBeforeWon: 82_000_000,
    debtAfterWon: 32_800_000,
    monthlyBeforeWon: 2_140_000,
    periodMonths: 96,
  },
  {
    person: "30대 직장인",
    procedure: "personal_workout",
    debtBeforeWon: 54_000_000,
    debtAfterWon: 27_000_000,
    monthlyBeforeWon: 1_520_000,
    periodMonths: 96,
  },
  {
    person: "50대 직장인",
    procedure: "individual_rehabilitation",
    debtBeforeWon: 130_000_000,
    debtAfterWon: 36_000_000,
    monthlyBeforeWon: 2_900_000,
    periodMonths: 36,
  },
];

export function buildCaseFacts(item: SuccessCase): FactRow[] {
  const { debtBeforeWon, debtAfterWon, monthlyBeforeWon, periodMonths } = item;
  const monthlyAfterWon = debtAfterWon / periodMonths;
  return [
    { label: "원금 감면", value: `${toPercent(debtBeforeWon - debtAfterWon, debtBeforeWon)}%` },
    {
      label: "월 납입액",
      value: `${formatExactDebtWon(monthlyBeforeWon)} → ${formatExactDebtWon(monthlyAfterWon)}`,
    },
    { label: "변제 기간", value: `${periodMonths}개월` },
  ];
}
