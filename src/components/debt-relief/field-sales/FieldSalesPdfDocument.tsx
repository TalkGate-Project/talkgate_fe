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
import type { ComponentProps, ReactNode } from "react";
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
  splitBalanceUnit,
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
  buildProcedureProfile,
  ESTIMATE_DISCLAIMER,
  REFERENCE_NOTICE,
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

type PanelCell = { key: string; content: ReactNode };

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
const CARD_PADDING = 16;
const CARD_GAP = 8;
/**
 * react-pdf는 카드가 쪽에 들어가도 marginBottom까지 들어가지 않으면 통째로 다음 쪽으로 넘긴다.
 * 간격은 잘려도 되므로 minPresenceAhead에 음수를 주어 계산에서 뺀다.
 */
const IGNORE_CARD_GAP = -CARD_GAP;
const CONTENT_WIDTH = PAGE_WIDTH - PAGE_MARGIN * 2 - CARD_PADDING * 2;
const CHART = { width: CONTENT_WIDTH, height: 126 };
/** 0원 높이에 놓이는 점이 잘리지 않도록 그림 아래로 더 두는 자리 */
const CHART_BLEED = 8;
/** 감면 글자가 차지하는 높이 */
const REDUCTION_HEIGHT = { withDetail: 38, withoutDetail: 27 };
/** 점 중심부터 금액 라벨 위쪽 끝까지의 거리 */
const PILL_OFFSET = { before: 50, after: 54 };
const PILL_HEIGHT = 41;
const PILL_PADDING = 10;
const DONUT_SIZE = 98;
const DONUT_STROKE = 8.5;
const DONUT_RADIUS = (DONUT_SIZE - DONUT_STROKE) / 2;
const DONUT_GAP_RATIO = 0.006;
const BAR = { width: 46, height: 56, radius: 8 };
const TIME_MARK_WIDTH = 60;
/** 카드가 쪽 사이에서 끊긴 자리에 두는 위아래 여백 */
const CUT_PADDING = 12;
/** 앞 단계와의 간격. 단계 사이에서 쪽이 나뉘어도 양쪽에 여백이 남도록 나눠 갖는다. */
const STEP_GAP = { above: 10, below: 6 };
const STEP_LINE_GAP = 3;
const PANEL_PADDING = 14;
const PANEL_OVERLAP = 0.5;

