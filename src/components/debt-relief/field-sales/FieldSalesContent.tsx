"use client";

import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import EmptyState from "@/components/common/EmptyState";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import {
  useFieldSalesAccess,
  useFieldSalesAnalysis,
  useProcedureGuide,
} from "@/hooks/useFieldSales";
import type { AnalysisFieldSales, FieldSalesProcedure } from "@/types/analysisFieldSales";
import type { ProcedureGuide } from "@/types/debtRelief";
import FieldSalesHero from "./FieldSalesHero";
import { CurrentDebtCard, DebtChangeCard, MonthlyChangeCard } from "./FieldSalesPlanCards";
import FieldSalesPlanComparison from "./FieldSalesPlanComparison";
import FieldSalesPdfButton from "./FieldSalesPdfButton";
import FieldSalesProcedureComparison from "./FieldSalesProcedureComparison";
import FieldSalesProcedureGuide from "./FieldSalesProcedureGuide";
import { hasRepaymentPlan, resolveMainProcedure } from "./fieldSalesMetrics";
import { ESTIMATE_DISCLAIMER } from "./fieldSalesSummary";

function CenteredArea({ children }: { children: React.ReactNode }) {
  return <div className="grid min-h-[400px] place-items-center">{children}</div>;
}

function FieldSalesReport({
  analysis,
  main,
  guide,
}: {
  analysis: AnalysisFieldSales;
  main: FieldSalesProcedure | null;
  guide: ProcedureGuide | null;
}) {
  if (!main) {
    return (
      <CenteredArea>
        <EmptyState message="분석 결과가 없습니다." />
      </CenteredArea>
    );
  }

  const repayment = hasRepaymentPlan(main) ? main.repayment : null;
  const hasMonthlyComparison = analysis.currentMonthlyPayment !== null;

  return (
    <div className="flex flex-col gap-3 md:gap-4">
      <FieldSalesHero
        customerName={analysis.customerName}
        main={main}
        unsecuredDebtWon={analysis.unsecuredDebt}
      />

      <CurrentDebtCard analysis={analysis} />

      {repayment ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
          {analysis.currentMonthlyPayment !== null ? (
            <MonthlyChangeCard
              currentMonthlyPaymentWon={analysis.currentMonthlyPayment}
              repayment={repayment}
            />
          ) : null}
          <DebtChangeCard
            totalDebtWon={analysis.totalDebt}
            unsecuredDebtWon={analysis.unsecuredDebt}
            repayment={repayment}
            className={hasMonthlyComparison ? undefined : "md:col-span-2"}
          />
        </div>
      ) : null}

      <FieldSalesProcedureComparison main={main} procedures={analysis.procedures} />

      {analysis.unsecuredDebt > 0 ? (
        <FieldSalesPlanComparison analysisId={analysis.id} debtWon={analysis.unsecuredDebt} />
      ) : null}

      {guide ? <FieldSalesProcedureGuide procedure={main.procedure} guide={guide} /> : null}

      <p className="break-keep px-2 pt-2 text-center text-[13px] font-medium leading-5 text-neutral-60">
        {ESTIMATE_DISCLAIMER}
      </p>
    </div>
  );
}

export default function FieldSalesContent({ analysisId }: { analysisId: string }) {
  const router = useRouter();
  const { canView, ready } = useFieldSalesAccess();
  const { data: analysis, isPending, isError } = useFieldSalesAnalysis(analysisId, canView);
  const main = useMemo(() => (analysis ? resolveMainProcedure(analysis) : null), [analysis]);
  const { guide, settled: isGuideSettled } = useProcedureGuide(main?.procedure ?? null);

  useEffect(() => {
    if (ready && !canView) router.replace("/debt-relief");
  }, [ready, canView, router]);

  return (
    <main className="min-h-screen bg-neutral-10 px-4 pb-[calc(2.5rem+env(safe-area-inset-bottom))] md:px-6">
      <div className="mx-auto w-full max-w-[960px]">
        <div className="flex h-14 items-center justify-between md:h-[72px]">
          <button
            type="button"
            onClick={() => router.push("/debt-relief")}
            aria-label="목록으로"
            className="-ml-2 grid size-10 shrink-0 cursor-pointer place-items-center text-foreground hover:opacity-70"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M15 18L9 12L15 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          {analysis && main ? (
            <FieldSalesPdfButton
              analysis={analysis}
              main={main}
              guide={guide}
              disabled={!isGuideSettled}
            />
          ) : null}
        </div>

        {isError ? (
          <CenteredArea>
            <EmptyState message="분석 결과를 불러오지 못했습니다." error />
          </CenteredArea>
        ) : isPending ? (
          <CenteredArea>
            <LoadingSpinner />
          </CenteredArea>
        ) : (
          <FieldSalesReport analysis={analysis} main={main} guide={guide} />
        )}
      </div>
    </main>
  );
}
