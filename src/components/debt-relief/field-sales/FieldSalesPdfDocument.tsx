import type { ReactNode } from "react";
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatDebtWon } from "@/components/debt-relief/format";
import { PRETENDARD_PDF_FONT_FAMILY } from "@/components/debt-relief/result/AnalysisPdfDocument";
import {
  RECOMMENDED_PROCEDURE_LABEL,
  type ProcedureGuide,
  type ProcedureStep,
} from "@/types/debtRelief";
import type {
  AnalysisFieldSales,
  FieldSalesProcedure,
} from "@/types/analysisFieldSales";
import {
  formatExactDebtWon,
  formatMonthlyWon,
  hasRepaymentPlan,
  listDebtComposition,
  toPercent,
} from "./fieldSalesMetrics";
import {
  buildCustomerFacts,
  buildHeroSummary,
  buildPlanRows,
  buildProcedureFacts,
  describeDebtBasis,
  describeMonthlyChange,
  describePlanBasis,
  ESTIMATE_DISCLAIMER,
  listMainStrengths,
  type FactRow,
} from "./fieldSalesSummary";
import {
  calculatePlan,
  PLAN_KEYS,
  type PlanComparisonTerms,
} from "./planComparison";

const colors = {
  ink: "#171717",
  muted: "#6b7280",
  line: "#e9eaee",
  soft: "#f6f7f9",
  accent: "#2563eb",
};

// react-pdf는 상위 요소에서 물려받은 lineHeight를 거듭 곱하고, fontSize가 없으면 기본 크기(18)로 계산한다.
// 그래서 글자 스타일마다 fontSize와 lineHeight를 함께 지정한다.
const lineHeight = 1.5;

