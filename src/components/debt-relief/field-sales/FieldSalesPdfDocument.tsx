import {
  Circle,
  Defs,
  Document,
  Line,
  LinearGradient,
  Page,
  Path,
  Rect,
  Stop,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import { PRETENDARD_PDF_FONT_FAMILY } from "@/components/debt-relief/result/AnalysisPdfDocument";
import {
  RECOMMENDED_PROCEDURE_LABEL,
  type ProcedureGuide,
  type ProcedureStep,
} from "@/types/debtRelief";
import type {
  AnalysisFieldSales,
  FieldSalesProcedure,
  FieldSalesRepayment,
} from "@/types/analysisFieldSales";
import {
  BALANCE_TITLE,
  buildJourneyGeometry,
  formatBalance,
  getAdjustedName,
  listTimeMarks,
  UNADJUSTED_NAME,
} from "./fieldSalesJourney";
import {
  buildDebtSlices,
  type DebtSlice,
  formatExactDebtWon,
  formatMonthlyWon,
  hasRepaymentPlan,
} from "./fieldSalesMetrics";
import { buildDebtProjection, type DebtProjection } from "./fieldSalesProjection";
import {
  buildCustomerFacts,
  buildDebtTitle,
  buildGuideTitle,
  buildDebtChange,
  buildHeroSummary,
  buildJourneySummary,
  type ReductionLabel,
  buildMonthlyComparison,
  buildPlanRows,
  buildPlanTotal,
  buildProcedureFacts,
  ESTIMATE_DISCLAIMER,
  listMainStrengths,
  SECTION_COPY,
  type DebtChange,
  type FactRow,
  type MonthlyComparison,
} from "./fieldSalesSummary";
import {
  calculatePlan,
  PLAN_KEYS,
  resolveDefaultBalance,
  type PlanComparisonTerms,
  type PlanKey,
  type PlanTerms,
} from "./planComparison";
import { buildCaseFacts, SUCCESS_CASES, type SuccessCase } from "./successCases";

const colors = {
  ink: "#171717",
  body: "#4b4b4b",
  muted: "#808080",
  line: "#ececec",
  dashed: "#d0d0d0",
  canvas: "#f6f6f7",
  card: "#ffffff",
  accent: "#2563eb",
  accentLight: "#4d82f3",
  accentSoft: "#d3e1fe",
  neutralBar: "#e2e2e2",
  neutralLine: "#b0b0b0",
};

// react-pdf는 상위 요소에서 물려받은 lineHeight를 거듭 곱하고, fontSize가 없으면 기본 크기(18)로 계산한다.
// 그래서 글자 스타일마다 fontSize와 lineHeight를 함께 지정한다.
const lineHeight = 1.5;

const PAGE_WIDTH = 595.28;
const PAGE_MARGIN = 26;
const CARD_PADDING = 18;
const CARD_GAP = 8;
const CONTENT_WIDTH = PAGE_WIDTH - PAGE_MARGIN * 2 - CARD_PADDING * 2;
const CHART = { width: CONTENT_WIDTH, height: 126 };
/** 0원 높이에 놓이는 점이 잘리지 않도록 그림 아래로 더 두는 자리 */
const CHART_BLEED = 8;
/** 감면 글자가 차지하는 높이 */
const REDUCTION_HEIGHT = { withDetail: 38, withoutDetail: 27 };
/** 점 중심부터 금액 라벨 위쪽 끝까지의 거리 */
const PILL_OFFSET = { before: 46, after: 50 };
const PILL_HEIGHT = 37;
const PILL_PADDING = 11;
const DONUT_SIZE = 98;
const DONUT_STROKE = 8.5;
const DONUT_RADIUS = (DONUT_SIZE - DONUT_STROKE) / 2;
const DONUT_GAP_RATIO = 0.006;
const BAR = { width: 46, height: 70, radius: 8 };
const TIME_MARK_WIDTH = 60;

const styles = StyleSheet.create({
  page: {
    paddingTop: 26,
    paddingHorizontal: PAGE_MARGIN,
    paddingBottom: 34,
    backgroundColor: colors.canvas,
    color: colors.ink,
    fontFamily: PRETENDARD_PDF_FONT_FAMILY,
    fontSize: 10,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: CARD_PADDING,
    marginBottom: CARD_GAP,
  },
  row: { flexDirection: "row" },
  fill: { flex: 1 },
  caption: { fontSize: 9.5, lineHeight, color: colors.muted },
  sectionName: { fontSize: 9.5, lineHeight, fontWeight: 600, color: colors.accent },
  cardTitle: { fontSize: 15, lineHeight: 1.4, fontWeight: 600, letterSpacing: -0.4 },
  note: { fontSize: 7.5, lineHeight, color: colors.muted, marginTop: 8 },

  headline: {
    fontSize: 25,
    lineHeight: 1.35,
    fontWeight: 600,
    letterSpacing: -0.9,
    marginTop: 1,
  },
  accentText: { color: colors.accent },
  chart: { width: CHART.width, height: CHART.height, marginTop: 36 },
  layer: { position: "absolute", top: 0, left: 0 },
  dropLabel: { position: "absolute", alignItems: "flex-end" },
  dropCaption: { fontSize: 8.5, lineHeight: 1.25, color: colors.muted },
  dropAmount: {
    fontSize: 14,
    lineHeight: 1.2,
    fontWeight: 600,
    letterSpacing: -0.3,
    color: colors.accent,
  },
  pillColumn: { position: "absolute" },
  pill: {
    height: PILL_HEIGHT,
    alignItems: "flex-end",
    justifyContent: "center",
    borderRadius: 10,
    paddingHorizontal: PILL_PADDING,
  },
  pillBefore: { backgroundColor: colors.card, borderWidth: 0.8, borderColor: colors.line },
  pillAfter: { backgroundColor: colors.accent },
  pillLabel: { fontSize: 8, lineHeight: 1.2, color: colors.muted, marginBottom: 1.5 },
  pillAmount: { fontSize: 13, lineHeight: 1.2, fontWeight: 600, letterSpacing: -0.4 },
  timeline: { height: 20, marginTop: 9 },
  timeMark: {
    position: "absolute",
    top: 0,
    width: TIME_MARK_WIDTH,
    height: 20,
    justifyContent: "center",
  },
  timeText: { fontSize: 8.5, lineHeight: 1.2, color: colors.muted, textAlign: "center" },
  timeEnd: {
    position: "absolute",
    top: 0,
    right: 0,
    height: 20,
    justifyContent: "center",
    borderRadius: 10,
    paddingHorizontal: 10,
    backgroundColor: colors.ink,
  },
  timeEndText: { fontSize: 8.5, lineHeight: 1.2, color: "#ffffff" },
  heroFacts: {
    flexDirection: "row",
    marginTop: 13,
    paddingTop: 12,
    borderTopWidth: 0.8,
    borderTopColor: colors.line,
  },
  heroFactDivided: { borderLeftWidth: 0.8, borderLeftColor: colors.line, paddingLeft: 18 },
  factLabel: { fontSize: 8.5, lineHeight, color: colors.muted },
  heroFactValue: { fontSize: 15, lineHeight: 1.4, fontWeight: 600, letterSpacing: -0.4 },
  factValue: { fontSize: 10.5, lineHeight, fontWeight: 600, letterSpacing: -0.2 },

  debtBody: { flexDirection: "row", alignItems: "center", gap: 32, marginTop: 8 },
  donut: { width: DONUT_SIZE, height: DONUT_SIZE },
  donutCenter: { justifyContent: "center", alignItems: "center" },
  donutTotal: { fontSize: 11.5, lineHeight: 1.4, fontWeight: 600, letterSpacing: -0.4 },
  slice: { flexDirection: "row", alignItems: "center", paddingVertical: 3 },
  sliceDot: { width: 6, height: 6, borderRadius: 3, marginRight: 7 },
  sliceLabel: { fontSize: 9.5, lineHeight, color: colors.body },
  slicePercent: { fontSize: 8.5, lineHeight, color: colors.muted, marginLeft: 6 },
  sliceAmount: { flex: 1, fontSize: 11, lineHeight, fontWeight: 600, textAlign: "right" },
  debtFacts: { marginTop: 10, paddingTop: 12, borderTopWidth: 0.8, borderTopColor: colors.line },

  halves: { flexDirection: "row", gap: CARD_GAP },
  bars: { flexDirection: "row", justifyContent: "center", marginTop: 12 },
  barColumn: { width: 100, alignItems: "center" },
  barAmount: { fontSize: 11, lineHeight, fontWeight: 600, letterSpacing: -0.2, marginBottom: 4 },
  barLabel: { fontSize: 8.5, lineHeight, color: colors.muted, marginTop: 6 },
  panel: { backgroundColor: colors.canvas, borderRadius: 11, padding: 14 },
  amountPanel: { flexGrow: 1, flexShrink: 0, justifyContent: "center", marginTop: 12, paddingVertical: 11 },
  listRow: { flexDirection: "row", justifyContent: "space-between", gap: 8, paddingVertical: 3 },
  listLabel: { fontSize: 9, lineHeight, color: colors.muted },
  listValue: { flex: 1, fontSize: 10, lineHeight, fontWeight: 600, textAlign: "right" },
  amountTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 5,
    paddingTop: 6,
    borderTopWidth: 0.8,
    borderTopColor: colors.dashed,
  },
  amountTotalValue: { fontSize: 17, lineHeight: 1.35, fontWeight: 600, letterSpacing: -0.5 },

  mainProcedure: { marginTop: 12, borderWidth: 1.4, borderColor: colors.accent },
  procedureName: { fontSize: 11, lineHeight, fontWeight: 600, marginBottom: 4 },
  otherProcedure: { paddingHorizontal: 14, paddingTop: 12 },
  otherProcedureDivided: { marginTop: 12, borderTopWidth: 0.8, borderTopColor: colors.line },
  strengths: {
    marginTop: 10,
    paddingTop: 9,
    gap: 4,
    borderTopWidth: 0.8,
    borderTopColor: colors.dashed,
  },
  strength: { flexDirection: "row", alignItems: "center", gap: 5 },
  strengthText: { flex: 1, fontSize: 9, lineHeight, fontWeight: 600 },

  plans: { flexDirection: "row", gap: CARD_GAP, marginTop: 12 },
  planName: { fontSize: 9, lineHeight, fontWeight: 600, color: colors.accent },
  planMonthly: { fontSize: 18, lineHeight: 1.4, fontWeight: 600, letterSpacing: -0.5 },
  planMonthlyUnit: { fontSize: 11, lineHeight: 1.4, fontWeight: 600, marginBottom: 2.4 },
  planTotal: { backgroundColor: colors.card, borderRadius: 9, padding: 11, marginTop: 9 },
  planTotalResult: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 5,
    paddingTop: 7,
    borderTopWidth: 0.8,
    borderTopColor: colors.line,
  },
  planTotalLabel: { fontSize: 9, lineHeight, fontWeight: 600 },
  planTotalValue: {
    fontSize: 14,
    lineHeight: 1.4,
    fontWeight: 600,
    letterSpacing: -0.4,
    color: colors.accent,
  },
  planBars: { flexDirection: "row", gap: 1.5, height: 7, marginTop: 11 },
  planBar: { height: 7, borderRadius: 2.5 },
  legends: { flexDirection: "row", gap: 10, marginTop: 6, marginBottom: 9 },
  legend: { flexDirection: "row", alignItems: "center" },
  legendDot: { width: 5, height: 5, borderRadius: 2.5, marginRight: 4 },

  caseResult: { flexDirection: "row", alignItems: "flex-end", gap: 1 },
  caseBefore: { fontSize: 10.5, lineHeight, fontWeight: 600, marginTop: 7 },
  caseAfter: {
    fontSize: 19,
    lineHeight: 1.35,
    fontWeight: 600,
    letterSpacing: -0.6,
    color: colors.accent,
  },
  caseSuffix: { fontSize: 10.5, lineHeight, fontWeight: 600, marginBottom: 2 },
  caseFacts: { marginTop: 8 },

  step: { flexDirection: "row", gap: 10 },
  stepRail: { width: 19, alignItems: "center" },
  stepNumber: {
    width: 19,
    height: 19,
    borderRadius: 9.5,
    justifyContent: "center",
    backgroundColor: colors.accent,
  },
  stepNumberText: {
    fontSize: 9,
    lineHeight: 1.2,
    fontWeight: 600,
    color: "#ffffff",
    textAlign: "center",
  },
  stepLine: { flex: 1, width: 1.2, marginVertical: 3, backgroundColor: colors.accentSoft },
  stepBody: { flex: 1, paddingBottom: 14 },
  stepTitle: { fontSize: 10.5, lineHeight, fontWeight: 600 },
  stepPeriod: { fontSize: 8.5, lineHeight, color: colors.muted, marginBottom: 3 },
  stepText: { fontSize: 9, lineHeight, color: colors.body },
  stepNote: {
    marginTop: 5,
    paddingVertical: 6,
    paddingHorizontal: 9,
    borderRadius: 7,
    backgroundColor: colors.canvas,
  },

  disclaimer: {
    marginTop: 4,
    fontSize: 7.5,
    lineHeight,
    color: colors.muted,
    textAlign: "center",
  },
  pageNumber: {
    position: "absolute",
    left: PAGE_MARGIN,
    right: PAGE_MARGIN,
    bottom: 18,
    color: colors.muted,
    fontSize: 7.5,
    textAlign: "center",
  },
});

