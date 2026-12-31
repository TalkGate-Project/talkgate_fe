import { useEffect, useRef, useState, type RefObject } from "react";
import { motion, useInView, type Variants } from "framer-motion";
import { RECOMMENDED_PROCEDURE_LABEL } from "@/types/debtRelief";
import { AnimatedNumber, SectionCard } from "./FieldSalesMotion";
import FieldSalesReferenceNotice from "./FieldSalesReferenceNotice";
import FieldSalesSectionTitle from "./FieldSalesSectionTitle";
import { formatExactDebtWon } from "./fieldSalesMetrics";
import { REFERENCE_NOTICE, SECTION_COPY } from "./fieldSalesSummary";
import { buildCaseFacts, SUCCESS_CASES, type SuccessCase } from "./successCases";

const CASE_INTERVAL_MS = 280;

const CASE_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 48, scale: 0.94 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 380,
      damping: 24,
      opacity: { duration: 0.2, ease: "easeOut" },
    },
  },
};

/** 화면에 들어온 카드가 등장할 차례인지. 여러 장이 함께 들어와도 앞 카드와 간격을 두고 한 장씩 등장한다. */
function useCaseEntrance(nextEntranceRef: RefObject<number>) {
  const ref = useRef<HTMLLIElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.4 });
  const [isShown, setIsShown] = useState(false);

  useEffect(() => {
    if (!isInView) return;
    const now = performance.now();
    const entranceAt = Math.max(now, nextEntranceRef.current);
    nextEntranceRef.current = entranceAt + CASE_INTERVAL_MS;
    const timer = window.setTimeout(() => setIsShown(true), entranceAt - now);
    return () => window.clearTimeout(timer);
  }, [isInView, nextEntranceRef]);

  return { ref, isShown };
}

function CaseCard({
  item,
  nextEntranceRef,
}: {
  item: SuccessCase;
  /** 다음 카드가 등장할 수 있는 시각. 카드끼리 함께 쓴다. */
  nextEntranceRef: RefObject<number>;
}) {
  const { debtBeforeWon, debtAfterWon } = item;
  const { ref, isShown } = useCaseEntrance(nextEntranceRef);
  return (
    <motion.li
      ref={ref}
      variants={CASE_VARIANTS}
      initial="hidden"
      animate={isShown ? "visible" : "hidden"}
      className="rounded-[20px] bg-background p-6"
    >
      <p className="text-[14px] font-medium leading-5 text-neutral-60">
        {item.person} · {RECOMMENDED_PROCEDURE_LABEL[item.procedure]}
      </p>

      <h3 className="mt-5 tracking-[-0.03em] text-foreground">
        <span className="block text-[18px] font-semibold leading-7">
          빚 {formatExactDebtWon(debtBeforeWon)}이
        </span>
        <span className="block whitespace-nowrap text-[20px] font-semibold leading-[46px]">
          <span className="text-[36px] font-bold tracking-[-0.04em] text-secondary-60 dark:text-secondary-20">
            <AnimatedNumber
              value={debtAfterWon}
              from={debtBeforeWon}
              isReady={isShown}
              format={formatExactDebtWon}
            />
          </span>
          으로
        </span>
      </h3>

      <dl className="mt-6 flex flex-col gap-1.5">
        {buildCaseFacts(item).map((fact) => (
          <div
            key={fact.label}
            className="flex items-baseline justify-between gap-2 whitespace-nowrap leading-6"
          >
            <dt className="text-[14px] font-medium text-neutral-60">{fact.label}</dt>
            <dd className="text-[15px] font-semibold tracking-[-0.02em] text-foreground">
              {fact.value}
            </dd>
          </div>
        ))}
      </dl>
    </motion.li>
  );
}

export default function FieldSalesSuccessCases() {
  const nextEntranceRef = useRef(0);
  return (
    <SectionCard>
      <FieldSalesSectionTitle {...SECTION_COPY.successCases} />
      {/* 화면 배율(zoom)에 따라 같은 창 폭에서도 자리가 달라져, 창이 아닌 섹션 폭으로 나눈다. */}
      <div className="@container mt-6">
        <ul className="grid gap-3 @min-[780px]:grid-cols-3 @min-[780px]:gap-4">
          {SUCCESS_CASES.map((item) => (
            <CaseCard
              key={`${item.person}-${item.debtBeforeWon}`}
              item={item}
              nextEntranceRef={nextEntranceRef}
            />
          ))}
        </ul>
      </div>
      <FieldSalesReferenceNotice>{REFERENCE_NOTICE.successCases}</FieldSalesReferenceNotice>
    </SectionCard>
  );
}
