import { motion } from "framer-motion";
import { RECOMMENDED_PROCEDURE_LABEL } from "@/types/debtRelief";
import type { FieldSalesProcedure } from "@/types/analysisFieldSales";
import { RISE_VARIANTS, SectionCard } from "./FieldSalesMotion";
import FieldSalesReferenceNotice from "./FieldSalesReferenceNotice";
import FieldSalesSectionTitle from "./FieldSalesSectionTitle";
import { buildProcedureProfile, REFERENCE_NOTICE, SECTION_COPY } from "./fieldSalesSummary";

function ProcedureFacts({ item }: { item: FieldSalesProcedure }) {
  return (
    <dl className="mt-3 flex flex-col gap-2 md:grid md:grid-cols-3 md:gap-4">
      {buildProcedureProfile(item).map((fact) => (
        <div
          key={fact.label}
          className="flex min-w-0 items-baseline justify-between gap-3 md:flex-col md:items-start md:justify-start md:gap-0.5"
        >
          <dt className="shrink-0 text-[14px] font-medium leading-5 text-neutral-60">
            {fact.label}
          </dt>
          <dd className="break-keep text-right text-[16px] font-bold leading-6 tracking-[-0.02em] text-foreground md:text-left md:text-[17px]">
            {fact.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ProcedureHeading({ item }: { item: FieldSalesProcedure }) {
  return (
    <h3 className="text-[17px] font-bold leading-7 tracking-[-0.02em] text-foreground md:text-[18px]">
      {RECOMMENDED_PROCEDURE_LABEL[item.procedure]}
    </h3>
  );
}

export default function FieldSalesProcedureComparison({
  main,
  procedures,
}: {
  main: FieldSalesProcedure;
  procedures: FieldSalesProcedure[];
}) {
  const others = procedures.filter((item) => item.procedure !== main.procedure);
  if (others.length === 0) return null;

  return (
    <SectionCard>
      <FieldSalesSectionTitle {...SECTION_COPY.procedures} />

      <motion.article
        variants={RISE_VARIANTS}
        className="relative mt-6 overflow-hidden rounded-[20px] border-2 border-secondary-60 bg-background p-5 shadow-[0_16px_40px_-16px_rgb(37_99_235/0.45)] dark:border-secondary-40 md:p-6"
      >
        <motion.div
          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-linear-to-r from-transparent via-[rgb(77_130_243/0.2)] to-transparent"
          variants={{
            hidden: { x: "-130%" },
            visible: { x: "330%", transition: { duration: 1.4, delay: 0.5, ease: "easeInOut" } },
          }}
          aria-hidden
        />
        <ProcedureHeading item={main} />
        <ProcedureFacts item={main} />
      </motion.article>

      <ul className="mt-2 px-5 md:px-6">
        {others.map((item) => (
          <motion.li
            key={item.procedure}
            variants={RISE_VARIANTS}
            className="border-b border-neutral-20 py-5 last:border-b-0 last:pb-0"
          >
            <ProcedureHeading item={item} />
            <ProcedureFacts item={item} />
          </motion.li>
        ))}
      </ul>
      <FieldSalesReferenceNotice>{REFERENCE_NOTICE.procedures}</FieldSalesReferenceNotice>
    </SectionCard>
  );
}