const styles = StyleSheet.create({
  page: {
    paddingTop: 22,
    paddingHorizontal: PAGE_MARGIN,
    paddingBottom: 30,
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
  /** 쪽이 끝나면 조각 사이에서 끊기는 카드. 마지막 조각만 넘어가고 아래 여백이 남는 일이 없도록 위아래 여백은 조각이 갖는다. */
  flowCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    paddingHorizontal: CARD_PADDING,
    marginBottom: CARD_GAP,
  },
  flowBody: { marginTop: -CUT_PADDING },
  cutPadding: { height: CUT_PADDING },
  firstPiece: { paddingTop: CARD_PADDING },
  lastPiece: { paddingBottom: CARD_PADDING },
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
  chart: { width: CHART.width, height: CHART.height, marginTop: 42 },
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
    minWidth: 102,
    justifyContent: "space-between",
    borderRadius: 10,
    paddingHorizontal: PILL_PADDING,
    paddingVertical: 6,
  },
  pillBefore: { backgroundColor: colors.card, borderWidth: 0.8, borderColor: colors.line },
  pillAfter: { backgroundColor: colors.accent },
  pillHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  pillTitle: { fontSize: 8, lineHeight: 1.2, color: colors.muted },
  pillTag: {
    borderRadius: 3,
    paddingHorizontal: 4,
    paddingVertical: 1,
    backgroundColor: colors.line,
  },
  pillTagText: { fontSize: 7.5, lineHeight: 1.2, fontWeight: 600, color: colors.body },
  pillAmount: { fontSize: 15.5, lineHeight: 1.1, fontWeight: 600, letterSpacing: -0.5 },
  pillUnit: { fontSize: 10, letterSpacing: -0.2 },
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
    marginTop: 10,
    paddingTop: 10,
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
  slice: { flexDirection: "row", alignItems: "center", paddingVertical: 1.5 },
  sliceDot: { width: 6, height: 6, borderRadius: 3, marginRight: 7 },
  sliceLabel: { fontSize: 9.5, lineHeight, color: colors.body },
  slicePercent: { fontSize: 8.5, lineHeight, color: colors.muted, marginLeft: 6 },
  sliceAmount: { flex: 1, fontSize: 10.5, lineHeight: 1.35, fontWeight: 600, textAlign: "right" },
  debtFacts: { marginTop: 9, paddingTop: 9, borderTopWidth: 0.8, borderTopColor: colors.line },

  halves: { flexDirection: "row", gap: CARD_GAP, marginBottom: CARD_GAP },
  half: { flex: 1, marginBottom: 0 },
  bars: { flexDirection: "row", justifyContent: "center", marginTop: 12 },
  barColumn: { width: 100, alignItems: "center" },
  barAmount: { fontSize: 11, lineHeight, fontWeight: 600, letterSpacing: -0.2, marginBottom: 4 },
  barLabel: { fontSize: 8.5, lineHeight, color: colors.muted, marginTop: 6 },
  panel: { backgroundColor: colors.canvas, borderRadius: 11, padding: PANEL_PADDING },
  amountPanel: { flexGrow: 1, flexShrink: 0, justifyContent: "center", marginTop: 12, paddingVertical: 8 },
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
  otherProcedure: { paddingHorizontal: 14, paddingVertical: 12 },
  /** 들여 쓴 절차 안에 있어도 카드 왼쪽 끝에 맞춘다. */
  otherProcedureNotice: { marginHorizontal: -14, marginTop: 12 },
  otherProcedureDivided: { borderTopWidth: 0.8, borderTopColor: colors.line },

  panels: { marginTop: 12 },
  panelRow: { flexDirection: "row", gap: CARD_GAP },
  /** 위아래로 맞닿은 배경 사이에 실금이 보이지 않도록 살짝 겹친다. */
  panelRowJoined: { marginTop: -PANEL_OVERLAP },
  panelCell: {
    flex: 1,
    backgroundColor: colors.canvas,
    paddingHorizontal: PANEL_PADDING,
    paddingTop: 5,
    paddingBottom: 4,
  },
  panelCellTop: {
    borderTopLeftRadius: 11,
    borderTopRightRadius: 11,
    paddingTop: PANEL_PADDING,
  },
  panelCellBottom: {
    borderBottomLeftRadius: 11,
    borderBottomRightRadius: 11,
    paddingBottom: PANEL_PADDING,
  },
  planName: { fontSize: 9, lineHeight, fontWeight: 600, color: colors.accent },
  planMonthly: { fontSize: 18, lineHeight: 1.4, fontWeight: 600, letterSpacing: -0.5 },
  planMonthlyUnit: { fontSize: 11, lineHeight: 1.4, fontWeight: 600, marginBottom: 2.4 },
  planTotal: { backgroundColor: colors.card, borderRadius: 9, padding: 11 },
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
  legends: { flexDirection: "row", gap: 10, marginTop: 6 },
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
  stepLine: { width: 1.2, backgroundColor: colors.accentSoft },
  stepLineAbove: { height: STEP_GAP.above - STEP_LINE_GAP, marginBottom: STEP_LINE_GAP },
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
    bottom: 14,
    color: colors.muted,
    fontSize: 7.5,
    textAlign: "center",
  },
});

/**
 * 카드에서 첫 조각 다음에 오는 조각들. 쪽마다 반복되는 여백을 맨 위에 두되 첫 쪽에서는 음수 marginTop으로 지운다.
 * react-pdf는 이어지는 쪽에서 marginTop을 없애므로 끊긴 자리에만 여백이 생긴다.
 */