function FactColumns({ facts }: { facts: FactRow[] }) {
  return (
    <View style={[styles.row, { gap: 10 }]}>
      {facts.map((fact) => (
        <View key={fact.label} style={styles.fill}>
          <Text style={styles.factLabel}>{fact.label}</Text>
          <Text style={styles.factValue}>{fact.value}</Text>
        </View>
      ))}
    </View>
  );
}

function ListRows({ rows }: { rows: FactRow[] }) {
  return (
    <View>
      {rows.map((row) => (
        <View key={row.label} style={styles.listRow}>
          <Text style={styles.listLabel}>{row.label}</Text>
          <Text style={styles.listValue}>{row.value}</Text>
        </View>
      ))}
    </View>
  );
}

function SectionTitle({ name, headline }: { name: string; headline: string }) {
  return (
    <View>
      <Text style={styles.sectionName}>{name}</Text>
      <Text style={styles.cardTitle}>{headline}</Text>
    </View>
  );
}

function HeroFacts({ facts }: { facts: FactRow[] }) {
  return (
    <View style={styles.heroFacts}>
      {facts.map((fact, index) => (
        <View key={fact.label} style={[styles.fill, index > 0 ? styles.heroFactDivided : {}]}>
          <Text style={styles.factLabel}>{fact.label}</Text>
          <Text style={styles.heroFactValue}>{fact.value}</Text>
        </View>
      ))}
    </View>
  );
}

