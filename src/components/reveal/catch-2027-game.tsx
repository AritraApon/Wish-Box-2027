"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { Button, buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { toBanglaNumber } from "@/lib/wish";

type Phase = "ready" | "playing" | "over";

type FallingKind = "digit" | "bomb";

type FallingItem = {
  id: number;
  kind: FallingKind;
  value: string; // "2" | "0" | "7" for digits
  x: number;
  y: number;
  vy: number;
  size: number;
  rot: number;
  vr: number;
};

type GameState = {
  items: FallingItem[];
  basketX: number; // center x in CSS px
  score: number;
  timeLeft: number;
  seqIndex: number; // next expected index in TARGET_SEQ
  spawnAcc: number;
  nextId: number;
  lastTs: number;
  running: boolean;
  over: boolean;
  bonusFlash: number; // seconds remaining for bonus text
  catchPulse: number; // seconds
};

const TARGET_SEQ = ["2", "0", "2", "7"] as const;
const TARGET_SEQ_BN = ["২", "০", "২", "৭"] as const;
const GAME_SECONDS = 30;
const BASKET_W = 84;
const BASKET_H = 38;
const BASKET_Y_OFFSET = 26; // distance from bottom of canvas to basket top
const BASE_FALL_SPEED = 120; // px/sec
const BASE_SPAWN_EVERY = 0.85; // seconds
const MIN_SPAWN_EVERY = 0.45;
const MAX_ITEMS = 10;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function pickDigit(): string {
  const pool = ["2", "0", "2", "7", "2", "0", "2", "7", "2", "7"];
  return pool[Math.floor(Math.random() * pool.length)];
}

function scoreTitle(score: number): { title: string; line: string } {
  if (score <= 0) {
    return {
      title: "২০২৭ এখনো ঘুমাচ্ছে 😴",
      line: "বোমা বেশি ধরেছো মনে হয়! আবার চেষ্টা করো।",
    };
  }
  if (score < 60) {
    return {
      title: "উষ্ণ হতে শুরু! 🔥",
      line: "ভালো শুরু, আরেকবার খেললে রেকর্ড ভাঙবে।",
    };
  }
  if (score < 140) {
    return {
      title: "দারুণ ক্যাচ! 🎉",
      line: "তোমার হাতের কাজ চমৎকার, ২০২৭ ধরতে পারবে!",
    };
  }
  if (score < 240) {
    return {
      title: "তুমি তো ২০২৭ মাস্টার! 🏆",
      line: "এমন স্কিল থাকলে নতুন বছরে সবই ধরবে!",
    };
  }
  return {
    title: "কিংবদন্তি ক্যাচার! 👑",
    line: "২০২৭ নিজেই তোমাকে খুঁজছে! অসাধারণ।",
  };
}

function makeShareText(score: number): string {
  const { title } = scoreTitle(score);
  return `আমি "২০২৭ ধরো" খেলায় ${toBanglaNumber(score)} পয়েন্ট পেয়েছি! ${title}\nতুমিও খেলো:`;
}

function makeWhatsAppShareUrl(score: number, url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${makeShareText(score)} ${url}`)}`;
}

