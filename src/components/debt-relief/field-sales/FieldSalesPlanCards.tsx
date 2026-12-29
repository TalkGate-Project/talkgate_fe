import { useId } from "react";
import { motion } from "framer-motion";
import type { AnalysisFieldSales } from "@/types/analysisFieldSales";
import { AnimatedNumber, RISE_VARIANTS, SectionCard } from "./FieldSalesMotion";
import {
  buildDebtSlices,
  type DebtSlice,
  formatExactDebtWon,
  formatMonthlyWon,
} from "./fieldSalesMetrics";
import {
  buildCustomerFacts,
  type DebtChange,
  type MonthlyComparison,
} from "./fieldSalesSummary";

const BAR_AREA_HEIGHT = 168;
const MIN_BAR_HEIGHT = 8;

type ComparisonValue = { label: string; won: number };

/** "조정 후" 막대는 지금 높이에서 출발해 줄어들고, 빠진 만큼은 점선으로 남겨 차이를 보여준다. */
function ComparisonColumn({
  value,
  startWon,
  scaleWon,
  format,
  emphasized,
}: {
  value: ComparisonValue;
  startWon: number;
  scaleWon: number;
  format: (won: number) => string;
  emphasized: boolean;
}) {
  const toHeight = (won: number) =>
    scaleWon > 0 ? Math.max(MIN_BAR_HEIGHT, Math.round((won / scaleWon) * BAR_AREA_HEIGHT)) : 0;
  const height = toHeight(value.won);
  const startHeight = toHeight(startWon);
  const isReduced = emphasized && startWon > value.won;

  return (
    <div className="flex min-w-0 flex-1 flex-col items-center">
      <span
        className={`whitespace-nowrap text-[17px] font-bold leading-6 tracking-[-0.02em] md:text-[20px] ${
          emphasized ? "text-secondary-60 dark:text-secondary-20" : "text-neutral-60"
        }`}
      >
        <AnimatedNumber value={value.won} from={startWon} format={format} />
      </span>
      <div className="relative mt-2 flex w-16 items-end md:w-20" style={{ height: BAR_AREA_HEIGHT }}>
        {isReduced ? (
          <div
            className="absolute inset-x-0 bottom-0 rounded-[14px] border-2 border-dashed border-neutral-40"
            style={{ height: startHeight }}
            aria-hidden
          />
        ) : null}
        <motion.div
          className={`relative w-full rounded-[14px] ${
            emphasized
              ? "bg-linear-to-t from-[var(--secondary-60)] to-[var(--secondary-40)]"
              : "bg-neutral-30"
          }`}
          variants={{
            hidden: { height: emphasized ? startHeight : 0 },
            visible: { height, transition: { duration: 1.3, ease: [0.22, 1, 0.36, 1] } },
          }}
        />
      </div>
      <span className="mt-3 text-[14px] font-medium leading-5 text-neutral-60">{value.label}</span>
    </div>
  );
}

function ComparisonCard({
  caption,
  headline,
  before,
  after,
  note,
  format,
}: {
  caption: string;
  headline: string;
  before: ComparisonValue;
  after: ComparisonValue;
  note: string | null;
  format: (won: number) => string;
}) {
  const scaleWon = Math.max(before.won, after.won);
  return (
    <SectionCard className="flex h-full flex-col">
      <p className="text-[15px] font-medium leading-6 text-neutral-60">{caption}</p>
      <h2 className="mt-0.5 break-keep text-[22px] font-bold leading-8 tracking-[-0.03em] text-foreground md:text-[26px] md:leading-9">
        {headline}
      </h2>
      <div className="mx-auto mt-8 flex w-full max-w-[340px] items-end">
        <ComparisonColumn
          value={before}
          startWon={0}
          scaleWon={scaleWon}
          format={format}
          emphasized={false}
        />
        <ComparisonColumn
          value={after}
          startWon={before.won}
          scaleWon={scaleWon}
          format={format}
          emphasized
        />
      </div>
      {note ? (
        <p className="mt-auto break-keep pt-5 text-[13px] font-medium leading-5 text-neutral-60">
          {note}
        </p>
      ) : null}
    </SectionCard>
  );
}

