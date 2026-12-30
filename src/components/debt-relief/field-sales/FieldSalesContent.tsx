"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MotionConfig } from "framer-motion";
import EmptyState from "@/components/common/EmptyState";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import {
  useFieldSalesAccess,
  useFieldSalesAnalysis,
  useProcedureGuides,
  type ProcedureGuideMap,
} from "@/hooks/useFieldSales";
import type { AnalysisFieldSales, FieldSalesProcedure } from "@/types/analysisFieldSales";
import FieldSalesHero from "./FieldSalesHero";
import { CurrentDebtCard, DebtChangeCard, MonthlyChangeCard } from "./FieldSalesPlanCards";
import FieldSalesPlanComparison from "./FieldSalesPlanComparison";
import FieldSalesPdfButton from "./FieldSalesPdfButton";
import FieldSalesProcedureComparison from "./FieldSalesProcedureComparison";
import FieldSalesProcedureGuide from "./FieldSalesProcedureGuide";
import FieldSalesSmsButton from "./FieldSalesSmsButton";
import { buildStepSmsTemplate, type SmsTemplateBuilder } from "./fieldSalesSmsTemplates";
import {
  resolveAdjustTarget,
  useFieldSalesActions,
  type RepaymentAdjustTarget,
} from "./useFieldSalesActions";
import { resolveDefaultBalance } from "./planComparison";
import { hasRepaymentPlan, resolveMainProcedure } from "./fieldSalesMetrics";
import {
  buildDebtChange,
  buildHeroSummary,
  buildMonthlyComparison,
  ESTIMATE_DISCLAIMER,
} from "./fieldSalesSummary";

function CenteredArea({ children }: { children: React.ReactNode }) {
  return <div className="grid min-h-[400px] place-items-center">{children}</div>;
}

/** 첫 카드가 화면 밖으로 나간 뒤에도 핵심 금액이 보이도록 상단 바에 남기는 요약 */
function StickySummary({ main, isVisible }: { main: FieldSalesProcedure; isVisible: boolean }) {
  const { caption, headline } = buildHeroSummary(main);
  return (
    <p
      aria-hidden
      className={`flex min-w-0 flex-1 items-baseline gap-2 whitespace-nowrap px-1 transition-[opacity,translate] duration-300 motion-reduce:transition-none md:px-3 ${
        isVisible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
      }`}
    >
      <span className="hidden min-w-0 truncate text-[15px] font-medium text-neutral-60 md:inline">
        {caption}
      </span>
      <span className="min-w-0 truncate text-[17px] font-bold tracking-[-0.02em] text-foreground md:text-[20px]">
        {headline}
      </span>
    </p>
  );
}

function FieldSalesReport({
  analysis,
  main,
  guides,
  onEditDebt,
  onAdjustRepayment,
  onSendSms,
  onHeroVisibilityChange,
  isActionLoading,
}: {
  analysis: AnalysisFieldSales;
  main: FieldSalesProcedure | null;
  guides: ProcedureGuideMap;
  onEditDebt: () => void;
  onAdjustRepayment: (target: RepaymentAdjustTarget) => void;
  onSendSms: (build: SmsTemplateBuilder) => void;
  onHeroVisibilityChange: (isVisible: boolean) => void;
  isActionLoading: boolean;
}) {
  if (!main) {
    return (
      <CenteredArea>
        <EmptyState message="분석 결과가 없습니다." />
      </CenteredArea>
    );
  }

  const repayment = hasRepaymentPlan(main) ? main.repayment : null;
  const adjustTarget = resolveAdjustTarget(analysis, main);
  const handleAdjustRepayment = adjustTarget ? () => onAdjustRepayment(adjustTarget) : null;
  const monthlyComparison = repayment
    ? buildMonthlyComparison(analysis, repayment)
    : null;

  return (
    <>
      <FieldSalesHero
        analysis={analysis}
        main={main}
        onAdjustRepayment={handleAdjustRepayment}
        isActionLoading={isActionLoading}
        onVisibilityChange={onHeroVisibilityChange}
      />
      <div className="mx-auto mt-3 flex w-full max-w-[960px] flex-col gap-3 md:mt-4 md:gap-4">
        <CurrentDebtCard
          analysis={analysis}
          onEdit={onEditDebt}
          isEditLoading={isActionLoading}
        />

        {repayment ? (
          <div
            className={`grid grid-cols-1 gap-3 md:gap-4 ${monthlyComparison ? "md:grid-cols-2" : ""}`}
          >
            {monthlyComparison ? (
              <MonthlyChangeCard
                comparison={monthlyComparison}
                monthlyPaymentWon={repayment.monthlyPayment}
              />
            ) : null}
            <DebtChangeCard change={buildDebtChange(analysis, main.procedure, repayment)} />
          </div>
        ) : null}

        <FieldSalesProcedureComparison main={main} procedures={analysis.procedures} />

        {analysis.unsecuredDebt > 0 ? (
          <FieldSalesPlanComparison
            analysisId={analysis.id}
            defaultBalanceWon={resolveDefaultBalance(analysis, main)}
            onAdjustRepayment={handleAdjustRepayment}
            isAdjustLoading={isActionLoading}
          />
        ) : null}

        <FieldSalesProcedureGuide
          mainProcedure={main.procedure}
          guides={guides}
          onSendStepSms={(procedure, step) => onSendSms(buildStepSmsTemplate(procedure, step))}
          isSmsLoading={isActionLoading}
        />

        <p className="break-keep px-2 pt-2 text-center text-[13px] font-medium leading-5 text-neutral-60">
          {ESTIMATE_DISCLAIMER}
        </p>
      </div>
    </>
  );
}

