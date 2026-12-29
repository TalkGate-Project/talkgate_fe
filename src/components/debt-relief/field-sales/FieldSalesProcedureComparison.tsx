import { RECOMMENDED_PROCEDURE_LABEL } from "@/types/debtRelief";
import type { FieldSalesProcedure } from "@/types/analysisFieldSales";
import { buildProcedureFacts, listMainStrengths } from "./fieldSalesSummary";

function CheckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="shrink-0" aria-hidden>
      <path
        d="M4.5 10.5L8.5 14.5L15.5 6"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ProcedureFacts({ item }: { item: FieldSalesProcedure }) {
  return (
    <dl className="mt-3 flex flex-col gap-2 md:grid md:grid-cols-3 md:gap-4">
      {buildProcedureFacts(item).map((fact) => (
        <div
          key={fact.label}
          className="flex min-w-0 items-baseline justify-between gap-3 md:flex-col md:items-start md:justify-start md:gap-0.5"
        >
          <dt className="shrink-0 text-[14px] font-medium leading-5 text-neutral-60">
            {fact.label}
          </dt>
          <dd className="break-keep text-right text-[16px] font-bold leading-6 tracking-[-0.02em] text-foreground md:text-left md:text-[17px]">
            {fact.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ProcedureHeading({ item }: { item: FieldSalesProcedure }) {
  return (
    <h3 className="text-[17px] font-bold leading-7 tracking-[-0.02em] text-foreground md:text-[18px]">
      {RECOMMENDED_PROCEDURE_LABEL[item.procedure]}
    </h3>
  );
}

export default function FieldSalesProcedureComparison({
  main,
  procedures,
}: {
  main: FieldSalesProcedure;
  procedures: FieldSalesProcedure[];
}) {
  const others = procedures.filter((item) => item.procedure !== main.procedure);
  if (others.length === 0) return null;

  const [headline, ...details] = listMainStrengths(main, others);

  return (
    <section className="rounded-[24px] bg-card p-6 md:p-8">
      <p className="text-[15px] font-medium leading-6 text-neutral-60">절차 비교</p>
      <h2 className="mt-0.5 break-keep text-[22px] font-bold leading-8 tracking-[-0.03em] text-foreground md:text-[26px] md:leading-9">
        {headline ? (
          <>
            {RECOMMENDED_PROCEDURE_LABEL[main.procedure]}은
            <br />
            {headline}
          </>
        ) : (
          "절차별 조건을 비교해 보세요"
        )}
      </h2>

      <article className="mt-6 rounded-[20px] border-2 border-secondary-60 bg-background p-5 dark:border-secondary-40 md:p-6">
        <ProcedureHeading item={main} />
        <ProcedureFacts item={main} />
        {details.length > 0 ? (
          <ul className="mt-5 flex flex-col gap-2 border-t border-neutral-30 pt-4">
            {details.map((detail) => (
              <li
                key={detail}
                className="flex items-start gap-2 text-secondary-60 dark:text-secondary-20"
              >
                <CheckIcon />
                <span className="break-keep text-[15px] font-semibold leading-5 text-foreground">
                  {detail}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </article>

      <ul className="mt-2 px-5 md:px-6">
        {others.map((item) => (
          <li key={item.procedure} className="border-b border-neutral-20 py-5 last:border-b-0 last:pb-0">
            <ProcedureHeading item={item} />
            <ProcedureFacts item={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}
