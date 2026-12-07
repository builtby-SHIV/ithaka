type SceneProps = { className?: string; id: string };

export function IslandScene({
  className,
  id = "scene",
  variant = "dusk",
  parallax = false,
}: {
  className?: string;
  id?: string;
  variant?: "dusk" | "day" | "night";
  parallax?: boolean;
}) {
  const props = { className: `${parallax ? "parallax-scene " : ""}${className ?? ""}`, id };
  if (variant === "day") return <DayScene {...props} />;
  if (variant === "night") return <NightScene {...props} />;
  return <DuskScene {...props} />;
}

function DuskScene({ className, id }: SceneProps) {
  const ref = (name: string) => `${id}-${name}`;
  return (
    <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={ref("sky")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#14284f" />
          <stop offset="0.38" stopColor="#2f5a96" />
          <stop offset="0.62" stopColor="#7d86b4" />
          <stop offset="0.73" stopColor="#e3a582" />
          <stop offset="0.77" stopColor="#f5cd98" />
        </linearGradient>
        <linearGradient id={ref("sea")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d69a7f" />
          <stop offset="0.18" stopColor="#7a7fa8" />
          <stop offset="0.55" stopColor="#35548a" />
          <stop offset="1" stopColor="#14284f" />
        </linearGradient>
        <radialGradient id={ref("glow")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff1cf" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#ffd9a0" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffd9a0" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={ref("far")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8f7fa6" />
          <stop offset="1" stopColor="#b48f98" />
        </linearGradient>
        <linearGradient id={ref("near")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a3f6b" />
          <stop offset="1" stopColor="#2c2a4f" />
        </linearGradient>
        <linearGradient id={ref("cliff")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a3560" />
          <stop offset="1" stopColor="#1c1d3d" />
        </linearGradient>
      </defs>

      <g className="parallax-sky">
        <rect y="-200" width="1600" height="1100" fill={`url(#${ref("sky")})`} />

        <g fill="#f3d2c4" opacity="0.22">
          <ellipse cx="300" cy="420" rx="190" ry="16" />
          <ellipse cx="420" cy="440" rx="130" ry="10" />
          <ellipse cx="980" cy="380" rx="240" ry="14" />
          <ellipse cx="1120" cy="400" rx="150" ry="9" />
          <ellipse cx="1420" cy="470" rx="170" ry="12" />
        </g>

        <g stroke="#1e2747" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.6">
          <path d="M820 300 q 9 -8 18 0 q 9 -8 18 0" />
          <path d="M870 270 q 7 -6 14 0 q 7 -6 14 0" />
        </g>
      </g>

      <g className="parallax-horizon">
        <circle cx="1160" cy="735" r="260" fill={`url(#${ref("glow")})`} />
        <circle cx="1160" cy="742" r="58" fill="#fff0cc" />

        <path
          d="M0 770 C 120 742 210 735 300 748 C 380 736 470 722 560 740 C 620 750 660 760 700 770 Z"
          fill={`url(#${ref("far")})`}
          opacity="0.85"
        />
        <path d="M760 770 C 840 752 900 744 980 752 C 1030 746 1060 750 1090 770 Z" fill={`url(#${ref("far")})`} opacity="0.7" />
        <path d="M1250 770 C 1330 730 1420 712 1500 726 C 1550 734 1580 748 1600 756 L1600 770 Z" fill={`url(#${ref("far")})`} />

        <rect y="770" width="1600" height="360" fill={`url(#${ref("sea")})`} />

        <g fill="#ffe2b0">
          <rect x="1110" y="780" width="100" height="3" rx="1.5" opacity="0.9" />
          <rect x="1085" y="796" width="150" height="3" rx="1.5" opacity="0.75" />
          <rect x="1120" y="813" width="80" height="3" rx="1.5" opacity="0.7" />
          <rect x="1060" y="832" width="200" height="3" rx="1.5" opacity="0.5" />
          <rect x="1105" y="853" width="110" height="3" rx="1.5" opacity="0.45" />
          <rect x="1040" y="878" width="240" height="3" rx="1.5" opacity="0.3" />
          <rect x="1095" y="905" width="130" height="3" rx="1.5" opacity="0.25" />
        </g>

        <g fill="#c6cbe6" opacity="0.18">
          <rect x="140" y="860" width="160" height="2" rx="1" />
          <rect x="420" y="900" width="220" height="2" rx="1" />
          <rect x="760" y="850" width="120" height="2" rx="1" />
          <rect x="260" y="950" width="260" height="2" rx="1" />
          <rect x="1380" y="930" width="160" height="2" rx="1" />
        </g>
      </g>

      <g className="parallax-near">
        <g transform="translate(-130 60)">
          <path
            d="M0 640 C 70 610 120 600 180 612 C 240 590 300 600 340 640 C 380 690 430 720 470 770 L480 850 L0 850 Z"
            fill={`url(#${ref("near")})`}
          />
          <g>
            <rect x="150" y="604" width="26" height="20" fill="#f4ece2" />
            <rect x="150" y="598" width="26" height="7" fill="#f8f3ec" />
            <rect x="181" y="611" width="20" height="16" fill="#ebe1d4" />
            <rect x="118" y="618" width="22" height="17" fill="#efe6da" />
            <path d="M228 612 a 12 12 0 0 1 24 0 Z" fill="#5f86c6" />
            <rect x="228" y="612" width="24" height="18" fill="#f4ece2" />
            <rect x="157" y="612" width="5" height="7" fill="#3c4f7a" />
            <rect x="186" y="617" width="4" height="6" fill="#3c4f7a" />
            <rect x="236" y="619" width="6" height="11" fill="#3c4f7a" />
            <path d="M290 640 C 288 610 292 590 296 586 C 300 590 304 610 302 640 Z" fill="#202442" />
            <path d="M312 648 C 310 625 314 608 317 604 C 320 608 324 625 322 648 Z" fill="#202442" />
          </g>
        </g>

        <path
          d="M1600 560 C 1540 570 1500 600 1470 650 C 1440 700 1400 740 1370 770 L1352 850 L1600 850 Z"
          fill={`url(#${ref("cliff")})`}
        />

        <g transform="translate(560 790)">
          <path d="M0 0 L58 0 L48 12 L10 12 Z" fill="#1b2140" />
          <path d="M30 -2 L30 -70 L62 -4 Z" fill="#fbf3e6" />
          <path d="M27 -2 L27 -54 L6 -4 Z" fill="#f2dccb" />
          <rect x="28" y="-72" width="2" height="72" fill="#1b2140" />
        </g>
        <path d="M548 806 C 580 812 620 812 652 806" stroke="#e8c4a6" strokeOpacity="0.5" strokeWidth="2" fill="none" />
      </g>
    </svg>
  );
}

function DayScene({ className, id }: SceneProps) {
  const ref = (name: string) => `${id}-${name}`;
  return (
    <svg viewBox="0 150 1600 1000" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={ref("sky")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c63b0" />
          <stop offset="0.45" stopColor="#5b93d6" />
          <stop offset="0.72" stopColor="#a9cdee" />
          <stop offset="0.78" stopColor="#dcecf8" />
        </linearGradient>
        <linearGradient id={ref("sea")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4d8fd0" />
          <stop offset="0.3" stopColor="#2367b3" />
          <stop offset="1" stopColor="#0f3f7d" />
        </linearGradient>
        <radialGradient id={ref("sun")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="0.3" stopColor="#fff6d8" stopOpacity="0.4" />
          <stop offset="1" stopColor="#fff6d8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={ref("rock")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d9c3a0" />
          <stop offset="1" stopColor="#a88b66" />
        </linearGradient>
        <linearGradient id={ref("far")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fb0d6" />
          <stop offset="1" stopColor="#a9c3e0" />
        </linearGradient>
      </defs>

      <g className="parallax-sky">
        <rect y="-200" width="1600" height="1100" fill={`url(#${ref("sky")})`} />
        <circle cx="330" cy="250" r="220" fill={`url(#${ref("sun")})`} />
        <circle cx="330" cy="250" r="42" fill="#fffdf3" />
        <g fill="#ffffff">
          <g opacity="0.85">
            <ellipse cx="760" cy="300" rx="120" ry="34" />
            <ellipse cx="830" cy="278" rx="80" ry="40" />
            <ellipse cx="700" cy="310" rx="70" ry="24" />
          </g>
          <g opacity="0.7">
            <ellipse cx="1240" cy="220" rx="150" ry="30" />
            <ellipse cx="1300" cy="200" rx="90" ry="34" />
          </g>
          <ellipse cx="1000" cy="440" rx="190" ry="12" opacity="0.5" />
          <ellipse cx="420" cy="500" rx="160" ry="10" opacity="0.45" />
        </g>
        <g stroke="#1d3c6e" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.55">
          <path d="M560 380 q 9 -8 18 0 q 9 -8 18 0" />
          <path d="M610 352 q 7 -6 14 0 q 7 -6 14 0" />
          <path d="M1010 330 q 8 -7 16 0 q 8 -7 16 0" />
        </g>
      </g>

      <g className="parallax-horizon">
        <path d="M60 770 C 160 744 260 738 350 752 C 420 744 470 752 520 770 Z" fill={`url(#${ref("far")})`} />
        <path d="M640 770 C 720 748 800 742 880 756 C 930 750 970 758 1000 770 Z" fill={`url(#${ref("far")})`} opacity="0.85" />
        <rect y="770" width="1600" height="420" fill={`url(#${ref("sea")})`} />
        <g fill="#ffffff">
          <rect x="250" y="786" width="140" height="3" rx="1.5" opacity="0.7" />
          <rect x="300" y="806" width="70" height="3" rx="1.5" opacity="0.55" />
          <rect x="220" y="830" width="200" height="3" rx="1.5" opacity="0.4" />
          <rect x="680" y="860" width="120" height="2" rx="1" opacity="0.35" />
          <rect x="420" y="900" width="240" height="2" rx="1" opacity="0.3" />
          <rect x="900" y="940" width="180" height="2" rx="1" opacity="0.25" />
        </g>
      </g>

      <g className="parallax-near">
        <path
          d="M1600 500 L1290 500 C 1250 504 1220 540 1190 600 C 1160 660 1120 730 1070 770 L1600 770 Z"
          fill={`url(#${ref("rock")})`}
        />
        <path d="M1600 560 C 1520 580 1460 640 1410 710 C 1390 740 1370 760 1350 770 L1600 770 Z" fill="#9c7f5c" opacity="0.55" />
        <g>
          <rect x="1300" y="462" width="46" height="44" fill="#fbfbf8" />
          <rect x="1350" y="448" width="38" height="58" fill="#f3f1ec" />
          <path d="M1350 448 a 19 19 0 0 1 38 0 Z" fill="#2a63b8" />
          <rect x="1392" y="466" width="54" height="40" fill="#fbfbf8" />
          <rect x="1450" y="452" width="40" height="54" fill="#f6f4ef" />
          <rect x="1494" y="470" width="56" height="36" fill="#fbfbf8" />
          <rect x="1554" y="444" width="46" height="62" fill="#f3f1ec" />
          <path d="M1554 444 a 23 23 0 0 1 46 0 Z" fill="#2a63b8" />
          <rect x="1575" y="416" width="4" height="8" fill="#2a63b8" />
          <rect x="1236" y="512" width="42" height="36" fill="#f6f4ef" />
          <rect x="1204" y="556" width="34" height="34" fill="#fbfbf8" />
          <rect x="1314" y="478" width="8" height="12" fill="#2a63b8" />
          <rect x="1362" y="470" width="7" height="14" fill="#3b4a66" />
          <rect x="1406" y="480" width="8" height="12" fill="#2a63b8" />
          <rect x="1428" y="486" width="8" height="20" fill="#2a63b8" />
          <rect x="1464" y="468" width="7" height="12" fill="#3b4a66" />
          <rect x="1512" y="482" width="8" height="12" fill="#2a63b8" />
          <rect x="1570" y="466" width="8" height="14" fill="#3b4a66" />
          <rect x="1250" y="524" width="7" height="10" fill="#2a63b8" />
          <rect x="1216" y="566" width="7" height="10" fill="#3b4a66" />
        </g>
        <path d="M0 720 C 40 700 90 696 130 712 C 160 724 180 750 196 770 L0 770 Z" fill="#b39573" />

        <g transform="translate(760 800)">
          <path d="M0 0 L76 0 L64 15 L12 15 Z" fill="#1e2f55" />
          <path d="M40 -3 L40 -96 L82 -6 Z" fill="#ffffff" />
          <path d="M36 -3 L36 -72 L8 -6 Z" fill="#eef3fb" />
          <rect x="37" y="-98" width="2.5" height="98" fill="#1e2f55" />
        </g>
        <path d="M744 820 C 790 828 840 828 880 820" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="2" fill="none" />
      </g>
    </svg>
  );
}

const STARS = Array.from({ length: 90 }, (_, i) => {
  const r = (n: number) => (((Math.sin(i * 127.1 + n * 311.7) * 43758.5453) % 1) + 1) % 1;
  return { x: r(1) * 1600, y: r(2) * 620, size: 0.8 + r(3) * 1.6, opacity: 0.35 + r(4) * 0.6 };
});

function NightScene({ className, id }: SceneProps) {
  const ref = (name: string) => `${id}-${name}`;
  return (
    <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={ref("sky")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#050b1f" />
          <stop offset="0.5" stopColor="#0e1d3b" />
          <stop offset="0.77" stopColor="#24386b" />
        </linearGradient>
        <linearGradient id={ref("sea")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1f325f" />
          <stop offset="0.4" stopColor="#0f1d3d" />
          <stop offset="1" stopColor="#060d22" />
        </linearGradient>
        <radialGradient id={ref("moonglow")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f4e6d2" stopOpacity="0.35" />
          <stop offset="1" stopColor="#f4e6d2" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={ref("beam")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffe7b0" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffe7b0" stopOpacity="0" />
        </linearGradient>
        <mask id={ref("crescent")}>
          <circle cx="1240" cy="250" r="44" fill="#fff" />
          <circle cx="1260" cy="238" r="40" fill="#000" />
        </mask>
      </defs>

      <g className="parallax-sky">
        <rect y="-200" width="1600" height="1100" fill={`url(#${ref("sky")})`} />
        <g fill="#f4e6d2">
          {STARS.map((s, i) => (
            <circle key={i} cx={s.x.toFixed(1)} cy={s.y.toFixed(1)} r={s.size.toFixed(2)} opacity={s.opacity.toFixed(2)} />
          ))}
        </g>
        <circle cx="1240" cy="250" r="200" fill={`url(#${ref("moonglow")})`} />
        <rect x="1190" y="200" width="100" height="100" fill="#f4e6d2" mask={`url(#${ref("crescent")})`} />
      </g>

      <g className="parallax-horizon">
        <path d="M120 770 C 220 736 330 728 430 746 C 500 738 560 750 610 770 Z" fill="#16244a" />
        <path d="M880 770 C 960 752 1040 748 1110 758 C 1150 754 1180 762 1200 770 Z" fill="#16244a" opacity="0.85" />
        <g fill="#ffd98a">
          <rect x="300" y="748" width="4" height="3" />
          <rect x="318" y="744" width="3" height="3" />
          <rect x="342" y="750" width="4" height="3" />
          <rect x="1010" y="757" width="3" height="3" />
          <rect x="1040" y="755" width="4" height="3" />
        </g>
        <rect y="770" width="1600" height="360" fill={`url(#${ref("sea")})`} />
        <g fill="#f4e6d2">
          <rect x="1205" y="782" width="70" height="2.5" rx="1.25" opacity="0.6" />
          <rect x="1190" y="798" width="100" height="2.5" rx="1.25" opacity="0.5" />
          <rect x="1215" y="815" width="50" height="2.5" rx="1.25" opacity="0.45" />
          <rect x="1175" y="836" width="130" height="2.5" rx="1.25" opacity="0.35" />
          <rect x="1205" y="860" width="70" height="2.5" rx="1.25" opacity="0.3" />
          <rect x="1160" y="888" width="160" height="2.5" rx="1.25" opacity="0.2" />
        </g>
      </g>

      <g className="parallax-near">
        <path d="M0 600 C 80 590 150 600 200 630 C 250 662 290 720 330 770 L0 770 Z" fill="#0a1430" />
        <path d="M196 560 L560 470 L560 640 Z" fill={`url(#${ref("beam")})`} />
        <rect x="178" y="560" width="22" height="64" fill="#e9e2d6" />
        <rect x="178" y="580" width="22" height="9" fill="#a2382a" />
        <rect x="178" y="604" width="22" height="9" fill="#a2382a" />
        <rect x="174" y="548" width="30" height="14" fill="#ffe7b0" />
        <path d="M172 548 L189 532 L206 548 Z" fill="#0a1430" />
        <path d="M1600 650 C 1520 660 1460 700 1420 740 C 1400 758 1390 766 1380 770 L1600 770 Z" fill="#0a1430" />

        <g transform="translate(700 800)">
          <path d="M0 0 L58 0 L48 12 L10 12 Z" fill="#050b1f" />
          <path d="M30 -2 L30 -70 L62 -4 Z" fill="#2a3c6b" />
          <path d="M27 -2 L27 -54 L6 -4 Z" fill="#223260" />
          <rect x="28" y="-72" width="2" height="72" fill="#050b1f" />
          <circle cx="52" cy="-6" r="3" fill="#ffd98a" />
        </g>
        <path d="M748 806 C 752 820 756 834 752 850" stroke="#ffd98a" strokeOpacity="0.4" strokeWidth="2" fill="none" />
      </g>
    </svg>
  );
}
