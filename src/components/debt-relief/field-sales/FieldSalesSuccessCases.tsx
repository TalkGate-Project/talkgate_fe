import { motion } from "framer-motion";
import { RECOMMENDED_PROCEDURE_LABEL } from "@/types/debtRelief";
import { AnimatedNumber, RISE_VARIANTS, SectionCard } from "./FieldSalesMotion";
import FieldSalesSectionTitle from "./FieldSalesSectionTitle";
import { formatExactDebtWon } from "./fieldSalesMetrics";
import { SECTION_COPY } from "./fieldSalesSummary";
import { buildCaseFacts, SUCCESS_CASES, type SuccessCase } from "./successCases";

function CaseCard({ item }: { item: SuccessCase }) {
  const { debtBeforeWon, debtAfterWon } = item;
  return (
    <motion.li
      variants={RISE_VARIANTS}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.4 }}
      className="rounded-[20px] bg-background p-6"
    >
      <p className="text-[14px] font-medium leading-5 text-neutral-60">
        {item.person} · {RECOMMENDED_PROCEDURE_LABEL[item.procedure]}
      </p>

      <h3 className="mt-5 tracking-[-0.03em] text-foreground">
        <span className="block text-[18px] font-semibold leading-7">
          빚 {formatExactDebtWon(debtBeforeWon)}이
        </span>
        <span className="block text-[20px] font-semibold leading-[46px]">
          <span className="text-[36px] font-bold tracking-[-0.04em] text-secondary-60 dark:text-secondary-20">
            <AnimatedNumber value={debtAfterWon} from={debtBeforeWon} format={formatExactDebtWon} />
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
  return (
    <SectionCard>
      <FieldSalesSectionTitle {...SECTION_COPY.successCases} />
      {/* 화면 배율(zoom)에 따라 같은 창 폭에서도 자리가 달라져, 창이 아닌 섹션 폭으로 나눈다. */}
      <div className="@container mt-6">
        <ul className="grid gap-3 @min-[780px]:grid-cols-3 @min-[780px]:gap-4">
          {SUCCESS_CASES.map((item) => (
            <CaseCard key={`${item.person}-${item.debtBeforeWon}`} item={item} />
          ))}
        </ul>
      </div>
    </SectionCard>
  );
}
