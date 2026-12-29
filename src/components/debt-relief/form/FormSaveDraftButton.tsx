import DraftSavedCheckIcon from "./DraftSavedCheckIcon";

type Props = {
  saving: boolean;
  /** 마지막으로 저장한 내용과 현재 폼이 같으면 true */
  saved: boolean;
  disabled: boolean;
  onClick: () => void;
  /** 폭이 좁은 모바일 하단 바에서는 아이콘만 표시한다. */
  iconOnly?: boolean;
};

function SaveIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden className="shrink-0">
      <path
        d="M4 3.5h9.17a1.5 1.5 0 0 1 1.06.44l1.83 1.83c.28.28.44.66.44 1.06V16.5A1.5 1.5 0 0 1 15 18H4a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 4 3.5Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M6.25 3.5v4h6v-4" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M6.25 18v-5.5h6.5V18" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

export default function FormSaveDraftButton({ saving, saved, disabled, onClick, iconOnly = false }: Props) {
  const label = saving ? "저장 중" : saved ? "저장됨" : "임시저장";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-[5px] border border-neutral-30 bg-card text-[15px] font-semibold leading-[18px] tracking-[-0.02em] text-neutral-70 whitespace-nowrap transition-colors cursor-pointer hover:bg-neutral-10 disabled:cursor-not-allowed disabled:opacity-60 ${
        iconOnly ? "w-11" : "w-[112px]"
      }`}
    >
      {saved && !saving ? <DraftSavedCheckIcon /> : <SaveIcon />}
      <span className={iconOnly ? "sr-only" : undefined} aria-live="polite">
        {label}
      </span>
    </button>
  );
}
