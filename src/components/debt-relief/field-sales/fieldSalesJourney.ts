import { formatExactDebtWon } from "./fieldSalesMetrics";
import type { DebtProjection } from "./fieldSalesProjection";

// 첫 카드 그래프의 모양. 화면과 PDF가 같은 그림을 그리도록 좌표를 여기서만 계산한다.

/** 그래프 안에서 "지금" 지점과 완료 지점의 가로 위치 (%). "지금" 왼쪽은 감면으로 내려앉는 곡선 자리다. */
export const START_X = 17;
export const END_X = 97;
/** 가장 큰 금액이 놓이는 높이와 0원 높이 (%) */
const TOP_Y = 6;
const BOTTOM_Y = 98;
/** 위아래 간격이 이보다 얇으면(%) 그 사이에 감면 글자를 넣을 자리가 없다 */
const MIN_REDUCTION_HEIGHT = 28;
/** 조정 후 선이 이보다 아래에서(%) 시작하면 선 아래에 감면 글자를 넣을 자리가 없다 */
const MAX_START_Y_FOR_BELOW = 55;
/** 시점 표시는 가운데에 최대 4개, 완료 시점과는 글자가 겹치지 않을 만큼 띄운다 */
const MAX_YEAR_MARKS = 4;
const YEAR_STEPS = [1, 2, 3, 5];
const LAST_YEAR_MARK_RATIO = 0.8;

export function formatBalance(won: number): string {
  return won < 5_000 ? "0원" : formatExactDebtWon(won);
}

export type TimeMark = { month: number; label: string };

export function listTimeMarks(months: number): TimeMark[] {
  const years = months / 12;
  const step =
    YEAR_STEPS.find((candidate) => years / candidate <= MAX_YEAR_MARKS + 1) ??
    YEAR_STEPS[YEAR_STEPS.length - 1];
  const marks: TimeMark[] = [{ month: 0, label: "지금" }];
  for (let year = step; (year * 12) / months <= LAST_YEAR_MARK_RATIO; year += step) {
    marks.push({ month: year * 12, label: `${year}년 뒤` });
  }
  return [...marks, { month: months, label: "완료" }];
}

/** 감면 글자를 놓는 자리. 두 선 사이가 좁으면 선이 지나지 않는 왼쪽 아래나 왼쪽 위에 둔다. */
export type ReductionPlacement = "between" | "below" | "above";

function resolveReductionPlacement(principalY: number, adjustedStartY: number): ReductionPlacement {
  if (adjustedStartY - principalY >= MIN_REDUCTION_HEIGHT) return "between";
  return adjustedStartY <= MAX_START_Y_FOR_BELOW ? "below" : "above";
}

/**
 * drop은 원금 감면이 반영된 정도(0~1). 1이 되기 전에는 "지금"까지의 곡선만 그린다.
 * 좌표는 width × height 상자 기준이며, 기본값이면 그대로 %로 쓸 수 있다.
 */
export function buildJourneyGeometry(
  projection: DebtProjection,
  drop = 1,
  { width, height }: { width: number; height: number } = { width: 100, height: 100 },
) {
  const { months, principalWon, adjusted, unadjusted } = projection;
  const maxWon = Math.max(principalWon, ...(unadjusted ?? []));
  const startX = (START_X / 100) * width;
  const endX = (END_X / 100) * width;
  const bottomY = (BOTTOM_Y / 100) * height;
  const plotHeight = ((BOTTOM_Y - TOP_Y) / 100) * height;
  const toX = (month: number) => startX + (month / months) * (endX - startX);
  const toY = (won: number) => bottomY - (won / maxWon) * plotHeight;
  const toPath = (balances: number[], fromMonth = 0) =>
    balances
      .slice(fromMonth)
      .map((won, index) => `L${toX(fromMonth + index)} ${toY(won)}`)
      .join(" ");

  const principalY = toY(principalWon);
  const adjustedStartY = toY(adjusted[0]);
  const dropY = principalY + (adjustedStartY - principalY) * drop;
  const dropWon = principalWon - adjusted[0];

  // 곡선의 끝 기울기를 이어지는 선에 맞춰, 감면에서 변제로 꺾임 없이 넘어가게 한다.
  const slope = (bottomY - adjustedStartY) / (endX - startX);
  const easeX = startX * 0.5;
  const dropCurve = `M0 ${principalY} C${easeX} ${principalY} ${easeX} ${Math.max(principalY, dropY - slope * easeX)} ${startX} ${dropY}`;

  // 감면이 없는 선은 원금에서 평평하게 오다가 "지금"을 지나며 부드럽게 꺾인다.
  const bendMonth = Math.max(1, Math.round(months * 0.06));
  const toFlatStartPath = (balances: number[]) =>
    `M0 ${principalY} L${startX - 0.05 * width} ${principalY} Q${startX} ${principalY} ${toX(bendMonth)} ${toY(balances[bendMonth])} ${toPath(balances, bendMonth)}`;

  const isAdjustedComplete = drop === 1 || dropWon <= 0;
  const adjustedPath =
    dropWon > 0
      ? `${dropCurve} ${isAdjustedComplete ? toPath(adjusted) : ""}`
      : toFlatStartPath(adjusted);

  return {
    toX,
    toY,
    startX,
    endX,
    bottomY,
    principalY,
    adjustedStartY,
    dropY,
    dropWon,
    reductionPlacement: resolveReductionPlacement(
      (principalY / height) * 100,
      (adjustedStartY / height) * 100,
    ),
    adjustedPath,
    adjustedAreaPath: `${adjustedPath} L${isAdjustedComplete ? endX : startX} ${bottomY} L0 ${bottomY} Z`,
    unadjustedPath: unadjusted ? toFlatStartPath(unadjusted) : null,
  };
}
