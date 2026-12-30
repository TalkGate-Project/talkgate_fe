import type { ReactNode } from "react";

/** 모든 섹션의 제목. 작은 섹션 이름 아래에 핵심을 한 문장으로 적는다. */
export default function FieldSalesSectionTitle({
  name,
  headline,
  action,
}: {
  name: string;
  headline: string;
  /** 오른쪽 위에 놓는 버튼 */
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[15px] font-semibold leading-6 text-secondary-60 dark:text-secondary-20">
          {name}
        </p>
        <h2 className="mt-1 break-keep text-[22px] font-bold leading-8 tracking-[-0.03em] text-foreground md:text-[26px] md:leading-9">
          {/* "1억 5,543만원"이 두 줄로 갈라지지 않게 한다. */}
          {headline.replaceAll("억 ", "억\u00a0")}
        </h2>
      </div>
      {action}
    </div>
  );
}
