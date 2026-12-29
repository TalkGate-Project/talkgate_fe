"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import BaseModal from "@/components/common/BaseModal";
import AsyncButton from "@/components/common/AsyncButton";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { savePdfFile } from "./savePdfFile";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  /** 참조가 바뀌면 생성 결과를 받지 못하므로 useCallback으로 고정해서 넘긴다. */
  createFile: () => Promise<File>;
};

// 저장/공유 성공 후 모달을 닫기 전, 사용자가 결과를 눈으로 확인할 시간. 실제 사용자 클릭
// 안에서 호출되는 동작 뒤에만 쓰므로(자동 트리거 아님) 팝업 차단 등과는 무관하다.
const AUTO_CLOSE_DELAY_MS = 900;

function formatFileSize(bytes: number): string {
  const megabytes = bytes / 1024 / 1024;
  return megabytes >= 0.1 ? `${megabytes.toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;
}

export default function MobilePdfDownloadModal({
  open,
  onClose,
  title,
  createFile,
}: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [generating, setGenerating] = useState(false);
  const [generationFailed, setGenerationFailed] = useState(false);
  const [generationAttempt, setGenerationAttempt] = useState(0);
  const [sharing, setSharing] = useState(false);
  const [shareFailed, setShareFailed] = useState(false);
  const generationPromiseRef = useRef<Promise<File> | null>(null);

  const canShareFile = useMemo(() => {
    if (!file) return false;
    if (typeof window.navigator.share !== "function") return false;
    if (typeof window.navigator.canShare !== "function") return false;

    try {
      return window.navigator.canShare({ files: [file] });
    } catch {
      return false;
    }
  }, [file]);

  useEffect(() => {
    if (open) return;
    generationPromiseRef.current = null;
    setFile(null);
    setGenerating(false);
    setGenerationFailed(false);
    setSharing(false);
    setShareFailed(false);
  }, [open]);

  useEffect(() => {
    if (!open || generationPromiseRef.current) return;

    let cancelled = false;
    setGenerating(true);
    setGenerationFailed(false);

    const promise = createFile();
    generationPromiseRef.current = promise;

    promise
      .then((createdFile) => {
        if (cancelled) return;
        setFile(createdFile);
      })
      .catch((error) => {
        console.error("Failed to create debt relief PDF:", error);
        if (cancelled) return;
        generationPromiseRef.current = null;
        setGenerationFailed(true);
      })
      .finally(() => {
        if (!cancelled) setGenerating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, createFile, generationAttempt]);

  if (!open) return null;

  const retryGeneration = () => {
    generationPromiseRef.current = null;
    setGenerationFailed(false);
    setFile(null);
    setGenerationAttempt((previous) => previous + 1);
  };

  const handleSave = () => {
    if (!file) return;
    savePdfFile(file);
    window.setTimeout(onClose, AUTO_CLOSE_DELAY_MS);
  };

  const handleShare = async () => {
    if (!file) return;
    setSharing(true);
    setShareFailed(false);

    // 삼성인터넷 등 일부 브라우저는 canShare가 true를 줘도 실제 공유 시트가 뜨지 않고
    // share()가 resolve도 reject도 안 하는 경우가 있다(2026-09-01 실기기 확인). 그런 경우
    // 버튼이 "공유 중..."에 영원히 멈추지 않도록 일정 시간 뒤 조용히 원상태로 되돌린다 —
    // 진짜 실패로 단정하지는 않는다(사용자가 아직 공유 시트에서 고르는 중일 수도 있어서).
    const silentTimeout = window.setTimeout(() => setSharing(false), 15_000);

    try {
      await window.navigator.share({ files: [file] });
      window.clearTimeout(silentTimeout);
      window.setTimeout(onClose, AUTO_CLOSE_DELAY_MS);
    } catch (error) {
      window.clearTimeout(silentTimeout);
      const errorName =
        error && typeof error === "object" && "name" in error
          ? String((error as { name?: unknown }).name)
          : "";
      setSharing(false);
      if (errorName === "AbortError") return;

      console.error("Failed to share debt relief PDF:", error);
      setShareFailed(true);
    }
  };

  return (
    <BaseModal
      onClose={onClose}
      ariaLabel={`${title} 다운로드`}
      overlayClassName="bg-black/30 dark:bg-[#000000CC]"
      disableAutoContainerSizing
      positionerClassName="absolute inset-0 flex items-end justify-center md:items-center md:p-4"
      containerClassName="w-full rounded-t-[16px] bg-card px-6 pb-[calc(24px+env(safe-area-inset-bottom))] pt-5 dark:bg-neutral-10 md:max-w-[420px] md:rounded-[16px] md:pb-6"
    >
      <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-neutral-30 md:hidden" />
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-[18px] font-semibold leading-[24px] text-foreground">
            {title}
          </h2>
          <p className="mt-1 text-[14px] leading-[20px] text-muted-foreground">
            PDF 파일을 공유하거나 기기에 저장할 수 있어요.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="닫기"
          className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full text-neutral-70 hover:bg-neutral-10"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
            <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="mt-6 rounded-[12px] bg-neutral-10 px-4 py-5 dark:bg-neutral-20">
        {generationFailed ? (
          <div className="text-center">
            <p className="text-[15px] font-semibold text-foreground">PDF를 만들지 못했어요.</p>
            <p className="mt-1 text-[13px] text-muted-foreground">잠시 후 다시 시도해주세요.</p>
            <button
              type="button"
              onClick={retryGeneration}
              className="mt-4 h-10 cursor-pointer rounded-[8px] border border-border bg-card px-4 text-[14px] font-semibold text-foreground"
            >
              다시 시도
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[8px] bg-card text-primary-60 dark:bg-neutral-10">
              {generating ? (
                <LoadingSpinner size="lg" variant="primary" />
              ) : (
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
                  <path d="M6 2.75h6.5L17 7.25v12H6v-16.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                  <path d="M12.5 2.75v4.5H17M8.5 12h5M8.5 15h5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[14px] font-semibold text-foreground">
                {file ? file.name : "PDF를 만들고 있어요"}
              </p>
              <p className="mt-0.5 text-[12px] text-muted-foreground">
                {file ? `${formatFileSize(file.size)} · PDF` : "잠시만 기다려주세요."}
              </p>
            </div>
          </div>
        )}
      </div>

      {shareFailed ? (
        <p className="mt-3 text-center text-[13px] text-danger-40">
          공유하지 못했습니다. 잠시 후 다시 시도하거나 기기에 저장해주세요.
        </p>
      ) : file && !canShareFile ? (
        <p className="mt-3 text-center text-[13px] text-muted-foreground">
          이 브라우저에서는 공유하기를 지원하지 않아요. 저장하기를 이용해주세요.
        </p>
      ) : null}

      <div className="mt-5 flex flex-col gap-2">
        <AsyncButton
          variant="primary"
          size="lg"
          fullWidth
          loading={sharing}
          loadingText="공유 중..."
          disabled={!file || !canShareFile}
          onClick={handleShare}
        >
          공유하기
        </AsyncButton>
        <button
          type="button"
          onClick={handleSave}
          disabled={!file}
          className="h-12 w-full cursor-pointer rounded-[5px] border border-border bg-card text-[15px] font-semibold text-foreground hover:bg-neutral-10 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-neutral-30"
        >
          저장하기
        </button>
      </div>
    </BaseModal>
  );
}
