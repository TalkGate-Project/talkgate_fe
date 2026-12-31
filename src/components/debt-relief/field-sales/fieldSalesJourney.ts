import { formatExactDebtWon } from "./fieldSalesMetrics";
import type { DebtProjection } from "./fieldSalesProjection";

// 첫 카드 그래프의 모양. 화면과 PDF가 같은 그림을 그리도록 좌표를 여기서만 계산한다.

/** 그래프 안에서 "지금" 지점과 완료 지점의 가로 위치 (%). "지금" 왼쪽은 감면으로 내려앉는 곡선 자리다. */
export const START_X = 17;
export const END_X = 97;
/** 가장 큰 금액이 놓이는 높이와 0원 높이 (%) */
const TOP_Y = 6;
const BOTTOM_Y = 98;
// 선 높이는 금액의 정확한 비율이 아니다. 기존 채무에는 이자가 계속 붙고 조정 후에는 붙지 않는 차이가 보이도록,
// "지금"에서는 좁게 시작해 완료로 갈수록 두 선을 벌린다. 금액은 항상 글자로 함께 보여준다.
/** 원금이 놓이는 가장 낮은 높이 (%) */
const MAX_PRINCIPAL_Y = 30;
/** 기존 금액이 줄어드는 경우에 완료 시점까지 내려가는 최대 폭 (%) */
const MAX_UNADJUSTED_FALL = 8;
/** "지금"에서 두 선이 벌어지는 간격의 범위 (%) */
const MIN_REDUCTION_HEIGHT = 22;
const MAX_REDUCTION_HEIGHT = 38;
/** 시점 표시는 가운데에 최대 4개, 완료 시점과는 글자가 겹치지 않을 만큼 띄운다 */
const MAX_YEAR_MARKS = 4;
const YEAR_STEPS = [1, 2, 3, 5];
const LAST_YEAR_MARK_RATIO = 0.8;

/** 금액 라벨의 항목명. 어느 쪽인지("기존"·"탕감 후")는 이어 읽히지 않도록 떼어서 적는다. */
export const BALANCE_TITLE = "남은 채무";
export const UNADJUSTED_NAME = "기존";

/** 원금 감면이 없는 절차에는 "탕감"이라는 말을 쓰지 않는다. */
export function getAdjustedName(dropWon: number): string {
  return dropWon > 0 ? "탕감 후" : "조정 후";
}

export function formatBalance(won: number): string {
  return won < 5_000 ? "0원" : formatExactDebtWon(won);
}

/** 라벨에서 단위("만원"·"원")만 작게 보여주기 위해 금액과 끝 단위를 나눈다. */
export function splitBalanceUnit(text: string): { amount: string; unit: string } {
  const unit = text.match(/[^\d]+$/)?.[0] ?? "";
  return { amount: text.slice(0, text.length - unit.length), unit };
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
  const maxWon = Math.max(principalWon, adjusted[0], ...(unadjusted ?? []));
  const startX = (START_X / 100) * width;
  const endX = (END_X / 100) * width;
  const bottomY = (BOTTOM_Y / 100) * height;
  const topY = (TOP_Y / 100) * height;
  const toX = (month: number) => startX + (month / months) * (endX - startX);
  const dropWon = principalWon - adjusted[0];
  const hasDrop = dropWon > 0;

  const principalY = Math.min(
    bottomY - (principalWon / maxWon) * (bottomY - topY),
    (MAX_PRINCIPAL_Y / 100) * height,
  );
  const toNaturalY = (won: number) => bottomY - (won / principalWon) * (bottomY - principalY);
  const unadjustedEndWon = unadjusted ? unadjusted[months] : principalWon;
  // 기존 금액이 많이 줄어드는 경우에도 정해 둔 폭만큼만 내려가도록 선 전체를 눌러 그린다.
  const maxFall = (MAX_UNADJUSTED_FALL / 100) * height;
  const flatten = maxFall / Math.max(maxFall, toNaturalY(unadjustedEndWon) - principalY);
  const toUnadjustedY = (won: number) =>
    won > principalWon
      ? principalY - ((won - principalWon) / (maxWon - principalWon)) * (principalY - topY)
      : principalY + (toNaturalY(won) - principalY) * flatten;
  const reductionHeight = Math.min(
    (MAX_REDUCTION_HEIGHT / 100) * height,
    Math.max((MIN_REDUCTION_HEIGHT / 100) * height, toNaturalY(adjusted[0]) - principalY),
  );
  const buildAdjustedStartY = () => {
    if (!hasDrop) return toUnadjustedY(adjusted[0]);
    return adjusted[0] > 0 ? principalY + reductionHeight : bottomY;
  };
  const adjustedStartY = buildAdjustedStartY();
  const toAdjustedY = (won: number) =>
    bottomY - (won / Math.max(1, adjusted[0])) * (bottomY - adjustedStartY);

  const toPath = (balances: number[], toY: (won: number) => number, fromMonth = 0) =>
    balances
      .slice(fromMonth)
      .map((won, index) => `L${toX(fromMonth + index)} ${toY(won)}`)
      .join(" ");

  const dropY = principalY + (adjustedStartY - principalY) * drop;

  // 곡선의 끝 기울기를 이어지는 선에 맞춰, 감면에서 변제로 꺾임 없이 넘어가게 한다.
  const slope = (bottomY - adjustedStartY) / (endX - startX);
  const easeX = startX * 0.5;
  const curveEndY = hasDrop ? Math.max(principalY, dropY - slope * easeX) : dropY;
  const dropCurve = `M0 ${principalY} C${easeX} ${principalY} ${easeX} ${curveEndY} ${startX} ${dropY}`;

  // 감면이 없는 선은 원금에서 평평하게 오다가 "지금"을 지나며 부드럽게 꺾인다.
  const bendMonth = Math.max(1, Math.round(months * 0.06));
  const toFlatStartPath = (balances: number[], toY: (won: number) => number) =>
    `M0 ${principalY} L${startX - 0.05 * width} ${principalY} Q${startX} ${principalY} ${toX(bendMonth)} ${toY(balances[bendMonth])} ${toPath(balances, toY, bendMonth)}`;

  const isAdjustedComplete = drop === 1 || dropWon === 0;
  const adjustedPath =
    dropWon === 0
      ? toFlatStartPath(adjusted, toAdjustedY)
      : `${dropCurve} ${isAdjustedComplete ? toPath(adjusted, toAdjustedY) : ""}`;

  return {
    toX,
    toAdjustedY,
    toUnadjustedY,
    startX,
    endX,
    bottomY,
    principalY,
    adjustedStartY,
    dropY,
    dropWon,
    /** 완료 시점에 조정 후 금액과 견주는 쪽의 높이 */
    comparisonEndY: toUnadjustedY(unadjustedEndWon),
    adjustedPath,
    adjustedAreaPath: `${adjustedPath} L${isAdjustedComplete ? endX : startX} ${bottomY} L0 ${bottomY} Z`,
    unadjustedPath: unadjusted ? toFlatStartPath(unadjusted, toUnadjustedY) : null,
  };
}
