import { useCallback, useState } from "react";
import MobilePdfDownloadModal from "@/components/debt-relief/result/MobilePdfDownloadModal";
import { renderPdfInWorker } from "@/components/debt-relief/result/renderPdfInWorker";
import { savePdfFile } from "@/components/debt-relief/result/savePdfFile";
import { isMobileDeviceNavigator } from "@/lib/device";
import { showErrorModal } from "@/providers/ErrorFeedbackModalProvider";
import type { AnalysisFieldSales, FieldSalesProcedure } from "@/types/analysisFieldSales";
import type { ProcedureGuide } from "@/types/debtRelief";
import { loadPlanTerms } from "./planComparison";

export default function FieldSalesPdfButton({
  analysis,
  main,
  guide,
  disabled,
}: {
  analysis: AnalysisFieldSales;
  main: FieldSalesProcedure;
  guide: ProcedureGuide | null;
  disabled: boolean;
}) {
  const [isCreating, setIsCreating] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const createFile = useCallback(async () => {
    const buffer = await renderPdfInWorker({
      kind: "summary",
      props: { analysis, main, guide, planTerms: loadPlanTerms(analysis.id) },
    });
    return new File([buffer], `채무조정_상담_${analysis.id}.pdf`, { type: "application/pdf" });
  }, [analysis, main, guide]);

  const handleClick = async () => {
    // 모바일은 생성이 끝난 뒤의 자동 저장을 막는 브라우저가 있어 저장 버튼을 한 번 더 누르게 한다.
    if (isMobileDeviceNavigator(window.navigator)) {
      setIsModalOpen(true);
      return;
    }
    setIsCreating(true);
    try {
      savePdfFile(await createFile());
    } catch (error) {
      console.error("Failed to create summary PDF:", error);
      showErrorModal({
        headline: "PDF를 만들지 못했습니다.",
        description: "잠시 후 다시 시도해주세요.",
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled || isCreating}
        aria-label={isCreating ? "PDF 만드는 중" : "PDF 다운로드"}
        title="PDF 다운로드"
        className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full text-foreground transition-colors hover:bg-neutral-20 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isCreating ? (
          <span
            className="size-5 animate-spin rounded-full border-2 border-neutral-30 border-t-neutral-70"
            aria-hidden
          />
        ) : (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M12 4V15M12 15L7.5 10.5M12 15L16.5 10.5M5 19.5H19"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </button>
      <MobilePdfDownloadModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="상담 PDF"
        createFile={createFile}
      />
    </>
  );
}
