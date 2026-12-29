import { formatDebtWon } from "@/components/debt-relief/format";
import type { AnalysisFieldSales, FieldSalesRepayment } from "@/types/analysisFieldSales";
import { formatExactDebtWon, formatMonthlyWon, listDebtComposition } from "./fieldSalesMetrics";
import { buildCustomerFacts, describeDebtBasis, describeMonthlyChange } from "./fieldSalesSummary";

const BAR_AREA_HEIGHT = 168;
const MIN_BAR_HEIGHT = 8;

type ComparisonValue = { label: string; won: number };

function ComparisonColumn({
  value,
  scaleWon,
  format,
  emphasized,
}: {
  value: ComparisonValue;
  scaleWon: number;
  format: (won: number) => string;
  emphasized: boolean;
}) {
  const ratio = scaleWon > 0 ? value.won / scaleWon : 0;
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center">
      <span
        className={`whitespace-nowrap text-[16px] font-bold leading-6 tracking-[-0.02em] md:text-[18px] ${
          emphasized ? "text-secondary-60 dark:text-secondary-20" : "text-neutral-60"
        }`}
      >
        {format(value.won)}
      </span>
      <div
        className={`mt-2 w-16 origin-bottom rounded-[12px] transition-transform duration-700 ease-out motion-reduce:transition-none starting:scale-y-0 md:w-20 ${
          emphasized ? "bg-secondary-60 dark:bg-secondary-40" : "bg-neutral-30"
        }`}
        style={{ height: Math.max(MIN_BAR_HEIGHT, Math.round(BAR_AREA_HEIGHT * ratio)) }}
      />
      <span className="mt-3 text-[14px] font-medium leading-5 text-neutral-60">{value.label}</span>
    </div>
  );
}

function ComparisonCard({
  caption,
  headline,
  before,
  after,
  format,
}: {
  caption: string;
  headline: string;
  before: ComparisonValue;
  after: ComparisonValue;
  format: (won: number) => string;
}) {
  const scaleWon = Math.max(before.won, after.won);
  return (
    <section className="flex min-w-0 flex-col rounded-[24px] bg-card p-6 md:p-8">
      <p className="text-[15px] font-medium leading-6 text-neutral-60">{caption}</p>
      <h2 className="mt-0.5 break-keep text-[22px] font-bold leading-8 tracking-[-0.03em] text-foreground md:text-[26px] md:leading-9">
        {headline}
      </h2>
      <div className="mx-auto mt-8 flex w-full max-w-[340px] items-end">
        <ComparisonColumn value={before} scaleWon={scaleWon} format={format} emphasized={false} />
        <ComparisonColumn value={after} scaleWon={scaleWon} format={format} emphasized />
      </div>
    </section>
  );
}

export function MonthlyChangeCard({
  currentMonthlyPaymentWon,
  repayment,
}: {
  currentMonthlyPaymentWon: number;
  repayment: FieldSalesRepayment;
}) {
  return (
    <ComparisonCard
      caption="월 납입액"
      headline={describeMonthlyChange(currentMonthlyPaymentWon - repayment.monthlyPayment)}
      before={{ label: "지금", won: currentMonthlyPaymentWon }}
      after={{ label: "조정 후", won: repayment.monthlyPayment }}
      format={formatMonthlyWon}
    />
  );
}

export function DebtChangeCard({
  totalDebtWon,
  unsecuredDebtWon,
  repayment,
  className = "",
}: {
  totalDebtWon: number;
  unsecuredDebtWon: number;
  repayment: FieldSalesRepayment;
  className?: string;
}) {
  const hasExemption = repayment.expectedExemption > 0;
  return (
    <section className={`flex min-w-0 flex-col rounded-[24px] bg-card p-6 md:p-8 ${className}`}>
      <p className="text-[15px] font-medium leading-6 text-neutral-60">갚을 금액</p>
      <h2 className="mt-0.5 break-keep text-[22px] font-bold leading-8 tracking-[-0.03em] text-foreground md:text-[26px] md:leading-9">
        {hasExemption
          ? `${formatExactDebtWon(repayment.expectedExemption)} 줄어요`
          : "감면 없이 나눠 갚아요"}
      </h2>
      <dl className="mt-6 flex flex-1 flex-col justify-center gap-4 rounded-[20px] bg-background p-5 md:p-6">
        <div className="flex items-baseline justify-between gap-3 leading-7">
          <dt className="shrink-0 text-[15px] font-medium text-neutral-60">지금 원금</dt>
          <dd className="text-right text-[18px] font-bold tracking-[-0.02em] text-foreground">
            {formatExactDebtWon(unsecuredDebtWon)}
          </dd>
        </div>
        {hasExemption ? (
          <div className="flex items-baseline justify-between gap-3 leading-7">
            <dt className="shrink-0 text-[15px] font-medium text-neutral-60">줄어드는 금액</dt>
            <dd className="text-right text-[18px] font-bold tracking-[-0.02em] text-secondary-60 dark:text-secondary-20">
              −{formatExactDebtWon(repayment.expectedExemption)}
            </dd>
          </div>
        ) : null}
        <div className="border-t border-neutral-30 pt-4">
          <dt className="text-[15px] font-medium leading-6 text-neutral-60">갚을 금액</dt>
          <dd className="mt-0.5 text-right text-[30px] font-bold leading-10 tracking-[-0.03em] text-foreground md:text-[36px] md:leading-[48px]">
            {formatExactDebtWon(repayment.totalPayment)}
          </dd>
        </div>
      </dl>
      <p className="mt-4 break-keep text-[13px] font-medium leading-5 text-neutral-60">
        {describeDebtBasis(totalDebtWon, unsecuredDebtWon)}
      </p>
    </section>
  );
}

export function CurrentDebtCard({ analysis }: { analysis: AnalysisFieldSales }) {
  const facts = buildCustomerFacts(analysis);
  const composition = listDebtComposition(analysis.debtBreakdown);

  return (
    <section className="rounded-[24px] bg-card p-6 md:p-8">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[15px] font-medium leading-6 text-neutral-60">지금 총 채무</p>
          <h2 className="mt-0.5 text-[26px] font-bold leading-9 tracking-[-0.03em] text-foreground md:text-[32px] md:leading-10">
            {formatDebtWon(analysis.totalDebt)}
          </h2>
        </div>
        <dl className="grid grid-cols-3 gap-3 md:flex md:gap-10">
          {facts.map((fact) => (
            <div key={fact.label} className="min-w-0">
              <dt className="text-[14px] font-medium leading-5 text-neutral-60">{fact.label}</dt>
              <dd className="mt-0.5 whitespace-nowrap text-[17px] font-bold leading-6 tracking-[-0.02em] text-foreground md:text-[18px]">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {composition.length > 0 ? (
        <ul className="mt-7 flex flex-col gap-5 md:mt-8">
          {composition.map((item) => {
            const percent =
              analysis.totalDebt > 0
                ? Math.min(100, Math.round((item.amountWon / analysis.totalDebt) * 100))
                : 0;
            return (
              <li key={item.key}>
                <div className="flex items-baseline justify-between gap-3 leading-6">
                  <span className="min-w-0 truncate text-[16px] font-medium text-neutral-70">
                    {item.label}
                    <span className="ml-1.5 text-[14px] text-neutral-60">{percent}%</span>
                  </span>
                  <span className="shrink-0 text-[16px] font-bold tracking-[-0.02em] text-foreground">
                    {formatDebtWon(item.amountWon)}
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-20">
                  <div
                    className="h-full rounded-full bg-secondary-60 dark:bg-secondary-40"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