export function Catch2027Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<GameState | null>(null);
  const rafRef = useRef<number>(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_SECONDS);
  const [seqIndex, setSeqIndex] = useState(0);
  const [bonusFlash, setBonusFlash] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const reducedMotionRef = useRef(false);
  const pointerActiveRef = useRef(false);

  useEffect(() => {
    reducedMotionRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  const sizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
    const rect = wrap.getBoundingClientRect();
    const w = Math.floor(rect.width);
    const h = Math.floor(rect.height);
    const nextW = Math.floor(w * dpr);
    const nextH = Math.floor(h * dpr);
    if (canvas.width !== nextW || canvas.height !== nextH) {
      canvas.width = nextW;
      canvas.height = nextH;
    }
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    return { w, h, dpr };
  }, []);

  const spawnItem = useCallback((w: number, speed: number): FallingItem => {
    const isBomb = Math.random() < 0.22;
    const value = isBomb ? "bomb" : pickDigit();
    const size = isBomb ? 34 : 36;
    const x = 24 + Math.random() * Math.max(24, w - 48);
    return {
      id: 0,
      kind: isBomb ? "bomb" : "digit",
      value,
      x,
      y: -40,
      vy: speed * (0.85 + Math.random() * 0.35),
      size,
      rot: (Math.random() - 0.5) * 0.4,
      vr: (Math.random() - 0.5) * 1.2,
    };
  }, []);

  const resetGame = useCallback((startPlaying: boolean) => {
    const wrap = wrapRef.current;
    const w = wrap ? wrap.getBoundingClientRect().width : 320;
    const st: GameState = {
      items: [],
      basketX: w / 2,
      score: 0,
      timeLeft: GAME_SECONDS,
      seqIndex: 0,
      spawnAcc: 0,
      nextId: 1,
      lastTs: 0,
      running: startPlaying,
      over: false,
      bonusFlash: 0,
      catchPulse: 0,
    };
    stateRef.current = st;
    setScore(0);
    setTimeLeft(GAME_SECONDS);
    setSeqIndex(0);
    setBonusFlash(false);
    setShareNote(null);
    setPhase(startPlaying ? "playing" : "ready");
  }, []);

  const fireBonusConfetti = useCallback(() => {
    if (reducedMotionRef.current) return;
    const colors = ["#FFB627", "#FF3D81", "#2EE6C5", "#FFF8FF"];
    void confetti({
      particleCount: 70,
      spread: 80,
      startVelocity: 32,
      origin: { x: 0.5, y: 0.7 },
      colors,
      ticks: 90,
      gravity: 1,
      scalar: 0.9,
      zIndex: 60,
    });
  }, []);

  // Main game loop
  useEffect(() => {
    if (phase !== "playing") return;

    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let mounted = true;

    const draw = (now: number) => {
      if (!mounted) return;
      const st = stateRef.current;
      if (!st) return;

      const sized = sizeCanvas();
      const w = sized?.w ?? wrap.getBoundingClientRect().width;
      const h = sized?.h ?? wrap.getBoundingClientRect().height;

      if (!st.lastTs) st.lastTs = now;
      const dt = Math.min(0.05, (now - st.lastTs) / 1000);
      st.lastTs = now;

      if (st.running && !st.over) {
        st.timeLeft = Math.max(0, st.timeLeft - dt);
        if (st.timeLeft <= 0) {
          st.timeLeft = 0;
          st.over = true;
          st.running = false;
          setTimeLeft(0);
          setScore(st.score);
          setPhase("over");
        }

        // Difficulty ramps up over time
        const elapsed = GAME_SECONDS - st.timeLeft;
        const speed = BASE_FALL_SPEED + elapsed * 5.5;
        const spawnEvery = Math.max(MIN_SPAWN_EVERY, BASE_SPAWN_EVERY - elapsed * 0.012);

        st.spawnAcc += dt;
        while (st.spawnAcc >= spawnEvery) {
          st.spawnAcc -= spawnEvery;
          if (st.items.length < MAX_ITEMS) {
            const item = spawnItem(w, speed);
            item.id = st.nextId++;
            st.items.push(item);
          }
        }

        // Move items
        for (const item of st.items) {
          item.y += item.vy * dt;
          item.rot += item.vr * dt;
        }

        // Collision with basket
        const basketTop = h - BASKET_Y_OFFSET - BASKET_H;
        const basketLeft = st.basketX - BASKET_W / 2;
        const basketRight = st.basketX + BASKET_W / 2;
        const catchY = basketTop + 10;

        const remaining: FallingItem[] = [];
        for (const item of st.items) {
          const hit =
            item.y + item.size * 0.35 >= catchY &&
            item.y - item.size * 0.35 <= basketTop + BASKET_H &&
            item.x >= basketLeft - 8 &&
            item.x <= basketRight + 8;

          if (hit) {
            if (item.kind === "bomb") {
              st.score = Math.max(0, st.score - 15);
              st.catchPulse = 0.15;
            } else {
              // Any correct digit gives points
              st.score += 10;
              st.catchPulse = 0.12;
              // Sequence check
              const expected = TARGET_SEQ[st.seqIndex];
              if (item.value === expected) {
                st.seqIndex += 1;
                if (st.seqIndex >= TARGET_SEQ.length) {
                  st.score += 50;
                  st.seqIndex = 0;
                  st.bonusFlash = 1.1;
                  setBonusFlash(true);
                  fireBonusConfetti();
                }
                setSeqIndex(st.seqIndex);
              }
            }
            setScore(st.score);
            continue; // caught, remove
          }

          if (item.y < h + 60) {
            remaining.push(item);
          }
          // else fell off screen, drop it
        }
        st.items = remaining;

        if (st.bonusFlash > 0) {
          st.bonusFlash -= dt;
          if (st.bonusFlash <= 0) {
            st.bonusFlash = 0;
            setBonusFlash(false);
          }
        }
        if (st.catchPulse > 0) st.catchPulse -= dt;

        // Sync HUD (throttled feel by only updating when second changes is not necessary; React batches)
        setTimeLeft(Math.ceil(st.timeLeft));
      }

      // --- Draw ---
      ctx.clearRect(0, 0, w, h);

      // subtle ground glow
      const glow = ctx.createLinearGradient(0, h - 80, 0, h);
      glow.addColorStop(0, "rgba(255,61,129,0)");
      glow.addColorStop(1, "rgba(255,61,129,0.10)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, h - 80, w, 80);

      // Falling items
      for (const item of st.items) {
        ctx.save();
        ctx.translate(item.x, item.y);
        ctx.rotate(item.rot);
        if (item.kind === "bomb") {
          // bomb body
          ctx.beginPath();
          ctx.arc(0, 2, item.size * 0.42, 0, Math.PI * 2);
          ctx.fillStyle = "#3a2a5a";
          ctx.fill();
          ctx.strokeStyle = "#FF3D81";
          ctx.lineWidth = 2;
          ctx.stroke();
          // fuse
          ctx.beginPath();
          ctx.moveTo(6, -10);
          ctx.quadraticCurveTo(14, -20, 10, -26);
          ctx.strokeStyle = "#FFB627";
          ctx.lineWidth = 2.5;
          ctx.stroke();
          // spark
          ctx.beginPath();
          ctx.arc(10, -27, 3, 0, Math.PI * 2);
          ctx.fillStyle = "#FFB627";
          ctx.fill();
          // skull-ish mark
          ctx.fillStyle = "#FFF8FF";
          ctx.font = "bold 16px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("!", 0, 3);
        } else {
          // digit token
          const isNext = item.value === TARGET_SEQ[st.seqIndex];
          ctx.beginPath();
          ctx.arc(0, 0, item.size * 0.48, 0, Math.PI * 2);
          ctx.fillStyle = isNext ? "rgba(255,182,39,0.22)" : "rgba(46,230,197,0.14)";
          ctx.fill();
          ctx.strokeStyle = isNext ? "#FFB627" : "#2EE6C5";
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.fillStyle = "#FFF8FF";
          ctx.font = "bold 24px 'Hind Siliguri', sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          const label = item.value === "2" ? "২" : item.value === "0" ? "০" : "৭";
          ctx.fillText(label, 0, 1);
        }
        ctx.restore();
      }

      // Basket
      const bx = st.basketX;
      const by = h - BASKET_Y_OFFSET - BASKET_H;
      ctx.save();
      ctx.translate(bx, by);
      // basket body
      ctx.beginPath();
      ctx.moveTo(-BASKET_W / 2, 0);
      ctx.lineTo(-BASKET_W / 2 + 10, BASKET_H);
      ctx.quadraticCurveTo(0, BASKET_H + 8, BASKET_W / 2 - 10, BASKET_H);
      ctx.lineTo(BASKET_W / 2, 0);
      ctx.closePath();
      ctx.fillStyle = "#FFB627";
      ctx.fill();
      ctx.strokeStyle = "#e59300";
      ctx.lineWidth = 2;
      ctx.stroke();
      // rim
      ctx.beginPath();
      ctx.roundRect(-BASKET_W / 2 - 4, -5, BASKET_W + 8, 10, 5);
      ctx.fillStyle = "#FF3D81";
      ctx.fill();
      // weave lines
      ctx.strokeStyle = "rgba(27,17,71,0.18)";
      ctx.lineWidth = 1.5;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 14, 4);
        ctx.lineTo(i * 10, BASKET_H - 2);
        ctx.stroke();
      }
      // label
      ctx.fillStyle = "#1B1147";
      ctx.font = "bold 13px 'Hind Siliguri', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("ঝুড়ি", 0, BASKET_H / 2 + 2);
      ctx.restore();

      // Bonus flash text
      if (st.bonusFlash > 0) {
        const alpha = clamp(st.bonusFlash / 1.1, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#FFB627";
        ctx.font = "bold 28px 'Baloo Da 2', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("২০২৭! বোনাস +৫০", w / 2, h * 0.35);
        ctx.restore();
      }

      rafRef.current = window.requestAnimationFrame(draw);
    };

    rafRef.current = window.requestAnimationFrame(draw);
    return () => {
      mounted = false;
      window.cancelAnimationFrame(rafRef.current);
    };
  }, [phase, sizeCanvas, spawnItem, fireBonusConfetti]);

  // Keep canvas sized
  useEffect(() => {
    sizeCanvas();
    const wrap = wrapRef.current;
    if (!wrap) return;
    const ro = new ResizeObserver(() => sizeCanvas());
    ro.observe(wrap);
    window.addEventListener("resize", sizeCanvas);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", sizeCanvas);
    };
  }, [sizeCanvas, phase]);

  // Prevent page scroll while playing (touchmove on document when touching canvas area)
  useEffect(() => {
    if (phase !== "playing") return;
    const el = wrapRef.current;
    if (!el) return;
    const prevent = (e: TouchEvent) => {
      e.preventDefault();
    };
    el.addEventListener("touchmove", prevent, { passive: false });
    return () => {
      el.removeEventListener("touchmove", prevent);
    };
  }, [phase]);

  // Keyboard controls
  useEffect(() => {
    if (phase !== "playing") return;
    const onKey = (e: KeyboardEvent) => {
      const st = stateRef.current;
      const wrap = wrapRef.current;
      if (!st || !wrap || st.over) return;
      const w = wrap.getBoundingClientRect().width;
      const step = 28;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        st.basketX = clamp(st.basketX - step, BASKET_W / 2 + 4, w - BASKET_W / 2 - 4);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        st.basketX = clamp(st.basketX + step, BASKET_W / 2 + 4, w - BASKET_W / 2 - 4);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  const setBasketFromClientX = useCallback((clientX: number) => {
    const st = stateRef.current;
    const wrap = wrapRef.current;
    if (!st || !wrap) return;
    const rect = wrap.getBoundingClientRect();
    const x = clientX - rect.left;
    st.basketX = clamp(x, BASKET_W / 2 + 4, rect.width - BASKET_W / 2 - 4);
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== "playing") return;
    pointerActiveRef.current = true;
    (e.currentTarget as HTMLDivElement).setPointerCapture?.(e.pointerId);
    setBasketFromClientX(e.clientX);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== "playing" || !pointerActiveRef.current) return;
    setBasketFromClientX(e.clientX);
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerActiveRef.current = false;
    (e.currentTarget as HTMLDivElement).releasePointerCapture?.(e.pointerId);
  };

  const startGame = () => {
    resetGame(true);
  };

  const playAgain = () => {
    resetGame(true);
  };

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.origin : "";
    const text = makeShareText(score);
    const full = `${text} ${url}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "২০২৭ ধরো", text: full });
        setShareNote("শেয়ার করা হয়েছে!");
        return;
      } catch {
        // user cancelled or share failed; fall through
      }
    }
    try {
      await navigator.clipboard.writeText(full);
      setShareNote("লিংক কপি হয়েছে!");
    } catch {
      // fallback: open WhatsApp
      window.open(makeWhatsAppShareUrl(score, url), "_blank", "noopener,noreferrer");
    }
  };

  // Render
  const { title, line } = scoreTitle(score);

  if (phase === "over") {
    return (
      <Card className="flex flex-col gap-5">
        <div className="flex flex-col items-center gap-2 text-center">
          <p className="text-base font-semibold text-marigold">সময় শেষ!</p>
          <h2 className="font-heading text-[2rem] leading-tight text-milk">{title}</h2>
          <p className="text-base leading-relaxed text-milk/80">{line}</p>
        </div>

        <div className="flex flex-col items-center gap-1 rounded-2xl border border-milk/10 bg-night/40 px-4 py-4 text-center">
          <p className="text-base text-milk/70">তোমার স্কোর</p>
          <p className="font-heading text-5xl leading-none text-marigold">
            {toBanglaNumber(score)}
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <Button size="lg" fullWidth onClick={handleShare}>
            স্কোর শেয়ার করো
          </Button>
          {shareNote ? (
            <p role="status" className="text-center text-base text-teal">
              {shareNote}
            </p>
          ) : null}
          <Button variant="secondary" size="lg" fullWidth onClick={playAgain}>
            আবার খেলো
          </Button>
          <Link href="/" className={buttonClassName({ size: "lg", fullWidth: true })}>
            তুমিও বানাও
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col">
          <span className="text-sm text-milk/70">স্কোর</span>
          <span className="font-heading text-2xl leading-none text-marigold">
            {toBanglaNumber(score)}
          </span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-sm text-milk/70">সময়</span>
          <span
            className={cn(
              "font-heading text-2xl leading-none",
              timeLeft <= 5 && phase === "playing" ? "text-rani" : "text-milk",
            )}
            aria-live="polite"
          >
            {toBanglaNumber(timeLeft)} সেকেন্ড
          </span>
        </div>
      </div>

      {/* Sequence progress */}
      <div className="flex items-center justify-center gap-2" aria-label="টার্গেট ক্রম ২ ০ ২ ৭">
        <span className="text-sm text-milk/70">ধরো:</span>
        {TARGET_SEQ_BN.map((ch, i) => {
          const done = i < seqIndex;
          const next = i === seqIndex;
          return (
            <span
              key={`${ch}-${i}`}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-lg border-2 font-heading text-lg leading-none",
                done
                  ? "border-teal bg-teal/20 text-teal"
                  : next
                    ? "border-marigold bg-marigold/15 text-marigold"
                    : "border-milk/20 bg-night/40 text-milk/50",
              )}
              aria-label={`${ch} ${done ? "ধরা হয়েছে" : next ? "এখন ধরো" : "বাকি"}`}
            >
              {ch}
            </span>
          );
        })}
        {bonusFlash ? (
          <span className="ml-1 text-sm font-semibold text-marigold">বোনাস!</span>
        ) : null}
      </div>

      <div
        ref={wrapRef}
        className="relative w-full overflow-hidden rounded-2xl border-2 border-milk/10 bg-night/60"
        style={{ height: "min(56dvh, 420px)", touchAction: "none" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full"
          aria-label="২০২৭ ধরো গেম ক্যানভাস। ঝুড়ি সরাতে টাচ বা মাউস টেনে ধরো, অথবা কী-বোর্ডের বাম-ডান তীর ব্যবহার করো।"
          role="img"
        />

        {phase === "ready" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-night/55 px-4 text-center backdrop-blur-[2px]">
            <p className="font-heading text-2xl leading-tight text-marigold">২০২৭ ধরো!</p>
            <p className="max-w-[260px] text-base leading-relaxed text-milk/90">
              ঝুড়ি সরিয়ে ২, ০, ২, ৭ ধরো। বোমা এড়িয়ে চলো!
            </p>
            <Button size="lg" onClick={startGame}>
              শুরু করো
            </Button>
          </div>
        ) : null}
      </div>

      <p className="text-center text-sm leading-relaxed text-milk/65">
        ঝুড়ি সরাতে টাচ বা মাউস টেনে ধরো, অথবা ← → কী ব্যবহার করো।
      </p>
    </Card>
  );
}
