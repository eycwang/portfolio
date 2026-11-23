// Generated illustrations, drawn as SVG in the template's palette.
// Every colour is a CSS variable, so each image follows the Dark / Light theme.
// Each scene = seeded terrain contours + grid (like the route map) + a line-art motif.

const W = 400;
const H = 220;
const line = { fill: "none", stroke: "var(--signal)", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" };
const accent = { ...line, stroke: "var(--route-light)" };
const solid = { fill: "var(--panel)", stroke: "var(--signal)", strokeWidth: 2.2, strokeLinejoin: "round" };
const soft = { fill: "var(--soft)", stroke: "var(--signal)", strokeWidth: 2.2, strokeLinejoin: "round" };
const label = { fill: "var(--muted)", fontFamily: "var(--mono)", fontSize: 11, letterSpacing: ".06em" };

function seeded(name) {
  let h = 2166136261;
  for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function contours(name) {
  const rand = seeded(name);
  const paths = [];
  for (let blob = 0; blob < 6; blob += 1) {
    const cx = W * (-.9 + blob * .55 + rand() * .2);
    const cy = H * (.2 + rand() * .6);
    const phase = rand() * 6;
    for (let ring = 2; ring <= 7; ring += 1) {
      let d = "";
      for (let i = 0; i <= 48; i += 1) {
        const a = (i / 48) * Math.PI * 2;
        const warp = 1 + .17 * Math.cos(3 * a + phase) + .1 * Math.sin(5 * a);
        const x = cx + Math.cos(a) * ring * 22 * warp;
        const y = cy + Math.sin(a) * ring * 13 * warp;
        d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      paths.push(<path key={`${blob}-${ring}`} d={`${d}Z`} fill="none" stroke="var(--contour)" strokeWidth="1" />);
    }
  }
  return paths;
}

const cylinder = (x, y, w = 44, h = 46, key) => (
  <g key={key}>
    <path d={`M${x} ${y}v${h}a${w / 2} 8 0 0 0 ${w} 0v${-h}`} {...solid} />
    <ellipse cx={x + w / 2} cy={y} rx={w / 2} ry="8" {...soft} />
    <path d={`M${x} ${y + h / 2}a${w / 2} 8 0 0 0 ${w} 0`} {...line} strokeWidth="1.4" opacity=".6" />
  </g>
);

const arrow = (x1, y1, x2, y2, style = line, key) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const h = 9;
  const p = (da) => `${(x2 - Math.cos(a + da) * h).toFixed(1)} ${(y2 - Math.sin(a + da) * h).toFixed(1)}`;
  return <path key={key} d={`M${x1} ${y1}L${x2} ${y2}M${p(.5)}L${x2} ${y2}L${p(-.5)}`} {...style} />;
};

const motifs = {
  // ---- career stages -------------------------------------------------------
  davis: () => (
    <>
      <path d="M60 176H340" {...accent} strokeDasharray="2 8" />
      {[0, 1, 2].map((i) => <rect key={i} x={92 + i * 6} y={150 - i * 19} width={104 - i * 12} height="17" rx="2" {...solid} />)}
      <path d="M96 84L146 66L196 84L146 102Z" {...soft} />
      <path d="M146 84V120M178 90V112" {...line} />
      <circle cx="178" cy="114" r="3" fill="var(--route-light)" />
      <path d="M268 176V118" {...line} strokeWidth="4" />
      <circle cx="268" cy="92" r="34" {...soft} />
      <circle cx="240" cy="110" r="20" {...soft} />
      <circle cx="296" cy="108" r="22" {...soft} />
      <path d="M258 98l10 10 14-16" {...line} opacity=".55" />
    </>
  ),
  research: () => (
    <>
      {[0, 1, 2].map((c) => [0, 1].map((r) => (
        <g key={`${c}${r}`}>
          <rect x={104 + c * 66} y={62 + r * 56} width="52" height="40" rx="3" {...(c === 1 && r === 0 ? soft : solid)} />
          <path d={`M${110 + c * 66} ${72 + r * 56}h18`} {...line} strokeWidth="1.5" opacity=".6" />
        </g>
      )))}
      <g transform="translate(196 82)">
        <ellipse cx="0" cy="0" rx="9" ry="12" fill="var(--route-light)" />
        <path d="M-9 -4h-8M9 -4h8M-9 4h-8M9 4h8M-4 -12l-4 -7M4 -12l4 -7" {...accent} strokeWidth="1.8" />
      </g>
      <text x="104" y="190" {...label}>failing build</text>
      {arrow(200, 186, 236, 186, accent)}
      <text x="246" y="190" {...label}>passing build</text>
    </>
  ),
  intern: () => (
    <>
      <circle cx="318" cy="58" r="16" fill="var(--route-light)" opacity=".85" />
      <path d="M44 178H360" {...line} />
      <path d="M84 178V118h20v60M108 178V96h24v82M136 178V128h18v50" {...solid} />
      <path d="M170 178V70M158 70h24M162 62h16l-8 -12z" {...line} />
      <path d="M232 178V104h22v74M258 178V64l12 -12 12 12v114M286 178V92h20v86M310 178V118h18v60" {...solid} />
      <text x="94" y="200" {...label}>SEATTLE</text>
      <text x="254" y="200" {...label}>NEW YORK</text>
      <path d="M150 60c40-30 90-30 130 0" {...accent} strokeDasharray="3 7" />
    </>
  ),
  music: () => (
    <>
      {[58, 46, 36, 26].map((r) => <circle key={r} cx="138" cy="110" r={r} {...(r === 58 ? solid : line)} strokeWidth={r === 58 ? 2.2 : 1.2} opacity={r === 58 ? 1 : .55} />)}
      <circle cx="138" cy="110" r="12" fill="var(--route-light)" />
      <circle cx="138" cy="110" r="3" fill="var(--panel)" />
      {[38, 62, 84, 50, 96, 70, 44, 80, 58, 34, 66].map((h, i) => (
        <g key={i}>
          <rect x={222 + i * 14} y={160 - h} width="8" height={h} rx="2" fill="var(--signal)" opacity={i % 2 ? .55 : .9} />
          <rect x={222 + i * 14} y={152 - h} width="8" height="3" rx="1" fill="var(--route-light)" />
        </g>
      ))}
      <path d="M216 170H380" {...line} />
    </>
  ),
  care: () => (
    <>
      <path d="M40 70H128L142 40L160 104L176 54L188 70H360" {...accent} strokeWidth="2.6" />
      <path d="M318 52h12v-12h12v12h12v12h-12v12h-12v-12h-12z" {...soft} />
      {cylinder(86, 128, 50, 40, "a")}
      {cylinder(176, 128, 50, 40, "b")}
      {cylinder(266, 128, 50, 40, "c")}
      {arrow(140, 150, 170, 150, line, "x")}
      {arrow(230, 150, 260, 150, line, "y")}
      <text x="88" y="200" {...label}>extract</text>
      <text x="176" y="200" {...label}>transform</text>
      <text x="272" y="200" {...label}>warehouse</text>
    </>
  ),
  tiktok: () => (
    <>
      <path d="M128 40L182 58L178 120Q172 158 128 182Q84 158 78 120L74 58Z" {...soft} />
      <path d="M104 110l18 18 32-38" {...line} strokeWidth="3.4" />
      {[["copyright", .82], ["likeness", .64], ["fairness", .9], ["risk", .38]].map(([name, v], i) => (
        <g key={name}>
          <text x="222" y={66 + i * 34} {...label}>{name}</text>
          <rect x="222" y={72 + i * 34} width="140" height="8" rx="4" fill="var(--soft)" stroke="var(--edge)" />
          <rect x="222" y={72 + i * 34} width={140 * v} height="8" rx="4" fill={name === "risk" ? "var(--route-light)" : "var(--signal)"} />
        </g>
      ))}
      <path d="M60 100H200" {...accent} strokeDasharray="2 6" opacity=".8" />
    </>
  ),

  // ---- governance pipeline -------------------------------------------------
  intake: () => (
    <>
      {[-36, -20, -6, 8, 22, 36].map((dx, i) => <path key={i} d={`M${200 + dx} 20V${118 + (i % 3) * 6}`} {...line} strokeWidth="1.6" opacity={i % 2 ? .55 : .9} />)}
      <ellipse cx="200" cy="146" rx="96" ry="22" {...soft} />
      <ellipse cx="200" cy="146" rx="60" ry="13" {...line} opacity=".5" />
      <ellipse cx="200" cy="146" rx="28" ry="6" {...accent} />
      <text x="138" y="200" {...label}>AI-generated content</text>
    </>
  ),
  detect: () => (
    <>
      <path d="M200 26V70" {...line} strokeWidth="4" />
      {[80, 160, 240, 320].map((x, i) => (
        <g key={x}>
          <path d={`M200 70C200 104 ${x} 96 ${x} 132`} {...line} />
          <circle cx={x} cy="146" r="14" {...(i === 2 ? soft : solid)} />
          <path d={`M${x + 10} ${156}l9 9`} {...line} />
        </g>
      ))}
      <text x="44" y="196" {...label}>copyright</text>
      <text x="150" y="196" {...label}>IP</text>
      <text x="214" y="196" {...label}>likeness</text>
      <text x="292" y="196" {...label}>fairness</text>
    </>
  ),
  score: () => (
    <>
      <path d="M100 170A100 100 0 0 1 300 170" {...line} strokeWidth="10" opacity=".25" />
      <path d="M100 170A100 100 0 0 1 252 84" {...line} strokeWidth="10" />
      {Array.from({ length: 11 }, (_, i) => {
        const a = Math.PI * (1 - i / 10);
        return <path key={i} d={`M${200 + Math.cos(a) * 84} ${170 - Math.sin(a) * 84}L${200 + Math.cos(a) * 74} ${170 - Math.sin(a) * 74}`} {...line} strokeWidth="1.5" />;
      })}
      <path d="M200 170L252 112" {...accent} strokeWidth="3.4" />
      <circle cx="200" cy="170" r="8" fill="var(--route-light)" />
      <text x="166" y="200" {...label}>unified score</text>
    </>
  ),
  route: () => (
    <>
      <path d="M40 110H170" {...line} strokeWidth="4" />
      {arrow(170, 110, 330, 52, line, "a")}
      {arrow(170, 110, 330, 110, accent, "b")}
      {arrow(170, 110, 330, 168, line, "c")}
      <circle cx="170" cy="110" r="9" fill="var(--route-light)" />
      <text x="262" y="40" {...label}>auto-clear</text>
      <text x="262" y="98" {...label}>human review</text>
      <text x="262" y="192" {...label}>enforce</text>
    </>
  ),
  decide: () => (
    <>
      <rect x="96" y="34" width="132" height="156" rx="4" {...solid} />
      {[60, 80, 100, 120, 140].map((y, i) => <path key={y} d={`M116 ${y}H${208 - (i % 2) * 34}`} {...line} strokeWidth="1.6" opacity=".6" />)}
      <circle cx="270" cy="140" r="40" {...soft} />
      <circle cx="270" cy="140" r="31" {...accent} strokeDasharray="3 5" />
      <path d="M252 140l12 12 24-26" {...line} strokeWidth="3.4" />
      <text x="104" y="210" {...label}>audit log</text>
    </>
  ),

  // ---- expertise ------------------------------------------------------------
  data: () => (
    <>
      {cylinder(56, 92, 54, 52, "a")}
      {cylinder(290, 92, 54, 52, "b")}
      <path d="M118 118H282" {...line} strokeWidth="6" opacity=".22" />
      <path d="M118 118H282" {...accent} strokeDasharray="10 12" />
      {[150, 190, 230].map((x) => <rect key={x} x={x} y="104" width="28" height="28" rx="3" {...solid} />)}
    </>
  ),
  backend: () => {
    const nodes = [[90, 70], [90, 150], [200, 110], [310, 60], [310, 160], [200, 40], [200, 180]];
    const links = [[0, 2], [1, 2], [2, 3], [2, 4], [5, 2], [6, 2], [0, 5], [4, 6]];
    return (
      <>
        {links.map(([a, b]) => <path key={`${a}${b}`} d={`M${nodes[a][0]} ${nodes[a][1]}L${nodes[b][0]} ${nodes[b][1]}`} {...line} strokeWidth="1.6" opacity=".7" />)}
        {nodes.map(([x, y], i) => <rect key={i} x={x - 16} y={y - 12} width="32" height="24" rx="4" {...(i === 2 ? soft : solid)} />)}
        <circle cx="200" cy="110" r="4" fill="var(--route-light)" />
      </>
    );
  },
  ai: () => (
    <>
      <path d="M60 30V180H200" {...line} />
      {[[80, 160], [96, 140], [112, 150], [126, 120], [142, 116], [156, 96], [170, 84], [184, 62]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4" fill="var(--signal)" />)}
      <path d="M70 170L192 54" {...accent} strokeDasharray="4 6" />
      {[[256, 56], [256, 110], [256, 164], [340, 84], [340, 138]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="13" {...(i === 3 ? soft : solid)} />)}
      {[[256, 56], [256, 110], [256, 164]].flatMap(([x, y]) => [[340, 84], [340, 138]].map(([x2, y2]) => <path key={`${y}${y2}`} d={`M${x + 13} ${y}L${x2 - 13} ${y2}`} {...line} strokeWidth="1.2" opacity=".6" />))}
    </>
  ),
  platform: () => (
    <>
      {[0, 1, 2].map((i) => <path key={i} d={`M110 ${150 - i * 36}L200 ${176 - i * 36}L290 ${150 - i * 36}L200 ${124 - i * 36}Z`} {...(i === 2 ? soft : solid)} />)}
      <g transform="translate(330 60)">
        <path d="M0 -26L22 -13V13L0 26L-22 13V-13Z" {...soft} />
        <circle r="8" {...accent} />
        {[0, 1, 2, 3, 4, 5].map((k) => <path key={k} d={`M${Math.cos(k * Math.PI / 3) * 8} ${Math.sin(k * Math.PI / 3) * 8}L${Math.cos(k * Math.PI / 3) * 17} ${Math.sin(k * Math.PI / 3) * 17}`} {...line} strokeWidth="1.6" />)}
      </g>
    </>
  ),

  // ---- beyond work -------------------------------------------------------------
  photo: () => (
    <>
      <path d="M30 40v-16h16M370 40v-16h-16M30 180v16h16M370 180v16h-16" {...line} />
      <rect x="120" y="70" width="160" height="104" rx="10" {...solid} />
      <rect x="146" y="56" width="44" height="16" rx="3" {...soft} />
      <circle cx="200" cy="122" r="34" {...soft} />
      <circle cx="200" cy="122" r="20" {...line} />
      <circle cx="200" cy="122" r="7" fill="var(--route-light)" />
      <circle cx="258" cy="88" r="5" fill="var(--route-light)" />
    </>
  ),
  walks: () => (
    <>
      <circle cx="300" cy="56" r="20" fill="var(--route-light)" opacity=".85" />
      <path d="M20 150L90 92L130 124L190 70L262 140L310 112L380 150" {...soft} />
      <path d="M20 190L120 176L200 184L380 168" {...line} />
      <path d="M200 186C180 166 230 158 210 140S250 124 236 112" {...accent} strokeDasharray="2 7" />
      <path d="M70 176V140M60 150l10-14 10 14M58 162l12-16 12 16" {...line} />
    </>
  ),
  reading: () => (
    <>
      <path d="M200 64C166 48 124 48 90 60V178C124 166 166 166 200 182C234 166 276 166 310 178V60C276 48 234 48 200 64Z" {...soft} />
      <path d="M200 64V182" {...line} />
      {[86, 104, 122, 140].map((y) => <g key={y}><path d={`M110 ${y}C140 ${y - 6} 166 ${y - 4} 186 ${y + 2}`} {...line} strokeWidth="1.4" opacity=".6" /><path d={`M214 ${y + 2}C234 ${y - 4} 260 ${y - 6} 290 ${y}`} {...line} strokeWidth="1.4" opacity=".6" /></g>)}
      <circle cx="320" cy="44" r="5" fill="var(--route-light)" />
      <circle cx="78" cy="38" r="3" fill="var(--route-light)" />
    </>
  ),
  film: () => (
    <>
      <rect x="40" y="58" width="190" height="104" rx="4" {...solid} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <g key={i}><rect x={50 + i * 26} y="64" width="12" height="8" rx="1" fill="var(--signal)" opacity=".7" /><rect x={50 + i * 26} y="148" width="12" height="8" rx="1" fill="var(--signal)" opacity=".7" /></g>)}
      <rect x="60" y="82" width="68" height="56" rx="2" {...soft} />
      <rect x="142" y="82" width="68" height="56" rx="2" {...soft} />
      <circle cx="94" cy="110" r="12" fill="var(--route-light)" opacity=".85" />
      {[[290, 80], [318, 96], [290, 112], [318, 128], [346, 80], [346, 112]].map(([x, y], i) => (
        <path key={i} d={`M${x} ${y - 15}L${x + 13} ${y - 7.5}V${y + 7.5}L${x} ${y + 15}L${x - 13} ${y + 7.5}V${y - 7.5}Z`} {...(i === 1 ? soft : solid)} strokeWidth="1.6" />
      ))}
    </>
  ),
};

export function Art({ name, label: ariaLabel, className = "" }) {
  const motif = motifs[name];
  return (
    <svg className={`art ${className}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" overflow="hidden"
      role={ariaLabel ? "img" : undefined} aria-label={ariaLabel} aria-hidden={ariaLabel ? undefined : true}>
      {/* the backdrop runs well past the viewBox so any frame shape is filled while the motif stays whole */}
      <rect x={-W * 3} y={-H * 3} width={W * 7} height={H * 7} fill="var(--map)" />
      {Array.from({ length: 61 }, (_, i) => <path key={`g${i}`} d={`M${(i - 26) * 47} ${-H * 3}V${H * 4}`} stroke="var(--grid)" strokeWidth="1" />)}
      {Array.from({ length: 21 }, (_, i) => <path key={`h${i}`} d={`M${-W * 3} ${(i - 8) * 47}H${W * 4}`} stroke="var(--grid)" strokeWidth="1" />)}
      {contours(name)}
      {motif && motif()}
    </svg>
  );
}
