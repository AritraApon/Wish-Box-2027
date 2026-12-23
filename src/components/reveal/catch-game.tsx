"use client";

import confetti from "canvas-confetti";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toBanglaNumber } from "@/lib/wish";
import { playSound } from "@/lib/sounds";

type Phase = "intro" | "playing" | "over";

type FallingKind = "digit" | "bomb";

type FallingItem = {
  id: number;
  kind: FallingKind;
  value: string; // "2" | "0" | "7" | "bomb"
  x: number;
  y: number;
  speed: number;
  size: number;
  rot: number;
  vr: number;
};

const GAME_SECONDS = 30;
const TARGET = ["2", "0", "2", "7"] as const;
const DIGITS = ["2", "0", "2", "7"] as const;
const BASE_FALL = 120; // px/s
const MAX_FALL = 280;
const BASE_SPAWN_MS = 720;
const MIN_SPAWN_MS = 340;
const BASKET_W = 84;
const BASKET_H = 38;
const BOMB_CHANCE = 0.22;

function pickDigit(): string {
  return DIGITS[Math.floor(Math.random() * DIGITS.length)];
}

function scoreTitle(score: number): string {
  if (score >= 250) return "লেজেন্ড কংগ্র্যাটস!";
  if (score >= 180) return "অসাধারণ চ্যাম্পিয়ন!";
  if (score >= 120) return "দারুণ খেলেছো!";
  if (score >= 70) return "ভালো স্কোর!";
  if (score >= 30) return "ভালো শুরু!";
  return "পরেরবার আরও ভালো হবে!";
}

