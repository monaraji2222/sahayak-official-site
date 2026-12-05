import React, { useEffect, useRef, useState } from 'react';

interface Sahayak3DMascotProps {
  enabled: boolean;
}

interface ClickRipple {
  id: number;
  x: number;
  y: number;
}

type MascotMood = 'idle' | 'walking' | 'arrived';

const MICRO_MESSAGES = [
  'Sahayak Ready!',
  'Need AC or Home Help?',
  'ID-Verified Workers!',
  'Tap Download App!',
];

const MASCOT_W = 64;
const MASCOT_H = 76;

export const Sahayak3DMascot: React.FC<Sahayak3DMascotProps> = ({ enabled }) => {
  const mascotNodeRef = useRef<HTMLDivElement | null>(null);
  const posRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const targetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const isMovingRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const messageIdxRef = useRef(0);
  const bubbleTimerRef = useRef<number | null>(null);
  const arriveTimerRef = useRef<number | null>(null);
  const rippleIdRef = useRef(0);

  const [mood, setMood] = useState<MascotMood>('idle');
  const [facing, setFacing] = useState<1 | -1>(1);
  const [blinking, setBlinking] = useState(false);
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const [ripples, setRipples] = useState<ClickRipple[]>([]);
  const [ready, setReady] = useState(false);

  // Initialize starting position cleanly inside the bottom-right viewport
  useEffect(() => {
    if (!enabled) return;

    const initX = Math.max(24, window.innerWidth - 112);
    const initY = Math.max(96, window.innerHeight - 118);
    posRef.current = { x: initX, y: initY };
    targetRef.current = { x: initX, y: initY };
    if (mascotNodeRef.current) {
      mascotNodeRef.current.style.transform = `translate3d(${initX}px, ${initY}px, 0)`;
    }
    setReady(true);

    const handleResize = () => {
      const clampedX = Math.min(Math.max(16, posRef.current.x), window.innerWidth - MASCOT_W - 16);
      const clampedY = Math.min(Math.max(82, posRef.current.y), window.innerHeight - MASCOT_H - 16);
      posRef.current = { x: clampedX, y: clampedY };
      targetRef.current = {
        x: Math.min(Math.max(16, targetRef.current.x), window.innerWidth - MASCOT_W - 16),
        y: Math.min(Math.max(82, targetRef.current.y), window.innerHeight - MASCOT_H - 16),
      };
      if (mascotNodeRef.current) {
        mascotNodeRef.current.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0)`;
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [enabled]);

  // Occasional friendly eye blink while idle or arrived
  useEffect(() => {
    if (!enabled) return;
    let blinkTimeout: number | null = null;
    const interval = window.setInterval(() => {
      setBlinking(true);
      blinkTimeout = window.setTimeout(() => setBlinking(false), 140);
    }, 3400);

    return () => {
      window.clearInterval(interval);
      if (blinkTimeout) window.clearTimeout(blinkTimeout);
    };
  }, [enabled]);

  // Mouse / trackpad click listener + smooth requestAnimationFrame glide loop
  useEffect(() => {
    if (!enabled) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
      if (arriveTimerRef.current) window.clearTimeout(arriveTimerRef.current);
      setBubbleText(null);
      setRipples([]);
      setMood('idle');
      return;
    }

    const triggerArrival = () => {
      isMovingRef.current = false;
      setMood('arrived');

      const nextMsg = MICRO_MESSAGES[messageIdxRef.current % MICRO_MESSAGES.length];
      messageIdxRef.current += 1;
      setBubbleText(nextMsg);

      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
      bubbleTimerRef.current = window.setTimeout(() => {
        setBubbleText(null);
      }, 2200);

      if (arriveTimerRef.current) window.clearTimeout(arriveTimerRef.current);
      arriveTimerRef.current = window.setTimeout(() => {
        if (!isMovingRef.current) {
          setMood('idle');
        }
      }, 1350);
    };

    const step = () => {
      const dx = targetRef.current.x - posRef.current.x;
      const dy = targetRef.current.y - posRef.current.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 2.2) {
        posRef.current.x = targetRef.current.x;
        posRef.current.y = targetRef.current.y;
        if (mascotNodeRef.current) {
          mascotNodeRef.current.style.transform = `translate3d(${posRef.current.x}px, ${posRef.current.y}px, 0)`;
        }
        rafRef.current = null;
        triggerArrival();
        return;
      }

      // Smooth spring-like interpolation capped for natural walking speed
      const speed = Math.min(13.5, Math.max(3.6, dist * 0.115));
      posRef.current.x += (dx / dist) * speed;
      posRef.current.y += (dy / dist) * speed;

      if (mascotNodeRef.current) {
        mascotNodeRef.current.style.transform = `translate3d(${posRef.current.x.toFixed(
          1
        )}px, ${posRef.current.y.toFixed(1)}px, 0)`;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    const handleMouseDown = (e: MouseEvent) => {
      // Desktop only (>= 768px) and primary mouse/trackpad button
      if (window.innerWidth < 768 || e.button !== 0) return;

      // 1. Spawn expanding mint-teal 3D click ripple at exact cursor coordinates
      const id = ++rippleIdRef.current;
      setRipples((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 650);

      // 2. Compute safe target right beside the clicked spot (+28px, -10px) so it never covers clicked elements
      const rawTargetX = e.clientX + 28;
      const rawTargetY = e.clientY - 10 - MASCOT_H * 0.5;
      const maxX = Math.max(16, window.innerWidth - MASCOT_W - 16);
      const maxY = Math.max(84, window.innerHeight - MASCOT_H - 16);

      // If clicking near right edge, stand cleanly to the left of the cursor instead
      const preferredX = rawTargetX > maxX ? e.clientX - MASCOT_W - 22 : rawTargetX;
      const clampedX = Math.min(Math.max(16, preferredX), maxX);
      const clampedY = Math.min(Math.max(84, rawTargetY), maxY);

      const deltaX = clampedX - posRef.current.x;
      if (Math.abs(deltaX) > 4) {
        setFacing(deltaX >= 0 ? 1 : -1);
      }

      targetRef.current = { x: clampedX, y: clampedY };

      if (Math.hypot(deltaX, clampedY - posRef.current.y) < 12) {
        // Already right next to the click — do a happy reaction directly
        triggerArrival();
        return;
      }

      isMovingRef.current = true;
      setMood('walking');
      if (arriveTimerRef.current) window.clearTimeout(arriveTimerRef.current);
      if (!rafRef.current) {
        rafRef.current = requestAnimationFrame(step);
      }
    };

    window.addEventListener('mousedown', handleMouseDown, { passive: true });
    return () => {
      window.removeEventListener('mousedown', handleMouseDown);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
      if (arriveTimerRef.current) window.clearTimeout(arriveTimerRef.current);
    };
  }, [enabled]);

  if (!enabled) return null;

  const isWalking = mood === 'walking';
  const isArrived = mood === 'arrived';

  return (
    <div
      className="hidden md:block pointer-events-none fixed inset-0 z-40 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Expanding 3D Mint-Teal Click Ripple Rings */}
      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          className="sahayak-click-ripple fixed w-12 h-12 rounded-full border-2 border-[#5EC2B1] shadow-[0_0_16px_rgba(94,194,177,0.55)]"
          style={{
            left: `${ripple.x}px`,
            top: `${ripple.y}px`,
            borderColor: 'var(--sahayak-accent)',
          }}
        />
      ))}

      {/* Moving 3D Mini Cartoon Sahayak Worker */}
      <div
        ref={mascotNodeRef}
        className={`fixed top-0 left-0 will-change-transform transition-opacity duration-300 ${
          ready ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ width: `${MASCOT_W}px`, height: `${MASCOT_H}px` }}
      >
        {/* Sleek Dark Glass Speech Bubble on Arrival */}
        {bubbleText && (
          <div className="sahayak-bubble-pop absolute left-1/2 -top-11 whitespace-nowrap px-3 py-1.5 rounded-xl bg-[#171E26]/92 backdrop-blur-md border border-[#5EC2B1]/45 shadow-xl shadow-black/40 text-[11px] font-display font-semibold text-[#F5F3EE] tracking-wide">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#5EC2B1] mr-1.5 align-middle" />
            <span>{bubbleText}</span>
            <span className="absolute left-1/2 -bottom-1.5 -translate-x-1/2 w-2.5 h-2.5 rotate-45 bg-[#171E26] border-r border-b border-[#5EC2B1]/45" />
          </div>
        )}

        {/* Horizontal Flip Wrapper (faces left or right smoothly) */}
        <div
          className="w-full h-full transition-transform duration-200 ease-out"
          style={{ transform: `scaleX(${facing})` }}
        >
          {/* 3D Motion Wrapper (Idle Bob / Walk Lean / Arrival Bounce) */}
          <div
            className={`w-full h-full ${
              isWalking
                ? 'sahayak-mascot-walk'
                : isArrived
                ? 'sahayak-mascot-arrived'
                : 'sahayak-mascot-idle'
            }`}
          >
            <svg
              viewBox="0 0 80 96"
              width={MASCOT_W}
              height={MASCOT_H}
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="drop-shadow-[0_10px_14px_rgba(0,0,0,0.45)] overflow-visible"
            >
              <defs>
                {/* Ground Contact Shadow */}
                <radialGradient id="shy-shadow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#05080B" stopOpacity="0.62" />
                  <stop offset="70%" stopColor="#05080B" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#05080B" stopOpacity="0" />
                </radialGradient>

                {/* Glossy Coastal Mint-Teal Helmet 3D Clay Gradient */}
                <radialGradient id="shy-helmet" cx="35%" cy="24%" r="72%">
                  <stop offset="0%" stopColor="#A9F0E2" />
                  <stop offset="38%" stopColor="#5EC2B1" />
                  <stop offset="82%" stopColor="#2F8E7F" />
                  <stop offset="100%" stopColor="#1D6358" />
                </radialGradient>

                <linearGradient id="shy-brim" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#89E4D4" />
                  <stop offset="55%" stopColor="#48AD9C" />
                  <stop offset="100%" stopColor="#236E62" />
                </linearGradient>

                {/* Warm 3D Clay Skin Shading */}
                <radialGradient id="shy-skin" cx="38%" cy="30%" r="72%">
                  <stop offset="0%" stopColor="#FFE4C7" />
                  <stop offset="55%" stopColor="#F4C297" />
                  <stop offset="92%" stopColor="#D7976A" />
                  <stop offset="100%" stopColor="#BE7C52" />
                </radialGradient>

                {/* Dark Marine Slate Utility Vest 3D Gradient */}
                <linearGradient id="shy-vest" x1="15%" y1="0%" x2="88%" y2="100%">
                  <stop offset="0%" stopColor="#2B3745" />
                  <stop offset="48%" stopColor="#171E26" />
                  <stop offset="100%" stopColor="#0D1217" />
                </linearGradient>

                {/* Inner Teal Work Shirt */}
                <linearGradient id="shy-shirt" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#6CD3C2" />
                  <stop offset="100%" stopColor="#2D7E71" />
                </linearGradient>

                {/* Work Boots Gloss */}
                <linearGradient id="shy-boot" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#3B4958" />
                  <stop offset="55%" stopColor="#1D252F" />
                  <stop offset="100%" stopColor="#0C1015" />
                </linearGradient>

                {/* Metallic Mini Wrench */}
                <linearGradient id="shy-wrench" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#F8FAFC" />
                  <stop offset="55%" stopColor="#94A3B8" />
                  <stop offset="100%" stopColor="#475569" />
                </linearGradient>
              </defs>

              {/* Soft Ground Contact Shadow */}
              <ellipse
                cx="40"
                cy="90"
                rx={isWalking ? 18 : 21}
                ry="5.5"
                fill="url(#shy-shadow)"
              />

              {/* LEFT LEG (Back Leg) */}
              <g className={isWalking ? 'sahayak-leg-left-walk' : ''}>
                <rect x="28" y="63" width="10" height="17" rx="5" fill="#131920" />
                <path
                  d="M25.5 78.5C25.5 75.5 28 74 32.5 74H37.5C39.2 74 40 75.5 40 77.5V80.5C40 82.4 38.4 84 36.5 84H28.5C26.8 84 25.5 82.6 25.5 80.8V78.5Z"
                  fill="url(#shy-boot)"
                />
                <ellipse cx="31" cy="76.5" rx="3" ry="1.1" fill="#FFFFFF" fillOpacity="0.24" />
              </g>

              {/* RIGHT LEG (Front Leg) */}
              <g className={isWalking ? 'sahayak-leg-right-walk' : ''}>
                <rect x="42" y="63" width="10" height="17" rx="5" fill="#1D2733" />
                <path
                  d="M40.5 77.5C40.5 75.5 41.8 74 43.8 74H49.5C53 74 55.5 76 55.5 79V80.8C55.5 82.6 54.1 84 52.3 84H43.5C41.8 84 40.5 82.6 40.5 80.8V77.5Z"
                  fill="url(#shy-boot)"
                />
                <ellipse cx="49" cy="76.5" rx="3.2" ry="1.1" fill="#FFFFFF" fillOpacity="0.28" />
              </g>

              {/* LEFT ARM (Back Arm) */}
              <g className={isWalking ? 'sahayak-arm-left-walk' : ''}>
                <rect x="17" y="46" width="9" height="17" rx="4.5" fill="url(#shy-shirt)" />
                <circle cx="21.5" cy="64" r="4.6" fill="url(#shy-skin)" />
              </g>

              {/* TORSO & DARK-SLATE UTILITY VEST */}
              <g>
                {/* Undershirt Collar */}
                <rect x="25" y="43" width="30" height="25" rx="11" fill="url(#shy-shirt)" />
                {/* Dark Marine Slate Utility Vest */}
                <path
                  d="M25 46C25 43.8 26.8 42 29 42H34.5L40 49.5L45.5 42H51C53.2 42 55 43.8 55 46V64C55 66.8 52.8 69 50 69H30C27.2 69 25 66.8 25 64V46Z"
                  fill="url(#shy-vest)"
                  stroke="#394A5C"
                  strokeWidth="0.9"
                />
                {/* Coastal Mint-Teal High-Vis Reflective Vest Strips */}
                <rect x="27" y="53" width="10" height="2.4" rx="1.2" fill="#5EC2B1" fillOpacity="0.9" />
                <rect x="43" y="53" width="10" height="2.4" rx="1.2" fill="#5EC2B1" fillOpacity="0.9" />
                {/* Vest Zip Seam */}
                <line x1="40" y1="49" x2="40" y2="66" stroke="#364657" strokeWidth="1" />

                {/* Utility Tool Belt */}
                <rect x="24.5" y="61" width="31" height="5" rx="2.2" fill="#0B0F14" stroke="#334155" strokeWidth="0.8" />
                {/* Belt Buckle */}
                <rect x="37" y="60.5" width="6" height="6" rx="1.5" fill="#F5F3EE" />
                <rect x="38.5" y="62" width="3" height="3" rx="0.6" fill="#171E26" />

                {/* Mini Metallic Wrench Tucked in Tool Belt */}
                <g transform="translate(47.5, 59.5) rotate(22)">
                  <rect x="1.5" y="3" width="2.8" height="9" rx="1.2" fill="url(#shy-wrench)" />
                  <path
                    d="M0 1.8C0 0.6 1.3 -0.2 2.9 -0.2C4.5 -0.2 5.8 0.6 5.8 1.8C5.8 2.8 5 3.6 4.1 3.8V2.1H1.7V3.8C0.8 3.6 0 2.8 0 1.8Z"
                    fill="url(#shy-wrench)"
                  />
                </g>
              </g>

              {/* RIGHT ARM (Front Arm — Waves on Arrival!) */}
              <g
                className={
                  isWalking
                    ? 'sahayak-arm-right-walk'
                    : isArrived
                    ? 'sahayak-arm-right-wave'
                    : ''
                }
              >
                <rect x="54" y="46" width="9" height="17" rx="4.5" fill="url(#shy-shirt)" />
                <circle cx="58.5" cy="64" r="4.8" fill="url(#shy-skin)" />
              </g>

              {/* CUTE CHIBI 3D HEAD */}
              <g>
                {/* Ears */}
                <circle cx="21" cy="31" r="4" fill="url(#shy-skin)" />
                <circle cx="59" cy="31" r="4" fill="url(#shy-skin)" />

                {/* Head Sphere */}
                <ellipse cx="40" cy="29.5" rx="19.5" ry="17.5" fill="url(#shy-skin)" />

                {/* Subtle Cheek Blush */}
                <ellipse cx="29" cy="34.5" rx="3.4" ry="2" fill="#F48FB1" fillOpacity="0.34" />
                <ellipse cx="51" cy="34.5" rx="3.4" ry="2" fill="#F48FB1" fillOpacity="0.34" />

                {/* Expressive Eyes with Periodic Blink */}
                <g
                  style={{
                    transformOrigin: '40px 30px',
                    transform: blinking ? 'scaleY(0.12)' : 'scaleY(1)',
                    transition: 'transform 80ms ease-out',
                  }}
                >
                  {/* Left Eye */}
                  <ellipse cx="33" cy="30" rx="3.1" ry="3.7" fill="#0F1419" />
                  <circle cx="31.9" cy="28.6" r="1.2" fill="#FFFFFF" />
                  <circle cx="34.1" cy="31.5" r="0.55" fill="#FFFFFF" fillOpacity="0.7" />

                  {/* Right Eye */}
                  <ellipse cx="47" cy="30" rx="3.1" ry="3.7" fill="#0F1419" />
                  <circle cx="45.9" cy="28.6" r="1.2" fill="#FFFFFF" />
                  <circle cx="48.1" cy="31.5" r="0.55" fill="#FFFFFF" fillOpacity="0.7" />
                </g>

                {/* Friendly Smile */}
                <path
                  d={
                    isArrived
                      ? 'M34.5 36.2C36.4 39.8 43.6 39.8 45.5 36.2'
                      : 'M35.5 36.8C37.2 39 42.8 39 44.5 36.8'
                  }
                  stroke="#7C4428"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  fill="none"
                />
              </g>

              {/* GLOSSY COASTAL MINT-TEAL SAFETY CAP / HELMET WITH "S" EMBLEM */}
              <g>
                {/* Helmet Dome */}
                <path
                  d="M19.5 23.5C19.5 11.5 28.5 4.5 40 4.5C51.5 4.5 60.5 11.5 60.5 23.5H19.5Z"
                  fill="url(#shy-helmet)"
                />
                {/* Center Safety Ridge */}
                <path
                  d="M36 5.2C38.5 4.6 41.5 4.6 44 5.2L45 14H35L36 5.2Z"
                  fill="#A3EFE1"
                  fillOpacity="0.38"
                />
                {/* Glossy Specular Highlight Arc */}
                <ellipse
                  cx="31"
                  cy="12.5"
                  rx="7.5"
                  ry="3.2"
                  transform="rotate(-18 31 12.5)"
                  fill="#FFFFFF"
                  fillOpacity="0.42"
                />
                {/* Safety Cap Brim */}
                <path
                  d="M17 22.8C17 20.6 26.8 19.2 40.5 19.2C54.2 19.2 64.5 20.8 64.5 23.2C64.5 25.1 55.2 25.8 40.5 25.6C25.8 25.4 17 24.7 17 22.8Z"
                  fill="url(#shy-brim)"
                />

                {/* Front Emblem Badge with Tiny "S" */}
                <rect
                  x="34.2"
                  y="11"
                  width="11.6"
                  height="10.2"
                  rx="3.2"
                  fill="#0F1419"
                  stroke="#F5F3EE"
                  strokeWidth="0.9"
                />
                <text
                  x="40"
                  y="19"
                  textAnchor="middle"
                  fill="#5EC2B1"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontWeight="800"
                  fontSize="8.2"
                >
                  S
                </text>
              </g>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};
