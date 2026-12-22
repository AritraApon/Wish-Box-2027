"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { cn } from "@/lib/cn";
import { playSound } from "@/lib/sounds";

const MAX_DODGES = 5;
const WIGGLE_MS = 650;
const BOX_EDGE = 10;
const MIN_JUMP_DISTANCE = 44;
const POINTER_CLEARANCE = 92;
const APPROACH_DISTANCE = 44;
const POINTER_COOLDOWN_MS = 220;

const DODGE_LINES = [
  "এই এই! এত সহজে ধরা দেব না!",
  "হারে হারে! আমি তো পালানোর রাজা!",
  "একটু তাড়াতাড়ি করো, আমার তো সময় নেই!",
  "এবার বুঝি ধরতে পেরেছ? না, ভুল করেছ!",
  "উফ! আর পারছি না—এবার তাহলে খুলেই ফেলি!",
] as const;

const INITIAL_LINE = "বক্সটা ধরো তো! সাবধান, ও পালিয়ে বেড়ায়।";
const REDUCED_INITIAL_LINE = "বক্সটা খুলতে চাপ দাও!";
const OPEN_LINE = "বাঃ! বক্স খুলে গেছে—নাও তোমার উইশ!";

type Phase = "playing" | "wiggling" | "opened";
type Point = { x: number; y: number };
type Bounds = { minX: number; maxX: number; minY: number; maxY: number };

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return reduced;
}

/** Travel area in arena coordinates, limited to the visible part of the viewport. */
function getBounds(stage: HTMLElement, box: HTMLElement): Bounds {
  const stageRect = stage.getBoundingClientRect();
  const boxWidth = box.offsetWidth;
  const boxHeight = box.offsetHeight;

  const stageMinX = BOX_EDGE;
  const stageMaxX = Math.max(BOX_EDGE, stage.clientWidth - boxWidth - BOX_EDGE);
  const stageMinY = BOX_EDGE;
  const stageMaxY = Math.max(BOX_EDGE, stage.clientHeight - boxHeight - BOX_EDGE);

  const visibleLeft = Math.max(stageRect.left, 0) + BOX_EDGE;
  const visibleRight = Math.min(stageRect.right, window.innerWidth) - BOX_EDGE;
  const visibleTop = Math.max(stageRect.top, 0) + BOX_EDGE;
  const visibleBottom = Math.min(stageRect.bottom, window.innerHeight) - BOX_EDGE;

  const minX = Math.max(stageMinX, visibleLeft - stageRect.left);
  const maxX = Math.min(stageMaxX, visibleRight - stageRect.left - boxWidth);
  const minY = Math.max(stageMinY, visibleTop - stageRect.top);
  const maxY = Math.min(stageMaxY, visibleBottom - stageRect.top - boxHeight);

  if (maxX < minX || maxY < minY) {
    return { minX: stageMinX, maxX: stageMaxX, minY: stageMinY, maxY: stageMaxY };
  }
  return { minX, maxX, minY, maxY };
}

function clampToBounds(point: Point, bounds: Bounds): Point {
  return {
    x: Math.min(Math.max(point.x, bounds.minX), bounds.maxX),
    y: Math.min(Math.max(point.y, bounds.minY), bounds.maxY),
  };
}

function centerOf(bounds: Bounds): Point {
  return { x: (bounds.minX + bounds.maxX) / 2, y: (bounds.minY + bounds.maxY) / 2 };
}