function BalancePill({
  name,
  won,
  isAdjusted = false,
  marginBottom = 0,
}: {
  name: string;
  won: number;
  isAdjusted?: boolean;
  marginBottom?: number;
}) {
  return (
    <View
      style={[styles.pill, isAdjusted ? styles.pillAfter : styles.pillBefore, { marginBottom }]}
    >
      <Text style={[styles.pillLabel, isAdjusted ? { color: "#d6e2fd" } : {}]}>
        <Text style={{ fontWeight: 600, color: isAdjusted ? "#ffffff" : colors.ink }}>{name}</Text>{" "}
        {BALANCE_TITLE}
      </Text>
      <Text style={[styles.pillAmount, isAdjusted ? { color: "#ffffff" } : {}]}>
        {formatBalance(won)}
      </Text>
    </View>
  );
}

/** 화면의 첫 카드 그래프를 재생이 끝난 "완료" 시점의 모습으로 그린다. */
function JourneyChart({
  projection,
  reduction,
}: {
  projection: DebtProjection;
  reduction: ReductionLabel | null;
}) {
  const { months, adjusted, unadjusted } = projection;
  const geometry = buildJourneyGeometry(projection, 1, CHART);
  const { toX, toAdjustedY, toUnadjustedY, startX, endX, bottomY, principalY } = geometry;
  const adjustedEndY = toAdjustedY(adjusted[months]);
  const unadjustedEndY = unadjusted ? toUnadjustedY(unadjusted[months]) : null;
  const reductionHeight = reduction?.detail
    ? REDUCTION_HEIGHT.withDetail
    : REDUCTION_HEIGHT.withoutDetail;
  const adjustedPillTop = bottomY - PILL_OFFSET.after;
  const pillColumnTop =
    unadjustedEndY === null ? adjustedPillTop : unadjustedEndY - PILL_OFFSET.before;
  // 완료 지점의 두 라벨 사이 한가운데
  const reductionTop =
    ((unadjustedEndY === null
      ? geometry.comparisonEndY
      : unadjustedEndY - PILL_OFFSET.before + PILL_HEIGHT) +
      adjustedPillTop -
      reductionHeight) /
    2;

  return (
    <View>
      <View style={styles.chart}>
        <Svg
          viewBox={`0 0 ${CHART.width} ${CHART.height + CHART_BLEED}`}
          style={[styles.layer, { width: CHART.width, height: CHART.height + CHART_BLEED }]}
        >
          <Defs>
            {/* react-pdf는 x2가 0이면 기본값 1로 바꿔 비스듬히 칠하므로 0.5로 세로 방향을 맞춘다. */}
            <LinearGradient id="area" x1="0.5" y1="0" x2="0.5" y2="1">
              <Stop offset="0" stopColor={colors.accentLight} stopOpacity={0.22} />
              <Stop offset="1" stopColor={colors.accentLight} stopOpacity={0} />
            </LinearGradient>
            <LinearGradient id="fade" x1="0" y1="0.5" x2="1" y2="0.5">
              <Stop offset="0.08" stopColor="#ffffff" stopOpacity={1} />
              <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={geometry.adjustedAreaPath} fill="url(#area)" />
          {geometry.unadjustedPath ? (
            <Path
              d={geometry.unadjustedPath}
              fill="none"
              stroke={colors.neutralLine}
              strokeWidth={1.2}
            />
          ) : null}
          <Path
            d={geometry.adjustedPath}
            fill="none"
            stroke={colors.accent}
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
          <Rect x={-2} y={0} width={startX * 0.65} height={CHART.height} fill="url(#fade)" />
          <Line
            x1={endX}
            y1={unadjustedEndY ?? principalY}
            x2={endX}
            y2={adjustedEndY}
            stroke="#b9cbf3"
            strokeWidth={0.8}
          />
          {unadjustedEndY !== null ? (
            <Circle
              cx={endX}
              cy={unadjustedEndY}
              r={3.8}
              fill={colors.muted}
              stroke="#ffffff"
              strokeWidth={1.6}
            />
          ) : null}
          <Circle
            cx={endX}
            cy={adjustedEndY}
            r={7}
            fill="#ffffff"
            stroke={colors.accentSoft}
            strokeWidth={1}
          />
          <Circle cx={endX} cy={adjustedEndY} r={3} fill={colors.accent} />
        </Svg>
        {reduction ? (
          <View style={[styles.dropLabel, { right: CHART.width - endX + PILL_PADDING, top: reductionTop }]}>
            <Text style={styles.dropCaption}>{reduction.caption}</Text>
            <Text style={styles.dropAmount}>{reduction.amount}</Text>
            {reduction.detail ? (
              <Text style={styles.dropCaption}>{reduction.detail}</Text>
            ) : null}
          </View>
        ) : null}
        {/* 한 열에 담아 두 라벨의 폭을 같게 한다. */}
        <View style={[styles.pillColumn, { right: CHART.width - endX, top: pillColumnTop }]}>
          {unadjusted && unadjustedEndY !== null ? (
            <BalancePill
              name={UNADJUSTED_NAME}
              won={unadjusted[months]}
              marginBottom={adjustedPillTop - pillColumnTop - PILL_HEIGHT}
            />
          ) : null}
          <BalancePill
            name={getAdjustedName(geometry.dropWon)}
            won={adjusted[months]}
            isAdjusted
          />
        </View>
      </View>
      <View style={styles.timeline}>
        {listTimeMarks(months).map((mark) =>
          mark.month === months ? (
            <View key={mark.month} style={styles.timeEnd}>
              <Text style={styles.timeEndText}>{mark.label}</Text>
            </View>
          ) : (
            <View
              key={mark.month}
              style={[styles.timeMark, { left: toX(mark.month) - TIME_MARK_WIDTH / 2 }]}
            >
              <Text style={styles.timeText}>{mark.label}</Text>
            </View>
          ),
        )}
      </View>
    </View>
  );
}