const styles = StyleSheet.create({
  page: {
    paddingTop: 44,
    paddingHorizontal: 44,
    paddingBottom: 56,
    color: colors.ink,
    fontFamily: PRETENDARD_PDF_FONT_FAMILY,
    fontSize: 10,
  },
  caption: { lineHeight, color: colors.muted, fontSize: 11 },
  headline: { fontSize: 28, fontWeight: 600, lineHeight: 1.3, marginTop: 2 },
  section: { marginTop: 24 },
  sectionTitle: { lineHeight, fontSize: 14, fontWeight: 600, marginBottom: 8 },
  panel: {
    backgroundColor: colors.soft,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  mainPanel: { borderWidth: 1.5, borderColor: colors.accent },
  columns: { flexDirection: "row", gap: 10 },
  column: { flex: 1 },
  factLabel: { lineHeight, color: colors.muted, fontSize: 9 },
  factValue: { lineHeight, fontSize: 11, fontWeight: 600 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
    paddingVertical: 2.5,
  },
  rowLabel: { fontSize: 10, lineHeight, color: colors.muted },
  rowValue: { fontSize: 10, lineHeight, fontWeight: 600, textAlign: "right" },
  procedure: { paddingVertical: 10, paddingHorizontal: 14 },
  procedureName: { lineHeight, fontSize: 11, fontWeight: 600, marginBottom: 4 },
  strengths: {
    marginTop: 8,
    paddingTop: 7,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  strength: { fontSize: 10, lineHeight, color: colors.accent, fontWeight: 600 },
  planName: { fontSize: 10, lineHeight, color: colors.accent, fontWeight: 600 },
  planMonthly: { lineHeight, fontSize: 16, fontWeight: 600, marginBottom: 8 },
  note: { lineHeight, color: colors.muted, fontSize: 8.5, marginTop: 6 },
  step: {
    borderLeftWidth: 2,
    borderLeftColor: colors.line,
    paddingLeft: 12,
    paddingBottom: 12,
  },
  stepHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  stepTitle: { lineHeight, flex: 1, fontSize: 11, fontWeight: 600 },
  stepPeriod: { lineHeight, color: colors.muted, fontSize: 9 },
  stepText: { lineHeight, color: colors.muted, fontSize: 9.5 },
  disclaimer: {
    lineHeight,
    marginTop: 20,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    color: colors.muted,
    fontSize: 8.5,
  },
  pageNumber: {
    position: "absolute",
    left: 44,
    right: 44,
    bottom: 24,
    color: colors.muted,
    fontSize: 8,
    textAlign: "center",
  },
});

/** 소제목만 페이지 끝에 남지 않도록 첫 내용(lead)과 한 덩어리로 묶는다. */
function Section({
  title,
  lead,
  children,
}: {
  title: string;
  lead: ReactNode;
  children?: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View wrap={false}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {lead}
      </View>
      {children}
    </View>
  );
}

function FactColumns({ facts }: { facts: FactRow[] }) {
  return (
    <View style={styles.columns}>
      {facts.map((fact) => (
        <View key={fact.label} style={styles.column}>
          <Text style={styles.factLabel}>{fact.label}</Text>
          <Text style={styles.factValue}>{fact.value}</Text>
        </View>
      ))}
    </View>
  );
}

function FactRows({ rows }: { rows: FactRow[] }) {
  return (
    <View>
      {rows.map((row) => (
        <View key={row.label} style={styles.row} wrap={false}>
          <Text style={styles.rowLabel}>{row.label}</Text>
          <Text style={styles.rowValue}>{row.value}</Text>
        </View>
      ))}
    </View>
  );
}

function buildRepaymentRows(
  analysis: AnalysisFieldSales,
  main: FieldSalesProcedure,
): FactRow[] {
  if (!hasRepaymentPlan(main)) return [];
  const { monthlyPayment, expectedExemption, totalPayment } = main.repayment;
  const { currentMonthlyPayment, unsecuredDebt } = analysis;
  const rows: FactRow[] = [];
  if (currentMonthlyPayment !== null) {
    rows.push({
      label: "월 납입액",
      value: `${formatMonthlyWon(currentMonthlyPayment)} → ${formatMonthlyWon(monthlyPayment)} (${describeMonthlyChange(currentMonthlyPayment - monthlyPayment)})`,
    });
  }
  rows.push({ label: "지금 원금", value: formatExactDebtWon(unsecuredDebt) });
  if (expectedExemption > 0) {
    rows.push({
      label: "줄어드는 금액",
      value: `${formatExactDebtWon(expectedExemption)} (${toPercent(expectedExemption, unsecuredDebt)}%)`,
    });
  }
  rows.push({ label: "갚을 금액", value: formatExactDebtWon(totalPayment) });
  return rows;
}

function MainProcedure({
  main,
  others,
}: {
  main: FieldSalesProcedure;
  others: FieldSalesProcedure[];
}) {
  const strengths = listMainStrengths(main, others);
  return (
    <View style={[styles.panel, styles.mainPanel]}>
      <Text style={styles.procedureName}>
        {RECOMMENDED_PROCEDURE_LABEL[main.procedure]}
      </Text>
      <FactColumns facts={buildProcedureFacts(main)} />
      {strengths.length > 0 ? (
        <View style={styles.strengths}>
          {strengths.map((strength) => (
            <Text key={strength} style={styles.strength}>
              · {strength}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function OtherProcedure({ item }: { item: FieldSalesProcedure }) {
  return (
    <View style={styles.procedure} wrap={false}>
      <Text style={styles.procedureName}>
        {RECOMMENDED_PROCEDURE_LABEL[item.procedure]}
      </Text>
      <FactColumns facts={buildProcedureFacts(item)} />
    </View>
  );
}

function PlanComparison({
  debtWon,
  planTerms,
}: {
  debtWon: number;
  planTerms: PlanComparisonTerms;
}) {
  return (
    <View wrap={false}>
      <View style={styles.columns}>
        {PLAN_KEYS.map((planKey) => {
          const terms = planTerms[planKey];
          return (
            <View key={planKey} style={[styles.panel, styles.column]}>
              <Text style={styles.planName}>플랜 {planKey}</Text>
              <Text style={styles.planMonthly}>
                월 {formatMonthlyWon(calculatePlan(debtWon, terms).monthlyWon)}
              </Text>
              <FactRows
                rows={[
                  {
                    label: "개인회생 기간",
                    value: `${terms.rehabilitationMonths}개월`,
                  },
                  {
                    label: "신복위 변제 기간",
                    value: `${terms.repaymentMonths}개월`,
                  },
                  ...buildPlanRows(debtWon, terms),
                ]}
              />
            </View>
          );
        })}
      </View>
      <Text style={styles.note}>{describePlanBasis(debtWon)}</Text>
    </View>
  );
}

function GuideStep({ step }: { step: ProcedureStep }) {
  return (
    <View style={styles.step} wrap={false}>
      <View style={styles.stepHeading}>
        <Text style={styles.stepTitle}>
          {step.step}단계. {step.title}
        </Text>
        <Text style={styles.stepPeriod}>{step.period}</Text>
      </View>
      {step.detail ? <Text style={styles.stepText}>{step.detail}</Text> : null}
      {(step.checklist ?? []).map((item) => (
        <Text key={item} style={styles.stepText}>
          · {item}
        </Text>
      ))}
      {step.note ? <Text style={styles.stepText}>※ {step.note}</Text> : null}
    </View>
  );
}

export default function FieldSalesPdfDocument({
  analysis,
  main,
  guide,
  planTerms,
}: {
  analysis: AnalysisFieldSales;
  main: FieldSalesProcedure;
  guide: ProcedureGuide | null;
  planTerms: PlanComparisonTerms;
}) {
  const { caption, headline, facts } = buildHeroSummary(main);
  const others = analysis.procedures.filter(
    (item) => item.procedure !== main.procedure,
  );
  const repaymentRows = buildRepaymentRows(analysis, main);
  const debtRows = listDebtComposition(analysis.debtBreakdown).map((item) => ({
    label: item.label,
    value: formatDebtWon(item.amountWon),
  }));
  const [firstStep, ...remainingSteps] = guide?.steps ?? [];
  const procedureLabel = RECOMMENDED_PROCEDURE_LABEL[main.procedure];

  return (
    <Document
      title={`${analysis.customerName}님 채무조정 상담`}
      language="ko-KR"
    >
      <Page size="A4" style={styles.page}>
        <Text style={styles.caption}>{analysis.customerName}님의</Text>
        <Text style={styles.caption}>{caption}</Text>
        <Text style={styles.headline}>{headline}</Text>
        {facts.length > 0 ? (
          <View style={[styles.panel, { marginTop: 10 }]}>
            <FactColumns facts={facts} />
          </View>
        ) : null}

        <Section
          title={`지금 총 채무 ${formatDebtWon(analysis.totalDebt)}`}
          lead={
            <View style={styles.panel}>
              <FactRows rows={[...debtRows, ...buildCustomerFacts(analysis)]} />
            </View>
          }
        />

        {repaymentRows.length > 0 ? (
          <Section
            title="갚을 금액"
            lead={
              <View>
                <View style={styles.panel}>
                  <FactRows rows={repaymentRows} />
                </View>
                <Text style={styles.note}>
                  {describeDebtBasis(
                    analysis.totalDebt,
                    analysis.unsecuredDebt,
                  )}
                </Text>
              </View>
            }
          />
        ) : null}

        {others.length > 0 ? (
          <Section
            title="절차 비교"
            lead={<MainProcedure main={main} others={others} />}
          >
            {others.map((item) => (
              <OtherProcedure key={item.procedure} item={item} />
            ))}
          </Section>
        ) : null}

        {analysis.unsecuredDebt > 0 ? (
          <Section
            title="플랜 비교"
            lead={
              <PlanComparison
                debtWon={analysis.unsecuredDebt}
                planTerms={planTerms}
              />
            }
          />
        ) : null}

        {guide && firstStep ? (
          <Section
            title={`${procedureLabel} 절차 안내 (${guide.totalPeriodHint})`}
            lead={<GuideStep step={firstStep} />}
          >
            {remainingSteps.map((step) => (
              <GuideStep key={step.step} step={step} />
            ))}
          </Section>
        ) : null}

        <Text style={styles.disclaimer}>{ESTIMATE_DISCLAIMER}</Text>
        <Text
          fixed
          style={styles.pageNumber}
          render={({ pageNumber, totalPages }) =>
            `${pageNumber} / ${totalPages}`
          }
        />
      </Page>
    </Document>
  );
}
