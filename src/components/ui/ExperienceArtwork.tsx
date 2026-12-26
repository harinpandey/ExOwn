import ObjectExplorerButton from "@/components/objects/ObjectExplorerButton";
import styles from "./ExperienceArtwork.module.css";

type ExperienceKind = "housing" | "roommates" | "rentals" | "tickets" | "news";

/** A small, self-contained editorial illustration; never represents real inventory. */
export default function ExperienceArtwork({ kind }: { kind: ExperienceKind }) {
  return <ObjectExplorerButton collection={kind==="housing"?"housing":kind} variant="artwork" label={"Explore "+kind+" objects in 3D"}><div className={styles.art} aria-hidden="true">
    <svg viewBox="0 0 320 210" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="160" cy="175" rx="118" ry="20" fill="#381017" opacity=".15"/>
      {kind === "housing" || kind === "roommates" ? <>
        <path d="M38 137L159 76 282 137 161 198Z" fill="#d0ac8d"/><path d="M38 137L161 198V205L38 144Z" fill="#a37861"/><path d="M161 198L282 137V144L161 205Z" fill="#805145"/>
        <path d="M38 137V65L159 5V77Z" fill="#ead2ae"/><path d="M159 5L282 65V137L159 77Z" fill="#ba927e"/>
        <path d="M175 34L258 76V114L175 75Z" fill="#7e4348"/><path d="M181 45L214 61V92L181 77ZM222 65L251 79V110L222 96Z" fill="#f1d2aa"/>
        <path d="M62 119L116 94 178 123 124 151Z" fill="#fff2df"/><path d="M62 119L124 151V166L62 135Z" fill="#a47865"/><path d="M124 151L178 123V138L124 166Z" fill="#7a5148"/>
        <path d="M87 110L115 97 138 107 110 121Z" fill="#e4bfa1"/><path d="M119 122L151 109 178 123 124 150 100 138Z" fill="#a6423c"/>
        {kind === "roommates" ? <><path d="M170 151L218 128 262 150 215 175Z" fill="#f9e8d1"/><path d="M170 151L215 175V187L170 164Z" fill="#a47865"/><path d="M215 175L262 150V162L215 187Z" fill="#7a5148"/><path d="M194 150L219 137 240 147 215 161Z" fill="#a6423c"/></>:<><path d="M202 118L235 102 264 116 230 133Z" fill="#e5bd91"/><path d="M203 119V148M230 133V161M262 117V145" stroke="#805345" strokeWidth="5"/><path d="M229 105V81L242 87V111Z" fill="#69333b"/></>}
      </> : kind === "rentals" ? <>
        <path d="M48 144L162 91 274 142 161 199Z" fill="#d0ae91"/><path d="M48 144V155L161 210V199Z" fill="#986c59"/><path d="M161 199L274 142V154L161 210Z" fill="#765049"/>
        <path d="M84 132L172 90 239 121 151 166Z" fill="#8b8985"/><path d="M84 132L151 166V173L84 139Z" fill="#535354"/><path d="M151 166L239 121V128L151 173Z" fill="#72716e"/>
        <path d="M87 131L174 91 173 23 86 66Z" fill="#a6a4a0"/><path d="M94 123L167 89 166 33 94 70Z" fill="#35101a"/><path d="M117 89L148 74" stroke="#edc8ae" strokeWidth="4"/><path d="M102 136L170 103 215 124 148 158Z" fill="#474647" stroke="#a6a4a0"/><path d="M140 143L161 133 177 140 156 151Z" fill="#b1aea8"/>
      </> : kind === "tickets" ? <>
        <g transform="translate(60 74) rotate(-13 100 55)"><rect width="210" height="107" rx="12" fill="#81424a"/><rect y="-7" width="210" height="107" rx="12" fill="#f3e0c2"/><path d="M148 -5V100" stroke="#9d6c5e" strokeDasharray="5 5"/><circle cx="148" cy="-7" r="8" fill="#7a3036"/><circle cx="148" cy="100" r="8" fill="#7a3036"/><path d="M18 18H121M18 30H99M18 49H115M164 19V72M170 19V72M180 19V72M184 19V72M194 19V72" stroke="#6b2229" strokeWidth="3"/><text x="18" y="78" fill="#6b2229" fontSize="14" fontWeight="bold">EXOWN / TICKET</text></g>
        <g transform="translate(83 25) rotate(10 88 45)"><rect width="176" height="90" rx="10" fill="#bc5447"/><path d="M126 0V90" stroke="#f9d4b3" strokeDasharray="4 4"/><path d="M15 18H104M15 29H75" stroke="#ffe9cf" strokeWidth="3"/><text x="15" y="66" fill="#ffe9cf" fontWeight="bold" fontSize="19">PASS IT ON</text></g>
      </> : <>
        <path d="M56 151L161 101 264 153 160 202Z" fill="#bc9478"/>
        <g transform="translate(87 24) rotate(-8 74 79)"><rect y="7" width="150" height="157" rx="5" fill="#7c5145"/><rect width="150" height="157" rx="4" fill="#faebd6"/><path d="M15 45H135M15 53H135" stroke="#71303b" strokeWidth="2"/><text x="15" y="32" fill="#6b2029" fontSize="21" fontWeight="bold">LPU NEWS</text><rect x="15" y="64" width="76" height="43" fill="#a54d48"/><path d="M99 66H135M99 75H135M99 84H135M99 93H135M15 120H135M15 129H135M15 138H104" stroke="#9e776a" strokeWidth="2"/></g>
      </>}
    </svg>
  </div></ObjectExplorerButton>;
}
