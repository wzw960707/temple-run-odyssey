import { randomStream } from '../random'
import traveler from './traveler.svg?raw'

// The title painting is composed in depth order. A seeded layout keeps the distant
// skyline and chipped stone in the same place after a resize or a return to camp.
export function paintTitle(root: HTMLElement) {
  const random = randomStream(82857)
  const r = (n: number) => Math.round(random() * n)
  const repeat = (n: number, draw: (i: number) => string) =>
    Array.from({ length: n }, (_, i) => draw(i)).join('')
  const at = (x: number, y: number, s: number, content: string) =>
    `<g transform="translate(${x} ${y}) scale(${s})">${content}</g>`
  const path = (d: string, fill: string, alpha = 1) => `<path fill="${fill}" opacity="${alpha}" d="${d}"/>`
  const circle = (x: number, y: number, r: number, c: string) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
  const rect = (x: number, y: number, w: number, h: number, c: string) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`
  const grad = (id: string, colors: string[], horizontal = false) =>
    `<linearGradient id="${id}" x2="${horizontal ? 1 : 0}" y2="${horizontal ? 0 : 1}">${colors.map((color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`).join('')}</linearGradient>`
  const haze = (id: string, color: string) =>
    `<radialGradient id="${id}"><stop stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`
  const gradients = [
    grad('sky', [
      '#092043',
      '#176495',
      '#55b5c8',
      '#ffcb94',
      '#fff3c2',
      '#92dbd4',
      '#4994a9',
      '#23536a',
      '#0f293f',
    ]),
    grad('mount', ['#658599', '#91bdc4', '#ffe1b2']),
    grad('rock', ['#29607a', '#337187', '#99ded5']),
    grad('temple', ['#363f51', '#234663', '#4590a2', '#8ae6df']),
    grad('light', ['#ffe29a', '#ffb462', '#a7653d', '#43657b']),
    grad('falls', ['#fffbd6', '#97fff3', '#5ce1e5', '#56bacc']),
    grad('cloud', ['#ffedb7', '#faa886', '#b5808f', '#8396b4']),
    grad('front', ['#448193', '#184460', '#0c223b']),
    grad('floor', ['#f5c377', '#9f755d', '#48505c', '#172437']),
    grad('pillar', ['#243949', '#183749', '#0f2238']),
    grad('ring', ['#fffbbe', '#ffd26a', '#d58439', '#fff598']),
    haze('sun', '#ffefac'),
    haze('halo', '#ffbb4c'),
    haze('blue', '#5effff'),
    haze('mist', '#cdfff3'),
    haze('shine', '#fffcd9'),
    haze('shade', '#07172b'),
  ].join('')
  const star = (x: number, y: number, s: number) =>
    at(
      x,
      y,
      s,
      circle(0, 0, 22, 'url(#halo)') + path('M0 -19 2 -2 13 0 2 1 0 18 -1 1 -13 0 -1 -2Z', '#fffec4'),
    )
  function cloud(x: number, y: number, s: number, mirror = 1) {
    const curve =
      'M0 0 Q24 -8 70 -12 Q107 -54 164 -45 Q184 -79 207 -73 C242 -135 300 -114 317 -94 Q361 -100 370 -60 Q391 -69 421 -38 L570 4Z'
    return at(
      x,
      y,
      s,
      `<g transform="scale(${mirror} 1)">` +
        path(curve, '#fff6bc') +
        `<g transform="translate(12 4)">` +
        path(curve, 'url(#cloud)') +
        '</g>' +
        path(
          'M42 -3 154 -18 Q181 -47 230 -36 Q263 -95 314 -49 L330 -51 437 2 228 20 75 21 168 7Z',
          '#5789a3',
          0.35,
        ) +
        repeat(18, () => {
          const x = r(340)
          return path(`M${x} ${r(32) - 15}l${r(195)} -4 -53 4Z`, '#fff6c4', 0.72)
        }) +
        '</g>',
    )
  }
  function ridge(y: number, size: number, color: string, edge: string) {
    return repeat(25, (i) => {
      const x = i * 70,
        top = y - r(size) - Math.abs(x - 1010) * 0.31,
        width = 30 + r(75)
      return at(
        x,
        top,
        1,
        path(
          `M-170 ${y + 300 - top} -78 132 -39 96 -32 48 -9 20 -7 7 12 0 28 26 35 70 55 73 63 114 ${width + 60} ${y + 310 - top}Z`,
          color,
        ) +
          path(
            x > 1000
              ? 'M-78 132 -39 96 -32 48 -9 20 -7 7 12 0 6 54 -13 69 -18 100 -38 122 -32 100Z'
              : 'M12 0 28 26 35 70 55 73 63 114 36 99 32 119 21 53 14 62Z',
            edge,
            0.76,
          ),
      )
    })
  }
  function canopy(x: number, y: number, w: number, h: number, base: string, light: string) {
    return repeat(Math.floor(w / 5), () => {
      const u = r(w),
        v = r(h),
        j = 3 + r(8)
      return at(
        x + u,
        y + v,
        j / 5,
        path('M-8 1 -4 -3 -2 -3 1 -6 7 -4 5 -2 11 -2 8 1 10 3 0 8 -3 4 -10 4Z', base) +
          path('M-8 1 -4 -3 -2 -3 1 -6 7 -4 0 -3 -3 0Z', light, 0.65),
      )
    })
  }
  function cascade(x: number, y: number, w: number, h: number) {
    return at(
      x,
      y,
      1,
      path(`M-4 3 Q-4 -5 ${w} -1 L${w + 6} ${h}H-6Z`, 'url(#falls)', 0.87) +
        repeat(10, () => rect(r(w), r(h * 0.3), 1 + r(w / 8), r(h * 0.6), '#fffee0a3')) +
        `<ellipse cy="${h}" rx="${w * 3}" ry="${h * 0.39}" fill="url(#mist)"/>`,
    )
  }
  function cliff(x: number, y: number, s: number) {
    return at(
      x,
      y,
      s,
      path(
        'M-173 9 -115 -19 79 -15 164 7 157 61 135 63 100 137 83 122 58 183 31 185 -1 287 -18 213 -68 178 -74 122 -95 132 -121 57 -166 52Z',
        'url(#rock)',
      ) +
        repeat(23, () => {
          const x = r(310) - 155
          return path(
            `M${x} 3l${r(22) + 3} 0 -9 ${r(140 - Math.abs(x) * 0.72) + 22}Z`,
            random() > 0.5 ? '#192f50' : '#ffcd85',
            0.23,
          )
        }) +
        canopy(-156, -20, 320, 22, '#155367', '#6adea0') +
        repeat(12, () => {
          const x = r(360) - 180
          return path(`M${x} ${r(185) + 70}l5 -3 9 2 -8 ${r(18) + 4}Z`, '#37718c')
        }),
    )
  }
  function obelisk(x: number, y: number, s: number, c = 'url(#temple)') {
    return at(
      x,
      y,
      s,
      path('M-27 0 -23 -35 -17 -40 -13 -144 0 -190 14 -144 20 -49 25 -45 30 0Z', c) +
        path('M-13 -144 0 -190 14 -144 1 -133Z M-18 -74 0 -65 19 -74 18 -68 0 -57 -18 -67Z', 'url(#light)') +
        path('M-13 -144 -9 -141 -14 -40 -19 -32 -21 0 -27 0 -23 -35 -17 -40Z', '#ffd391', 0.8) +
        path('M0 -126 6 -107 0 -88 -6 -107ZM0 -48 5 -40 0 -32 -5 -40Z', '#64ffed') +
        circle(0, -109, 28, 'url(#blue)'),
    )
  }
  function sanctuary() {
    const tier = (i: number) => {
      const w = 61 + i * 28,
        y = i * 26
      return at(
        0,
        y,
        1,
        rect(-w, 0, w * 2, 31, 'url(#pillar)') +
          rect(-w - 6, -3, 2 * w + 12, 6, '#867255') +
          rect(-w - 5, -4, 2 * w + 10, 2, '#ffdf83') +
          path(`M${-w} 3h${2 * w} l-14 6H${-w}Z`, '#12283a') +
          repeat(Math.floor(w / 9), (j) =>
            rect(-w + 5 + j * 18, 10, 6, 12, j % 4 === 0 ? '#65dbc2' : '#546361'),
          ) +
          canopy(-w - 5, 16, 2 * w, 7, '#164e51', '#6b925e'),
      )
    }
    return at(
      1010,
      350,
      1,
      cliff(0, 168, 1.63) +
        cascade(-199, 175, 33, 289) +
        cascade(151, 167, 41, 306) +
        cascade(-149, 177, 9, 243) +
        cascade(197, 176, 8, 213) +
        repeat(
          2,
          (i) =>
            `<g transform="scale(${i === 0 ? 1 : -1} 1)">` +
            obelisk(164, 151, 0.88) +
            obelisk(220, 174, 0.62) +
            obelisk(113, 91, 0.62) +
            obelisk(79, 39, 0.75) +
            '</g>',
        ) +
        repeat(7, tier) +
        path(
          'M-46 1 -46 -45 -54 -46 -54 -56 -38 -59 -38 -67 -23 -67 -23 -75 -9 -75 0 -91 9 -75 23 -75 23 -67 38 -67 38 -59 54 -56 54 -46 46 -45 46 1Z',
          '#273548',
        ) +
        path(
          'M-54 -55 -24 -55 0 -71 24 -55 54 -55 51 -49 23 -51 0 -64 -23 -51 -51 -49Z M0 -87 5 -75 0 -69 -5 -75Z',
          '#ffdc78',
        ) +
        path('M-28 2 -28 -34 0 -55 28 -34 28 2Z', '#ac7d44') +
        path('M-24 2 -24 -32 0 -50 24 -32 24 2Z', '#0a3744') +
        path('M-14 2 -14 -30 0 -41 14 -30 14 2Z', '#8fffff') +
        circle(0, -12, 57, 'url(#blue)') +
        path('M-22 0 22 0 95 182H-95Z', '#78594a') +
        repeat(45, (i) => {
          const w = 20 + i * 1.35
          return rect(-w, i * 4, w * 2, 2, '#efb76e')
        }) +
        path('M-22 0 -91 182H-84L-19 0ZM22 0 91 182H84L19 0Z', '#ffe18c') +
        repeat(
          4,
          (i) =>
            obelisk(-43 - i * 23, 40 + i * 42, 0.21 + i * 0.05) +
            obelisk(43 + i * 23, 40 + i * 42, 0.21 + i * 0.05),
        ) +
        `<ellipse cy="195" rx="388" ry="166" fill="url(#mist)" opacity=".45"/>`,
    )
  }
  function astrolabe() {
    const hoop = (rad: number, stroke: string, w: number, dash = '') =>
      `<circle r="${rad}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-dasharray="${dash || 'none'}"/>`
    return at(
      1010,
      239,
      1,
      circle(0, 0, 344, 'url(#halo)') +
        circle(0, 0, 218, 'url(#shine)') +
        hoop(164, '#fff4b0', 1) +
        hoop(149, '#fffdea', 1.5) +
        hoop(131, '#835439', 17, '64 5') +
        hoop(138, 'url(#ring)', 4) +
        hoop(126, '#ffd46b', 5, '57 10') +
        hoop(134, '#fff6a0', 4, '2 7') +
        hoop(117, '#feffcb', 3) +
        hoop(108, '#fff7a3', 1) +
        hoop(97, '#fffdca', 5, '1 6') +
        repeat(
          12,
          (i) =>
            `<g transform="rotate(${i * 30})">` +
            path('M0 -160 10 -137 0 -110 -10 -137Z', 'url(#ring)') +
            path('M0 -149 5 -135 0 -122 -5 -135Z', '#965d41') +
            star(0, -135, 0.7) +
            '</g>',
        ) +
        path('M0 -234 3 -54 74 0 3 38 0 115 -4 36 -74 0 -5 -56Z', '#fff9ab', 0.46) +
        path('M0 -342 3 -30 13 -10 112 0 12 8 2 25 0 120 -2 22 -11 9 -105 0 -10 -10 -3 -30Z', '#ffffe9') +
        circle(0, 0, 59, 'url(#shine)') +
        circle(0, 0, 16, '#fffff1'),
    )
  }
  function bridge() {
    // Perspective converges on the portal.
    return (
      path('M965 520H1051L1564 788 788 786Z', '#10253b') +
      path('M974 520H1046L1516 753 827 753Z', 'url(#floor)') +
      repeat(21, (i) => {
        const f = ((i + 2) / 22) ** 2
        return path(
          `M${975 - f * 147} ${520 + f * 233}h${71 + f * 612}l-2 ${-1 - 3 * f}H${975 - f * 147}Z`,
          '#2b3543',
          0.62,
        )
      }) +
      path('M972 520 827 753 849 753 976 520ZM1044 520 1456 753 1495 753 1047 520Z', '#ffcf75') +
      path('M977 520 876 753 881 753 978 520ZM1042 520 1370 753 1380 753 1043 520Z', '#f8ab51') +
      repeat(5, (i) => {
        const f = ((i + 1) / 5) ** 2
        return (
          obelisk(968 - f * 165, 524 + f * 239, 0.18 + f * 0.62, 'url(#pillar)') +
          obelisk(1057 + f * 510, 525 + f * 252, 0.18 + f * 0.62, 'url(#pillar)')
        )
      })
    )
  }
  function vines(x: number, y: number, w: number, color: string) {
    return repeat(16, (i) => {
      const h = 35 + r(213)
      return at(
        x + (i * w) / 16,
        y,
        0.4 + random() * 0.65,
        `<path d="M0 0 Q-15 74 4 ${h}" stroke="${color}" stroke-width="3" fill="none"/>` +
          repeat(Math.floor(h / 14), (j) =>
            path(`M${-4 + r(8)} ${j * 13}q${j % 2 ? 14 : -14} 3 ${j % 2 ? 11 : -11} 24Z`, color),
          ),
      )
    })
  }
  function grasses(x: number, y: number, s: number, color: string) {
    return at(
      x,
      y,
      s,
      repeat(
        26,
        () =>
          `<g transform="rotate(${r(150) - 75}) scale(${0.32 + random()})">` +
          path('M0 13C-2 -8 -26 -38 -3 -85 Q-8 -66 0 -56L-7 -56C5 -51 8 -24 0 13Z', color) +
          path('M0 0Q-17 -37 -3 -85L-7 -59Z', '#ffce6b', 0.45) +
          '</g>',
      ),
    )
  }
  const painting = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900" preserveAspectRatio="none">
  <defs>${gradients}</defs>
  ${rect(0, 0, 1600, 900, 'url(#sky)')}
  ${repeat(270, () => circle(r(1600), r(252), random() * 1.6, '#fff9da'))}
  ${circle(1010, 315, 480, 'url(#sun)')}
  ${cloud(881, 187, 0.7, -1)}${cloud(1160, 219, 0.96)}${cloud(958, 262, 0.82, -1)}${cloud(1108, 313, 1.24)}
  ${repeat(16, () => {
    const x = 350 + r(1050)
    return path(`M${x} 0l${r(75)} 0 ${(x - 990) * 0.72} 634Z`, '#ffefa1', 0.055)
  })}
  ${ridge(545, 145, 'url(#mount)', '#ffd8a2')}
  ${ridge(632, 156, 'url(#rock)', '#8daaad')}
  ${cliff(684, 258, 0.39)}${obelisk(676, 257, 0.4)}${cliff(1287, 228, 0.28)}${obelisk(1294, 225, 0.3)}
  ${cliff(1370, 337, 0.46)}${obelisk(1340, 330, 0.56)}${cascade(1375, 332, 10, 169)}
  ${repeat(14, () => cliff((r(1) ? 1174 : 601) + r(183), 112 + r(278), 0.02 + random() * 0.05))}
  ${astrolabe()}
  ${repeat(10, (i) => at(774 + i * 11, 219 + r(27) - i * 6, 0.34 + random() * 0.67, path('M-10 -5Q-2 -4 0 0Q4 -6 10 -6Q4 -4 0 4Z', '#243e54')))}
  ${sanctuary()}
  <ellipse cx="991" cy="717" rx="598" ry="194" fill="url(#mist)"/>
  ${bridge()}
  ${cliff(590, 523, 1.22)}${cascade(684, 539, 32, 223)}${obelisk(694, 518, 0.88, 'url(#front)')}
  ${path('M1600 294 1513 508 1466 502 1380 598 1367 759 1600 818Z', 'url(#front)')}
  ${obelisk(1536, 645, 2.49, 'url(#pillar)')}
  ${canopy(1435, 499, 181, 53, '#103648', '#66946c')}
  ${vines(1440, 528, 188, '#103447')}
  ${path('M0 501 475 676 743 719 931 750 1118 713 1278 700 1519 675 1600 600V900H0Z', 'url(#floor)')}
  ${repeat(49, () => {
    const x = r(1600),
      y = 735 + r(170)
    return path(`M${x} ${y}l${r(190)} -13 34 9 -16 4 -86 12Z`, random() > 0.5 ? '#232338' : '#080f20', 0.48)
  })}
  ${path('M1109 721 1186 705 1327 706 1404 732 1233 754 1085 748Z', '#c9905a')}
  ${path('M1109 721 1186 705 1327 706 1222 714 1175 728Z M1204 755 1348 734 1285 748Z', '#ffdf84')}
  ${path('M1130 749 1273 742 1404 731 1384 780 1223 788Z', '#282e42')}
  ${grasses(729, 781, 1.47, '#0b2537')}${grasses(856, 787, 0.67, '#0c3642')}${grasses(1088, 763, 0.41, '#182732')}${grasses(1447, 748, 0.94, '#0e2438')}${grasses(1596, 705, 2.3, '#071a2e')}
  ${path('M1600 0V314Q1522 92 1273 0ZM0 0H731Q441 169 303 614L0 894Z', '#071a30')}
  ${canopy(1358, -37, 267, 84, '#0c2438', '#254448')}${vines(1361, 3, 225, '#0c2336')}
  ${vines(401, 0, 283, '#081a32')}
  ${repeat(10, (i) => grasses(66 * i, 844 - r(115), 1 + random() * 2, '#081c30'))}
  </svg>`
  const src = URL.createObjectURL(new Blob([painting], { type: 'image/svg+xml' }))
  root.innerHTML = `<div class="scenery"><img alt="" src="${src}">${traveler}<i class="sunrise"></i></div><div class="vignette"></div><div class="grit"></div><div class="motes">${repeat(63, () => `<i style="left:${r(100)}%;top:${r(100)}%;--t:${6 + r(12)}s;--d:-${r(15)}s;--s:${1 + r(3)}px"></i>`)}</div>`
}
