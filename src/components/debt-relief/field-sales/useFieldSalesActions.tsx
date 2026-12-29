import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import DebtDetailModal from "@/components/debt-relief/result/DebtDetailModal";
import { DebtReliefSmsModal, type SmsTemplate } from "@/components/debt-relief/result/sms";
import { fieldSalesQueryKey } from "@/hooks/useFieldSales";
import { useSelectedProjectId } from "@/hooks/useSelectedProjectId";
import { showConfirmModal } from "@/providers/ConfirmModalProvider";
import { showErrorModal } from "@/providers/ErrorFeedbackModalProvider";
import { DebtReliefService } from "@/services/debtRelief";
import type { DiagnosisDetail } from "@/types/debtRelief";
import type { SmsTemplateBuilder } from "./fieldSalesSmsTemplates";

type OpenedAction =
  | { type: "debt"; detail: DiagnosisDetail }
  | { type: "sms"; detail: DiagnosisDetail; template: SmsTemplate };

/** 채무 수정·문자 발송. 연락처와 채무 원본은 요약 응답에 없어 버튼을 누를 때만 상세를 조회한다. */
export function useFieldSalesActions(analysisId: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [projectId] = useSelectedProjectId();
  const [isLoading, setIsLoading] = useState(false);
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

  const modals = (
    <>
      {opened?.type === "debt" && projectId ? (
        <DebtDetailModal
          open
          onClose={close}
          detail={opened.detail}
          projectId={projectId}
          saveOnlyDescription="값만 저장하면 월 변제액은 그대로 두고 감면액과 변제 기간을 새 채무에 맞춥니다."
          onApplied={() =>
            queryClient.invalidateQueries({ queryKey: fieldSalesQueryKey(projectId, analysisId) })
          }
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

  return { openDebtEditor, openSms, isLoading, modals };
}