export function MonthlyChangeCard({
  comparison,
  monthlyPaymentWon,
}: {
  comparison: MonthlyComparison;
  monthlyPaymentWon: number;
}) {
  return (
    <ComparisonCard
      caption={comparison.caption}
      headline={comparison.headline}
      before={{ label: comparison.beforeLabel, won: comparison.beforeWon }}
      after={{ label: "조정 후", won: monthlyPaymentWon }}
      note={comparison.basis}
      format={formatMonthlyWon}
    />
  );
}

export function DebtChangeCard({ change }: { change: DebtChange }) {
  return (
    <SectionCard className="flex h-full flex-col">
      <p className="text-[15px] font-medium leading-6 text-neutral-60">갚을 금액</p>
      <h2 className="mt-0.5 break-keep text-[22px] font-bold leading-8 tracking-[-0.03em] text-foreground md:text-[26px] md:leading-9">
        {change.headline}
      </h2>
      <dl className="mt-6 flex flex-1 flex-col justify-center gap-4 rounded-[20px] bg-background p-5 md:p-6">
        {change.beforeRows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-3 leading-7">
            <dt className="shrink-0 text-[15px] font-medium text-neutral-60">{row.label}</dt>
            <dd className="text-right text-[18px] font-bold tracking-[-0.02em] text-foreground">
              {row.value}
            </dd>
          </div>
        ))}
        {change.reducedWon > 0 ? (
          <div className="flex items-baseline justify-between gap-3 leading-7">
            <dt className="shrink-0 text-[15px] font-medium text-neutral-60">줄어드는 금액</dt>
            <dd className="text-right text-[18px] font-bold tracking-[-0.02em] text-secondary-60 dark:text-secondary-20">
              −<AnimatedNumber value={change.reducedWon} format={formatExactDebtWon} />
            </dd>
          </div>
        ) : null}
        <div className="border-t border-neutral-30 pt-4">
          <dt className="text-[15px] font-medium leading-6 text-neutral-60">갚을 금액</dt>
          <dd className="mt-0.5 text-right text-[30px] font-bold leading-10 tracking-[-0.03em] text-foreground md:text-[36px] md:leading-[48px]">
            <AnimatedNumber
              value={change.afterWon}
              from={change.beforeWon}
              format={formatExactDebtWon}
            />
          </dd>
        </div>
      </dl>
      {change.note ? (
        <p className="mt-4 break-keep text-[13px] font-medium leading-5 text-neutral-60">
          {change.note}
        </p>
      ) : null}
    </SectionCard>
  );
}

const DONUT_SIZE = 240;
const DONUT_STROKE = 20;
const DONUT_RADIUS = (DONUT_SIZE - DONUT_STROKE) / 2;
const DONUT_LENGTH = 2 * Math.PI * DONUT_RADIUS;
const DONUT_GAP = 4;