function FlowBody({ children }: { children: ReactNode }) {
  return (
    <View style={styles.flowBody}>
      <View fixed style={styles.cutPadding} />
      {children}
    </View>
  );
}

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
  const { amount, unit } = splitBalanceUnit(formatBalance(won));
  const textColor = isAdjusted ? { color: "#ffffff" } : {};
  return (
    <View
      style={[styles.pill, isAdjusted ? styles.pillAfter : styles.pillBefore, { marginBottom }]}
    >
      <View style={styles.pillHeader}>
        <Text style={[styles.pillTitle, isAdjusted ? { color: "#d6e2fd" } : {}]}>
          {BALANCE_TITLE}
        </Text>
        <View style={[styles.pillTag, isAdjusted ? { backgroundColor: "#ffffff" } : {}]}>
          <Text style={[styles.pillTagText, isAdjusted ? styles.accentText : {}]}>{name}</Text>
        </View>
      </View>
      <Text style={[styles.pillAmount, textColor]}>
        {amount}
        <Text style={styles.pillUnit}>{unit}</Text>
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
    <View style={styles.card} wrap={false} minPresenceAhead={IGNORE_CARD_GAP}>
      <Text style={styles.sectionName}>
        {analysis.customerName}님의 {caption}
      </Text>
      <Text style={styles.headline}>
        매달 {formatMonthlyWon(repayment.monthlyPayment)}이면{" "}
        <Text style={styles.accentText}>{endLabel}</Text>에 끝나요
      </Text>
      <JourneyChart projection={projection} reduction={reduction} />
      <HeroFacts facts={facts} />
      {/* 갚을 금액 카드까지 1쪽에 들어가도록 두 안내를 한 줄에 잇는다. */}
      <Text style={styles.note}>{note ? `${note} · ${REFERENCE_NOTICE.hero}` : REFERENCE_NOTICE.hero}</Text>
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
    <View style={styles.card} wrap={false} minPresenceAhead={IGNORE_CARD_GAP}>
      <Text style={styles.sectionName}>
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
      <Text style={styles.note}>{REFERENCE_NOTICE.hero}</Text>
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
    <View style={styles.card} wrap={false} minPresenceAhead={IGNORE_CARD_GAP}>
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
    <View style={[styles.card, styles.half]}>
      <SectionTitle name={comparison.caption} headline={comparison.headline} />
      <View style={styles.bars}>
        <ComparisonBar {...scale} label={comparison.beforeLabel} won={beforeWon} isAfter={false} />
        <ComparisonBar {...scale} label="조정 후" won={monthlyPaymentWon} isAfter />
      </View>
      {comparison.basis ? (
        <Text style={[styles.note, { marginTop: "auto", paddingTop: 8 }]}>{comparison.basis}</Text>
      ) : null}
    </View>
  );
}

