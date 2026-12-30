import { useState } from "react";
import {
  ANALYSIS_ADJUSTED_REPAYMENT_PERIOD_RANGE,
  type AnalysisAdjustedRepaymentProcedure,
} from "@/types/analysis";
import FieldSalesEditModal, { NumberField } from "./FieldSalesEditModal";
import { formatExactDebtWon, formatMonthlyWon, toPercent } from "./fieldSalesMetrics";
import { describeCompletion } from "./fieldSalesSummary";
import { isWithinLimit } from "./planComparison";

const MANWON = 10_000;
const THUMB_PX = 28;

/** 채운 구간의 끝이 손잡이 한가운데에 오도록 손잡이 폭만큼 보정한다. */
function buildTrackBackground(ratio: number): string {
  const end = `calc(${ratio * 100}% + ${(0.5 - ratio) * THUMB_PX}px)`;
  return `linear-gradient(to right, var(--secondary-60) ${end}, var(--neutral-30) ${end})`;
}

function Slider({
  label,
  valueText,
  min,
  max,
  step,
  value,
  disabled,
  onChange,
}: {
  label: string;
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  disabled: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <div className="relative flex h-7 items-center">
      <div
        aria-hidden
        className="absolute inset-x-0 h-1.5 rounded-full"
        style={{ background: buildTrackBackground((value - min) / (max - min)) }}
      />
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-label={label}
        aria-valuetext={valueText}
        className="relative m-0 h-7 w-full cursor-pointer appearance-none rounded-full bg-transparent outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary-60 disabled:cursor-not-allowed [&::-moz-range-thumb]:size-7 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:shadow-[0_0_0_1px_rgb(15_23_42/0.06),0_4px_12px_rgb(29_79_215/0.3)] [&::-webkit-slider-thumb]:size-7 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-[0_0_0_1px_rgb(15_23_42/0.06),0_4px_12px_rgb(29_79_215/0.3)]"
      />
    </div>
  );
}

export type RepaymentValue = { monthlyPayment: number; periodMonths: number };

/**
 * 첫 카드의 변제 계획 조정. 상세 화면의 조정 창과 같은 값을 저장하지만,
 * 고객과 함께 보는 화면이라 가용소득 초과 같은 내부 판단 문구는 보여주지 않는다.
 */
export default function FieldSalesRepaymentModal({
  procedure,
  debtWon,
  initialValue,
  isAdjusted,
  isSubmitting,
  onSave,
  onReset,
  onClose,
}: {
  procedure: AnalysisAdjustedRepaymentProcedure;
  debtWon: number;
  initialValue: RepaymentValue;
  /** 이미 저장된 조정안이 있어 분석 결과로 되돌릴 수 있는 상태 */
  isAdjusted: boolean;
  isSubmitting: boolean;
  onSave: (value: RepaymentValue) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const { minMonths, maxMonths } = ANALYSIS_ADJUSTED_REPAYMENT_PERIOD_RANGE[procedure];
  const [balanceWon, setBalanceWon] = useState<number | null>(() =>
    Math.min(debtWon, Math.round(initialValue.monthlyPayment * initialValue.periodMonths))
  );
  const [periodMonths, setPeriodMonths] = useState(() =>
    Math.min(maxMonths, Math.max(minMonths, initialValue.periodMonths))
  );
  const isBalanceValid = isWithinLimit(balanceWon, { min: 1, max: debtWon });
  const exemptionPercent = isBalanceValid ? toPercent(debtWon - balanceWon, debtWon) : null;
  const balanceRatio = Math.min(100, ((balanceWon ?? 0) / debtWon) * 100);

  const selectBalancePercent = (percent: number) => {
    const roundedWon = Math.round((debtWon * percent) / 100 / MANWON) * MANWON;
    setBalanceWon(Math.min(debtWon, Math.max(MANWON, roundedWon)));
  };

  return (
    <FieldSalesEditModal
      title="변제 계획 조정"
      widthClassName="max-w-[480px]"
      canSave={isBalanceValid}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onSubmit={() => {
        // 반올림해 저장하면 다시 열었을 때 남은 금액이 입력한 값과 달라지므로 그대로 보낸다.
        if (isBalanceValid) onSave({ monthlyPayment: balanceWon / periodMonths, periodMonths });
      }}
    >
      <output className="mt-6 block rounded-[20px] bg-background px-5 py-5">
        <span className="block text-[14px] font-medium leading-5 text-neutral-60">월 변제액</span>
        <span className="mt-0.5 block text-[32px] font-bold leading-[42px] tracking-[-0.03em] tabular-nums text-secondary-60 dark:text-secondary-20">
          {isBalanceValid ? formatMonthlyWon(balanceWon / periodMonths) : "-"}
        </span>
        <span className="mt-1 block text-[14px] font-medium leading-5 text-neutral-60">
          {describeCompletion(periodMonths)} 완료
          {exemptionPercent ? ` · 원금 ${exemptionPercent}% 감면` : ""}
        </span>
      </output>

      <div className="mt-6">
        <NumberField
          label="탕감 후 남은 금액"
          unit="원"
          value={balanceWon}
          errorMessage={
            isBalanceValid ? null : `채무 ${formatExactDebtWon(debtWon)} 이하로 입력해주세요.`
          }
          onChange={setBalanceWon}
        />
        <div className="mt-3">
          <Slider
            label="채무 중 남은 금액의 비율"
            valueText={`${Math.round(balanceRatio)}%`}
            min={0}
            max={100}
            step={0.1}
            value={balanceRatio}
            disabled={isSubmitting}
            onChange={selectBalancePercent}
          />
        </div>
      </div>

      <div className="mt-6">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[14px] font-medium leading-5 text-neutral-60">변제 기간</span>
          <span className="text-[16px] font-bold leading-6 text-foreground">
            {periodMonths / 12}년
            <span className="ml-1.5 text-[14px] font-medium text-neutral-60">{periodMonths}개월</span>
          </span>
        </div>
        <div className="mt-2">
          <Slider
            label="변제 기간"
            valueText={`${periodMonths / 12}년`}
            min={minMonths}
            max={maxMonths}
            step={12}
            value={periodMonths}
            disabled={isSubmitting}
            onChange={setPeriodMonths}
          />
        </div>
        <div className="mt-1 flex justify-between text-[13px] font-medium leading-5 text-neutral-60">
          <span>{minMonths / 12}년</span>
          <span>{maxMonths / 12}년</span>
        </div>
      </div>

      {isAdjusted ? (
        <button
          type="button"
          onClick={onReset}
          disabled={isSubmitting}
          className="mt-4 cursor-pointer text-[14px] font-semibold leading-5 text-secondary-60 hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40 dark:text-secondary-20"
        >
          처음 계획으로 되돌리기
        </button>
      ) : null}
    </FieldSalesEditModal>
  );
}
