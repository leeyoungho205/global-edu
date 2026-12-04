import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { latLngToVector3 } from '../utils/geo'
import { MARKER_BASE_SCALE, markerZoomScale } from './SurfaceMarker'
import countryLabels from '../data/countryLabels.json'

const LIFT = 1.02 // 라벨을 지표면에서 띄우는 배율 (반지름 기준) — 표면 바로 위
const DISTANCE_FACTOR = 2.4 // drei Html 크기 배율 (카메라가 가까울수록 라벨도 커짐)
const GAP = 6 // 라벨끼리, 라벨과 모델 사이의 최소 간격 (화면 px)
const MODEL_HEIGHT = 2.4 // 랜드마크 모델의 대략적인 높이 (모델 단위)
const LAYOUT_EVERY = 3 // 몇 프레임마다 라벨 배치를 다시 계산할지 (성능)

// 재사용 임시 벡터 (프레임마다 새로 만들지 않도록)
const _wp = new THREE.Vector3()
const _cam = new THREE.Vector3()
const _ndc = new THREE.Vector3()

// 3D 좌표 → 캔버스 화면 좌표(px)
function toScreen(world, camera, size) {
  _ndc.copy(world).project(camera)
  return { x: ((_ndc.x + 1) / 2) * size.width, y: ((1 - _ndc.y) / 2) * size.height }
}

// 사각형(라벨) 두 개가 겹치는지
function boxesOverlap(a, b) {
  return a.x1 < b.x2 + GAP && a.x2 + GAP > b.x1 && a.y1 < b.y2 + GAP && a.y2 + GAP > b.y1
}

// 원(랜드마크 모델)과 사각형(라벨)이 겹치는지
function circleHitsBox(c, b) {
  const nx = THREE.MathUtils.clamp(c.x, b.x1, b.x2)
  const ny = THREE.MathUtils.clamp(c.y, b.y1, b.y2)
  return (c.x - nx) ** 2 + (c.y - ny) ** 2 < (c.r + GAP) ** 2
}

/**
 * 라벨 하나를 둘 수 있는 후보 위치들 (원래 자리에서 얼마나 옮길지, 화면 px)
 * - 1순위: 원래 자리 → 위 → 아래 → 오른쪽 → 왼쪽 → 조금 더 위/아래
 * - 원래 자리에서 모델과 겹치면, 그 모델 바깥으로 비켜 선 자리도 후보에 추가
 */
function getCandidates(anchor, w, h, obstacles) {
  const list = [
    [0, 0],
    [0, -(h / 2 + GAP)],
    [0, h / 2 + GAP],
    [w / 2 + GAP, 0],
    [-(w / 2 + GAP), 0],
    [0, -(h + GAP * 2)],
    [0, h + GAP * 2],
  ]
  const home = { x1: anchor.x - w / 2, x2: anchor.x + w / 2, y1: anchor.y - h / 2, y2: anchor.y + h / 2 }
  for (const c of obstacles) {
    if (!circleHitsBox(c, home)) continue
    // 모델 중심 → 라벨 방향으로, 모델 반지름 + 라벨 반쪽 크기만큼 떨어진 자리
    let dx = anchor.x - c.x
    let dy = anchor.y - c.y
    const len = Math.hypot(dx, dy)
    if (len < 1) [dx, dy] = [0, -1]
    else [dx, dy] = [dx / len, dy / len]
    const dist = c.r + Math.abs(dx) * (w / 2) + Math.abs(dy) * (h / 2) + GAP * 1.5
    list.push([c.x + dx * dist - anchor.x, c.y + dy * dist - anchor.y])
  }
  return list
}

/**
 * 라벨 하나 — 국가명 + 수도
 * 위치/투명도는 부모(CountryLabels)가 화면 겹침을 계산해 직접 정해 준다.
 * 원래 자리에서 옮겨지면 짧은 지시선과 점으로 실제 위치를 가리킨다.
 */
