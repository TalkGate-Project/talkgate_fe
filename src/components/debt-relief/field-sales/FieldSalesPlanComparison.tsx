import { useState } from "react";
import { motion } from "framer-motion";
import { AnimatedNumber, FILL_VARIANTS, RISE_VARIANTS, SectionCard } from "./FieldSalesMotion";
import FieldSalesPlanEditModal from "./FieldSalesPlanEditModal";
import { formatMonthlyWon } from "./fieldSalesMetrics";
import { buildPlanRows, buildPlanTotal, type FactRow } from "./fieldSalesSummary";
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

function PlanRow({ row }: { row: FactRow }) {
  return (
    <div className="flex items-baseline justify-between gap-3 leading-6">
      <dt className="shrink-0 text-[15px] font-medium text-neutral-60">{row.label}</dt>
      <dd className="text-right text-[16px] font-bold tracking-[-0.02em] text-foreground">
        {row.value}
      </dd>
    </div>
  );
}

function PlanCard({
  planKey,
  defaultBalanceWon,
  terms,
  longestMonths,
}: {
  planKey: PlanKey;
  defaultBalanceWon: number;
  terms: PlanTerms;
  longestMonths: number;
}) {
  const { monthlyWon } = calculatePlan(terms, defaultBalanceWon);
  const total = buildPlanTotal(terms, defaultBalanceWon);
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
        {buildPlanRows(terms).map((row) => (
          <PlanRow key={row.label} row={row} />
        ))}
      </dl>
      <dl className="mt-6 flex flex-col gap-2 rounded-[16px] bg-card p-4 md:p-5">
        {total.rows.map((row) => (
          <PlanRow key={row.label} row={row} />
        ))}
        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 border-t border-border pt-3">
          <dt className="shrink-0 text-[15px] font-bold leading-6 text-foreground">
            {total.label}
          </dt>
          <dd className="ml-auto text-right text-[22px] font-bold leading-8 tracking-[-0.03em] text-secondary-60 md:text-[24px] dark:text-secondary-20">
            {total.value}
          </dd>
        </div>
      </dl>
    </motion.article>
  );
}

export default function FieldSalesPlanComparison({
  analysisId,
  defaultBalanceWon,
  onAdjustRepayment,
  isAdjustLoading,
}: {
  analysisId: number;
  defaultBalanceWon: number;
  /** 변제 계획을 조정할 수 없는 절차면 null */
  onAdjustRepayment: (() => void) | null;
  isAdjustLoading: boolean;
}) {
  const [terms, setTerms] = useState(() => loadPlanTerms(analysisId));
  const [isEditing, setIsEditing] = useState(false);
  const longestMonths = Math.max(
    ...PLAN_KEYS.map((planKey) => calculatePlan(terms[planKey], defaultBalanceWon).totalMonths)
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
            defaultBalanceWon={defaultBalanceWon}
            terms={terms[planKey]}
            longestMonths={longestMonths}
          />
        ))}
      </div>

      {isEditing ? (
        <FieldSalesPlanEditModal
          initialTerms={terms}
          defaultBalanceWon={defaultBalanceWon}
          onAdjustRepayment={onAdjustRepayment}
          isAdjustLoading={isAdjustLoading}
          onSave={handleSave}
          onClose={() => setIsEditing(false)}
        />
      ) : null}
    </SectionCard>
  );
}
