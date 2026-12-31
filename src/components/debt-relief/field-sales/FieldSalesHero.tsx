import { motion } from "framer-motion";
import type { AnalysisFieldSales, FieldSalesProcedure } from "@/types/analysisFieldSales";
import { useHeroVisibility } from "./FieldSalesMotion";
import { hasRepaymentPlan } from "./fieldSalesMetrics";
import FieldSalesJourneyHero from "./FieldSalesJourneyHero";
import FieldSalesReferenceNotice from "./FieldSalesReferenceNotice";
import FieldSalesRotatingText from "./FieldSalesRotatingText";
import { buildHeroSentences, buildHeroSummary, REFERENCE_NOTICE } from "./fieldSalesSummary";

/** 변제 계획이 없는 절차(파산 등)는 그래프로 그릴 금액이 없어 절차와 결과만 보여준다. */
function ProcedureContent({
  analysis,
  main,
}: {
  analysis: AnalysisFieldSales;
  main: FieldSalesProcedure;
}) {
  const { caption, headline, facts } = buildHeroSummary(main);
  return (
    <>
      <p className="break-keep text-[15px] font-semibold leading-6 text-secondary-60 dark:text-secondary-20">
        {analysis.customerName}님의 {caption}
      </p>
      <h2 className="mt-1 whitespace-nowrap text-[36px] font-extrabold leading-[1.3] tracking-[-0.04em] md:text-[56px]">
        {headline}
      </h2>
      <FieldSalesRotatingText
        sentences={buildHeroSentences(analysis, main, null)}
        className="mt-2 break-keep text-[17px] font-medium leading-7 text-neutral-70 md:text-[21px] md:leading-8"
      />
      {facts.length > 0 ? (
        <dl className="mt-6 grid gap-3 border-t border-neutral-30 pt-5 md:mt-8 md:grid-cols-3">
          {facts.map((fact) => (
            <div
              key={fact.label}
              className="flex min-w-0 items-baseline justify-between gap-4 md:block"
            >
              <dt className="shrink-0 text-[14px] font-medium leading-5 text-neutral-60 md:text-[15px] md:leading-6">
                {fact.label}
              </dt>
              <dd className="break-keep text-right text-[16px] font-bold leading-6 tracking-[-0.02em] md:mt-0.5 md:text-left md:text-[20px] md:leading-7">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      <FieldSalesReferenceNotice>{REFERENCE_NOTICE.hero}</FieldSalesReferenceNotice>
    </>
  );
}

/** 화면을 열면 가장 먼저 보이는 카드 */
export default function FieldSalesHero({
  analysis,
  main,
  onAdjustRepayment,
  isActionLoading,
  onVisibilityChange,
}: {
  analysis: AnalysisFieldSales;
  main: FieldSalesProcedure;
  onAdjustRepayment: (() => void) | null;
  isActionLoading: boolean;
  onVisibilityChange: (isVisible: boolean) => void;
}) {
  const sectionRef = useHeroVisibility(onVisibilityChange);
  return (
    <motion.section
      ref={sectionRef}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto w-full max-w-[960px] rounded-[24px] bg-card px-5 py-7 shadow-[0_24px_60px_-32px_rgb(29_79_215/0.28)] text-foreground md:px-10 md:py-11"
    >
      {hasRepaymentPlan(main) ? (
        <FieldSalesJourneyHero
          analysis={analysis}
          main={main}
          repayment={main.repayment}
          onAdjust={onAdjustRepayment}
          isAdjustLoading={isActionLoading}
        />
      ) : (
        <ProcedureContent analysis={analysis} main={main} />
      )}
    </motion.section>
  );
}
