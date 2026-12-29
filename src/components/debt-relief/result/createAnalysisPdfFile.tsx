import type { DiagnosisDetail, RecommendedProcedure } from "@/types/debtRelief";
import { renderPdfInWorker } from "./renderPdfInWorker";
import type { DebtReliefChatUiMessage } from "./useDebtReliefAiChat";

export async function createAnalysisPdfFile({
  detail,
  selectedProcedure,
  chatMessages,
}: {
  detail: DiagnosisDetail;
  selectedProcedure: RecommendedProcedure;
  chatMessages: DebtReliefChatUiMessage[];
}): Promise<File> {
  const generatedAt = new Date();
  const buffer = await renderPdfInWorker({
    kind: "analysis",
    props: { detail, selectedProcedure, chatMessages, generatedAt },
  });

  return new File([buffer], `채무조정_진단서_${detail.id}.pdf`, {
    type: "application/pdf",
    lastModified: generatedAt.getTime(),
  });
}
