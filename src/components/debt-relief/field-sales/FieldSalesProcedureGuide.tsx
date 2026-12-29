import { RECOMMENDED_PROCEDURE_LABEL } from "@/types/debtRelief";
import type { ProcedureGuide, ProcedureStep, RecommendedProcedure } from "@/types/debtRelief";

function StepDetails({ step }: { step: ProcedureStep }) {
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
    </div>
  );
}

export default function FieldSalesProcedureGuide({
  procedure,
  guide,
}: {
  procedure: RecommendedProcedure;
  guide: ProcedureGuide;
}) {
  return (
    <section className="rounded-[24px] bg-card p-6 md:p-8">
      <p className="text-[15px] font-medium leading-6 text-neutral-60">절차 안내</p>
      <h2 className="mt-0.5 break-keep text-[22px] font-bold leading-8 tracking-[-0.03em] text-foreground md:text-[26px] md:leading-9">
        {RECOMMENDED_PROCEDURE_LABEL[procedure]}은 {guide.totalSteps}단계로 진행돼요
      </h2>
      {guide.totalPeriodHint ? (
        <p className="mt-1 text-[15px] font-medium leading-6 text-neutral-60">
          예상 기간 · {guide.totalPeriodHint}
        </p>
      ) : null}

      <div className="mt-4">
        {guide.steps.map((step) => (
          <details
            key={step.step}
            open={step.step === 1}
            className="group border-b border-neutral-20 last:border-b-0"
          >
            <summary className="flex cursor-pointer list-none items-center gap-3 py-4 md:gap-4 [&::-webkit-details-marker]:hidden">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary-10 text-[15px] font-bold text-secondary-60">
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
            <StepDetails step={step} />
          </details>
        ))}
      </div>
    </section>
  );
}
