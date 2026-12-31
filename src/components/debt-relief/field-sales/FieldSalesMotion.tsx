import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView, useReducedMotion, type Variants } from "framer-motion";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
/** 화면 아래쪽에 살짝 걸친 정도로는 시작하지 않아 스크롤하면서 연출이 보이게 한다. */
const IN_VIEW_OPTIONS = { once: true, margin: "0px 0px -12% 0px" } as const;
const COUNT_DURATION_SECONDS = 1.3;

const CARD_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 48 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: EASE_OUT, staggerChildren: 0.09, delayChildren: 0.15 },
  },
};

/** 첫 카드가 화면에서 벗어나면 상단 바에 요약을 띄울 수 있도록 알린다. */
export function useHeroVisibility(onVisibilityChange: (isVisible: boolean) => void) {
  const sectionRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!sectionRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => onVisibilityChange(entry.isIntersecting),
      { rootMargin: "-120px 0px 0px 0px" }
    );
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, [onVisibilityChange]);
  return sectionRef;
}

/** SectionCard 안에서 순서대로 올라오는 항목 */
export const RISE_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE_OUT } },
};

/** SectionCard 안에서 왼쪽부터 차오르는 막대 */
export const FILL_VARIANTS: Variants = {
  hidden: { scaleX: 0 },
  visible: { scaleX: 1, transition: { duration: 1.1, ease: EASE_OUT } },
};

/** 화면에 들어올 때 나타나는 카드. 안쪽 요소는 variants만 지정하면 카드와 함께 움직인다. */
export function SectionCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, IN_VIEW_OPTIONS);
  return (
    // 등장 전 카드는 아래로 밀려 있어, 움직이지 않는 바깥 상자로 화면 진입을 판단한다.
    <div ref={ref} className="h-full min-w-0">
      <motion.section
        variants={CARD_VARIANTS}
        initial="hidden"
        animate={isInView ? "visible" : "hidden"}
        className={`min-w-0 rounded-[24px] bg-card p-6 md:p-8 ${className}`}
      >
        {children}
      </motion.section>
    </div>
  );
}

/** 화면에 들어오면 from에서 value까지 움직이고, 이후 value가 바뀌면 직전 값에서 이어서 움직인다. */
export function AnimatedNumber({
  value,
  from = 0,
  isReady = true,
  format,
}: {
  value: number;
  from?: number;
  /** 늦게 등장하는 카드 안에서 숫자가 먼저 움직이지 않도록 시작을 미룰 때 false */
  isReady?: boolean;
  format: (value: number) => string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  // 화면 끝에 걸쳐 멈췄을 때 시작값이 실제 금액처럼 읽히지 않도록 보이는 즉시 시작한다.
  const isInView = useInView(ref, { once: true });
  const prefersReducedMotion = useReducedMotion();
  const latestRef = useRef(from);
  const [displayed, setDisplayed] = useState(from);

  useEffect(() => {
    if (!isInView || !isReady || prefersReducedMotion) return;
    const controls = animate(latestRef.current, value, {
      duration: COUNT_DURATION_SECONDS,
      ease: EASE_OUT,
      onUpdate: (latest) => {
        latestRef.current = latest;
        setDisplayed(latest);
      },
      // 마지막 프레임의 소수 오차 없이 실제 값으로 끝낸다.
      onComplete: () => setDisplayed(value),
    });
    return () => controls.stop();
  }, [isInView, isReady, prefersReducedMotion, value]);

  return (
    <span ref={ref}>
      <span className="sr-only">{format(value)}</span>
      <span aria-hidden className="tabular-nums">
        {format(prefersReducedMotion ? value : displayed)}
      </span>
    </span>
  );
}
