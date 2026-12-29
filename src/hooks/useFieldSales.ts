"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useMyMember } from "@/hooks/useMyMember";
import { useSelectedProjectId } from "@/hooks/useSelectedProjectId";
import { AnalysisService } from "@/services/analysis";
import { buildProcedureGuide } from "@/services/debtRelief";
import { normalizeProcedureType } from "@/types/analysis";
import type { ProcedureGuide, RecommendedProcedure } from "@/types/debtRelief";

// 절차 단계 안내는 거의 바뀌지 않는 마스터 데이터다.
const PROCEDURE_GUIDE_STALE_TIME = 24 * 60 * 60 * 1000;

/** 외부영업자용 화면 열람 권한. 총관리자·부관리자는 서버가 항상 true로 내려준다. */
export function useFieldSalesAccess() {
  const [projectId, projectReady] = useSelectedProjectId();
  const { member, error } = useMyMember(projectId);
  return {
    canView: member?.canViewFieldSales === true,
    ready: projectReady && (member !== null || error !== null),
  };
}

export function useFieldSalesAnalysis(analysisId: string, enabled: boolean) {
  const [projectId] = useSelectedProjectId();
  return useQuery({
    queryKey: ["analysis", "field-sales", projectId, analysisId],
    queryFn: async () => {
      const response = await AnalysisService.fieldSales(Number(analysisId), projectId as string);
      return response.data.data;
    },
    enabled: enabled && Boolean(projectId),
    // 상담 직전에 변제 계획을 조정하는 경우가 있어 진입할 때마다 최신 값을 받는다.
    staleTime: 0,
  });
}

/** 고객의 진행 상태와 무관한 절차별 단계 안내. 실패해도 나머지 화면은 보여야 하므로 guide만 null이 된다. */
export function useProcedureGuide(procedure: RecommendedProcedure | null): {
  guide: ProcedureGuide | null;
  settled: boolean;
} {
  const [projectId] = useSelectedProjectId();
  const { data, isPending } = useQuery({
    queryKey: ["analysis", "procedure-guides", projectId],
    queryFn: async () => (await AnalysisService.procedures(projectId as string)).data.data,
    enabled: Boolean(projectId) && procedure !== null,
    staleTime: PROCEDURE_GUIDE_STALE_TIME,
  });
  const guide = useMemo(() => {
    const master = data?.find((item) => normalizeProcedureType(item.procedure) === procedure);
    return master ? buildProcedureGuide(master, null) : null;
  }, [data, procedure]);
  return { guide, settled: !isPending };
}
