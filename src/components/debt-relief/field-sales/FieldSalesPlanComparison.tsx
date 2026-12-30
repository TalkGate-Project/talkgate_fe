import { useState } from "react";
import { motion } from "framer-motion";
import { AnimatedNumber, FILL_VARIANTS, RISE_VARIANTS, SectionCard } from "./FieldSalesMotion";
import FieldSalesPlanEditModal from "./FieldSalesPlanEditModal";
import { formatMonthlyWon } from "./fieldSalesMetrics";
import { buildPlanRows, describePlanBasis } from "./fieldSalesSummary";
import {
  calculatePlan,
  loadPlanTerms,
  PLAN_KEYS,
  savePlanTerms,
  type PlanComparisonTerms,
  type PlanKey,
  type PlanTerms,
} from "./planComparison";

function PlanTimeline({ terms, longestMonths }: { terms: PlanTerms; longestMonths: number }) {
  const toWidth = (months: number) => `${(months / longestMonths) * 100}%`;
  return (
    <div className="mt-6">
      <motion.div variants={FILL_VARIANTS} className="flex h-3 origin-left gap-0.5" aria-hidden>
        {terms.rehabilitationMonths > 0 ? (
          <div
            className="min-w-2 rounded-[4px] bg-neutral-40 transition-[width] duration-500"
            style={{ width: toWidth(terms.rehabilitationMonths) }}
          />
        ) : null}
        <div
          className="min-w-2 rounded-[4px] bg-linear-to-r from-[var(--secondary-60)] to-[var(--secondary-40)] transition-[width] duration-500"
          style={{ width: toWidth(terms.repaymentMonths) }}
        />
      </motion.div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[14px] font-medium leading-5 text-neutral-60">
        {terms.rehabilitationMonths > 0 ? (
          <li className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-neutral-40" aria-hidden />
            개인회생 {terms.rehabilitationMonths}개월
          </li>
        ) : null}
        <li className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-secondary-60 dark:bg-secondary-40" aria-hidden />
          신복위 {terms.repaymentMonths}개월
        </li>
      </ul>
    </div>
  );
}

function PlanCard({
  planKey,
  balanceWon,
  debtWon,
  terms,
  longestMonths,
}: {
  planKey: PlanKey;
  balanceWon: number;
  debtWon: number;
  terms: PlanTerms;
  longestMonths: number;
}) {
  const { monthlyWon } = calculatePlan(balanceWon, terms);
  return (
    <motion.article
      variants={RISE_VARIANTS}
      className="min-w-0 rounded-[20px] bg-background p-5 md:p-7"
    >
      <h3 className="text-[15px] font-bold leading-6 text-secondary-60 dark:text-secondary-20">
        플랜 {planKey}
      </h3>
      <p className="mt-1 text-[28px] font-bold leading-10 tracking-[-0.03em] text-foreground md:text-[34px] md:leading-[44px]">
        <span className="mr-1.5 text-[18px] md:text-[20px]">월</span>
        <AnimatedNumber value={monthlyWon} format={formatMonthlyWon} />
      </p>
      <PlanTimeline terms={terms} longestMonths={longestMonths} />
      <dl className="mt-6 flex flex-col gap-3">
        {buildPlanRows(balanceWon, debtWon, terms).map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-3 leading-6">
            <dt className="shrink-0 text-[15px] font-medium text-neutral-60">{row.label}</dt>
            <dd className="text-right text-[16px] font-bold tracking-[-0.02em] text-foreground">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </motion.article>
  );
}

export default function FieldSalesPlanComparison({
  analysisId,
  debtWon,
  defaultBalanceWon,
}: {
  analysisId: number;
  debtWon: number;
  defaultBalanceWon: number;
}) {
  const [terms, setTerms] = useState(() => loadPlanTerms(analysisId));
  const [isEditing, setIsEditing] = useState(false);
  const balanceWon = terms.balanceWon ?? defaultBalanceWon;
  const longestMonths = Math.max(
    ...PLAN_KEYS.map((planKey) => calculatePlan(balanceWon, terms[planKey]).totalMonths)
  );

  const handleSave = (nextTerms: PlanComparisonTerms) => {
    savePlanTerms(analysisId, nextTerms);
    setTerms(nextTerms);
    setIsEditing(false);
  };

  return (
    <SectionCard>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[22px] font-bold leading-8 tracking-[-0.03em] text-foreground md:text-[26px] md:leading-9">
          플랜 비교
        </h2>
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          className="h-9 shrink-0 cursor-pointer rounded-[10px] bg-neutral-20 px-3.5 text-[14px] font-semibold text-neutral-70 transition-opacity hover:opacity-80"
        >
          수정
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
        {PLAN_KEYS.map((planKey) => (
          <PlanCard
            key={planKey}
            planKey={planKey}
            balanceWon={balanceWon}
            debtWon={debtWon}
            terms={terms[planKey]}
            longestMonths={longestMonths}
          />
        ))}
      </div>

      <p className="mt-4 break-keep text-[13px] font-medium leading-5 text-neutral-60">
        {describePlanBasis(balanceWon)}
      </p>

      {isEditing ? (
        <FieldSalesPlanEditModal
          initialTerms={terms}
          debtWon={debtWon}
          defaultBalanceWon={defaultBalanceWon}
          onSave={handleSave}
          onClose={() => setIsEditing(false)}
        />
      ) : null}
    </SectionCard>
  );
}
