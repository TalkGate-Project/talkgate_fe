import { useId, type ReactNode } from "react";
import BaseModal from "@/components/common/BaseModal";

const MAX_INPUT_DIGITS = 10;

function parseDigits(text: string): number | null {
  const digits = text.replace(/\D/g, "").slice(0, MAX_INPUT_DIGITS);
  return digits === "" ? null : Number(digits);
}

/** 숫자만 받는 입력 칸. 입력 중 비어 있는 상태는 null로 알린다. */
export function NumberField({
  label,
  unit,
  value,
  placeholder,
  errorMessage,
  onChange,
}: {
  label: string;
  unit: string;
  value: number | null;
  placeholder?: string;
  errorMessage: string | null;
  onChange: (value: number | null) => void;
}) {
  const inputId = useId();
  return (
    <div>
      <label htmlFor={inputId} className="text-[14px] font-medium leading-5 text-neutral-60">
        {label}
      </label>
      <div
        className={`mt-1.5 flex h-12 items-center gap-1 rounded-[12px] border bg-background px-4 ${
          errorMessage
            ? "border-danger-40"
            : "border-transparent focus-within:border-secondary-60"
        }`}
      >
        <input
          id={inputId}
          inputMode="numeric"
          autoComplete="off"
          placeholder={placeholder}
          value={value === null ? "" : value.toLocaleString("ko-KR")}
          onChange={(event) => onChange(parseDigits(event.target.value))}
          aria-invalid={errorMessage !== null}
          className="w-full min-w-0 bg-transparent text-right text-[16px] font-bold text-foreground outline-none placeholder:text-neutral-50"
        />
        <span className="shrink-0 text-[15px] font-medium text-neutral-60">{unit}</span>
      </div>
      {errorMessage ? (
        <p className="mt-1 text-[12px] font-medium leading-4 text-danger-40">{errorMessage}</p>
      ) : null}
    </div>
  );
}

/** 이 화면에서 값을 고치는 창의 공통 틀. 제목과 취소·저장 버튼을 갖는다. */
export default function FieldSalesEditModal({
  title,
  widthClassName,
  canSave,
  isSubmitting = false,
  onSubmit,
  onClose,
  children,
}: {
  title: string;
  widthClassName: string;
  canSave: boolean;
  isSubmitting?: boolean;
  onSubmit: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const handleClose = () => {
    if (!isSubmitting) onClose();
  };
  return (
    <BaseModal
      onClose={handleClose}
      ariaLabel={title}
      overlayClassName="overflow-y-auto bg-black/40"
      disableAutoContainerSizing
      containerClassName={`w-full rounded-[24px] bg-card outline-none ${widthClassName}`}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (canSave && !isSubmitting) onSubmit();
        }}
        className="p-6 md:p-8"
      >
        <h2 className="text-[22px] font-bold leading-8 tracking-[-0.03em] text-foreground">
          {title}
        </h2>
        {children}
        <div className="mt-8 flex gap-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="h-[52px] flex-1 cursor-pointer rounded-[14px] bg-neutral-20 text-[16px] font-bold text-neutral-70 transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={!canSave || isSubmitting}
            className="h-[52px] flex-[2] cursor-pointer rounded-[14px] bg-secondary-60 text-[16px] font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            저장
          </button>
        </div>
      </form>
    </BaseModal>
  );
}
