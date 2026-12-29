import { useEffect, useState } from "react";
import type { FieldSalesProcedure } from "@/types/analysisFieldSales";
import { hasRepaymentPlan, toPercent } from "./fieldSalesMetrics";
import { buildHeroSummary } from "./fieldSalesSummary";

const COUNT_UP_DURATION_MS = 900;
const RING_SIZE = 120;
const RING_STROKE = 10;

function useCountUp(target: number): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    let frame = 0;
    let startedAt = 0;
    const tick = (now: number) => {
      if (startedAt === 0) startedAt = now;
      const progress = Math.min((now - startedAt) / COUNT_UP_DURATION_MS, 1);
      setValue(target * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return value;
}

function ExemptionRing({ percent }: { percent: number }) {
  const animatedPercent = useCountUp(percent);
  const radius = (RING_SIZE - RING_STROKE) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = RING_SIZE / 2;

  return (
    <div className="relative grid size-[92px] shrink-0 place-items-center md:size-[148px]">
      <svg viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`} className="size-full" aria-hidden>
        <g transform={`rotate(-90 ${center} ${center})`} fill="none" strokeWidth={RING_STROKE}>
          <circle cx={center} cy={center} r={radius} className="stroke-neutral-20" />
          <circle
            cx={center}
            cy={center}
            r={radius}
            stroke="currentColor"
            className="text-secondary-60 dark:text-secondary-40"
            strokeLinecap={animatedPercent > 0 ? "round" : "butt"}
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - animatedPercent / 100)}
          />
        </g>
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-[24px] font-bold leading-none tracking-[-0.02em] text-foreground md:text-[40px]">
          {Math.round(animatedPercent)}
          <span className="text-[14px] md:text-[20px]">%</span>
        </span>
        <span className="mt-1 text-[11px] font-medium leading-none text-neutral-60 md:mt-2 md:text-[14px]">
          예상 감면율
        </span>
      </div>
    </div>
  );
}

export default function FieldSalesHero({
  customerName,
  main,
  unsecuredDebtWon,
}: {
  customerName: string;
  main: FieldSalesProcedure;
  unsecuredDebtWon: number;
}) {
  const { caption, headline, facts } = buildHeroSummary(main);
  return (
    <section className="rounded-[24px] bg-card p-6 md:p-10">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[15px] font-medium leading-6 text-neutral-60 md:text-[18px] md:leading-7">
            <span className="block truncate">{customerName}님의</span>
            {caption}
          </p>
          <p className="mt-1.5 break-keep text-[34px] font-bold leading-[1.2] tracking-[-0.03em] text-foreground md:mt-2 md:text-[60px]">
            {headline}
          </p>
        </div>
        {hasRepaymentPlan(main) ? (
          <ExemptionRing
            percent={toPercent(main.repayment.expectedExemption, unsecuredDebtWon)}
          />
        ) : null}
      </div>

      {facts.length > 0 ? (
        <dl className="mt-6 flex flex-col gap-3.5 rounded-[16px] bg-background p-5 md:mt-9 md:flex-row md:gap-0 md:px-0 md:py-6">
          {facts.map((fact) => (
            <div
              key={fact.label}
              className="flex min-w-0 flex-1 items-center justify-between gap-4 md:flex-col md:items-start md:justify-start md:gap-1 md:px-7"
            >
              <dt className="shrink-0 text-[15px] font-medium leading-6 text-neutral-60">
                {fact.label}
              </dt>
              <dd className="break-keep text-right text-[17px] font-bold leading-6 tracking-[-0.02em] text-foreground md:text-left md:text-[22px] md:leading-8">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  );
}