function scoreLine(score: number): string {
  if (score >= 250) return "তোমার রিফ্লেক্স দেখে ২০২৭-ও তাক লেগে গেছে!";
  if (score >= 180) return "তুমি তো সত্যিই স্কোরের রাজা!";
  if (score >= 120) return "দারুণ réflex, খুব ভালো খেলেছো!";
  if (score >= 70) return "আর একটু চেষ্টা করলেই রেকর্ড ভাঙবে!";
  if (score >= 30) return "ভালো শুরু, আবার খেললে আরও বাড়বে!";
  return "চেষ্টা তো করেছো, এবার আবার চেষ্টা করো!";
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

type CatchGameProps = {
  /** Creator name shown on the challenge intro. */
  creatorName?: string;
  /** Creator's challenge score, when available. */
  creatorChallengeScore?: number | null;
  /** Start the game immediately without showing the internal intro screen. */
  skipIntro?: boolean;
  /** Called when the player finishes (optional). */
  onDone?: (score: number) => void;
};

export function Catch2027Game({ creatorName, creatorChallengeScore, skipIntro = false, onDone }: CatchGameProps) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_SECONDS);
  const [seqIndex, setSeqIndex] = useState(0);
  const [lastScore, setLastScore] = useState(0);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const runningRef = useRef(false);
  const scoreRef = useRef(0);
  const timeRef = useRef(GAME_SECONDS);
  const seqRef = useRef(0);
  const itemsRef = useRef<FallingItem[]>([]);
  const nextIdRef = useRef(1);
  const spawnAccRef = useRef(0);
  const lastTsRef = useRef(0);
  const basketXRef = useRef(0); // center x in CSS px
  const pointerActiveRef = useRef(false);
  const keysRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const dprRef = useRef(1);
  const sizeRef = useRef({ w: 0, h: 0 });
  const reducedMotionRef = useRef(false);
  const onDoneRef = useRef(onDone);
  const creatorScoreRef = useRef<number | null | undefined>(creatorChallengeScore);
  const hitFeedbackRef = useRef<{ text: string; kind: "bad" | "good"; ttl: number } | null>(null);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    creatorScoreRef.current = creatorChallengeScore;
  }, [creatorChallengeScore]);

  useEffect(() => {
    reducedMotionRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  const syncCanvasSize = useCallback(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const rect = wrap.getBoundingClientRect();
    const w = Math.max(280, Math.floor(rect.width));
    const maxH = window.innerWidth < 400 ? 360 : 440;
    const minH = window.innerWidth < 400 ? 260 : 320;
    const h = Math.max(minH, Math.floor(Math.min(maxH, Math.max(minH, window.innerHeight * 0.5))));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    dprRef.current = dpr;
    sizeRef.current = { w, h };
    const nextW = Math.floor(w * dpr);
    const nextH = Math.floor(h * dpr);
    if (canvas.width !== nextW || canvas.height !== nextH) {
      canvas.width = nextW;
      canvas.height = nextH;
    }
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // keep basket in bounds
    basketXRef.current = clamp(basketXRef.current || w / 2, BASKET_W / 2 + 6, w - BASKET_W / 2 - 6);
  }, []);

  const endGame = useCallback(() => {
    if (!runningRef.current) return;
    runningRef.current = false;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    const finalScore = scoreRef.current;
    const target = creatorScoreRef.current;
    if (typeof target === "number" && Number.isFinite(target) && finalScore > target) {
      playSound("victory");
    } else {
      playSound("gameOver");
    }
    setLastScore(finalScore);
    setScore(finalScore);
    setPhase("over");
    onDoneRef.current?.(finalScore);
  }, []);

  const spawnItem = useCallback((w: number, elapsed: number) => {
    const t = clamp(elapsed / GAME_SECONDS, 0, 1);
    const fall = BASE_FALL + (MAX_FALL - BASE_FALL) * t;
    const bomb = Math.random() < BOMB_CHANCE;
    const size = bomb ? 30 : 32;
    const x = 20 + Math.random() * Math.max(20, w - 40);
    const item: FallingItem = {
      id: nextIdRef.current++,
      kind: bomb ? "bomb" : "digit",
      value: bomb ? "bomb" : pickDigit(),
      x,
      y: -size,
      speed: fall * (0.9 + Math.random() * 0.3),
      size,
      rot: (Math.random() - 0.5) * 0.4,
      vr: (Math.random() - 0.5) * 1.2,
    };
    itemsRef.current.push(item);
  }, []);

  const burstConfetti = useCallback(() => {
    if (reducedMotionRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) {
      void confetti({ particleCount: 60, spread: 70, origin: { y: 0.7 } });
      return;
    }
    // confetti on the page (full screen) is fine and matches rest of app
    void confetti({
      particleCount: 80,
      spread: 75,
      startVelocity: 35,
      origin: { y: 0.75 },
      colors: ["#FFB627", "#FF3D81", "#2EE6C5", "#FFF8FF"],
    });
  }, []);

  const startGame = useCallback(() => {
    playSound("gameStart");
    syncCanvasSize();
    const { w } = sizeRef.current;
    itemsRef.current = [];
    nextIdRef.current = 1;
    spawnAccRef.current = 0;
    lastTsRef.current = 0;
    scoreRef.current = 0;
    timeRef.current = GAME_SECONDS;
    seqRef.current = 0;
    basketXRef.current = w / 2;
    keysRef.current = { left: false, right: false };
    pointerActiveRef.current = false;
    setScore(0);
    setLastScore(0);
    setTimeLeft(GAME_SECONDS);
    setSeqIndex(0);
    setShareNote(null);
    setPhase("playing");
  }, [syncCanvasSize]);

  const autoStartedRef = useRef(false);
  useEffect(() => {
    if (!skipIntro || autoStartedRef.current) return;
    autoStartedRef.current = true;
    startGame();
  }, [skipIntro, startGame]);

  // Main game loop
  useEffect(() => {
    if (phase !== "playing") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    runningRef.current = true;
    syncCanvasSize();

    const draw = () => {
      const { w, h } = sizeRef.current;
      ctx.save();
      ctx.setTransform(dprRef.current, 0, 0, dprRef.current, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // background
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#1B1147");
      bg.addColorStop(1, "#120a33");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // subtle stars
      ctx.fillStyle = "rgba(255,248,255,0.35)";
      const starDots = [
        [20, 24], [70, 60], [130, 18], [210, 44], [280, 22], [w - 30, 55], [w - 80, 16],
        [50, 110], [w - 60, 130], [160, 90],
      ];
      for (const [sx, sy] of starDots) {
        if (sx < w - 4 && sy < h - 60) {
          ctx.fillRect(sx, sy, 2, 2);
        }
      }

      // ground line
      ctx.strokeStyle = "rgba(255,182,39,0.25)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, h - 8);
      ctx.lineTo(w, h - 8);
      ctx.stroke();

      // falling items
      for (const item of itemsRef.current) {
        ctx.save();
        ctx.translate(item.x, item.y);
        ctx.rotate(item.rot);
        if (item.kind === "bomb") {
          ctx.font = `${item.size}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("💣", 0, 0);
        } else {
          // glowing digit
          ctx.shadowColor = "#FFB627";
          ctx.shadowBlur = 14;
          ctx.fillStyle = "#FFB627";
          ctx.font = `bold ${item.size}px "Baloo Da 2", sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(item.value, 0, 0);
          ctx.shadowBlur = 0;
        }
        ctx.restore();
      }

      // hit feedback
      const fb = hitFeedbackRef.current;
      if (fb && fb.ttl > 0) {
        const alpha = Math.max(0, Math.min(1, fb.ttl / 0.9));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = fb.kind === "bad" ? "#FF5C8A" : "#2EE6C5";
        ctx.font = 'bold 24px "Hind Siliguri", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(fb.text, w / 2, h * 0.28);
        ctx.restore();
      }

      // basket
      const bx = basketXRef.current;
      const by = h - 18;
      ctx.save();
      ctx.translate(bx, by);
      // basket body
      ctx.fillStyle = "#FF3D81";
      roundRect(ctx, -BASKET_W / 2, -BASKET_H, BASKET_W, BASKET_H, 8);
      ctx.fill();
      // inner
      ctx.fillStyle = "#c21a5a";
      roundRect(ctx, -BASKET_W / 2 + 5, -BASKET_H + 5, BASKET_W - 10, BASKET_H - 14, 5);
      ctx.fill();
      // rim
      ctx.fillStyle = "#FFB627";
      roundRect(ctx, -BASKET_W / 2 - 4, -BASKET_H - 5, BASKET_W + 8, 10, 5);
      ctx.fill();
      // handle hint lines
      ctx.strokeStyle = "rgba(255,248,255,0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, -BASKET_H + 10);
      ctx.lineTo(-18, -6);
      ctx.moveTo(12, -BASKET_H + 10);
      ctx.lineTo(18, -6);
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    };

    const step = (ts: number) => {
      if (!runningRef.current) return;
      if (!lastTsRef.current) lastTsRef.current = ts;
      const dt = Math.min(0.05, (ts - lastTsRef.current) / 1000); // seconds, capped
      lastTsRef.current = ts;

      const { w, h } = sizeRef.current;
      const elapsed = GAME_SECONDS - timeRef.current;
      const t = clamp(elapsed / GAME_SECONDS, 0, 1);

      // move basket by keyboard
      const speed = 320; // px/s
      if (keysRef.current.left) basketXRef.current -= speed * dt;
      if (keysRef.current.right) basketXRef.current += speed * dt;
      basketXRef.current = clamp(basketXRef.current, BASKET_W / 2 + 6, w - BASKET_W / 2 - 6);

      // spawn
      const spawnEvery = BASE_SPAWN_MS - (BASE_SPAWN_MS - MIN_SPAWN_MS) * t;
      spawnAccRef.current += dt * 1000;
      while (spawnAccRef.current >= spawnEvery) {
        spawnAccRef.current -= spawnEvery;
        spawnItem(w, elapsed);
      }

      // update items & collisions
      const basketTop = h - 18 - BASKET_H;
      const basketBottom = h - 10;
      const bx = basketXRef.current;
      const nextItems: FallingItem[] = [];
      let scoreDelta = 0;
      let seqAdvanced = false;
      let seqCompleted = false;

      for (const item of itemsRef.current) {
        item.y += item.speed * dt;
        item.rot += item.vr * dt;

        // collision (simple AABB vs basket)
        const half = item.size * 0.45;
        const caught =
          item.y + half >= basketTop &&
          item.y - half <= basketBottom &&
          item.x >= bx - BASKET_W / 2 - 6 &&
          item.x <= bx + BASKET_W / 2 + 6;

        if (caught) {
          if (item.kind === "bomb") {
            scoreDelta -= 15;
            hitFeedbackRef.current = { text: "বোমা! -১৫", kind: "bad", ttl: 0.9 };
            playSound("bomb");
          } else {
            scoreDelta += 10;
            hitFeedbackRef.current = { text: "+১০", kind: "good", ttl: 0.35 };
            playSound("collect");
            // sequence check
            const expected = TARGET[seqRef.current];
            if (item.value === expected) {
              seqRef.current += 1;
              seqAdvanced = true;
              if (seqRef.current >= TARGET.length) {
                scoreDelta += 50;
                seqRef.current = 0;
                seqCompleted = true;
                hitFeedbackRef.current = { text: "২০২৭ বোনাস! +৫০", kind: "good", ttl: 1.0 };
              }
            }
          }
          continue; // remove caught item
        }

        // remove if off screen
        if (item.y - item.size > h + 20) continue;
        nextItems.push(item);
      }

      itemsRef.current = nextItems;

      if (scoreDelta !== 0) {
        scoreRef.current = Math.max(0, scoreRef.current + scoreDelta);
        setScore(scoreRef.current);
      }
      if (seqAdvanced) {
        setSeqIndex(seqRef.current);
      }
      if (seqCompleted) {
        setSeqIndex(0);
        playSound("combo");
        burstConfetti();
      }

      // hit feedback decay
      if (hitFeedbackRef.current) {
        hitFeedbackRef.current.ttl -= dt;
        if (hitFeedbackRef.current.ttl <= 0) hitFeedbackRef.current = null;
      }

      // time
      timeRef.current = Math.max(0, timeRef.current - dt);
      // update displayed time at 0.1s granularity to limit renders
      const display = Math.ceil(timeRef.current);
      setTimeLeft((prev) => (prev === display ? prev : display));

      draw();

      if (timeRef.current <= 0) {
        endGame();
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);

    return () => {
      runningRef.current = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    };
  }, [phase, spawnItem, syncCanvasSize, endGame, burstConfetti]);

  // Resize handling
  useEffect(() => {
    if (phase !== "playing") return;
    const onResize = () => syncCanvasSize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [phase, syncCanvasSize]);

  // Keyboard controls
  useEffect(() => {
    if (phase !== "playing") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        keysRef.current.left = true;
        e.preventDefault();
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        keysRef.current.right = true;
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keysRef.current.left = false;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keysRef.current.right = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      keysRef.current = { left: false, right: false };
    };
  }, [phase]);

  // Prevent page scroll while playing (touchmove)
  useEffect(() => {
    if (phase !== "playing") return;
    const el = wrapRef.current;
    if (!el) return;
    const prevent = (e: TouchEvent) => {
      e.preventDefault();
    };
    // non-passive so preventDefault works
    el.addEventListener("touchmove", prevent, { passive: false });
    return () => {
      el.removeEventListener("touchmove", prevent);
    };
  }, [phase]);

  const positionBasketFromClientX = useCallback((clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const { w } = sizeRef.current;
    basketXRef.current = clamp(x, BASKET_W / 2 + 6, (w || rect.width) - BASKET_W / 2 - 6);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== "playing") return;
    pointerActiveRef.current = true;
    (e.currentTarget as HTMLDivElement).setPointerCapture?.(e.pointerId);
    positionBasketFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== "playing" || !pointerActiveRef.current) return;
    positionBasketFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerActiveRef.current = false;
    (e.currentTarget as HTMLDivElement).releasePointerCapture?.(e.pointerId);
  };

  const handleShareScore = async () => {
    const url = typeof window !== "undefined" ? window.location.origin : "https://wishbox-2027.vercel.app";
    const text = `আমি "২০২৭ ধরো" গেমে ${toBanglaNumber(lastScore)} পয়েন্ট করেছি! তুমি পারবে?
${url}`;
    setShareNote(null);
    if (navigator.share) {
      try {
        await navigator.share({ title: "২০২৭ ধরো", text });
        return;
      } catch {
        // user cancelled or share failed - fall through to copy
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setShareNote("স্কোর কপি হয়ে গেছে!");
    } catch {
      setShareNote("শেয়ার করা যায়নি, পরে আবার চেষ্টা করো।");
    }
  };

  // Render intro
  if (phase === "intro") {
    return (
      <Card className="flex flex-col gap-4 text-center">
        <p className="text-base font-semibold text-marigold">ফ্রেন্ডশিপ চ্যালেঞ্জ</p>
        <h2 className="font-heading text-2xl leading-tight text-milk">
          {creatorName ? <><span className="text-marigold">{creatorName}</span> তোমাকে চ্যালেঞ্জ দিয়েছে! 🎮</> : "তোমার জন্য একটা চ্যালেঞ্জ! 🎮"}
        </h2>

        <div className="rounded-2xl border border-milk/10 bg-night/40 px-4 py-4 text-start">
          <p className="text-base leading-relaxed text-milk/90">
            বন্ধু, ২০২৭-এর সঙ্গে তোকে একটা Challenge দিলাম! 🎮
          </p>
          <p className="mt-3 text-base leading-relaxed text-milk/90">
            ৩০ সেকেন্ডে যত বেশি সম্ভব পয়েন্ট সংগ্রহ কর।
          </p>
          <p className="mt-3 text-base leading-relaxed text-milk/90">
            আমার রেকর্ডটা ভাঙতে পারলে বুঝব, তুই আসলেই Champion! 😎
          </p>
        </div>

        {typeof creatorChallengeScore === "number" && Number.isFinite(creatorChallengeScore) ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-marigold/25 bg-marigold/10 px-4 py-3">
            <span className="text-base text-milk/80">আমার চ্যালেঞ্জ স্কোর:</span>
            <span className="font-heading text-2xl leading-none text-marigold">
              {toBanglaNumber(creatorChallengeScore)}
            </span>
          </div>
        ) : null}

        <div className="flex flex-col gap-2 text-start text-base leading-relaxed text-milk/80">
          <p>
            <span className="font-semibold text-marigold">কীভাবে খেলবে:</span> ঝুড়ি সরিয়ে <span className="font-semibold text-milk">২, ০, ২, ৭</span> ধরো।
          </p>
          <p>ক্রমানুসারে <span className="font-semibold text-teal">২-০-২-৭</span> ধরলে বোনাস পাবে, আর বোমা এড়িয়ে চলো।</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 text-base text-milk/75">
          <span className="rounded-full bg-night/60 px-3 py-1">⏱️ {toBanglaNumber(GAME_SECONDS)} সেকেন্ড</span>
          <span className="rounded-full bg-night/60 px-3 py-1">💣 বোমা এড়াও</span>
        </div>

        <Button size="lg" fullWidth onClick={startGame}>
          চ্যালেঞ্জ গ্রহণ কর 🚀
        </Button>
      </Card>
    );
  }

  // Render game over / result
  if (phase === "over") {
    const title = scoreTitle(lastScore);
    const line = scoreLine(lastScore);
    return (
      <Card className="flex flex-col items-center gap-4 text-center">
        <p className="text-base font-semibold text-teal">সময় শেষ!</p>
        <h2 className="font-heading text-[2rem] leading-tight text-marigold">{title}</h2>
        <p className="text-base leading-relaxed text-milk/85">{line}</p>

        <div className="flex w-full flex-col items-center gap-1 rounded-2xl border border-milk/10 bg-night/50 px-4 py-4">
          <p className="text-base text-milk/70">তোমার স্কোর</p>
          <p className="font-heading text-5xl leading-none text-marigold">{toBanglaNumber(lastScore)}</p>
        </div>

        <div className="flex w-full flex-col gap-3">
          <Button size="lg" fullWidth onClick={handleShareScore}>
            স্কোর শেয়ার করো
          </Button>
          <Button variant="secondary" size="lg" fullWidth onClick={startGame}>
            আবার খেলো
          </Button>
          <Link href="/" className={buttonClassName({ variant: "secondary", size: "lg", fullWidth: true })}>
            তুমিও বানাও
          </Link>
        </div>

        {shareNote ? (
          <p role="status" className="text-base font-medium text-teal">
            {shareNote}
          </p>
        ) : null}
      </Card>
    );
  }

  // Playing
  return (
    <div className="flex flex-col gap-2 sm:gap-3">
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-milk/10 bg-card/70 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
        <div className="flex flex-col">
          <span className="text-sm text-milk/65">স্কোর</span>
          <span className="font-heading text-xl leading-none text-marigold sm:text-2xl">{toBanglaNumber(score)}</span>
        </div>
        <div className="flex flex-col items-center" aria-label="টার্গেট ক্রম">
          <span className="text-sm text-milk/65">ক্রম</span>
          <div className="flex items-center gap-1">
            {TARGET.map((d, i) => (
              <span
                key={`${d}-${i}`}
                className={[
                  "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-1 font-heading text-lg leading-none",
                  i < seqIndex
                    ? "bg-teal text-night"
                    : i === seqIndex
                      ? "bg-marigold text-night"
                      : "bg-milk/10 text-milk/60",
                ].join(" ")}
              >
                {d}
              </span>
            ))}
          </div>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-sm text-milk/65">সময়</span>
          <span className={`font-heading text-xl leading-none sm:text-2xl ${timeLeft <= 5 ? "text-rani" : "text-milk"}`}>
            {toBanglaNumber(timeLeft)}
          </span>
        </div>
      </div>

      <div
        ref={wrapRef}
        className="relative overflow-hidden rounded-2xl border-2 border-milk/10"
        style={{ touchAction: "none", overscrollBehavior: "contain", maxHeight: "min(52dvh, 440px)" }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <canvas
          ref={canvasRef}
          className="block w-full"
          aria-label="২০২৭ ধরো গেম ক্যানভাস"
          role="img"
        />
      </div>

      <p className="text-center text-sm leading-relaxed text-milk/70 sm:text-base">
        ঝুড়ি সরাতে টাচ বা মাউস টেনে ধরো, অথবা ← → কী ব্যবহার করো।
      </p>
    </div>
  );
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
