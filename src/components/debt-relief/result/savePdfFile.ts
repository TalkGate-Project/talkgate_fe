function isIosDevice(): boolean {
  const userAgent = window.navigator.userAgent || "";
  return (
    /iP(ad|hone|od)/i.test(window.navigator.platform) ||
    /iPhone|iPad|iPod/i.test(userAgent) ||
    (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1)
  );
}

// iOS Safari/Chrome는 <a download>를 신뢰할 수 없어 새 탭에 열어 자체 PDF 뷰어(저장·공유
// 아이콘 포함)를 쓰게 한다. 반드시 버튼 클릭 핸들러 안에서 동기적으로 호출해야 한다 — 비동기
// 완료 뒤 자동으로 부르면 팝업 차단(iOS)이나 자동 다운로드 차단(Android 크롬 계열)에 막힌다
// (2026-09-01 실기기 확인: 삼성인터넷만 자동 저장 성공, iOS 사파리/크롬은 모두 실패).
export function savePdfFile(file: File) {
  const url = URL.createObjectURL(file);
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);

  if (isIosDevice()) {
    window.open(url, "_blank");
    return;
  }

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = file.name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}