function LabelItem({ entry, lang, radius }) {
  const { item } = entry
  const position = useMemo(
    () => latLngToVector3(item.lat, item.lng, radius * LIFT).toArray(),
    [item, radius]
  )

  const name = lang === 'en' ? item.nameEn : item.nameKo
  const capital = lang === 'en' ? item.capEn : item.capKo
  // 중요도(rank)에 따라 글자 크기 차등 → 큰 나라가 더 또렷하게
  const big = item.rank <= 2

  return (
    <group ref={(el) => (entry.group = el)} position={position}>
      <Html center distanceFactor={DISTANCE_FACTOR} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
        <div
          ref={(el) => (entry.div = el)}
          style={{
            position: 'relative',
            opacity: 0, // 첫 배치 계산 전에는 숨김
            transition: 'opacity 0.25s, transform 0.25s',
            textAlign: 'center',
            whiteSpace: 'nowrap',
            userSelect: 'none',
            // 또렷한 렌더링 (안티에일리어싱 + 정밀 렌더)
            WebkitFontSmoothing: 'antialiased',
            textRendering: 'geometricPrecision',
            fontFamily: "'Noto Sans KR', -apple-system, 'Apple SD Gothic Neo', sans-serif",
          }}
        >
          {/* 지시선 + 실제 위치 점 (옮겨졌을 때만 보임) */}
          <div
            ref={(el) => (entry.line = el)}
            style={{
              position: 'absolute', left: '50%', top: '50%', height: '1px',
              background: 'rgba(226,232,240,0.6)', transformOrigin: '0 50%', display: 'none',
            }}
          />
          <div
            ref={(el) => (entry.dot = el)}
            style={{
              position: 'absolute', left: '50%', top: '50%', width: '4px', height: '4px',
              margin: '-2px 0 0 -2px', borderRadius: '50%', background: '#e2e8f0', display: 'none',
            }}
          />

          {/* 국가명 */}
          <div
            style={{
              fontSize: big ? '15px' : '11px',
              fontWeight: 700,
              color: '#fff',
              letterSpacing: '0.02em',
              // 가독성: 어두운 외곽선(text-shadow)으로 어떤 배경에서도 또렷하게
              textShadow:
                '0 0 6px rgba(0,0,0,0.95), 0 2px 5px rgba(0,0,0,0.9), 0 0 14px rgba(0,0,0,0.7)',
            }}
          >
            {name}
          </div>
          {/* 수도 */}
          {capital && (
            <div
              style={{
                fontSize: big ? '13px' : '11px',
                fontWeight: 500,
                color: '#7dd3fc',
                marginTop: '2px',
                textShadow: '0 0 6px rgba(0,0,0,0.95), 0 2px 4px rgba(0,0,0,0.9)',
              }}
            >
              ★ {capital}
            </div>
          )}
        </div>
      </Html>
    </group>
  )
}

// 계산한 결과(위치 이동량, 투명도)를 라벨 DOM에 반영
function applyLabel(entry, opacity, ox, oy, w, h) {
  const { div, line, dot } = entry
  div.style.opacity = String(opacity)
  div.style.transform = `translate(${ox}px, ${oy}px)`

  // 라벨 중심에서 실제 위치(-ox, -oy)까지 — 라벨 상자 바깥 부분만 지시선으로 그림
  const len = Math.hypot(ox, oy)
  const edge = Math.min(ox ? w / 2 / Math.abs(ox) : Infinity, oy ? h / 2 / Math.abs(oy) : Infinity)
  if (len < 4 || edge >= 1) {
    line.style.display = 'none'
    dot.style.display = 'none'
    return
  }
  const angle = Math.atan2(-oy, -ox)
  line.style.display = 'block'
  line.style.width = `${len * (1 - edge)}px`
  line.style.transform = `translate(${-ox * edge}px, ${-oy * edge}px) rotate(${angle}rad)`
  dot.style.display = 'block'
  dot.style.transform = `translate(${-ox}px, ${-oy}px)`
}

/**
 * 모든 국가 라벨을 렌더링하고, 화면에서 서로 겹치지 않게 배치한다.
 * - 중요한 나라(rank가 작은 나라)부터 자리를 잡는다
 * - 겹치면 위/아래/옆으로 조금 옮기고, 그래도 자리가 없으면 잠시 숨긴다 (확대하면 다시 나타남)
 * - 랜드마크 3D 모델도 피해서 놓는다
 */
