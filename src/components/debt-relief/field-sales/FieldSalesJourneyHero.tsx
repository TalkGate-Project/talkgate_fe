import { useCallback, useEffect, useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { animate, motion, useReducedMotion, type AnimationPlaybackControls } from "framer-motion";
import type {
  AnalysisFieldSales,
  FieldSalesProcedure,
  FieldSalesRepayment,
} from "@/types/analysisFieldSales";
import FieldSalesAdjustButton from "./FieldSalesAdjustButton";
import {
  BALANCE_TITLE,
  buildJourneyGeometry,
  END_X,
  formatBalance,
  getAdjustedName,
  listTimeMarks,
  splitBalanceUnit,
  START_X,
  type TimeMark,
  UNADJUSTED_NAME,
} from "./fieldSalesJourney";
import { formatMonthlyWon } from "./fieldSalesMetrics";
import { buildDebtProjection, readBalance, type DebtProjection } from "./fieldSalesProjection";
import FieldSalesReferenceNotice from "./FieldSalesReferenceNotice";
import FieldSalesRotatingText from "./FieldSalesRotatingText";
import {
  buildHeroSentences,
  buildJourneySummary,
  REFERENCE_NOTICE,
  type ReductionLabel,
} from "./fieldSalesSummary";

const DROP_SECONDS = 1;
const SWEEP_SECONDS = 3;
const GLIDE_SECONDS = 0.7;
/** 재생이 끝나거나 그래프를 터치한 뒤 다시 재생 버튼을 보여주는 시간 */
const REPLAY_HINT_MS = 2500;
/** 조정한 쪽 점이 이보다 아래(%)에 있으면 금액 라벨을 점 위에, 아니면 점 아래에 붙인다 */
const LABEL_FLIP_Y = 68;
/** 점 중심에서 금액 라벨까지의 거리(px). 조정한 쪽은 손잡이가 커서 더 띄운다. */
const LABEL_OFFSET = { unadjusted: 14, adjusted: 24 };
/** 금액 라벨의 높이. 라벨과 그 사이에 놓이는 감면 글자가 같은 값을 쓴다. */
const LABEL_HEIGHT_CLASS = "[--label-height:60px] md:[--label-height:64px]";

function describeElapsed(month: number): string {
  if (month === 0) return "지금";
  const years = Math.floor(month / 12);
  const rest = month % 12;
  return `${[years > 0 ? `${years}년` : "", rest > 0 ? `${rest}개월` : ""].filter(Boolean).join(" ")} 뒤`;
}

/** 감면 → 시간 경과를 재생하고, 이후에는 고른 시점을 보여준다. replay를 부르면 처음부터 다시 재생한다. */
function useJourney(months: number) {
  const prefersReducedMotion = useReducedMotion();
  const [drop, setDrop] = useState(0);
  const [month, setMonth] = useState(0);
  const [isPlayed, setIsPlayed] = useState(false);
  const [replayCount, setReplayCount] = useState(0);
  const [endedCount, setEndedCount] = useState(0);
  const playbackRef = useRef<AnimationPlaybackControls | null>(null);

  useEffect(() => {
    if (prefersReducedMotion) return;
    setIsPlayed(false);
    setMonth(0);
    setDrop(0);
    playbackRef.current = animate(0, 1, {
      duration: DROP_SECONDS,
      delay: 0.7,
      ease: [0.65, 0, 0.2, 1],
      onUpdate: setDrop,
      onComplete: () => {
        playbackRef.current = animate(0, months, {
          duration: SWEEP_SECONDS,
          delay: 0.35,
          ease: [0.45, 0, 0.25, 1],
          onUpdate: setMonth,
          onComplete: () => {
            setMonth(months);
            setIsPlayed(true);
            setEndedCount((count) => count + 1);
          },
        });
      },
    });
    return () => playbackRef.current?.stop();
  }, [months, prefersReducedMotion, replayCount]);

  const selectMonth = (nextMonth: number) => {
    playbackRef.current?.stop();
    setDrop(1);
    setIsPlayed(true);
    setMonth(nextMonth);
  };

  const isStatic = prefersReducedMotion && !isPlayed;
  const shownMonth = isStatic ? months : month;

  /** 고른 시점까지 그래프를 따라 이동한다. */
  const glideToMonth = (nextMonth: number) => {
    selectMonth(shownMonth);
    if (prefersReducedMotion) {
      setMonth(nextMonth);
      return;
    }
    playbackRef.current = animate(shownMonth, nextMonth, {
      duration: GLIDE_SECONDS,
      ease: [0.45, 0, 0.2, 1],
      onUpdate: setMonth,
      onComplete: () => setMonth(nextMonth),
    });
  };

  return {
    drop: isStatic ? 1 : drop,
    month: shownMonth,
    isPlayed: isStatic || isPlayed,
    /** 재생이 끝까지 간 횟수 */
    endedCount,
    selectMonth,
    glideToMonth,
    replay: prefersReducedMotion ? null : () => setReplayCount((count) => count + 1),
  };
}

/** 금액은 크게, 끝의 단위("만원"·"원")는 작게 보여준다. */
function BalanceAmount({ text }: { text: string }) {
  const { amount, unit } = splitBalanceUnit(text);
  return (
    <>
      {amount}
      <span className="ml-0.5 text-[14px] font-semibold tracking-[-0.02em] md:text-[16px]">{unit}</span>
    </>
  );
}

/** 선 위의 점에 붙어 다니며 그 시점에 남은 금액을 알려주는 라벨 */
function AmountLabel({
  x,
  y,
  progress,
  placement,
  offset,
  isAdjusted,
  name,
  won,
  widestAmount,
}: {
  x: number;
  y: number;
  progress: number;
  placement: "above" | "below";
  /** 점 중심에서 라벨까지의 거리(px) */
  offset: number;
  isAdjusted: boolean;
  name: string;
  won: number;
  /** 두 라벨의 폭을 같게 하고, 금액이 바뀌는 동안에도 폭이 흔들리지 않게 하는 가장 긴 금액 */
  widestAmount: string;
}) {
  return (
    <div className="absolute" style={{ left: `${x}%`, top: `${y}%` }}>
      <div
        className={`absolute left-0 flex h-[var(--label-height)] min-w-[144px] flex-col justify-between whitespace-nowrap rounded-[14px] px-3.5 py-2 md:min-w-[164px] md:rounded-[16px] md:px-4 ${
          isAdjusted
            ? "bg-secondary-60 text-white shadow-[0_12px_24px_-12px_rgb(37_99_235/0.7)]"
            : "bg-card text-foreground shadow-[0_0_0_1px_rgb(15_23_42/0.08),0_12px_24px_-16px_rgb(15_23_42/0.3)] dark:bg-neutral-20 dark:shadow-[0_0_0_1px_var(--neutral-30)]"
        }`}
        style={{
          ...(placement === "above" ? { bottom: offset } : { top: offset }),
          // "지금"에서는 왼쪽 변, 완료에서는 오른쪽 변이 시점 선에 맞닿아 카드 밖으로 나가지 않는다.
          transform: `translateX(${-progress * 100}%)`,
        }}
      >
        <div className="flex items-center justify-between gap-3 tracking-[-0.02em]">
          <span
            className={`text-[12px] font-medium leading-4 md:text-[13px] ${
              isAdjusted ? "text-white/80" : "text-neutral-60"
            }`}
          >
            {BALANCE_TITLE}
          </span>
          <span
            className={`rounded-[5px] px-1.5 text-[11px] font-bold leading-[18px] md:text-[12px] ${
              isAdjusted ? "bg-white text-secondary-60" : "bg-neutral-20 text-neutral-70 dark:bg-neutral-30"
            }`}
          >
            {name}
          </span>
        </div>
        <p className="text-[21px] font-extrabold leading-6 tracking-[-0.03em] tabular-nums md:text-[25px] md:leading-7">
          <BalanceAmount text={formatBalance(won)} />
          <span className="invisible block h-0 overflow-hidden">
            <BalanceAmount text={widestAmount} />
          </span>
        </p>
      </div>
    </div>
  );
}

function DragHandle({ x, y, isFinished }: { x: number; y: number; isFinished: boolean }) {
  return (
    <span className="absolute size-0" style={{ left: `${x}%`, top: `${y}%` }}>
      {isFinished ? (
        <motion.span
          className="absolute -left-4 -top-4 size-8 rounded-full bg-secondary-40"
          initial={{ scale: 1, opacity: 0.45 }}
          animate={{ scale: 2.6, opacity: 0 }}
          transition={{ duration: 1.4, ease: "easeOut", repeat: 1 }}
        />
      ) : null}
      <span className="absolute -left-4 -top-4 grid size-8 place-items-center rounded-full bg-white text-secondary-60 shadow-[0_0_0_1px_rgb(15_23_42/0.05),0_4px_14px_rgb(29_79_215/0.35)]">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path
            d="M6.5 5.5L3 9L6.5 12.5M11.5 5.5L15 9L11.5 12.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </span>
  );
}

function ReplayIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="M3.5 12a8.5 8.5 0 1 0 2.9-6.4L3.5 8.2M3.5 3.6v4.6h4.6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * 그래프 가운데의 다시 재생 버튼. 재생이 끝난 직후와 마우스를 올리거나 터치했을 때만 보이고, 손잡이를 끄는 동안에는 숨긴다.
 * 좁은 화면에서는 금액을 가리므로 제목 옆의 버튼이 대신한다.
 */
function ReplayOverlayButton({ isShown, onClick }: { isShown: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="그래프 다시 재생"
      title="다시 재생"
      className={`absolute left-1/2 top-1/2 hidden size-14 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-foreground text-card shadow-[0_6px_20px_rgb(15_23_42/0.22)] transition-opacity duration-200 focus-visible:opacity-100 group-hover/chart:pointer-events-auto group-hover/chart:opacity-100 group-has-[input:active]/chart:pointer-events-none group-has-[input:active]/chart:opacity-0 md:grid ${
        isShown ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      <ReplayIcon className="size-7" />
    </button>
  );
}

function JourneyChart({
  projection,
  reduction,
  drop,
  month,
  isPlayed,
  endedCount,
  onSelect,
  onReplay,
}: {
  projection: DebtProjection;
  reduction: ReductionLabel | null;
  drop: number;
  month: number;
  isPlayed: boolean;
  endedCount: number;
  onSelect: (month: number) => void;
  /** 움직임을 줄이도록 설정한 기기에서는 null */
  onReplay: (() => void) | null;
}) {
  const [isReplayShown, setIsReplayShown] = useState(false);
  const replayTimerRef = useRef<number | undefined>(undefined);

  const showReplayBriefly = useCallback(() => {
    window.clearTimeout(replayTimerRef.current);
    setIsReplayShown(true);
    replayTimerRef.current = window.setTimeout(() => setIsReplayShown(false), REPLAY_HINT_MS);
  }, []);

  useEffect(() => {
    if (endedCount > 0) showReplayBriefly();
  }, [endedCount, showReplayBriefly]);
  useEffect(() => () => window.clearTimeout(replayTimerRef.current), []);

  const showReplayAfterTouch = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") showReplayBriefly();
  };

  const clipId = useId();
  const strokeId = useId();
  const fillId = useId();
  const { months, principalWon, adjusted, unadjusted } = projection;
  const {
    toX,
    toAdjustedY,
    toUnadjustedY,
    bottomY,
    principalY,
    dropY,
    dropWon,
    adjustedPath,
    adjustedAreaPath,
    unadjustedPath,
    comparisonEndY,
  } = buildJourneyGeometry(projection, drop);

  const progress = month / months;
  const headX = toX(month);
  const adjustedY = month === 0 ? dropY : toAdjustedY(readBalance(adjusted, month));
  const unadjustedY = unadjusted ? toUnadjustedY(readBalance(unadjusted, month)) : null;

  const adjustedWon =
    month === 0 ? principalWon - dropWon * drop : readBalance(adjusted, month);
  const unadjustedWon = unadjusted ? readBalance(unadjusted, month) : null;
  const adjustedName = getAdjustedName(dropWon);
  const widestAmount = [...adjusted, ...(unadjusted ?? []), principalWon]
    .map(formatBalance)
    .reduce((widest, text) => (text.length > widest.length ? text : widest));
  const labelPlacement = adjustedY > LABEL_FLIP_Y ? "above" : "below";
  // 감면 글자는 완료 지점 옆에 있으므로 금액 라벨이 그 앞을 지나는 동안 숨긴다. 좁은 화면일수록 그 구간이 길다.
  // 처음 재생할 때는 완료 지점에 닿은 뒤 한 번만 나타나게 한다.
  const dropLabelVisibility =
    progress >= 0.98
      ? ""
      : isPlayed && progress <= 0.55
        ? "opacity-0 md:opacity-100"
        : "opacity-0";
  // 다시 재생할 때 남아 있던 감면 글자가 금액 라벨과 겹치지 않도록 처음에는 서서히가 아니라 바로 지운다.
  const dropLabelTransition = !isPlayed && month === 0 ? "" : "transition-opacity duration-500";
  const reductionInset =
    LABEL_OFFSET.adjusted + (unadjusted ? LABEL_OFFSET.unadjusted : 0);
  const roundedMonth = Math.round(month);

  return (
    <div
      onPointerUp={showReplayAfterTouch}
      className={`group/chart relative h-[250px] rounded-[12px] ${LABEL_HEIGHT_CLASS} has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-4 has-[input:focus-visible]:outline-secondary-60 md:h-[clamp(270px,calc(125vh-715px),380px)]`}
    >
      <div
        className="absolute inset-0 [mask-image:linear-gradient(to_right,transparent,black_11%)]"
        aria-hidden
      >
        {/* 선 아래로 번지는 빛. 늘어난 좌표계에서는 SVG 필터가 찌그러져 별도 레이어를 흐리게 한다. */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full translate-y-2.5 overflow-visible opacity-35 blur-[9px]"
          fill="none"
        >
          <path
            d={adjustedPath}
            clipPath={`url(#${clipId})`}
            stroke="var(--secondary-40)"
            strokeWidth="6"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
          fill="none"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x="-2" y="-10" width={headX + 2} height="120" />
            </clipPath>
            <linearGradient id={strokeId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="0">
              <stop offset="0" stopColor="#a9c4ff" />
              <stop offset="0.22" stopColor="#4d82f3" />
              <stop offset="1" stopColor="#1d4fd7" />
            </linearGradient>
            <linearGradient id={fillId} gradientUnits="userSpaceOnUse" x1="0" y1={principalY} x2="0" y2={bottomY}>
              <stop offset="0" stopColor="#4d82f3" stopOpacity="0.2" />
              <stop offset="1" stopColor="#4d82f3" stopOpacity="0" />
            </linearGradient>
          </defs>
          {isPlayed ? (
            <g opacity="0.22" strokeWidth="2">
              {unadjustedPath ? (
                <path d={unadjustedPath} stroke="var(--neutral-60)" vectorEffect="non-scaling-stroke" />
              ) : null}
              <path d={adjustedPath} stroke="var(--secondary-60)" vectorEffect="non-scaling-stroke" />
            </g>
          ) : null}
          <g clipPath={`url(#${clipId})`} strokeLinejoin="round" strokeLinecap="round">
            <path
              d={adjustedAreaPath}
              fill={`url(#${fillId})`}
            />
            {unadjustedPath ? (
              <path
                d={unadjustedPath}
                stroke="var(--neutral-50)"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
            ) : null}
            <path
              d={adjustedPath}
              stroke={`url(#${strokeId})`}
              strokeWidth="3.5"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        </svg>
      </div>

      {reduction ? (
        <p
          className={`absolute -translate-y-1/2 whitespace-nowrap text-right text-[13px] font-medium leading-5 text-neutral-60 md:text-[15px] ${dropLabelTransition} ${dropLabelVisibility}`}
          style={{
            right: `calc(${100 - END_X}% + 14px)`,
            // 완료 지점의 두 라벨 사이 한가운데
            top: `calc((${comparisonEndY}% + ${bottomY}% - ${reductionInset}px - var(--label-height)) / 2)`,
          }}
        >
          {reduction.caption}
          <span className="block text-[17px] font-bold leading-[22px] tracking-[-0.03em] tabular-nums text-secondary-60 md:text-[24px] md:leading-7 dark:text-secondary-20">
            {reduction.amount}
          </span>
          {reduction.detail ? (
            <span className="block text-[12px] font-normal leading-[18px] tabular-nums md:text-[14px] md:leading-5">
              {reduction.detail}
            </span>
          ) : null}
        </p>
      ) : null}

      <div aria-hidden>
        <div
          className="absolute w-px bg-linear-to-b from-neutral-60/40 to-[var(--secondary-40)]"
          style={{
            left: `${headX}%`,
            top: `${unadjustedY ?? principalY}%`,
            bottom: `${100 - adjustedY}%`,
          }}
        />
        {unadjustedY !== null && unadjustedWon !== null ? (
          <>
            <span
              className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-neutral-60 shadow-[0_0_0_3px_var(--card)]"
              style={{ left: `${headX}%`, top: `${unadjustedY}%` }}
            />
            <AmountLabel
              x={headX}
              y={unadjustedY}
              progress={progress}
              placement="above"
              offset={LABEL_OFFSET.unadjusted}
              isAdjusted={false}
              name={UNADJUSTED_NAME}
              won={unadjustedWon}
              widestAmount={widestAmount}
            />
          </>
        ) : null}
        <AmountLabel
          x={headX}
          y={adjustedY}
          progress={progress}
          placement={labelPlacement}
          offset={LABEL_OFFSET.adjusted}
          isAdjusted
          name={adjustedName}
          won={adjustedWon}
          widestAmount={widestAmount}
        />
        <DragHandle x={headX} y={adjustedY} isFinished={isPlayed && month === months} />
      </div>

      <input
        type="range"
        min={0}
        max={months}
        value={roundedMonth}
        onChange={(event) => onSelect(Number(event.target.value))}
        aria-label="남은 금액을 볼 시점"
        aria-valuetext={`${describeElapsed(roundedMonth)}, ${BALANCE_TITLE} ${adjustedName} ${formatBalance(adjustedWon)}${
          unadjustedWon === null ? "" : `, ${UNADJUSTED_NAME} ${formatBalance(unadjustedWon)}`
        }`}
        className="absolute inset-y-0 m-0 h-full cursor-ew-resize touch-pan-y opacity-0"
        style={{ left: `${START_X}%`, width: `${END_X - START_X}%` }}
      />
      {isPlayed && onReplay ? (
        <ReplayOverlayButton isShown={isReplayShown} onClick={onReplay} />
      ) : null}
    </div>
  );
}

/** 그래프 아래 시점 버튼. 상담 중에 끌지 않고도 원하는 해로 바로 넘어간다. */
function TimeButtons({
  months,
  marks,
  selectedMonth,
  onSelect,
}: {
  months: number;
  marks: TimeMark[];
  selectedMonth: number;
  onSelect: (month: number) => void;
}) {
  return (
    <div role="group" aria-label="시점 선택" className="relative mt-5 h-9">
      {marks.map((mark) => {
        const isEnd = mark.month === months;
        return (
          <button
            key={mark.month}
            type="button"
            aria-pressed={mark.month === selectedMonth}
            onClick={() => onSelect(mark.month)}
            className={`absolute top-0 h-9 cursor-pointer whitespace-nowrap rounded-full px-2 text-[13px] font-medium tabular-nums transition-colors duration-300 md:px-4 md:text-[15px] ${
              isEnd ? "right-0" : "-translate-x-1/2"
            } ${
              mark.month === selectedMonth
                ? "bg-foreground text-card"
                : "text-neutral-60 hover:bg-neutral-20 hover:text-foreground"
            }`}
            style={
              isEnd
                ? undefined
                : { left: `${START_X + (mark.month / months) * (END_X - START_X)}%` }
            }
          >
            {mark.label}
          </button>
        );
      })}
    </div>
  );
}

/** 같은 돈을 낼 때 빚이 언제 끝나는지를 시간에 따라 보여주는 첫 카드의 내용 */
export default function FieldSalesJourneyHero({
  analysis,
  main,
  repayment,
  onAdjust,
  isAdjustLoading,
}: {
  analysis: AnalysisFieldSales;
  main: FieldSalesProcedure;
  repayment: FieldSalesRepayment;
  /** 변제 계획을 조정할 수 없는 절차면 null */
  onAdjust: (() => void) | null;
  isAdjustLoading: boolean;
}) {
  const projection = useMemo(
    () => buildDebtProjection(analysis, repayment),
    [analysis, repayment]
  );
  const { months } = projection;
  const { drop, month, isPlayed, endedCount, selectMonth, glideToMonth, replay } = useJourney(months);
  const marks = useMemo(() => listTimeMarks(months), [months]);
  const { caption, endLabel, facts, reduction, note } = buildJourneySummary(
    analysis,
    main,
    repayment,
    projection
  );

  return (
    <>
      <div className="relative">
        <p className="break-keep pr-12 text-[15px] font-semibold leading-6 text-secondary-60 dark:text-secondary-20">
          {analysis.customerName}님의 {caption}
        </p>
        {onAdjust ? (
          <div className="absolute -top-1.5 right-0">
            <FieldSalesAdjustButton
              label="변제 계획 조정"
              onClick={onAdjust}
              disabled={isAdjustLoading}
            />
          </div>
        ) : null}
      </div>
      <div className="relative mt-1">
        <h2 className="pr-9 text-[28px] font-extrabold leading-[1.3] tracking-[-0.04em] md:pr-0 md:text-[44px]">
          <span className="inline-block whitespace-nowrap">
            매달 {formatMonthlyWon(repayment.monthlyPayment)}이면
          </span>{" "}
          <span className="inline-block whitespace-nowrap">
            <span className="text-secondary-60 dark:text-secondary-20">
              {endLabel}
            </span>
            에 끝나요
          </span>
        </h2>
        {replay ? (
          // 아주 좁은 화면에서는 제목이 끝까지 차므로 제목 바로 아래로 내린다.
          <button
            type="button"
            onClick={replay}
            aria-label="그래프 처음부터 재생"
            className="absolute bottom-0 right-0 grid size-9 cursor-pointer place-items-center text-neutral-60 active:text-foreground max-[345px]:-bottom-[30px] md:hidden"
          >
            <ReplayIcon className="size-[18px]" />
          </button>
        ) : null}
      </div>
      <FieldSalesRotatingText
        sentences={buildHeroSentences(analysis, main, repayment)}
        className="mt-2 break-keep text-[17px] font-medium leading-7 text-neutral-70 max-[345px]:pr-9 md:text-[21px] md:leading-8"
      />

      <div className="mt-16 md:mt-[76px]">
        <JourneyChart
          projection={projection}
          reduction={reduction}
          drop={drop}
          month={month}
          isPlayed={isPlayed}
          endedCount={endedCount}
          onSelect={selectMonth}
          onReplay={replay}
        />
        <TimeButtons
          months={months}
          marks={marks}
          selectedMonth={Math.round(month)}
          onSelect={glideToMonth}
        />
      </div>

      <dl
        className={`mt-7 grid border-t border-neutral-20 pt-6 ${
          facts.length === 3 ? "grid-cols-[3fr_5fr_3fr] md:grid-cols-3" : "grid-cols-2"
        }`}
      >
        {facts.map((fact) => (
          <div
            key={fact.label}
            className="min-w-0 border-l border-neutral-20 pl-4 first:border-l-0 first:pl-0 md:pl-8"
          >
            <dt className="text-[13px] font-medium leading-5 text-neutral-60 md:text-[15px] md:leading-6">
              {fact.label}
            </dt>
            <dd className="mt-0.5 whitespace-nowrap text-[18px] font-bold leading-7 tracking-[-0.03em] md:text-[26px] md:leading-9">
              {fact.value}
            </dd>
          </div>
        ))}
      </dl>

      {note ? (
        <p className="mt-5 break-keep text-[12px] font-normal leading-5 text-neutral-60">{note}</p>
      ) : null}
      <FieldSalesReferenceNotice className={note ? "" : "mt-5"}>
        {REFERENCE_NOTICE.hero}
      </FieldSalesReferenceNotice>
    </>
  );
}