/** 총 채무를 가운데 두고 종류별 비중을 두르는 원 그래프. 화면에 들어오면 12시 방향부터 그려진다. */
function DebtDonut({ slices, totalWon }: { slices: DebtSlice[]; totalWon: number }) {
  const maskId = useId();
  const circle = {
    cx: DONUT_SIZE / 2,
    cy: DONUT_SIZE / 2,
    r: DONUT_RADIUS,
    fill: "none",
    strokeWidth: DONUT_STROKE,
  };
  const gap = slices.length > 1 || slices[0]?.ratio < 1 ? DONUT_GAP : 0;

  return (
    <div className="relative mx-auto size-[220px] shrink-0 md:mx-0 md:size-[260px]">
      <svg viewBox={`0 0 ${DONUT_SIZE} ${DONUT_SIZE}`} className="size-full -rotate-90" aria-hidden>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={DONUT_SIZE} height={DONUT_SIZE}>
          <motion.circle
            {...circle}
            stroke="white"
            variants={{
              hidden: { pathLength: 0 },
              // 1보다 조금 길게 그려 시작점과 끝점 사이에 실금이 남지 않게 한다.
              visible: { pathLength: 1.01, transition: { duration: 1.3, ease: [0.65, 0, 0.2, 1] } },
            }}
          />
        </mask>
        <circle {...circle} className="stroke-[var(--neutral-20)]" />
        <g mask={`url(#${maskId})`}>
          {slices.map((slice, index) => {
            const start = slices.slice(0, index).reduce((sum, item) => sum + item.ratio, 0);
            const length = Math.max(1, slice.ratio * DONUT_LENGTH - gap);
            return (
              <circle
                key={slice.key}
                {...circle}
                stroke={slice.color}
                strokeDasharray={gap > 0 ? `${length} ${DONUT_LENGTH - length}` : undefined}
                strokeDashoffset={-start * DONUT_LENGTH}
              />
            );
          })}
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-[14px] font-medium leading-5 text-neutral-60 md:text-[15px]">지금 총 채무</p>
        <h2 className="mt-1 whitespace-nowrap text-[22px] font-bold leading-8 tracking-[-0.03em] text-foreground md:text-[27px] md:leading-9">
          <AnimatedNumber value={totalWon} format={formatExactDebtWon} />
        </h2>
      </div>
    </div>
  );
}

export function CurrentDebtCard({
  analysis,
  onEdit,
  isEditLoading,
}: {
  analysis: AnalysisFieldSales;
  onEdit: () => void;
  isEditLoading: boolean;
}) {
  const facts = buildCustomerFacts(analysis);
  const slices = buildDebtSlices(analysis);

  return (
    <SectionCard className="relative">
      <button
        type="button"
        onClick={onEdit}
        disabled={isEditLoading}
        aria-label="채무 수정"
        className="absolute right-6 top-6 z-10 h-9 cursor-pointer rounded-[10px] bg-neutral-20 px-3.5 text-[14px] font-semibold text-neutral-70 transition-opacity hover:opacity-80 disabled:cursor-wait disabled:opacity-50 md:right-8 md:top-8"
      >
        수정
      </button>
      <div className="flex flex-col gap-8 pt-10 md:flex-row md:items-center md:gap-14 md:py-3 md:pl-3">
        <DebtDonut slices={slices} totalWon={analysis.totalDebt} />
        <div className="min-w-0 flex-1 md:pt-10">
          {slices.length > 0 ? (
            <ul className="mb-6 flex flex-col gap-4 border-b border-neutral-20 pb-6">
              {slices.map((slice) => (
                <motion.li
                  key={slice.key}
                  variants={RISE_VARIANTS}
                  className="flex items-center gap-3 leading-7"
                >
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: slice.color }}
                    aria-hidden
                  />
                  <span className="min-w-0 truncate text-[16px] font-medium text-neutral-70">
                    {slice.label}
                  </span>
                  <span className="shrink-0 text-[14px] font-medium tabular-nums text-neutral-60">
                    {Math.round(slice.ratio * 100)}%
                  </span>
                  <span className="ml-auto shrink-0 text-[17px] font-bold tracking-[-0.02em] tabular-nums text-foreground md:text-[19px]">
                    {formatExactDebtWon(slice.amountWon)}
                  </span>
                </motion.li>
              ))}
            </ul>
          ) : null}
          <dl className="grid grid-cols-3 gap-3">
            {facts.map((fact) => (
              <div key={fact.label} className="min-w-0">
                <dt className="text-[14px] font-medium leading-5 text-neutral-60">{fact.label}</dt>
                <dd className="mt-0.5 whitespace-nowrap text-[17px] font-bold leading-6 tracking-[-0.02em] text-foreground md:text-[18px]">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </SectionCard>
  );
}
