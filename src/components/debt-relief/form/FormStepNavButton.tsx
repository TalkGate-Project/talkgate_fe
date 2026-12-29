type Direction = "prev" | "next";

type Props = {
  direction: Direction;
  onClick: () => void;
  /** 폭이 좁은 모바일 하단 바에서는 화살표만 표시한다. */
  iconOnly?: boolean;
  className?: string;
};

/** 진단 폼 스텝 이동 버튼 — 다음은 채움(단계 체크리스트의 활성 항목과 같은 톤), 이전은 외곽선. */
export default function FormStepNavButton({ direction, onClick, iconOnly = false, className = "" }: Props) {
  const isPrev = direction === "prev";
  const label = isPrev ? "이전" : "다음";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`inline-flex h-11 items-center justify-center gap-1 rounded-[5px] border text-[15px] font-semibold leading-[18px] tracking-[-0.02em] whitespace-nowrap transition cursor-pointer ${
        isPrev
          ? "border-neutral-30 bg-card text-neutral-70 hover:bg-neutral-10"
          : "border-neutral-90 bg-neutral-90 text-neutral-20 hover:opacity-90"
      } ${className}`}
    >
      {isPrev && <ChevronIcon direction={direction} />}
      {!iconOnly && <span>{label}</span>}
      {!isPrev && <ChevronIcon direction={direction} />}
    </button>
  );
}

function ChevronIcon({ direction }: { direction: Direction }) {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden className="shrink-0">
      <path
        d={direction === "prev" ? "M12.5 4.5L7 10L12.5 15.5" : "M7.5 4.5L13 10L7.5 15.5"}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