function DebtChangeCard({ change }: { change: DebtChange }) {
  return (
    <View style={[styles.card, styles.half]}>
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
  return (
    <View style={styles.flowCard} minPresenceAhead={IGNORE_CARD_GAP}>
      <View style={styles.firstPiece} wrap={false}>
        <SectionTitle {...SECTION_COPY.procedures} />
        <View style={[styles.panel, styles.mainProcedure]}>
          <Text style={styles.procedureName}>{RECOMMENDED_PROCEDURE_LABEL[main.procedure]}</Text>
          <FactColumns facts={buildProcedureProfile(main)} />
        </View>
      </View>
      <FlowBody>
        {others.map((item, index) => (
          <View
            key={item.procedure}
            style={[
              styles.otherProcedure,
              index > 0 ? styles.otherProcedureDivided : {},
              index === others.length - 1 ? styles.lastPiece : {},
            ]}
            wrap={false}
          >
            <Text style={styles.procedureName}>{RECOMMENDED_PROCEDURE_LABEL[item.procedure]}</Text>
            <FactColumns facts={buildProcedureProfile(item)} />
            {index === others.length - 1 ? (
              <Text style={[styles.note, styles.otherProcedureNotice]}>
                {REFERENCE_NOTICE.procedures}
              </Text>
            ) : null}
          </View>
        ))}
      </FlowBody>
    </View>
  );
}

/**
 * 나란히 놓인 패널들을 같은 높이에서 자른 한 줄. 패널을 세로로 통째로 두면 react-pdf가
 * 패널마다 다른 자리에서 끊으므로, 줄 단위로 쌓아 모든 패널이 같은 줄에서 끊기게 한다.
 */
function PanelRow({ position, cells }: { position: "top" | "middle" | "bottom"; cells: PanelCell[] }) {
  return (
    <View style={[styles.panelRow, position === "top" ? {} : styles.panelRowJoined]} wrap={false}>
      {cells.map((cell) => (
        <View
          key={cell.key}
          style={[
            styles.panelCell,
            position === "top" ? styles.panelCellTop : {},
            position === "bottom" ? styles.panelCellBottom : {},
          ]}
        >
          {cell.content}
        </View>
      ))}
    </View>
  );
}

function PlanOverview({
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
  const { monthlyWon } = calculatePlan(terms, defaultBalanceWon);
  return (
    <View>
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
    </View>
  );
}

function PlanTotal({ terms, defaultBalanceWon }: { terms: PlanTerms; defaultBalanceWon: number }) {
  const total = buildPlanTotal(terms, defaultBalanceWon);
  return (
    <View style={styles.planTotal}>
      <ListRows rows={total.rows} />
      <View style={styles.planTotalResult}>
        <Text style={styles.planTotalLabel}>{total.label}</Text>
        <Text style={styles.planTotalValue}>{total.value}</Text>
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
    <View style={styles.flowCard} minPresenceAhead={IGNORE_CARD_GAP}>
      <View style={styles.firstPiece} wrap={false}>
        <SectionTitle {...SECTION_COPY.plans} />
        <View style={styles.panels}>
          <PanelRow
            position="top"
            cells={PLAN_KEYS.map((planKey) => ({
              key: planKey,
              content: (
                <PlanOverview
                  planKey={planKey}
                  defaultBalanceWon={defaultBalanceWon}
                  terms={planTerms[planKey]}
                  longestMonths={longestMonths}
                />
              ),
            }))}
          />
        </View>
      </View>
      <FlowBody>
        <PanelRow
          position="middle"
          cells={PLAN_KEYS.map((planKey) => ({
            key: planKey,
            content: <ListRows rows={buildPlanRows(planTerms[planKey])} />,
          }))}
        />
        <View style={styles.lastPiece} wrap={false}>
          <PanelRow
            position="bottom"
            cells={PLAN_KEYS.map((planKey) => ({
              key: planKey,
              content: <PlanTotal terms={planTerms[planKey]} defaultBalanceWon={defaultBalanceWon} />,
            }))}
          />
          <Text style={styles.note}>{REFERENCE_NOTICE.plans}</Text>
        </View>
      </FlowBody>
    </View>
  );
}

function CaseResult({ item }: { item: SuccessCase }) {
  return (
    <View>
      <Text style={styles.factLabel}>
        {item.person} · {RECOMMENDED_PROCEDURE_LABEL[item.procedure]}
      </Text>
      <Text style={styles.caseBefore}>빚 {formatExactDebtWon(item.debtBeforeWon)}이</Text>
      <View style={styles.caseResult}>
        <Text style={styles.caseAfter}>{formatExactDebtWon(item.debtAfterWon)}</Text>
        <Text style={styles.caseSuffix}>으로</Text>
      </View>
    </View>
  );
}

function SuccessCasesCard() {
  const toKey = (item: SuccessCase) => `${item.person}-${item.debtBeforeWon}`;
  return (
    <View style={styles.flowCard} minPresenceAhead={IGNORE_CARD_GAP}>
      <View style={styles.firstPiece} wrap={false}>
        <SectionTitle {...SECTION_COPY.successCases} />
        <View style={styles.panels}>
          <PanelRow
            position="top"
            cells={SUCCESS_CASES.map((item) => ({
              key: toKey(item),
              content: <CaseResult item={item} />,
            }))}
          />
        </View>
      </View>
      <FlowBody>
        <View style={styles.lastPiece} wrap={false}>
          <PanelRow
            position="bottom"
            cells={SUCCESS_CASES.map((item) => ({
              key: toKey(item),
              content: <ListRows rows={buildCaseFacts(item)} />,
            }))}
          />
          <Text style={styles.note}>{REFERENCE_NOTICE.successCases}</Text>
        </View>
      </FlowBody>
    </View>
  );
}

/** 단계 하나를 이루는 줄. 왼쪽 세로선은 줄마다 이어 그려, 쪽이 나뉘어도 다음 단계까지 이어져 보인다. */
function GuideRow({
  stepNumber,
  isFirstStep,
  isLastStep,
  isEndOfStep,
  children,
}: {
  /** 단계의 첫 줄에만 있다. */
  stepNumber?: number;
  isFirstStep: boolean;
  isLastStep: boolean;
  isEndOfStep: boolean;
  children: ReactNode;
}) {
  const isHeader = stepNumber !== undefined;
  const hasLineAbove = isHeader && !isFirstStep;
  const isLastRow = isLastStep && isEndOfStep;
  return (
    <View style={styles.step} wrap={false} minPresenceAhead={isLastRow ? 0 : CUT_PADDING}>
      <View style={styles.stepRail}>
        {hasLineAbove ? <View style={[styles.stepLine, styles.stepLineAbove]} /> : null}
        {isHeader ? (
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>{stepNumber}</Text>
          </View>
        ) : null}
        {isLastStep ? null : (
          <View style={[styles.stepLine, styles.fill, isHeader ? { marginTop: STEP_LINE_GAP } : {}]} />
        )}
      </View>
      <View
        style={[
          styles.fill,
          hasLineAbove ? { paddingTop: STEP_GAP.above } : {},
          isEndOfStep && !isLastRow ? { paddingBottom: STEP_GAP.below } : {},
        ]}
      >
        {children}
      </View>
    </View>
  );
}

function buildStepRows(
  step: ProcedureStep,
  isFirstStep: boolean,
  isLastStep: boolean,
): ComponentProps<typeof GuideRow>[] {
  const header = (
    <View>
      <Text style={styles.stepTitle}>{step.title}</Text>
      {step.period ? <Text style={styles.stepPeriod}>{step.period}</Text> : null}
      {step.detail ? <Text style={styles.stepText}>{step.detail}</Text> : null}
    </View>
  );
  const note = step.note ? (
    <View style={styles.stepNote}>
      <Text style={styles.stepText}>{step.note}</Text>
    </View>
  ) : null;
  const contents = [
    header,
    ...(step.checklist ?? []).map((item) => (
      <Text key={item} style={styles.stepText}>
        · {item}
      </Text>
    )),
    ...(note ? [note] : []),
  ];
  return contents.map((children, index) => ({
    stepNumber: index === 0 ? step.step : undefined,
    isFirstStep,
    isLastStep,
    isEndOfStep: index === contents.length - 1,
    children,
  }));
}

function GuideCard({ procedureLabel, guide }: { procedureLabel: string; guide: ProcedureGuide }) {
  const lastIndex = guide.steps.length - 1;
  const [firstRow, ...remainingRows] = guide.steps.flatMap((step, index) =>
    buildStepRows(step, index === 0, index === lastIndex),
  );
  const lastRow = remainingRows.pop();
  return (
    <View style={styles.flowCard} minPresenceAhead={IGNORE_CARD_GAP}>
      {/* 제목만 쪽 끝에 남지 않도록 첫 줄과 한 덩어리로 묶는다. */}
      <View style={styles.firstPiece} wrap={false}>
        <SectionTitle {...buildGuideTitle(procedureLabel, guide.totalSteps)} />
        <Text style={[styles.caption, { marginBottom: 14 }]}>
          {guide.totalPeriodHint ? `예상 기간 · ${guide.totalPeriodHint}` : ""}
        </Text>
        <GuideRow {...firstRow} />
      </View>
      <FlowBody>
        {remainingRows.map((row, index) => (
          <GuideRow key={index} {...row} />
        ))}
        {/* 안내 문구만 다음 쪽으로 넘어가지 않도록 마지막 줄과 한 덩어리로 묶는다. */}
        <View style={styles.lastPiece} wrap={false}>
          {lastRow ? <GuideRow {...lastRow} /> : null}
          <Text style={styles.note}>{REFERENCE_NOTICE.guide}</Text>
        </View>
      </FlowBody>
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
          <View style={styles.halves} wrap={false} minPresenceAhead={IGNORE_CARD_GAP}>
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
