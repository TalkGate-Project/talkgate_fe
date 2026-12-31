import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const CYCLE_MS = 1200;

const HIDDEN_BELOW = { y: "0.8em", opacity: 0, filter: "blur(4px)" };
const SHOWN = {
  y: "0em",
  opacity: 1,
  filter: "blur(0px)",
  // 앞 문장이 완전히 사라지고 잠깐 비었다가 올라온다.
  transition: {
    y: { delay: 0.23, duration: 0.75, ease: [0.16, 1, 0.3, 1] },
    opacity: { delay: 0.23, duration: 0.4, ease: "linear" },
    filter: { delay: 0.23, duration: 0.2, ease: "easeOut" },
  },
} as const;
const HIDDEN_ABOVE = {
  y: "-0.4em",
  opacity: 0,
  filter: "blur(3px)",
  transition: { duration: 0.08, ease: "linear" },
} as const;

/** 문장이 번갈아 바뀌는 한 줄. 앞 문장이 흐려지며 사라지면 새 문장이 아래에서 올라오며 선명해진다. */
export default function FieldSalesRotatingText({
  sentences,
  className = "",
}: {
  sentences: string[];
  className?: string;
}) {
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setTurn((previous) => previous + 1), CYCLE_MS);
    return () => window.clearInterval(timer);
  }, []);

  const visibleTurns = turn === 0 ? [0] : [turn - 1, turn];
  return (
    <p className={className}>
      <span className="sr-only">{sentences.join(" · ")}</span>
      <span className="grid" aria-hidden>
        {/* 가장 긴 문장만큼 자리를 잡아 두어, 문장이 바뀌어도 아래 내용이 움직이지 않는다. */}
        {sentences.map((sentence) => (
          <span key={sentence} className="invisible col-start-1 row-start-1">
            {sentence}
          </span>
        ))}
        {visibleTurns.map((item) => (
          <motion.span
            key={item}
            className="col-start-1 row-start-1"
            initial={item === 0 ? false : HIDDEN_BELOW}
            animate={item === turn ? SHOWN : HIDDEN_ABOVE}
          >
            {sentences[item % sentences.length]}
          </motion.span>
        ))}
      </span>
    </p>
  );
}
