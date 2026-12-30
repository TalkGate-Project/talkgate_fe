/** 카드 오른쪽 위에서 값을 고치는 창을 여는 버튼. 모든 카드가 같은 모양을 쓴다. */
export default function FieldSalesAdjustButton({
  label,
  onClick,
  disabled = false,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-[10px] bg-neutral-20 text-neutral-70 transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
        <path
          d="M2.5 5.5H9M13 5.5H15.5M2.5 12.5H5M9 12.5H15.5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="11" cy="5.5" r="2" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="7" cy="12.5" r="2" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    </button>
  );
}
