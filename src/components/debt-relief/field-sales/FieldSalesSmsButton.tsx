import { useState } from "react";
import BaseModal from "@/components/common/BaseModal";
import type { FieldSalesProcedure } from "@/types/analysisFieldSales";
import { listSmsOptions, type SmsTemplateBuilder } from "./fieldSalesSmsTemplates";

export default function FieldSalesSmsButton({
  main,
  onSelect,
  isLoading,
}: {
  main: FieldSalesProcedure;
  onSelect: (build: SmsTemplateBuilder) => void;
  isLoading: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        disabled={isLoading}
        aria-label="문자 보내기"
        title="문자 보내기"
        className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full text-foreground transition-colors hover:bg-neutral-20 disabled:cursor-wait disabled:opacity-50"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M7 8.5H17M7 12.5H12M12 20L8.5 16.5H6C4.9 16.5 4 15.6 4 14.5V6C4 4.9 4.9 4 6 4H18C19.1 4 20 4.9 20 6V14.5C20 15.6 19.1 16.5 18 16.5H15.5L12 20Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {isOpen ? (
        <BaseModal
          onClose={() => setIsOpen(false)}
          ariaLabel="보낼 문자 선택"
          overlayClassName="bg-black/40"
          disableAutoContainerSizing
          containerClassName="w-[calc(100%-2rem)] max-w-[400px] rounded-[24px] bg-card p-6"
        >
          <h2 className="text-[20px] font-bold leading-7 tracking-[-0.03em] text-foreground">
            어떤 문자를 보낼까요?
          </h2>
          <ul className="mt-3">
            {listSmsOptions(main).map((option) => (
              <li key={option.label}>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onSelect(option.build);
                  }}
                  className="-mx-3 flex w-[calc(100%+1.5rem)] cursor-pointer flex-col rounded-[12px] px-3 py-3 text-left transition-colors hover:bg-neutral-20"
                >
                  <span className="text-[16px] font-bold leading-6 tracking-[-0.02em] text-foreground">
                    {option.label}
                  </span>
                  <span className="text-[14px] font-medium leading-5 text-neutral-60">
                    {option.description}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </BaseModal>
      ) : null}
    </>
  );
}
