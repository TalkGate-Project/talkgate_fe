import type { ApiSuccess } from "@/types/common";
import type { AnalysisDebtBreakdown, AnalysisProcedureType } from "@/types/analysis";

export type FieldSalesRepayment = {
  monthlyPayment: number;
  periodMonths: number;
  totalPayment: number;
  expectedExemption: number;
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
  /** 변제율·감면율의 기준값 */
  unsecuredDebt: number;
  debtBreakdown: AnalysisDebtBreakdown;
  creditorCount: number;
  overdueMonths: number;
  monthlyIncome: number;
  /** 현재 무담보 채무 월 납입액 합계. 납입액이 빠진 채무가 있으면 null */
  currentMonthlyPayment: number | null;
  /** 진단 입력 때 고른 희망 진행 절차. 고르지 않았으면 null */
  desiredProcedure: AnalysisProcedureType | null;
  /** 분석 대상 절차 전체, 적합도 순. 점수는 고객에게 보여주지 않으므로 응답에 없다 */
  procedures: FieldSalesProcedure[];
};

export type AnalysisFieldSalesResponse = ApiSuccess<AnalysisFieldSales>;
