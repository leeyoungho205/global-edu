import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, Line } from '@react-three/drei'
import * as THREE from 'three'
import { latLngToVector3, angularDistanceDeg } from '../utils/geo'
import countryLabels from '../data/countryLabels.json'

// 재사용 임시 벡터 (프레임마다 새로 만들지 않도록)
const _wp = new THREE.Vector3()
const _cam = new THREE.Vector3()

const LIFT = 1.02 // 라벨을 지표면에서 띄우는 배율 (반지름 기준) — 표면 바로 위
const MIN_SEP_DEG = 7 // 랜드마크와 이 각도(°)보다 가까우면 라벨을 옆으로 비켜 놓음

/**
 * 라벨 위치를 랜드마크에서 "옆으로" 비켜 놓는다.
 * - 위로 높이 띄우는 대신 지표면을 따라 랜드마크 반대쪽으로 MIN_SEP_DEG만큼 밀어냄
 * - 덕분에 모델을 가리지 않으면서 지시선은 아주 짧게 유지된다
 * @param {THREE.Vector3} labelDir 원래 라벨 방향 (단위 벡터)
 * @param {THREE.Vector3} landmarkDir 피해야 할 랜드마크 방향 (단위 벡터)
 * @returns {THREE.Vector3} 새 라벨 방향 (단위 벡터)
 */
function pushAway(labelDir, landmarkDir) {
  // 랜드마크 → 라벨로 향하는 지표면 접선 방향
  const t = labelDir.clone().sub(landmarkDir.clone().multiplyScalar(labelDir.dot(landmarkDir)))
  if (t.lengthSq() < 1e-8) t.set(0, 1, 0) // 거의 같은 위치면 북쪽으로
  t.normalize()
  const a = THREE.MathUtils.degToRad(MIN_SEP_DEG)
  return landmarkDir.clone().multiplyScalar(Math.cos(a)).add(t.multiplyScalar(Math.sin(a)))
}

/**
 * 라벨 하나 — 국가명 + 수도
 * - 뒷면(지구 반대편)으로 가면 자연스럽게 사라짐 (가독성)
 * - 랜드마크와 겹치면 옆으로 비켜 놓고 짧은 지시선(leader line)으로 원래 위치와 연결
 */
function LabelItem({ item, lang, radius, avoid }) {
  const groupRef = useRef()
  const divRef = useRef()

  // 원래 기준점(국가 중심) / 실제 라벨 위치
  const base = useMemo(() => latLngToVector3(item.lat, item.lng, radius), [item, radius])
  const labelPos = useMemo(() => {
    const dir = base.clone().normalize()
    const finalDir = avoid ? pushAway(dir, latLngToVector3(avoid.lat, avoid.lng, 1)) : dir
    return finalDir.multiplyScalar(radius * LIFT)
  }, [base, avoid, radius])

  // 매 프레임: 카메라를 향하는 면이면 보이고, 뒤로 돌면 페이드 아웃
  useFrame((state) => {
    if (!groupRef.current || !divRef.current) return
    groupRef.current.getWorldPosition(_wp).normalize()
    const facing = _wp.dot(_cam.copy(state.camera.position).normalize())
    // facing: 1(정면) ~ -1(뒷면)
    const op = THREE.MathUtils.clamp((facing - 0.1) / 0.35, 0, 1)
    divRef.current.style.opacity = String(op)
  })

  const name = lang === 'en' ? item.nameEn : item.nameKo
  const capital = lang === 'en' ? item.capEn : item.capKo
  // 중요도(rank)에 따라 글자 크기 차등 → 큰 나라가 더 또렷하게
  const big = item.rank <= 2

  return (
    <group>
      {/* 지시선 (비켜 놓았을 때만) */}
      {avoid && (
        <Line
          points={[base.clone().multiplyScalar(1.005), labelPos]}
          color="#e2e8f0"
          opacity={0.5}
          transparent
          lineWidth={1}
        />
      )}

      <group ref={groupRef} position={labelPos.toArray()}>
        {/* distanceFactor: 카메라가 가까워질수록 라벨도 함께 커짐 */}
        <Html center distanceFactor={2.4} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div
            ref={divRef}
            style={{
              transition: 'opacity 0.2s',
              textAlign: 'center',
              whiteSpace: 'nowrap',
              userSelect: 'none',
              // 또렷한 렌더링 (안티에일리어싱 + 정밀 렌더)
              WebkitFontSmoothing: 'antialiased',
              textRendering: 'geometricPrecision',
              fontFamily: "'Noto Sans KR', -apple-system, 'Apple SD Gothic Neo', sans-serif",
            }}
          >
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
    </group>
  )
}

/**
 * 모든 국가 라벨을 렌더링.
 * 랜드마크와 가까운 국가 라벨은 가장 가까운 랜드마크에서 옆으로 비켜 놓는다.
 */
export default function CountryLabels({ lang = 'ko', radius = 2, landmarks = [] }) {
  // 라벨마다 MIN_SEP_DEG 안에 있는 가장 가까운 랜드마크를 미리 찾음
  const items = useMemo(
    () =>
      countryLabels.map((c) => {
        let avoid = null
        let best = MIN_SEP_DEG
        for (const lm of landmarks) {
          const d = angularDistanceDeg(c.lat, c.lng, lm.lat, lm.lng)
          if (d < best) {
            best = d
            avoid = lm
          }
        }
        return { ...c, avoid }
      }),
    [landmarks]
  )

  return (
    <>
      {items.map((item) => (
        <LabelItem
          key={item.a3}
          item={item}
          lang={lang}
          radius={radius}
          avoid={item.avoid}
        />
      ))}
    </>
  )
}
