import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, Line } from '@react-three/drei'
import * as THREE from 'three'
import { latLngToVector3, angularDistanceDeg } from '../utils/geo'
import countryLabels from '../data/countryLabels.json'

// 재사용 임시 벡터 (프레임마다 새로 만들지 않도록)
const _wp = new THREE.Vector3()
const _cam = new THREE.Vector3()

// 라벨을 지표면에서 띄우는 배율 (반지름 기준)
const LIFT_NORMAL = 1.02 // 평소: 표면 바로 위
const LIFT_OFFSET = 1.06 // 랜드마크와 겹칠 때: 살짝만 띄우고 짧은 지시선으로 연결

/**
 * 라벨 하나 — 국가명 + 수도
 * - 뒷면(지구 반대편)으로 가면 자연스럽게 사라짐 (가독성)
 * - 랜드마크에 가려질 위치면 바깥으로 띄우고 연장선(leader line)으로 연결
 */
function LabelItem({ item, lang, radius, offset }) {
  const groupRef = useRef()
  const divRef = useRef()

  // 표면 기준점 / 라벨 위치(겹치면 바깥으로 띄움)
  const base = useMemo(() => latLngToVector3(item.lat, item.lng, radius), [item, radius])
  const labelPos = useMemo(
    () => base.clone().multiplyScalar(offset ? LIFT_OFFSET : LIFT_NORMAL),
    [base, offset]
  )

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
      {/* 연장선 (겹칠 때만) */}
      {offset && (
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
 * landmarks와 가까운(겹치는) 국가는 라벨을 바깥으로 띄워 연장선으로 연결.
 */
export default function CountryLabels({ lang = 'ko', radius = 2, landmarks = [] }) {
  // 각 라벨이 랜드마크와 겹치는지 미리 계산
  const items = useMemo(
    () =>
      countryLabels.map((c) => {
        const overlap = landmarks.some(
          (lm) => angularDistanceDeg(c.lat, c.lng, lm.lat, lm.lng) < 9
        )
        return { ...c, offset: overlap }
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
          offset={item.offset}
        />
      ))}
    </>
  )
}