function JourneyCard({
  analysis,
  main,
  repayment,
}: {
  analysis: AnalysisFieldSales;
  main: FieldSalesProcedure;
  repayment: FieldSalesRepayment;
}) {
  const projection = buildDebtProjection(analysis, repayment);
  const { caption, endLabel, facts, reduction, note } = buildJourneySummary(
    analysis,
    main,
    repayment,
    projection,
  );
  return (
    <View style={styles.card} wrap={false}>
      <Text style={styles.caption}>
        {analysis.customerName}님의 {caption}
      </Text>
      <Text style={styles.headline}>
        매달 {formatMonthlyWon(repayment.monthlyPayment)}이면{" "}
        <Text style={styles.accentText}>{endLabel}</Text>에 끝나요
      </Text>
      <JourneyChart projection={projection} reduction={reduction} />
      <HeroFacts facts={facts} />
      {note ? <Text style={styles.note}>{note}</Text> : null}
    </View>
  );
}

/** 변제 계획이 없는 절차(파산 등)는 그래프로 그릴 금액이 없어 절차와 결과만 보여준다. */
function ProcedureCard({
  analysis,
  main,
}: {
  analysis: AnalysisFieldSales;
  main: FieldSalesProcedure;
}) {
  const { caption, headline, facts } = buildHeroSummary(main);
  return (
    <View style={styles.card} wrap={false}>
      <Text style={styles.caption}>
        {analysis.customerName}님의 {caption}
      </Text>
      <Text style={styles.headline}>{headline}</Text>
      {facts.length > 0 ? (
        <View style={styles.heroFacts}>
          <View style={styles.fill}>
            <FactColumns facts={facts} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function toDonutPoint(ratio: number): string {
  const angle = (ratio - 0.25) * 2 * Math.PI;
  const center = DONUT_SIZE / 2;
  return `${center + DONUT_RADIUS * Math.cos(angle)} ${center + DONUT_RADIUS * Math.sin(angle)}`;
}

/** react-pdf는 strokeDashoffset을 지원하지 않아 조각마다 호를 직접 그린다. */
function DebtDonut({ slices, totalWon }: { slices: DebtSlice[]; totalWon: number }) {
  const isWhole = slices.length === 1 && slices[0].ratio === 1;
  return (
    <View style={styles.donut}>
      <Svg viewBox={`0 0 ${DONUT_SIZE} ${DONUT_SIZE}`} style={[styles.layer, styles.donut]}>
        <Circle
          cx={DONUT_SIZE / 2}
          cy={DONUT_SIZE / 2}
          r={DONUT_RADIUS}
          fill="none"
          stroke={isWhole ? slices[0].color : colors.line}
          strokeWidth={DONUT_STROKE}
        />
        {isWhole
          ? null
          : slices.map((slice, index) => {
              const start = slices.slice(0, index).reduce((sum, item) => sum + item.ratio, 0);
              const length = Math.max(0.003, slice.ratio - DONUT_GAP_RATIO);
              return (
                <Path
                  key={slice.key}
                  d={`M${toDonutPoint(start)} A${DONUT_RADIUS} ${DONUT_RADIUS} 0 ${length > 0.5 ? 1 : 0} 1 ${toDonutPoint(start + length)}`}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={DONUT_STROKE}
                />
              );
            })}
      </Svg>
      <View style={[styles.layer, styles.donut, styles.donutCenter]}>
        <Text style={styles.factLabel}>지금 총 채무</Text>
        <Text style={styles.donutTotal}>{formatExactDebtWon(totalWon)}</Text>
      </View>
    </View>
  );
}

function CurrentDebtCard({ analysis }: { analysis: AnalysisFieldSales }) {
  const slices = buildDebtSlices(analysis);
  return (
    <View style={styles.card} wrap={false}>
      <SectionTitle {...buildDebtTitle(analysis)} />
      <View style={styles.debtBody}>
        <DebtDonut slices={slices} totalWon={analysis.totalDebt} />
        <View style={styles.fill}>
          {slices.map((slice) => (
            <View key={slice.key} style={styles.slice}>
              <View style={[styles.sliceDot, { backgroundColor: slice.color }]} />
              <Text style={styles.sliceLabel}>{slice.label}</Text>
              <Text style={styles.slicePercent}>{Math.round(slice.ratio * 100)}%</Text>
              <Text style={styles.sliceAmount}>{formatExactDebtWon(slice.amountWon)}</Text>
            </View>
          ))}
          <View style={slices.length > 0 ? styles.debtFacts : {}}>
            <FactColumns facts={buildCustomerFacts(analysis)} />
          </View>
        </View>
      </View>
    </View>
  );
}

function ComparisonBar({
  label,
  won,
  beforeWon,
  scaleWon,
  isAfter,
}: {
  label: string;
  won: number;
  beforeWon: number;
  scaleWon: number;
  isAfter: boolean;
}) {
  const toHeight = (value: number) => Math.max(5, (value / scaleWon) * BAR.height);
  const height = toHeight(won);
  const beforeHeight = toHeight(beforeWon);
  return (
    <View style={styles.barColumn}>
      <Text style={[styles.barAmount, { color: isAfter ? colors.accent : colors.muted }]}>
        {formatMonthlyWon(won)}
      </Text>
      <Svg
        viewBox={`0 0 ${BAR.width} ${BAR.height}`}
        style={{ width: BAR.width, height: BAR.height }}
      >
        <Defs>
          <LinearGradient id="bar" x1="0.5" y1="0" x2="0.5" y2="1">
            <Stop offset="0" stopColor={colors.accentLight} />
            <Stop offset="1" stopColor={colors.accent} />
          </LinearGradient>
        </Defs>
        {isAfter && beforeWon > won ? (
          <Rect
            x={0.6}
            y={BAR.height - beforeHeight + 0.6}
            width={BAR.width - 1.2}
            height={beforeHeight - 1.2}
            rx={BAR.radius}
            ry={BAR.radius}
            fill="none"
            stroke={colors.dashed}
            strokeWidth={1.2}
            strokeDasharray="3 2.4"
          />
        ) : null}
        <Rect
          x={0}
          y={BAR.height - height}
          width={BAR.width}
          height={height}
          rx={Math.min(BAR.radius, height / 2)}
          ry={Math.min(BAR.radius, height / 2)}
          fill={isAfter ? "url(#bar)" : colors.neutralBar}
        />
      </Svg>
      <Text style={styles.barLabel}>{label}</Text>
    </View>
  );
}

function MonthlyChangeCard({
  comparison,
  monthlyPaymentWon,
}: {
  comparison: MonthlyComparison;
  monthlyPaymentWon: number;
}) {
  const { beforeWon } = comparison;
  const scale = { beforeWon, scaleWon: Math.max(beforeWon, monthlyPaymentWon) };
  return (
    <View style={[styles.card, styles.fill]}>
      <SectionTitle name={comparison.caption} headline={comparison.headline} />
      <View style={styles.bars}>
        <ComparisonBar {...scale} label={comparison.beforeLabel} won={beforeWon} isAfter={false} />
        <ComparisonBar {...scale} label="조정 후" won={monthlyPaymentWon} isAfter />
      </View>
      {comparison.basis ? (
        <Text style={[styles.note, { marginTop: "auto", paddingTop: 10 }]}>{comparison.basis}</Text>
      ) : null}
    </View>
  );
}

function DebtChangeCard({ change }: { change: DebtChange }) {
  return (
    <View style={[styles.card, styles.fill]}>
      <SectionTitle name="갚을 금액" headline={change.headline} />
      <View style={[styles.panel, styles.amountPanel]}>
        <ListRows rows={change.beforeRows} />
        {change.reducedWon > 0 ? (
          <View style={styles.listRow}>
            <Text style={styles.listLabel}>줄어드는 금액</Text>
            <Text style={[styles.listValue, styles.accentText]}>
              −{formatExactDebtWon(change.reducedWon)}
            </Text>
          </View>
        ) : null}
        <View style={styles.amountTotal}>
          <Text style={styles.listLabel}>갚을 금액</Text>
          <Text style={styles.amountTotalValue}>{formatExactDebtWon(change.afterWon)}</Text>
        </View>
      </View>
      {change.note ? <Text style={styles.note}>{change.note}</Text> : null}
    </View>
  );
}

function ProcedureComparisonCard({
  main,
  others,
}: {
  main: FieldSalesProcedure;
  others: FieldSalesProcedure[];
}) {
  const strengths = listMainStrengths(main, others);
  return (
    <View style={styles.card} wrap={false}>
      <SectionTitle {...SECTION_COPY.procedures} />
      <View style={[styles.panel, styles.mainProcedure]}>
        <Text style={styles.procedureName}>{RECOMMENDED_PROCEDURE_LABEL[main.procedure]}</Text>
        <FactColumns facts={buildProcedureFacts(main)} />
        {strengths.length > 0 ? (
          <View style={styles.strengths}>
            {strengths.map((strength) => (
              <View key={strength} style={styles.strength}>
                <Svg viewBox="0 0 20 20" style={{ width: 11, height: 11 }}>
                  <Path
                    d="M4.5 10.5L8.5 14.5L15.5 6"
                    fill="none"
                    stroke={colors.accent}
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
                <Text style={styles.strengthText}>{strength}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
      {others.map((item, index) => (
        <View
          key={item.procedure}
          style={[styles.otherProcedure, index > 0 ? styles.otherProcedureDivided : {}]}
          wrap={false}
        >
          <Text style={styles.procedureName}>{RECOMMENDED_PROCEDURE_LABEL[item.procedure]}</Text>
          <FactColumns facts={buildProcedureFacts(item)} />
        </View>
      ))}
    </View>
  );
}

function PlanPanel({
  planKey,
  defaultBalanceWon,
  terms,
  longestMonths,
}: {
  planKey: PlanKey;
  defaultBalanceWon: number;
  terms: PlanTerms;
  longestMonths: number;
}) {
  const periods = [
    { label: "개인회생", months: terms.rehabilitationMonths, color: colors.dashed },
    { label: "신복위", months: terms.repaymentMonths, color: colors.accent },
  ].filter((period) => period.months > 0);
  const total = buildPlanTotal(terms, defaultBalanceWon);
  const { monthlyWon } = calculatePlan(terms, defaultBalanceWon);
  return (
    <View style={[styles.panel, styles.fill]}>
      <Text style={styles.planName}>플랜 {planKey}</Text>
      <View style={[styles.row, { alignItems: "flex-end", gap: 4 }]}>
        <Text style={styles.planMonthlyUnit}>월</Text>
        <Text style={styles.planMonthly}>
          {monthlyWon === null ? "-" : formatMonthlyWon(monthlyWon)}
        </Text>
      </View>
      <View style={styles.planBars}>
        {periods.map((period) => (
          <View
            key={period.label}
            style={[
              styles.planBar,
              {
                width: `${(period.months / longestMonths) * 98}%`,
                minWidth: 4,
                backgroundColor: period.color,
              },
            ]}
          />
        ))}
      </View>
      <View style={styles.legends}>
        {periods.map((period) => (
          <View key={period.label} style={styles.legend}>
            <View style={[styles.legendDot, { backgroundColor: period.color }]} />
            <Text style={styles.factLabel}>
              {period.label} {period.months}개월
            </Text>
          </View>
        ))}
      </View>
      <ListRows rows={buildPlanRows(terms)} />
      <View style={styles.planTotal}>
        <ListRows rows={total.rows} />
        <View style={styles.planTotalResult}>
          <Text style={styles.planTotalLabel}>{total.label}</Text>
          <Text style={styles.planTotalValue}>{total.value}</Text>
        </View>
      </View>
    </View>
  );
}

function PlanComparisonCard({
  defaultBalanceWon,
  planTerms,
}: {
  defaultBalanceWon: number;
  planTerms: PlanComparisonTerms;
}) {
  const longestMonths = Math.max(
    ...PLAN_KEYS.map((planKey) => calculatePlan(planTerms[planKey], defaultBalanceWon).totalMonths),
  );
  return (
    <View style={styles.card} wrap={false}>
      <SectionTitle {...SECTION_COPY.plans} />
      <View style={styles.plans}>
        {PLAN_KEYS.map((planKey) => (
          <PlanPanel
            key={planKey}
            planKey={planKey}
            defaultBalanceWon={defaultBalanceWon}
            terms={planTerms[planKey]}
            longestMonths={longestMonths}
          />
        ))}
      </View>
    </View>
  );
}

function CasePanel({ item }: { item: SuccessCase }) {
  return (
    <View style={[styles.panel, styles.fill]}>
      <Text style={styles.factLabel}>
        {item.person} · {RECOMMENDED_PROCEDURE_LABEL[item.procedure]}
      </Text>
      <Text style={styles.caseBefore}>빚 {formatExactDebtWon(item.debtBeforeWon)}이</Text>
      <View style={styles.caseResult}>
        <Text style={styles.caseAfter}>{formatExactDebtWon(item.debtAfterWon)}</Text>
        <Text style={styles.caseSuffix}>으로</Text>
      </View>
      <View style={styles.caseFacts}>
        <ListRows rows={buildCaseFacts(item)} />
      </View>
    </View>
  );
}

function SuccessCasesCard() {
  return (
    <View style={styles.card} wrap={false}>
      <SectionTitle {...SECTION_COPY.successCases} />
      <View style={styles.plans}>
        {SUCCESS_CASES.map((item) => (
          <CasePanel key={`${item.person}-${item.debtBeforeWon}`} item={item} />
        ))}
      </View>
    </View>
  );
}

function GuideStep({ step, isLast }: { step: ProcedureStep; isLast: boolean }) {
  return (
    <View style={styles.step} wrap={false}>
      <View style={styles.stepRail}>
        <View style={styles.stepNumber}>
          <Text style={styles.stepNumberText}>{step.step}</Text>
        </View>
        {isLast ? null : <View style={styles.stepLine} />}
      </View>
      <View style={[styles.stepBody, isLast ? { paddingBottom: 0 } : {}]}>
        <Text style={styles.stepTitle}>{step.title}</Text>
        {step.period ? <Text style={styles.stepPeriod}>{step.period}</Text> : null}
        {step.detail ? <Text style={styles.stepText}>{step.detail}</Text> : null}
        {(step.checklist ?? []).map((item) => (
          <Text key={item} style={styles.stepText}>
            · {item}
          </Text>
        ))}
        {step.note ? (
          <View style={styles.stepNote}>
            <Text style={styles.stepText}>{step.note}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function GuideCard({
  procedureLabel,
  guide,
  startsOnNewPage,
}: {
  procedureLabel: string;
  guide: ProcedureGuide;
  startsOnNewPage: boolean;
}) {
  const [firstStep, ...remainingSteps] = guide.steps;
  return (
    <View style={[styles.card, { paddingTop: 0 }]} break={startsOnNewPage}>
      {/* 단계가 많아 다음 쪽으로 넘어가도 위쪽 여백이 생기도록 여백을 쪽마다 반복한다. */}
      <View fixed style={{ height: CARD_PADDING }} />
      {/* 제목만 페이지 끝에 남지 않도록 첫 단계와 한 덩어리로 묶는다. */}
      <View wrap={false}>
        <SectionTitle {...buildGuideTitle(procedureLabel, guide.totalSteps)} />
        <Text style={[styles.caption, { marginBottom: 14 }]}>
          {guide.totalPeriodHint ? `예상 기간 · ${guide.totalPeriodHint}` : ""}
        </Text>
        <GuideStep step={firstStep} isLast={remainingSteps.length === 0} />
      </View>
      {remainingSteps.map((step, index) => (
        <GuideStep key={step.step} step={step} isLast={index === remainingSteps.length - 1} />
      ))}
    </View>
  );
}

/** 화면과 같은 카드를 같은 순서로 담은 상담 PDF. 절차 안내는 눌러서 펼칠 수 없으므로 모두 펼쳐 둔다. */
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
  const repayment = hasRepaymentPlan(main) ? main.repayment : null;
  const monthlyComparison = repayment ? buildMonthlyComparison(analysis, repayment) : null;
  const others = analysis.procedures.filter((item) => item.procedure !== main.procedure);
  const hasPlans = analysis.unsecuredDebt > 0;
  // 절차 비교와 플랜 비교가 한 쪽을 채우면 성공사례가 다음 쪽으로 밀리므로, 그 아래에 절차 안내를 이어 붙인다.
  const isCasesOnNewPage = repayment !== null && others.length > 0 && hasPlans;

  return (
    <Document title={`${analysis.customerName}님 채무조정 상담`} language="ko-KR">
      <Page size="A4" style={styles.page}>
        {repayment ? (
          <JourneyCard analysis={analysis} main={main} repayment={repayment} />
        ) : (
          <ProcedureCard analysis={analysis} main={main} />
        )}
        <CurrentDebtCard analysis={analysis} />
        {repayment ? (
          <View style={styles.halves} wrap={false}>
            {monthlyComparison ? (
              <MonthlyChangeCard
                comparison={monthlyComparison}
                monthlyPaymentWon={repayment.monthlyPayment}
              />
            ) : null}
            <DebtChangeCard change={buildDebtChange(analysis, main.procedure, repayment)} />
          </View>
        ) : null}
        {others.length > 0 ? <ProcedureComparisonCard main={main} others={others} /> : null}
        {hasPlans ? (
          <PlanComparisonCard
            defaultBalanceWon={resolveDefaultBalance(analysis, main)}
            planTerms={planTerms}
          />
        ) : null}
        <SuccessCasesCard />
        {guide && guide.steps.length > 0 ? (
          <GuideCard
            procedureLabel={RECOMMENDED_PROCEDURE_LABEL[main.procedure]}
            guide={guide}
            startsOnNewPage={!isCasesOnNewPage}
          />
        ) : null}
        <Text style={styles.disclaimer}>{ESTIMATE_DISCLAIMER}</Text>
        <Text
          fixed
          style={styles.pageNumber}
          render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
        />
      </Page>
    </Document>
  );
}
