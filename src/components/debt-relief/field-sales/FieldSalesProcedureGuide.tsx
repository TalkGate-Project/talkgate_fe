import { useState } from "react";
import { motion } from "framer-motion";
import type { ProcedureGuideMap } from "@/hooks/useFieldSales";
import { RECOMMENDED_PROCEDURE_LABEL, RECOMMENDED_PROCEDURE_ORDER } from "@/types/debtRelief";
import type { ProcedureStep, RecommendedProcedure } from "@/types/debtRelief";
import { SectionCard } from "./FieldSalesMotion";
import FieldSalesReferenceNotice from "./FieldSalesReferenceNotice";
import FieldSalesSectionTitle from "./FieldSalesSectionTitle";
import { buildGuideTitle, REFERENCE_NOTICE } from "./fieldSalesSummary";

function StepDetails({
  step,
  onSendSms,
  isSmsLoading,
}: {
  step: ProcedureStep;
  onSendSms: () => void;
  isSmsLoading: boolean;
}) {
  return (
    <div className="pb-5 pl-11 md:pl-12">
      {step.detail ? (
        <p className="break-keep text-[15px] font-medium leading-6 text-neutral-70">{step.detail}</p>
      ) : null}
      {step.checklist?.length ? (
        <ul className="mt-3 flex flex-col gap-1.5">
          {step.checklist.map((item) => (
            <li
              key={item}
              className="flex gap-2 break-keep text-[15px] font-medium leading-6 text-neutral-70"
            >
              <span className="mt-[10px] size-1 shrink-0 rounded-full bg-neutral-50" aria-hidden />
              {item}
            </li>
          ))}
        </ul>
      ) : null}
      {step.note ? (
        <p className="mt-3 break-keep rounded-[12px] bg-background px-4 py-3 text-[14px] font-medium leading-[22px] text-neutral-70">
          {step.note}
        </p>
      ) : null}
      <button
        type="button"
        onClick={onSendSms}
        disabled={isSmsLoading}
        className="mt-4 h-9 cursor-pointer rounded-[10px] bg-neutral-20 px-3.5 text-[14px] font-semibold text-neutral-70 transition-opacity hover:opacity-80 disabled:cursor-wait disabled:opacity-50"
      >
        문자로 보내기
      </button>
    </div>
  );
}

export default function FieldSalesProcedureGuide({
  mainProcedure,
  guides,
  onSendStepSms,
  isSmsLoading,
}: {
  mainProcedure: RecommendedProcedure;
  guides: ProcedureGuideMap;
  onSendStepSms: (procedure: RecommendedProcedure, step: ProcedureStep) => void;
  isSmsLoading: boolean;
}) {
  const [selected, setSelected] = useState<RecommendedProcedure | null>(null);
  const procedures = [
    mainProcedure,
    ...RECOMMENDED_PROCEDURE_ORDER.filter((item) => item !== mainProcedure),
  ].filter((item) => guides[item]);
  const procedure = selected ?? procedures[0];
  const guide = procedure ? guides[procedure] : undefined;
  if (!procedure || !guide) return null;

  return (
    <SectionCard>
      <FieldSalesSectionTitle
        {...buildGuideTitle(RECOMMENDED_PROCEDURE_LABEL[procedure], guide.totalSteps)}
      />
      {guide.totalPeriodHint ? (
        <p className="mt-1 text-[15px] font-medium leading-6 text-neutral-60">
          예상 기간 · {guide.totalPeriodHint}
        </p>
      ) : null}
      {procedures.length > 1 ? (
        <div
          role="group"
          aria-label="안내할 절차 선택"
          className="scrollbar-hide -mx-6 mt-5 flex gap-2 overflow-x-auto px-6 pb-1 md:mx-0 md:flex-wrap md:px-0"
        >
          {procedures.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={item === procedure}
              onClick={() => setSelected(item)}
              className={`h-9 shrink-0 cursor-pointer whitespace-nowrap rounded-full px-4 text-[14px] font-semibold transition-colors ${
                item === procedure
                  ? "bg-neutral-90 text-neutral-0"
                  : "bg-neutral-20 text-neutral-70 hover:bg-neutral-30"
              }`}
            >
              {RECOMMENDED_PROCEDURE_LABEL[item]}
            </button>
          ))}
        </div>
      ) : null}
      {/* 절차를 바꾸면 단계가 처음부터 다시 등장하도록 통째로 새로 그린다. */}
      <div key={procedure}>
      <div className="mt-4">
        {guide.steps.map((step, index) => (
          <motion.div
            key={step.step}
            className="relative"
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: index * 0.07, ease: "easeOut" }}
          >
            {index < guide.steps.length - 1 ? (
              <span
                className="absolute -bottom-3 left-[15px] top-[58px] w-0.5 rounded-full bg-secondary-10 dark:bg-neutral-30"
                aria-hidden
              />
            ) : null}
            <details
              open={step.step === 1}
              className="group [interpolate-size:allow-keywords] [&::details-content]:h-0 [&::details-content]:overflow-clip [&::details-content]:transition-[height,content-visibility] [&::details-content]:duration-300 [&::details-content]:[transition-behavior:allow-discrete] open:[&::details-content]:h-auto motion-reduce:[&::details-content]:transition-none"
            >
            <summary className="flex cursor-pointer list-none items-center gap-3 py-4 md:gap-4 [&::-webkit-details-marker]:hidden">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary-10 text-[15px] font-bold text-secondary-60 transition-colors group-open:bg-secondary-60 group-open:text-white">
                {step.step}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block break-keep text-[16px] font-bold leading-6 tracking-[-0.02em] text-foreground md:text-[17px]">
                  {step.title}
                </span>
                {step.period ? (
                  <span className="block text-[14px] font-medium leading-5 text-neutral-60">
                    {step.period}
                  </span>
                ) : null}
              </span>
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                className="shrink-0 text-neutral-50 transition-transform group-open:rotate-180"
                aria-hidden
              >
                <path
                  d="M5 7.5L10 12.5L15 7.5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </summary>
            <StepDetails
              step={step}
              onSendSms={() => onSendStepSms(procedure, step)}
              isSmsLoading={isSmsLoading}
            />
          </details>
          </motion.div>
        ))}
      </div>
      </div>
      <FieldSalesReferenceNotice className="mt-3">{REFERENCE_NOTICE.guide}</FieldSalesReferenceNotice>
    </SectionCard>
  );
}