export default function FieldSalesContent({ analysisId }: { analysisId: string }) {
  const router = useRouter();
  const { canView, ready, failed } = useFieldSalesAccess();
  const { data: analysis, isPending, isError } = useFieldSalesAnalysis(analysisId, canView);
  const main = useMemo(() => (analysis ? resolveMainProcedure(analysis) : null), [analysis]);
  const { guides, settled: isGuideSettled } = useProcedureGuides(main !== null);
  const { openDebtEditor, openRepaymentEditor, openSms, isLoading, modals } =
    useFieldSalesActions(analysisId);

  const [isHeroVisible, setIsHeroVisible] = useState(true);

  useEffect(() => {
    if (ready && !canView) router.replace("/debt-relief");
  }, [ready, canView, router]);

  return (
    <MotionConfig reducedMotion="user">
      <main className="min-h-screen bg-neutral-10 px-4 pb-[calc(5rem+env(safe-area-inset-bottom))] md:px-6">
        <header
          className={`sticky top-0 z-20 -mx-4 border-b px-4 backdrop-blur-xl transition-colors duration-300 md:-mx-6 md:px-6 ${
            isHeroVisible ? "border-transparent bg-neutral-10" : "border-neutral-30 bg-neutral-10/85"
          }`}
        >
          <div className="mx-auto flex h-14 w-full max-w-[960px] items-center justify-between md:h-[72px]">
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
            {main ? <StickySummary main={main} isVisible={!isHeroVisible} /> : null}
            <div className="flex shrink-0 items-center gap-1">
              {analysis && main ? (
                <>
                  <FieldSalesSmsButton main={main} onSelect={openSms} isLoading={isLoading} />
                  <FieldSalesPdfButton
                    analysis={analysis}
                    main={main}
                    guide={guides[main.procedure] ?? null}
                    disabled={!isGuideSettled}
                  />
                </>
              ) : null}
              <button
                type="button"
                onClick={() => router.replace(`/debt-relief/${analysisId}`)}
                className="ml-1 h-9 shrink-0 cursor-pointer rounded-[10px] bg-neutral-20 px-3.5 text-[14px] font-semibold text-neutral-70 transition-opacity hover:opacity-80"
              >
                상세 보기
              </button>
            </div>
          </div>
        </header>

        <div>
          {isError || failed ? (
            <CenteredArea>
              <EmptyState message="분석 결과를 불러오지 못했습니다." error />
            </CenteredArea>
          ) : isPending ? (
            <CenteredArea>
              <LoadingSpinner />
            </CenteredArea>
          ) : (
            <FieldSalesReport
              analysis={analysis}
              main={main}
              guides={guides}
              onEditDebt={openDebtEditor}
              onAdjustRepayment={openRepaymentEditor}
              onSendSms={openSms}
              onHeroVisibilityChange={setIsHeroVisible}
              isActionLoading={isLoading}
            />
          )}
        </div>
        {modals}
      </main>
    </MotionConfig>
  );
}
