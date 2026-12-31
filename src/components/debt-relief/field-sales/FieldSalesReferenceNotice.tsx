/** 카드 내용이 확정된 결과로 읽히지 않도록 카드 맨 아래에 작게 적는 안내 */
export default function FieldSalesReferenceNotice({
  children,
  className = "mt-5",
}: {
  children: string;
  className?: string;
}) {
  return (
    <p className={`break-keep text-[12px] font-normal leading-5 text-neutral-60 ${className}`}>
      {children}
    </p>
  );
}
