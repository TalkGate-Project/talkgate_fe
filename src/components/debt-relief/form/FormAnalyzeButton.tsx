import AnalyzeSparkleIcon from "./AnalyzeSparkleIcon";

type Props = {
  /** 필수값이 모두 채워져 바로 분석할 수 있으면 true — 미충족이어도 클릭은 가능하고 활성 효과만 숨긴다. */
  ready: boolean;
  analyzing: boolean;
  onClick: () => void;
  className?: string;
};

export default function FormAnalyzeButton({ ready, analyzing, onClick, className = "" }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={analyzing}
      className={`analyze-button ${ready ? "analyze-button-ready" : ""} inline-flex h-11 items-center justify-center gap-1.5 px-3 text-[15px] font-semibold leading-[18px] tracking-[-0.02em] whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      <span className="relative z-10 flex h-[18px] w-[18px] shrink-0 items-center justify-center">
        <AnalyzeSparkleIcon />
      </span>
      <span className="relative z-10">{analyzing ? "분석 중" : "분석하기"}</span>
    </button>
  );
}
