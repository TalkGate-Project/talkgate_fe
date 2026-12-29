import type { ApiSuccess } from "@/types/common";
import type { AnalysisDebtBreakdown, AnalysisProcedureType } from "@/types/analysis";

export type FieldSalesRepayment = {
  monthlyPayment: number;
  periodMonths: number;
  totalPayment: number;
  expectedExemption: number;
  /** 변제 계획을 계산한 기준 원금. 보통 현재 채무이고, isOutdated면 예전 채무 */
  principal: number;
  /** 채무가 바뀌었지만 현재 채무로 다시 계산할 수 없어 예전 변제 계획이 내려온 상태 */
  isOutdated: boolean;
};

/** 절차 1건. 분할 변제 개념이 없는 절차(신속채무조정·프리워크아웃 등)는 repayment가 null. */
export type FieldSalesProcedure = {
  procedure: AnalysisProcedureType;
  repayment: FieldSalesRepayment | null;
};

/** GET /v1/analysis/{id}/field-sales — 외부영업자용 분석 요약. 금액은 모두 원 단위. */
export type AnalysisFieldSales = {
  id: number;
  customerName: string;
  createdAt: string;
  totalDebt: number;
  /** 플랜 비교의 기준값 */
  unsecuredDebt: number;
  debtBreakdown: AnalysisDebtBreakdown;
  creditorCount: number;
  overdueMonths: number;
  monthlyIncome: number;
  /** 현재 무담보 채무 월 납입액 합계. 납입액이 빠진 채무가 있으면 null */
  currentMonthlyPayment: number | null;
  /** 무담보 채무의 잔액 가중평균 금리 (연 %). 금리가 입력되지 않은 채무는 업권 평균으로 계산한 값. 무담보 채무가 없으면 null */
  averageInterestRate: number | null;
  /** 무담보 채무의 잔여이자 합계. 잔여이자가 빠진 채무가 있으면 null */
  remainingInterest: number | null;
  /** 실제로 진행 중인 절차. 진행 전이면 null */
  trackingProcedure: AnalysisProcedureType | null;
  /** 진단 입력 때 고른 희망 진행 절차. 고르지 않았으면 null */
  desiredProcedure: AnalysisProcedureType | null;
  /** 분석 대상 절차 전체, 적합도 순. 점수는 고객에게 보여주지 않으므로 응답에 없다 */
  procedures: FieldSalesProcedure[];
};

export type AnalysisFieldSalesResponse = ApiSuccess<AnalysisFieldSales>;