/** Picks a fresh spot away from the current one and, when known, away from the pointer. */
function pickSpot(
  stage: HTMLElement,
  box: HTMLElement,
  current: Point,
  pointer?: Point,
): Point {
  const bounds = getBounds(stage, box);
  const stageRect = stage.getBoundingClientRect();
  const width = bounds.maxX - bounds.minX;
  const height = bounds.maxY - bounds.minY;

  let best = clampToBounds(current, bounds);
  let bestScore = Number.NEGATIVE_INFINITY;

  for (let attempt = 0; attempt < 24; attempt += 1) {
    const candidate = {
      x: bounds.minX + Math.random() * width,
      y: bounds.minY + Math.random() * height,
    };
    const jumpDistance = Math.hypot(candidate.x - current.x, candidate.y - current.y);
    const pointerDistance = pointer
      ? Math.hypot(
          stageRect.left + candidate.x + box.offsetWidth / 2 - pointer.x,
          stageRect.top + candidate.y + box.offsetHeight / 2 - pointer.y,
        )
      : Number.POSITIVE_INFINITY;

    if (jumpDistance >= MIN_JUMP_DISTANCE && pointerDistance >= POINTER_CLEARANCE) {
      return candidate;
    }

    const score = Math.min(jumpDistance, 140) + Math.min(pointerDistance, 160);
    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  return best;
}

export type GiftBoxProps = {
  /** Called once the lid has popped open. */
  onOpened?: () => void;
};

export function GiftBox({ onOpened }: GiftBoxProps) {
  const prefersReducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("playing");
  const [dodges, setDodges] = useState(0);
  const [lineIndex, setLineIndex] = useState(-1);
  const [position, setPosition] = useState<Point | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLButtonElement>(null);
  const lastPointerDodgeRef = useRef(0);
  const onOpenedRef = useRef(onOpened);

  useEffect(() => {
    onOpenedRef.current = onOpened;
  });

  // Start centred and stay inside the arena (and on screen) when the layout changes.
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const box = boxRef.current;
    if (!stage || !box) return;

    const place = () => {
      const bounds = getBounds(stage, box);
      setPosition((previous) => (previous ? clampToBounds(previous, bounds) : centerOf(bounds)));
    };

    place();
    const observer = new ResizeObserver(place);
    observer.observe(stage);
    window.addEventListener("resize", place);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
    };
  }, []);

  // After the fifth dodge the box stops, wiggles, then opens by itself.
  useEffect(() => {
    if (phase !== "wiggling") return;
    const timer = window.setTimeout(() => {
      playSound("boxOpen");
      setPhase("opened");
      setLineIndex(MAX_DODGES);
      onOpenedRef.current?.();
    }, WIGGLE_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  function openNow() {
    playSound("boxOpen");
    setPhase("opened");
    setLineIndex(MAX_DODGES);
    onOpenedRef.current?.();
  }

  function dodge(pointer?: Point) {
    if (phase !== "playing") return;
    const stage = stageRef.current;
    const box = boxRef.current;
    const nextDodges = Math.min(MAX_DODGES, dodges + 1);

    if (stage && box) {
      const current = position ?? centerOf(getBounds(stage, box));
      setPosition(pickSpot(stage, box, current, pointer));
    }
    setDodges(nextDodges);
    setLineIndex(nextDodges - 1);

    playSound("dodge");
    if (nextDodges >= MAX_DODGES) {
      setPhase("wiggling");
    }
  }

  function handleActivate() {
    if (phase !== "playing") return;
    if (prefersReducedMotion) {
      openNow();
      return;
    }
    dodge();
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch") return;
    if (prefersReducedMotion || phase !== "playing") return;

    const box = boxRef.current;
    if (!box) return;

    const now = performance.now();
    if (now - lastPointerDodgeRef.current < POINTER_COOLDOWN_MS) return;

    const rect = box.getBoundingClientRect();
    const dx =
      event.clientX < rect.left
        ? rect.left - event.clientX
        : event.clientX > rect.right
          ? event.clientX - rect.right
          : 0;
    const dy =
      event.clientY < rect.top
        ? rect.top - event.clientY
        : event.clientY > rect.bottom
          ? event.clientY - rect.bottom
          : 0;

    if (Math.hypot(dx, dy) <= APPROACH_DISTANCE) {
      lastPointerDodgeRef.current = now;
      dodge({ x: event.clientX, y: event.clientY });
    }
  }

  const line =
    lineIndex < 0
      ? prefersReducedMotion
        ? REDUCED_INITIAL_LINE
        : INITIAL_LINE
      : lineIndex < MAX_DODGES
        ? DODGE_LINES[lineIndex]
        : OPEN_LINE;

  const boxLabel =
    phase === "opened"
      ? "খোলা উপহারের বাক্স"
      : phase === "wiggling"
        ? "উপহারের বাক্স খুলছে"
        : prefersReducedMotion
          ? "উপহারের বাক্স — খুলতে চাপ দাও"
          : "উপহারের বাক্স — ধরতে চেষ্টা করো";

  const style: CSSProperties = position
    ? { transform: `translate3d(${position.x}px, ${position.y}px, 0)`, visibility: "visible" }
    : { visibility: "hidden" };

  return (
    <section aria-label="উপহারের বাক্স" className="flex flex-col">
      <div className="overflow-hidden rounded-[1.75rem] border-2 border-rani/35 bg-night/55">
        <div className="flex min-h-16 items-center justify-center px-4 py-2.5 text-center">
          <p
            id="gift-status"
            role="status"
            aria-live="polite"
            className="text-base font-semibold leading-snug text-milk"
          >
            {line}
          </p>
        </div>

        <div
          ref={stageRef}
          data-gift-stage=""
          onPointerMove={handlePointerMove}
          className="relative h-[clamp(190px,33dvh,280px)] overflow-hidden border-t border-milk/10 bg-[radial-gradient(90%_80%_at_50%_40%,rgba(255,61,129,0.16),transparent_72%)]"
        >
          <button
            ref={boxRef}
            type="button"
            data-gift-box=""
            data-phase={phase}
            data-dodges={dodges}
            aria-label={boxLabel}
            aria-describedby="gift-status"
            onClick={handleActivate}
            disabled={phase === "opened"}
            style={style}
            className={cn(
              "gift-box absolute left-0 top-0 z-10 flex h-[92px] w-[84px] touch-manipulation items-center justify-center rounded-2xl",
              "transition-transform duration-200 ease-out motion-reduce:transition-none",
              "focus-visible:outline-3 focus-visible:outline-offset-[6px] focus-visible:outline-milk",
              "disabled:cursor-default",
            )}
          >
            <svg
              viewBox="0 0 120 132"
              aria-hidden="true"
              focusable="false"
              className="gift-art pointer-events-none h-full w-full overflow-visible drop-shadow-[0_7px_2px_rgba(12,7,40,0.4)]"
            >
              <ellipse cx="60" cy="123" rx="42" ry="6.5" fill="#0c0728" opacity="0.5" />

              {/* pink box body with marigold ribbons */}
              <rect x="14" y="54" width="92" height="66" rx="10" fill="#FF3D81" />
              <rect x="18" y="58" width="6" height="58" rx="3" fill="#ff86ad" opacity="0.5" />
              <rect x="96" y="58" width="6" height="58" rx="3" fill="#b3175a" opacity="0.3" />
              <rect x="14" y="78" width="92" height="12" fill="#FFB627" />
              <rect x="14" y="78" width="92" height="3" fill="#ffd166" opacity="0.7" />
              <rect x="51" y="54" width="18" height="66" fill="#FFB627" />
              <rect x="51" y="78" width="18" height="12" fill="#FFB627" />
              <rect x="55" y="54" width="4" height="66" fill="#ffd166" opacity="0.7" />
              <circle cx="30" cy="104" r="2.5" fill="#fff8ff" opacity="0.45" />
              <circle cx="90" cy="64" r="2.5" fill="#fff8ff" opacity="0.45" />

              {/* lid, ribbon and bow: lifts off on open */}
              <g className="gift-lid">
                <rect x="8" y="38" width="104" height="24" rx="8" fill="#ff4d8d" />
                <rect x="14" y="41" width="92" height="4" rx="2" fill="#ff86ad" opacity="0.65" />
                <rect x="8" y="56" width="104" height="5" rx="2.5" fill="#b3175a" opacity="0.3" />
                <rect x="51" y="38" width="18" height="24" fill="#FFB627" />
                <rect x="55" y="38" width="4" height="24" fill="#ffd166" opacity="0.7" />
                <path d="M60 40 C48 24 31 21 31 33 C31 43 47 46 60 40 Z" fill="#FFB627" />
                <path d="M60 40 C72 24 89 21 89 33 C89 43 73 46 60 40 Z" fill="#FFB627" />
                <path
                  d="M60 40 C54 32 44 28 37 31"
                  fill="none"
                  stroke="#e59300"
                  strokeOpacity="0.6"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M60 40 C66 32 76 28 83 31"
                  fill="none"
                  stroke="#e59300"
                  strokeOpacity="0.6"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle cx="60" cy="40" r="6" fill="#ffd166" />
              </g>

              {/* sparkles appear with the lid pop */}
              <g className="gift-sparkles">
                <path d="M20 22 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 z" fill="#FFB627" />
                <path
                  d="M100 18 l2.4 5.6 5.6 2.4 -5.6 2.4 -2.4 5.6 -2.4 -5.6 -5.6 -2.4 5.6 -2.4 z"
                  fill="#fff8ff"
                />
                <circle cx="60" cy="11" r="3" fill="#2ee6c5" />
              </g>
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}
