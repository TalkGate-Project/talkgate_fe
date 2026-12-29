import {
  buildBlankTemplate,
  buildConsultScheduleTemplate,
  buildProcedureStepTemplate,
  buildRequiredDocsTemplate,
  type SmsTemplate,
} from "@/components/debt-relief/result/sms";
import { RECOMMENDED_PROCEDURE_LABEL } from "@/types/debtRelief";
import type { DiagnosisDetail, ProcedureStep, RecommendedProcedure } from "@/types/debtRelief";
import type { FieldSalesProcedure } from "@/types/analysisFieldSales";
import { hasRepaymentPlan } from "./fieldSalesMetrics";
import { buildProcedureFacts } from "./fieldSalesSummary";

const SMS_DISCLAIMER =
  "입력한 정보로 계산한 예상치이며, 실제 결과는 신용회복위원회 심사, 채권자 동의, 법원 결정에 따라 달라질 수 있습니다.";
const SMS_OUTDATED_NOTICE = "채무가 바뀌기 전 금액으로 계산한 결과로, 다시 계산하면 달라질 수 있습니다.";

export type SmsTemplateBuilder = (detail: DiagnosisDetail) => SmsTemplate;

/** 내부 화면의 공유 문구에는 점수와 AI 의견이 들어가므로, 이 화면에 보이는 금액만으로 따로 만든다. */
function buildResultTemplate(main: FieldSalesProcedure, customerName: string): SmsTemplate {
  const lines = [
    `안녕하세요, ${customerName} 고객님.`,
    "",
    "상담 결과를 안내드립니다.",
    "",
    `[${RECOMMENDED_PROCEDURE_LABEL[main.procedure]}]`,
    ...buildProcedureFacts(main).map((fact) => `· ${fact.label}: ${fact.value}`),
    "",
    ...(hasRepaymentPlan(main) && main.repayment.isOutdated ? [SMS_OUTDATED_NOTICE] : []),
    SMS_DISCLAIMER,
    "",
    "감사합니다.",
  ];
  return { subtitle: "상담 결과 안내", initialBody: lines.join("\n") };
}

export function buildStepSmsTemplate(
  procedure: RecommendedProcedure,
  step: ProcedureStep
): SmsTemplateBuilder {
  return () => buildProcedureStepTemplate(procedure, step);
}

export function listSmsOptions(
  main: FieldSalesProcedure
): { label: string; description: string; build: SmsTemplateBuilder }[] {
  return [
    {
      label: "상담 결과",
      description: "월 변제액, 기간, 예상 감면액",
      build: (detail) => buildResultTemplate(main, detail.customerName),
    },
    {
      label: "필요 서류",
      description: "준비할 서류 목록",
      // 서류 안내의 절차명은 분석 추천이 아니라 지금 상담 중인 절차여야 한다.
      build: (detail) => buildRequiredDocsTemplate({ ...detail, recommendedProcedure: main.procedure }),
    },
    {
      label: "상담 일정",
      description: "다음 상담 날짜와 장소",
      build: buildConsultScheduleTemplate,
    },
    { label: "직접 작성", description: "빈 문자에서 시작", build: buildBlankTemplate },
  ];
}
