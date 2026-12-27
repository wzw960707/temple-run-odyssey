import {
  Volume2,
  VolumeX,
  Settings,
  Plus,
  X,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Check,
  Lock,
  Keyboard,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Home,
  BookOpen,
  Trophy,
  Star,
  Magnet,
  Shield,
  Ghost,
  Rocket,
  Hourglass,
  Dice5,
  Footprints,
  Zap,
  Sparkles,
  Flame,
  Wind,
  Heart,
  Gem,
  Crown,
  Sword,
  CircleHelp,
  Swords,
  MousePointer2,
  MoonStar,
  Map,
  Award,
  ScrollText,
  UserRound,
  ShoppingBag,
  MoveHorizontal,
  Infinity as Loop,
} from 'lucide'

export const icons = {
  Volume2,
  VolumeX,
  Settings,
  Plus,
  X,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Check,
  Lock,
  Keyboard,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Home,
  BookOpen,
  Trophy,
  Star,
  Magnet,
  Shield,
  Ghost,
  Rocket,
  Hourglass,
  Dice5,
  Footprints,
  Zap,
  Sparkles,
  Flame,
  Wind,
  Heart,
  Gem,
  Crown,
  Sword,
  CircleHelp,
  Swords,
  MousePointer2,
  MoonStar,
  Map,
  Award,
  ScrollText,
  UserRound,
  ShoppingBag,
  MoveHorizontal,
  Loop,
}
export type Icon = keyof typeof icons
export function icon(name: Icon, size = 24) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[
    name
  ]
    .map(
      ([tag, props]) =>
        `<${tag} ${Object.entries(props)
          .map(([k, v]) => `${k}="${v}"`)
          .join(' ')}/>`,
    )
    .join('')}</svg>`
}
export const paints = `<svg class="paints" width="0" height="0" aria-hidden="true"><defs>
<linearGradient id="leaf" x2=".2" y2="1"><stop stop-color="#fff8ce"/><stop offset=".46" stop-color="#ffe09a"/><stop offset="1" stop-color="#d5974c"/></linearGradient>
<linearGradient id="coin" x2=".2" y2="1"><stop stop-color="#fff7ac"/><stop offset=".5" stop-color="#ffbf34"/><stop offset="1" stop-color="#df7b14"/></linearGradient>
</defs></svg>`
export const coin = `<svg class="coin" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.5" fill="url(#coin)" stroke="#ffe69d" stroke-width="1.4"/><circle cx="20" cy="20" r="14" fill="#d7801c" stroke="#a05618"/><circle cx="20" cy="21.5" r="13" fill="url(#coin)"/><path fill="#ab5409" d="M20 8 28 20 20 32 12 20Z"/><path fill="#fff6a5" d="M20 9 21 20 13 20Z M27 20 20 32 21 20Z"/><path fill="#ffdc56" d="M20 9 27 20 20 20Z M13 20H20V32Z"/></svg>`
const glyphs = {
  hero: 'M7 44 10 35 15 32 12 26 18 10 24 5 30 10 36 26 33 32 38 35 41 44 30 41 24 45 18 41ZM15 25 24 37 33 25 29 21 24 15 19 21ZM10 38 20 41 13 35ZM38 38 35 35 28 41ZM18 25 23 27 22 29ZM30 25 25 27 26 29Z',
  shop: 'M5 24V15L10 9H38L43 15V24H29V21H19V24ZM9 15H13L15 11H12ZM17 15H31L30 11H18ZM35 15H39L36 11H33ZM5 26H19V32L24 35 29 32V26H43V40H5ZM10 27V38H14V27ZM34 27V38H38V27ZM21 23H27V31L24 33 21 31ZM24 25 22 27 24 30 26 27Z',
  atlas:
    'M4 11Q16 10 23 16V39Q13 34 4 35ZM44 11Q32 10 25 16V39Q35 34 44 35ZM9 17V19L19 22V20ZM9 23V25L19 28V26ZM31 23 34 29 38 23 34 16ZM1 15H2V37Q13 36 23 41V43Q12 39 1 40ZM47 15H46V37Q35 36 25 41V43Q36 39 47 40ZM24 1 26 7 31 9 26 10 24 15 22 10 17 9 22 7Z',
  quests:
    'M11 7Q7 7 7 12V33H29V37Q29 42 34 42H8Q2 42 2 37V35H5V12Q5 5 11 5H38Q45 5 45 12V15H40V36Q40 41 35 41Q31 41 31 36V31H9V13Q9 8 11 7ZM15 13V16H31V13ZM15 20V22H24V20ZM34 13H43Q43 6 38 7Q34 7 34 13ZM17 26 23 29 32 19 23 26 19 24Z',
  trophy:
    'M12 5H36L35 10H45L43 18Q38 27 31 27L27 31 26 36H31L34 39H14L17 36H22L21 31 17 27Q10 27 5 18L3 10H13ZM13 13H7Q8 20 15 23ZM35 13 33 23Q40 20 41 13ZM24 11 22 16 16 16 21 20 19 25 24 22 29 25 27 20 32 16 26 16ZM12 41H36V44H12Z',
}
export function glyph(name: keyof typeof glyphs) {
  return `<svg class="glyph" viewBox="0 0 48 48" aria-hidden="true"><path fill="url(#leaf)" fill-rule="evenodd" d="${glyphs[name]}"/></svg>`
}
export const crest = `<svg class="crest" viewBox="0 0 340 88" aria-hidden="true">
 <g fill="none" stroke="url(#leaf)">
 <circle cx="170" cy="44" r="28"/><path d="M170 12 202 44 170 76 138 44Z"/>
 <path d="M0 44H104L115 50H140M340 44H236L225 50H200M65 39H111L120 44H152M275 39H229L220 44H188"/>
 </g>
 <path fill="url(#leaf)" d="M170 0 176 37 207 44 176 49 170 88 164 49 133 44 164 37ZM151 25 166 37 163 40ZM189 25 177 40 174 37ZM151 63 163 48 166 51ZM189 63 174 51 177 48ZM111 36 117 39 111 42 105 39ZM229 36 235 39 229 42 223 39Z"/>
 <path fill="#fffde3" d="M170 28 174 44 170 60 166 44Z"/>
</svg>`