export default function CountryLabels({ lang = 'ko', radius = 2, landmarks = [] }) {
  const rootRef = useRef()
  const frame = useRef(0)

  // 라벨마다 DOM 참조와 현재 이동량을 담는 상자 (중요도 순으로 정렬)
  const entries = useMemo(
    () =>
      countryLabels
        .map((item) => ({ item, group: null, div: null, line: null, dot: null, ox: 0, oy: 0 }))
        .sort((a, b) => a.item.rank - b.item.rank),
    []
  )
  // 피해야 할 랜드마크 방향 (단위 벡터)
  const markerDirs = useMemo(
    () => landmarks.map((lm) => latLngToVector3(lm.lat, lm.lng, 1)),
    [landmarks]
  )

  useFrame(({ camera, size }) => {
    if (++frame.current % LAYOUT_EVERY || !rootRef.current) return
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const focal = size.height / 2 / tanHalf // 월드 크기 → 화면 px 변환용
    _cam.copy(camera.position).normalize()

    // 1) 장애물: 앞면에 보이는 랜드마크 모델 (화면 위의 원)
    const modelH = MARKER_BASE_SCALE * markerZoomScale(camera.position.length()) * MODEL_HEIGHT
    const obstacles = []
    for (const dir of markerDirs) {
      _wp.copy(dir).multiplyScalar(radius + modelH / 2)
      rootRef.current.localToWorld(_wp)
      if (_wp.dot(_cam) / _wp.length() < 0.15) continue
      const p = toScreen(_wp, camera, size)
      const r = (Math.max(0.09, modelH * 0.55) * focal) / _wp.distanceTo(camera.position)
      obstacles.push({ x: p.x, y: p.y, r })
    }

    // 2) 라벨을 중요도 순으로 하나씩 빈자리에 배치
    const placed = []
    for (const entry of entries) {
      const { group, div } = entry
      if (!group || !div) continue
      group.getWorldPosition(_wp)
      const dist = _wp.distanceTo(camera.position)
      // 카메라를 향하는 면이면 보이고, 뒤로 돌면 페이드 아웃 (facing: 1 정면 ~ -1 뒷면)
      const facing = _wp.dot(_cam) / _wp.length()
      const fade = THREE.MathUtils.clamp((facing - 0.1) / 0.35, 0, 1)
      const k = DISTANCE_FACTOR / (2 * tanHalf * dist) // 라벨 CSS px → 화면 px 배율
      const lw = div.offsetWidth
      const lh = div.offsetHeight
      if (fade < 0.02 || !lw) {
        applyLabel(entry, 0, entry.ox, entry.oy, lw, lh)
        continue
      }

      const anchor = toScreen(_wp, camera, size)
      const w = lw * k
      const h = lh * k
      const boxAt = ([dx, dy]) => ({
        x1: anchor.x + dx - w / 2, x2: anchor.x + dx + w / 2,
        y1: anchor.y + dy - h / 2, y2: anchor.y + dy + h / 2,
      })
      const hitsLabel = (b) => placed.some((p) => boxesOverlap(b, p))
      const hitsModel = (b) => obstacles.some((c) => circleHitsBox(c, b))

      // 직전 자리를 1순위로 → 확대/회전 중 라벨이 이리저리 튀지 않게
      const candidates = [[entry.ox * k, entry.oy * k], ...getCandidates(anchor, w, h, obstacles)]
      // 모델·라벨 모두 피하는 자리 → 없으면 라벨만 피하는 자리 → 없으면 숨김
      let pick = candidates.find((c) => {
        const b = boxAt(c)
        return !hitsLabel(b) && !hitsModel(b)
      })
      if (!pick) pick = candidates.find((c) => !hitsLabel(boxAt(c)))

      if (pick) {
        placed.push(boxAt(pick))
        entry.ox = pick[0] / k
        entry.oy = pick[1] / k
        applyLabel(entry, fade, entry.ox, entry.oy, lw, lh)
      } else {
        applyLabel(entry, 0, entry.ox, entry.oy, lw, lh)
      }
    }
  })

  return (
    <group ref={rootRef}>
      {entries.map((entry) => (
        <LabelItem key={entry.item.a3} entry={entry} lang={lang} radius={radius} />
      ))}
    </group>
  )
}
