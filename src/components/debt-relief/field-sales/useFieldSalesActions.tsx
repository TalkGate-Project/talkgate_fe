import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import AnalysisAdjustedRepaymentModal from "@/components/debt-relief/form/AnalysisAdjustedRepaymentModal";
import DebtDetailModal from "@/components/debt-relief/result/DebtDetailModal";
import { DebtReliefSmsModal, type SmsTemplate } from "@/components/debt-relief/result/sms";
import { fieldSalesQueryKey } from "@/hooks/useFieldSales";
import { useSelectedProjectId } from "@/hooks/useSelectedProjectId";
import { showConfirmModal } from "@/providers/ConfirmModalProvider";
import { showErrorModal } from "@/providers/ErrorFeedbackModalProvider";
import { DebtReliefService } from "@/services/debtRelief";
import type { AnalysisAdjustedRepaymentProcedure } from "@/types/analysis";
import type { AnalysisFieldSales, FieldSalesProcedure } from "@/types/analysisFieldSales";
import { isAdjustableRepaymentProcedure, type DiagnosisDetail } from "@/types/debtRelief";
import { hasRepaymentPlan } from "./fieldSalesMetrics";
import type { SmsTemplateBuilder } from "./fieldSalesSmsTemplates";

export type RepaymentAdjustTarget = {
  procedure: AnalysisAdjustedRepaymentProcedure;
  unsecuredDebtWon: number;
  /** 조정 창을 열었을 때의 값. 지금 화면에 보이는 계획과 같다. */
  current: { monthlyPayment: number; periodMonths: number };
};

/** 조정 창은 기간을 연 단위로 다루므로, 총 변제액을 유지한 채 기간만 연 단위로 올린다. */
export function resolveAdjustTarget(
  analysis: AnalysisFieldSales,
  main: FieldSalesProcedure
): RepaymentAdjustTarget | null {
  const { procedure } = main;
  if (!hasRepaymentPlan(main) || !isAdjustableRepaymentProcedure(procedure)) return null;
  const { totalPayment, periodMonths } = main.repayment;
  const wholeYearMonths = Math.ceil(periodMonths / 12) * 12;
  return {
    procedure,
    unsecuredDebtWon: analysis.unsecuredDebt,
    current: {
      monthlyPayment: totalPayment / wholeYearMonths,
      periodMonths: wholeYearMonths,
    },
  };
}

type OpenedAction =
  | { type: "debt"; detail: DiagnosisDetail }
  | { type: "repayment"; detail: DiagnosisDetail; target: RepaymentAdjustTarget }
  | { type: "sms"; detail: DiagnosisDetail; template: SmsTemplate };

/** 채무 수정·변제 계획 조정·문자 발송. 연락처와 채무 원본은 요약 응답에 없어 버튼을 누를 때만 상세를 조회한다. */
export function useFieldSalesActions(analysisId: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [projectId] = useSelectedProjectId();
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [opened, setOpened] = useState<OpenedAction | null>(null);

  const loadDetail = async (): Promise<DiagnosisDetail | null> => {
    if (!projectId || isLoading) return null;
    setIsLoading(true);
    try {
      return await DebtReliefService.getDiagnosisDetail(projectId, analysisId);
    } catch (error) {
      console.error("Failed to load diagnosis detail:", error);
      showErrorModal({
        headline: "정보를 불러오지 못했습니다.",
        description: "잠시 후 다시 시도해주세요.",
        hideCancel: true,
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const openDebtEditor = async () => {
    const detail = await loadDetail();
    if (detail) setOpened({ type: "debt", detail });
  };

  const openRepaymentEditor = async (target: RepaymentAdjustTarget) => {
    const detail = await loadDetail();
    if (detail) setOpened({ type: "repayment", detail, target });
  };

  const openSms = async (build: SmsTemplateBuilder) => {
    const detail = await loadDetail();
    if (!detail) return;
    if (detail.phone) {
      setOpened({ type: "sms", detail, template: build(detail) });
      return;
    }
    // 고객 연동 목록에는 다른 고객의 이름·연락처가 나오므로, 고객과 함께 보는 이 화면에서는 열지 않는다.
    showConfirmModal({
      type: "caution",
      title: "연락처 필요",
      headline: "등록된 연락처가 없습니다.",
      message: "상세 화면에서 고객 정보를 연동하면 문자를 보낼 수 있습니다.",
      confirmText: "상세 화면으로",
      cancelText: "취소",
      onConfirm: () => router.replace(`/debt-relief/${analysisId}`),
    });
  };

  const close = () => setOpened(null);

  const refreshSummary = () =>
    queryClient.invalidateQueries({ queryKey: fieldSalesQueryKey(projectId, analysisId) });

  /** 기존 상세 화면의 조정과 같은 값을 저장한다. 값이 모두 null이면 분석 결과로 되돌린다. */
  const saveRepayment = async (
    procedure: AnalysisAdjustedRepaymentProcedure,
    value: { monthlyPayment: number | null; periodMonths: number | null }
  ) => {
    if (!projectId || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await DebtReliefService.updateAdjustedRepayment(projectId, analysisId, procedure, value);
      close();
      void refreshSummary();
    } catch (error) {
      console.error("Failed to update adjusted repayment:", error);
      showErrorModal({
        headline: "변제 계획을 저장하지 못했습니다.",
        description: "잠시 후 다시 시도해주세요.",
        hideCancel: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const modals = (
    <>
      {opened?.type === "debt" && projectId ? (
        <DebtDetailModal
          open
          onClose={close}
          detail={opened.detail}
          projectId={projectId}
          saveOnlyDescription="값만 저장하면 월 변제액은 그대로 두고 감면액과 변제 기간을 새 채무에 맞춥니다."
          onApplied={refreshSummary}
        />
      ) : null}
      {opened?.type === "repayment" ? (
        <AnalysisAdjustedRepaymentModal
          open
          procedure={opened.target.procedure}
          unsecuredDebtWon={opened.target.unsecuredDebtWon}
          disposableIncomeWon={opened.detail.debtStatus.monthlyAvailableIncomeWon}
          initialValue={opened.target.current}
          adjustmentApplied={opened.detail.adjustedRepayment[opened.target.procedure] != null}
          submitting={isSubmitting}
          onClose={() => {
            if (!isSubmitting) close();
          }}
          onReset={() =>
            void saveRepayment(opened.target.procedure, { monthlyPayment: null, periodMonths: null })
          }
          onConfirm={(value) => void saveRepayment(opened.target.procedure, value)}
        />
      ) : null}
      {opened?.type === "sms" ? (
        <DebtReliefSmsModal
          open
          onClose={close}
          diagnosisId={opened.detail.id}
          recipientName={opened.detail.customerName}
          recipientPhone={opened.detail.phone}
          {...opened.template}
        />
      ) : null}
    </>
  );

  return { openDebtEditor, openRepaymentEditor, openSms, isLoading, modals };
}
