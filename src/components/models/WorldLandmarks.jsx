import { useMemo } from 'react'
import * as THREE from 'three'

// 직접 제작한 세계 랜드마크 3D 모델 모음 (외부 파일 없이 Three.js 기본 도형만 조합)
// 공통 규칙:
// - 높이는 약 1.3~2.4 유닛, 바닥은 y ≈ 0 근처 (지구본 표면/미니뷰어에 맞춤)
// - 앞면은 +Z 방향
// - LandmarkModel.jsx의 switch에서 type 이름으로 불러 쓴다

// 표준 재질을 짧게 쓰기 위한 도우미
function Mat({ color, rough = 0.75, metal = 0, ...rest }) {
  return <meshStandardMaterial color={color} roughness={rough} metalness={metal} {...rest} />
}

// 0~(count-1) 배열을 만드는 도우미 (반복 배치용)
const range = (count) => Array.from({ length: count }, (_, i) => i)

// ═══════════════════ 유럽 ═══════════════════

// ── 피사의 사탑: 기둥 회랑이 6층으로 쌓인 원통 종탑이 기울어져 있음 ──
export function LeaningTower() {
  const floors = 6 // 기둥 회랑 층 수
  const floorH = 0.24
  return (
    <group position={[0, -0.4, 0]}>
      {/* 잔디 광장 */}
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.9, 0.9, 0.06, 32]} />
        <Mat color="#4d7c3a" rough={1} />
      </mesh>

      {/* 탑 전체를 약 6° 기울임 (실제는 약 4°, 잘 보이게 살짝 과장) */}
      <group position={[0, 0.06, 0]} rotation={[0, 0, -0.1]}>
        {/* 1층: 닫힌 벽 */}
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.42, 0.44, 0.4, 24]} />
          <Mat color="#f1ece1" rough={0.6} />
        </mesh>

        {/* 2~7층: 안쪽 벽 + 바깥 기둥 회랑 */}
        {range(floors).map((i) => (
          <group key={i} position={[0, 0.4 + i * floorH, 0]}>
            {/* 층 구분 띠 */}
            <mesh position={[0, 0.015, 0]}>
              <cylinderGeometry args={[0.45, 0.45, 0.03, 24]} />
              <Mat color="#e2dccd" />
            </mesh>
            {/* 안쪽 벽 (살짝 어둡게 → 회랑 깊이감) */}
            <mesh position={[0, floorH / 2, 0]}>
              <cylinderGeometry args={[0.36, 0.36, floorH, 24]} />
              <Mat color="#cfc7b4" />
            </mesh>
            {/* 회랑 기둥 10개 */}
            {range(10).map((j) => {
              const a = (j / 10) * Math.PI * 2
              return (
                <mesh key={j} position={[Math.cos(a) * 0.42, floorH / 2, Math.sin(a) * 0.42]}>
                  <cylinderGeometry args={[0.022, 0.022, floorH - 0.03, 6]} />
                  <Mat color="#faf7f0" />
                </mesh>
              )
            })}
          </group>
        ))}

        {/* 꼭대기 종루 */}
        <group position={[0, 0.4 + floors * floorH, 0]}>
          <mesh position={[0, 0.015, 0]}>
            <cylinderGeometry args={[0.45, 0.45, 0.03, 24]} />
            <Mat color="#e2dccd" />
          </mesh>
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.26, 0.26, 0.26, 20]} />
            <Mat color="#f1ece1" />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.22, 0.3, 0.05, 20]} />
            <Mat color="#d6cfbf" />
          </mesh>
        </group>
      </group>
    </group>
  )
}

// ── 파르테논 신전: 3단 기단 + 둘레 기둥(정면 8개 × 옆면 15개) + 엔태블러처 + 삼각 박공 ──
export function Parthenon() {
  const W = 1.1 // 정면 폭 (X)
  const D = 2.0 // 길이 (Z) — 실제처럼 정면보다 옆면이 약 2배 길다
  const colBase = 0.3 // 기둥이 시작하는 높이 (기단 위)
  const colH = 0.62 // 기둥 높이
  const topY = colBase + colH + 0.16 // 엔태블러처 윗면 높이
  const marble = '#e9e2d0'

  // 기둥 위치 계산: 정면/뒷면 8개씩 + 양옆(모서리 제외) 13개씩
  const columns = useMemo(() => {
    const list = []
    const nx = 8
    const nz = 15
    const inset = 0.08
    for (let i = 0; i < nx; i++) {
      const x = -W / 2 + inset + (i * (W - inset * 2)) / (nx - 1)
      list.push([x, -D / 2 + inset], [x, D / 2 - inset])
    }
    for (let j = 1; j < nz - 1; j++) {
      const z = -D / 2 + inset + (j * (D - inset * 2)) / (nz - 1)
      list.push([-W / 2 + inset, z], [W / 2 - inset, z])
    }
    return list
  }, [])

  return (
    <group position={[0, -0.4, 0]}>
      {/* 3단 계단식 기단 */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 0.05 + i * 0.1, 0]}>
          <boxGeometry args={[W + 0.3 - i * 0.1, 0.1, D + 0.3 - i * 0.1]} />
          <Mat color={i % 2 ? '#ddd5c1' : '#d3cab4'} />
        </mesh>
      ))}

      {/* 기둥들 (아래가 살짝 굵은 도리스식) */}
      {columns.map(([x, z], i) => (
        <mesh key={i} position={[x, colBase + colH / 2, z]}>
          <cylinderGeometry args={[0.042, 0.052, colH, 10]} />
          <Mat color={marble} rough={0.6} />
        </mesh>
      ))}

      {/* 안쪽 신전 방(나오스) */}
      <mesh position={[0, colBase + colH / 2, 0]}>
        <boxGeometry args={[W - 0.4, colH, D - 0.45]} />
        <Mat color="#cfc5ae" />
      </mesh>

      {/* 엔태블러처 (기둥 위 가로 보) */}
      <mesh position={[0, topY - 0.08, 0]}>
        <boxGeometry args={[W + 0.05, 0.16, D + 0.05]} />
        <Mat color={marble} rough={0.6} />
      </mesh>

      {/* 삼각 박공 지붕 — 3각 원기둥을 눕혀 삼각기둥으로 사용 (정면·뒷면에 삼각형이 보임) */}
      <mesh
        position={[0, topY + 0.08, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[(W + 0.05) / 0.346, 1, 0.8]}
      >
        <cylinderGeometry args={[0.2, 0.2, D + 0.05, 3]} />
        <Mat color="#e2dac6" flatShading />
      </mesh>
    </group>
  )
}

// 사그라다 파밀리아용 첨탑 하나: 원기둥 몸체 + 뾰족 원뿔 + 색색의 장식 열매
function GaudiSpire({ position, h, r, tip }) {
  const bodyH = h * 0.55
  const coneH = h * 0.45
  return (
    <group position={position}>
      <mesh position={[0, bodyH / 2, 0]}>
        <cylinderGeometry args={[r * 0.75, r, bodyH, 12]} />
        <Mat color="#c9ae84" rough={0.9} />
      </mesh>
      {/* 몸체의 가로 홈 (석조 질감) */}
      {[0.3, 0.6, 0.9].map((t) => (
        <mesh key={t} position={[0, bodyH * t, 0]}>
          <cylinderGeometry args={[r * (1 - t * 0.25) + 0.01, r * (1 - t * 0.25) + 0.01, 0.025, 12]} />
          <Mat color="#a88d64" />
        </mesh>
      ))}
      <mesh position={[0, bodyH + coneH / 2, 0]}>
        <coneGeometry args={[r * 0.75, coneH, 12]} />
        <Mat color="#bfa279" rough={0.9} />
      </mesh>
      {/* 가우디 특유의 모자이크 장식 */}
      <mesh position={[0, bodyH + coneH + r * 0.25, 0]}>
        <sphereGeometry args={[r * 0.4, 12, 12]} />
        <Mat color={tip} rough={0.3} emissive={tip} emissiveIntensity={0.15} />
      </mesh>
    </group>
  )
}

// ── 사그라다 파밀리아: 본당 + 정면·후면 종탑 + 가운데 높은 탑들 ──
export function SagradaFamilia() {
  return (
    <group position={[0, -0.4, 0]}>
      {/* 본당(신랑) + 십자형 익랑 */}
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[1.6, 0.5, 0.75]} />
        <Mat color="#cdb38a" rough={0.9} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <boxGeometry args={[0.75, 0.6, 1.3]} />
        <Mat color="#c4a97f" rough={0.9} />
      </mesh>

      {/* 정면(탄생의 파사드) 4개 종탑 */}
      {[
        [-0.48, 1.25],
        [-0.17, 1.45],
        [0.17, 1.45],
        [0.48, 1.25],
      ].map(([x, h], i) => (
        <GaudiSpire key={`f${i}`} position={[x, 0, 0.5]} h={h} r={0.085} tip="#f59e0b" />
      ))}
      {/* 후면(수난의 파사드) 4개 종탑 */}
      {[
        [-0.48, 1.15],
        [-0.17, 1.35],
        [0.17, 1.35],
        [0.48, 1.15],
      ].map(([x, h], i) => (
        <GaudiSpire key={`b${i}`} position={[x, 0, -0.5]} h={h} r={0.08} tip="#ef4444" />
      ))}
      {/* 4 복음사가 탑 */}
      {[
        [-0.25, -0.2],
        [0.25, -0.2],
        [-0.25, 0.2],
        [0.25, 0.2],
      ].map(([x, z], i) => (
        <GaudiSpire key={`e${i}`} position={[x, 0.55, z]} h={1.2} r={0.1} tip="#22c55e" />
      ))}
      {/* 가운데 가장 높은 예수 그리스도의 탑 + 십자가 */}
      <GaudiSpire position={[0, 0.6, 0]} h={1.6} r={0.15} tip="#f8fafc" />
      <mesh position={[0, 2.32, 0]}>
        <boxGeometry args={[0.03, 0.16, 0.03]} />
        <Mat color="#ffffff" emissive="#ffffff" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0, 2.35, 0]}>
        <boxGeometry args={[0.1, 0.03, 0.03]} />
        <Mat color="#ffffff" emissive="#ffffff" emissiveIntensity={0.4} />
      </mesh>
    </group>
  )
}

// 양파 모양 돔 지오메트리 (선반 돌리기 = LatheGeometry로 단면을 회전시켜 만듦)
function useOnionGeometry() {
  return useMemo(() => {
    // [반지름, 높이] 단면 — 아래가 볼록하고 위로 갈수록 뾰족해짐
    const profile = [
      [0, 0], [0.17, 0.02], [0.25, 0.1], [0.27, 0.2], [0.23, 0.32],
      [0.14, 0.44], [0.06, 0.55], [0.025, 0.64], [0, 0.72],
    ]
    return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 20)
  }, [])
}

// ── 성 바실리 대성당: 가운데 천막 지붕 탑 + 알록달록한 양파 돔 8개 ──
export function StBasil() {
  const onion = useOnionGeometry()
  // 바깥 돔 8개: 축 방향 4개는 크게, 대각선 4개는 작게
  const domes = [
    { a: 0, d: 0.55, h: 0.55, r: 0.17, s: 0.75, c: '#16a34a' },
    { a: Math.PI / 2, d: 0.55, h: 0.55, r: 0.17, s: 0.75, c: '#dc2626' },
    { a: Math.PI, d: 0.55, h: 0.55, r: 0.17, s: 0.75, c: '#2563eb' },
    { a: (Math.PI * 3) / 2, d: 0.55, h: 0.55, r: 0.17, s: 0.75, c: '#f59e0b' },
    { a: Math.PI / 4, d: 0.6, h: 0.4, r: 0.13, s: 0.55, c: '#0d9488' },
    { a: (Math.PI * 3) / 4, d: 0.6, h: 0.4, r: 0.13, s: 0.55, c: '#e11d48' },
    { a: (Math.PI * 5) / 4, d: 0.6, h: 0.4, r: 0.13, s: 0.55, c: '#7c3aed' },
    { a: (Math.PI * 7) / 4, d: 0.6, h: 0.4, r: 0.13, s: 0.55, c: '#eab308' },
  ]
  const base = 0.25 // 기단 높이

  return (
    <group position={[0, -0.35, 0]}>
      {/* 붉은 벽돌 기단 */}
      <mesh position={[0, base / 2, 0]}>
        <boxGeometry args={[1.7, base, 1.7]} />
        <Mat color="#a33a2c" rough={0.9} />
      </mesh>

      {/* 가운데 8각 탑 + 천막(텐트) 지붕 + 작은 금빛 돔 */}
      <mesh position={[0, base + 0.35, 0]}>
        <cylinderGeometry args={[0.3, 0.34, 0.7, 8]} />
        <Mat color="#b5442f" rough={0.85} />
      </mesh>
      <mesh position={[0, base + 0.7 + 0.5, 0]}>
        <coneGeometry args={[0.28, 1.0, 8]} />
        <Mat color="#d9a441" rough={0.5} flatShading />
      </mesh>
      <mesh geometry={onion} position={[0, base + 1.65, 0]} scale={0.35}>
        <Mat color="#fbbf24" rough={0.3} metal={0.6} />
      </mesh>

      {/* 바깥 예배당 탑 + 양파 돔 */}
      {domes.map((d, i) => {
        const x = Math.cos(d.a) * d.d
        const z = Math.sin(d.a) * d.d
        return (
          <group key={i} position={[x, base, z]}>
            <mesh position={[0, d.h / 2, 0]}>
              <cylinderGeometry args={[d.r, d.r * 1.1, d.h, 12]} />
              <Mat color="#c2553a" rough={0.85} />
            </mesh>
            {/* 흰 장식 띠 */}
            <mesh position={[0, d.h - 0.03, 0]}>
              <cylinderGeometry args={[d.r + 0.015, d.r + 0.015, 0.04, 12]} />
              <Mat color="#f5f5f4" />
            </mesh>
            <mesh geometry={onion} position={[0, d.h, 0]} scale={d.s}>
              <Mat color={d.c} rough={0.35} flatShading />
            </mesh>
            {/* 꼭대기 금빛 십자 */}
            <mesh position={[0, d.h + 0.72 * d.s + 0.05, 0]}>
              <cylinderGeometry args={[0.008, 0.008, 0.1, 6]} />
              <Mat color="#fcd34d" metal={0.8} rough={0.3} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

// ── 노이슈반슈타인 성: 바위 언덕 위 하얀 성 + 파란 원뿔 지붕 탑들 ──
export function Neuschwanstein() {
  const white = '#f1efe8'
  const roof = '#3d5a80'
  // 둥근 탑들 [x, z, 높이, 반지름]
  const towers = [
    [0.62, 0.05, 1.25, 0.12],
    [-0.62, 0.0, 0.95, 0.14],
    [0.22, 0.3, 1.1, 0.09],
    [-0.25, 0.28, 0.85, 0.1],
    [0.38, -0.3, 0.7, 0.1],
  ]
  return (
    <group position={[0, -0.35, 0]}>
      {/* 바위 언덕 (7각기둥, 각진 면) */}
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[1.0, 1.3, 0.4, 7]} />
        <Mat color="#5b6b4f" rough={1} flatShading />
      </mesh>

      {/* 본관 + 박공 지붕 (45° 돌린 상자를 반쯤 묻어 지붕 모양) */}
      <mesh position={[0, 0.8, 0]}>
        <boxGeometry args={[1.1, 0.8, 0.45]} />
        <Mat color={white} rough={0.6} />
      </mesh>
      <mesh position={[0, 1.2, 0]} rotation={[Math.PI / 4, 0, 0]}>
        <boxGeometry args={[1.15, 0.3, 0.3]} />
        <Mat color={roof} rough={0.5} />
      </mesh>
      {/* 본관 창문 */}
      {[-0.4, -0.2, 0, 0.2, 0.4].map((x) =>
        [0.68, 0.95].map((y) => (
          <mesh key={`${x}-${y}`} position={[x, y, 0.228]}>
            <boxGeometry args={[0.07, 0.12, 0.01]} />
            <Mat color="#1e293b" />
          </mesh>
        ))
      )}

      {/* 붉은 벽돌 성문 */}
      <mesh position={[0, 0.62, 0.45]}>
        <boxGeometry args={[0.6, 0.45, 0.3]} />
        <Mat color="#c98f73" rough={0.8} />
      </mesh>
      <mesh position={[0, 0.52, 0.605]}>
        <boxGeometry args={[0.14, 0.24, 0.01]} />
        <Mat color="#3b2a20" />
      </mesh>

      {/* 둥근 탑 + 파란 원뿔 지붕 + 금빛 꼭지 */}
      {towers.map(([x, z, h, r], i) => (
        <group key={i} position={[x, 0.4, z]}>
          <mesh position={[0, h / 2, 0]}>
            <cylinderGeometry args={[r, r, h, 16]} />
            <Mat color={white} rough={0.6} />
          </mesh>
          <mesh position={[0, h + r * 1.6, 0]}>
            <coneGeometry args={[r * 1.25, r * 3.2, 16]} />
            <Mat color={roof} rough={0.5} />
          </mesh>
          <mesh position={[0, h + r * 3.2 + 0.03, 0]}>
            <sphereGeometry args={[0.02, 8, 8]} />
            <Mat color="#fcd34d" metal={0.8} rough={0.3} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

// ═══════════════════ 아시아 ═══════════════════

// ── 부르즈 할리파: Y자 날개 3개가 나선형으로 줄어드는 초고층 + 첨탑 ──
export function BurjKhalifa() {
  const tiers = 7
  const tierH = 0.26
  return (
    <group position={[0, -0.45, 0]}>
      {range(tiers).map((i) => (
        <group key={i} position={[0, i * tierH, 0]}>
          {/* 중심 기둥 */}
          <mesh position={[0, tierH / 2, 0]}>
            <cylinderGeometry args={[0.13 - i * 0.012, 0.14 - i * 0.012, tierH, 12]} />
            <Mat color="#c9dbe8" rough={0.3} metal={0.3} />
          </mesh>
          {/* 날개 3개 (120° 간격) — 날개마다 줄어드는 시점이 달라 나선형 계단 모양 */}
          {[0, 1, 2].map((k) => {
            const len = 0.6 * (1 - (i + k / 3) / tiers)
            if (len < 0.05) return null
            const a = (k * Math.PI * 2) / 3
            return (
              <mesh
                key={k}
                position={[Math.cos(a) * (len / 2), tierH / 2, Math.sin(a) * (len / 2)]}
                rotation={[0, -a, 0]}
              >
                <boxGeometry args={[len, tierH - 0.01, 0.17]} />
                <Mat color="#b7d0e2" rough={0.3} metal={0.3} />
              </mesh>
            )
          })}
        </group>
      ))}
      {/* 꼭대기 첨탑 */}
      <mesh position={[0, tiers * tierH + 0.3, 0]}>
        <cylinderGeometry args={[0.012, 0.05, 0.6, 8]} />
        <Mat color="#e6eef5" rough={0.3} metal={0.4} />
      </mesh>
    </group>
  )
}

// 앙코르와트 연꽃 봉오리 탑: 점점 작아지는 층을 쌓은 계단형 탑
function LotusTower({ position, s = 1 }) {
  return (
    <group position={position} scale={s}>
      {range(6).map((j) => (
        <mesh key={j} position={[0, 0.06 + j * 0.11, 0]}>
          <cylinderGeometry args={[0.2 - j * 0.03, 0.22 - j * 0.03, 0.1, 8]} />
          <Mat color={j % 2 ? '#857c66' : '#7a715c'} rough={1} flatShading />
        </mesh>
      ))}
      <mesh position={[0, 0.78, 0]}>
        <coneGeometry args={[0.05, 0.18, 8]} />
        <Mat color="#6f6753" rough={1} />
      </mesh>
    </group>
  )
}

// ── 앙코르와트: 해자(물) + 3단 기단 + 연꽃 봉오리 탑 5개 ──
export function AngkorWat() {
  return (
    <group position={[0, -0.3, 0]}>
      {/* 해자 */}
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[2.3, 0.04, 2.3]} />
        <Mat color="#3b82a6" rough={0.2} metal={0.3} />
      </mesh>
      {/* 3단 기단 */}
      {[
        [1.8, 0.18, 0.13],
        [1.35, 0.2, 0.32],
        [0.9, 0.22, 0.53],
      ].map(([w, h, y], i) => (
        <mesh key={i} position={[0, y, 0]}>
          <boxGeometry args={[w, h, w]} />
          <Mat color={['#9c9178', '#8f8670', '#857c66'][i]} rough={1} />
        </mesh>
      ))}
      {/* 정면 진입로 */}
      <mesh position={[0, 0.06, 1.05]}>
        <boxGeometry args={[0.2, 0.06, 0.4]} />
        <Mat color="#9c9178" rough={1} />
      </mesh>
      {/* 네 모서리 탑 */}
      {[
        [-0.36, -0.36],
        [0.36, -0.36],
        [-0.36, 0.36],
        [0.36, 0.36],
      ].map(([x, z], i) => (
        <LotusTower key={i} position={[x, 0.64, z]} s={0.75} />
      ))}
      {/* 가운데 중앙탑 (더 높은 받침 위) */}
      <mesh position={[0, 0.715, 0]}>
        <boxGeometry args={[0.42, 0.15, 0.42]} />
        <Mat color="#857c66" rough={1} />
      </mesh>
      <LotusTower position={[0, 0.79, 0]} s={1.1} />
    </group>
  )
}

// 페트로나스 탑 한 동: 두 정사각형을 45° 겹친 8각 별 단면(이슬람 문양)을 층층이 쌓음
function PetronasTower({ x }) {
  const tiers = [
    [0.24, 0.9],
    [0.21, 0.3],
    [0.18, 0.25],
    [0.15, 0.2],
    [0.11, 0.15],
    [0.07, 0.12],
  ]
  let y = 0
  const parts = tiers.map(([r, h], i) => {
    const cy = y + h / 2
    y += h
    return (
      <group key={i} position={[0, cy, 0]}>
        {/* 정사각형 2개를 45° 어긋나게 겹쳐 8각 별 모양 */}
        <mesh>
          <cylinderGeometry args={[r, r, h, 4]} />
          <Mat color="#dfe4ea" rough={0.35} metal={0.35} flatShading />
        </mesh>
        <mesh rotation={[0, Math.PI / 4, 0]}>
          <cylinderGeometry args={[r, r, h, 4]} />
          <Mat color="#cbd2da" rough={0.35} metal={0.35} flatShading />
        </mesh>
      </group>
    )
  })
  return (
    <group position={[x, 0, 0]}>
      {parts}
      {/* 꼭대기 첨탑 */}
      <mesh position={[0, y + 0.25, 0]}>
        <cylinderGeometry args={[0.008, 0.025, 0.5, 6]} />
        <Mat color="#f1f5f9" rough={0.3} metal={0.4} />
      </mesh>
    </group>
  )
}

// ── 페트로나스 트윈타워: 쌍둥이 탑 + 가운데 스카이브리지 ──
export function PetronasTowers() {
  return (
    <group position={[0, -0.45, 0]}>
      <PetronasTower x={-0.42} />
      <PetronasTower x={0.42} />
      {/* 41~42층 스카이브리지 */}
      <mesh position={[0, 0.78, 0]}>
        <boxGeometry args={[0.5, 0.05, 0.08]} />
        <Mat color="#cbd5e1" rough={0.35} metal={0.35} />
      </mesh>
      {/* 다리를 받치는 V자 지지대 */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.12, 0.62, 0]} rotation={[0, 0, side * 0.9]}>
          <cylinderGeometry args={[0.01, 0.01, 0.38, 6]} />
          <Mat color="#cbd5e1" rough={0.35} metal={0.35} />
        </mesh>
      ))}
    </group>
  )
}

// ═══════════════════ 아메리카 ═══════════════════

// ── 골든게이트 브리지: 붉은 주탑 2개 + 상판 + 늘어진 주케이블 + 수직 케이블 ──
export function GoldenGate() {
  const red = '#c0392b'
  const towerX = 0.65
  const towerTop = 1.38
  const deckY = 0.5

  // 주케이블 높이 함수: 가운데 구간은 포물선, 양 끝은 앵커로 내려감
  const cableY = (x) => {
    const ax = Math.abs(x)
    if (ax <= towerX) return 0.6 + (towerTop - 0.6) * (ax / towerX) ** 2
    const t = (ax - towerX) / (1.3 - towerX)
    return THREE.MathUtils.lerp(towerTop, 0.55, t) - 0.08 * Math.sin(Math.PI * t)
  }

  // 주케이블 튜브 지오메트리 (한 번만 계산)
  const cableGeo = useMemo(() => {
    const pts = range(61).map((i) => {
      const x = -1.3 + (i / 60) * 2.6
      return new THREE.Vector3(x, cableY(x), 0)
    })
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.012, 6)
  }, [])

  // 수직 케이블 x 위치
  const hangers = range(25)
    .map((i) => -1.2 + i * 0.1)
    .filter((x) => Math.abs(Math.abs(x) - towerX) > 0.04)

  return (
    <group position={[0, -0.3, 0]}>
      {/* 상판(도로) */}
      <mesh position={[0, deckY, 0]}>
        <boxGeometry args={[2.6, 0.06, 0.2]} />
        <Mat color={red} rough={0.6} />
      </mesh>

      {/* 주탑 2개: 다리 2개 + 가로보 */}
      {[-towerX, towerX].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          {[-0.09, 0.09].map((z) => (
            <mesh key={z} position={[0, towerTop / 2, z]}>
              <boxGeometry args={[0.07, towerTop, 0.06]} />
              <Mat color={red} rough={0.6} />
            </mesh>
          ))}
          {[0.95, 1.18, towerTop - 0.03].map((y) => (
            <mesh key={y} position={[0, y, 0]}>
              <boxGeometry args={[0.07, 0.06, 0.24]} />
              <Mat color={red} rough={0.6} />
            </mesh>
          ))}
        </group>
      ))}

      {/* 주케이블 2줄 (양쪽) */}
      {[-0.09, 0.09].map((z) => (
        <mesh key={z} geometry={cableGeo} position={[0, 0, z]}>
          <Mat color="#a93226" rough={0.5} />
        </mesh>
      ))}

      {/* 수직 케이블 */}
      {hangers.map((x) =>
        [-0.09, 0.09].map((z) => {
          const top = cableY(x)
          const len = top - deckY
          if (len < 0.03) return null
          return (
            <mesh key={`${x}-${z}`} position={[x, deckY + len / 2, z]}>
              <cylinderGeometry args={[0.004, 0.004, len, 4]} />
              <Mat color="#a93226" />
            </mesh>
          )
        })
      )}
    </group>
  )
}

// ── 치첸이트사(쿠쿨칸 피라미드): 9단 계단식 피라미드 + 4면 계단 + 꼭대기 신전 ──
export function ChichenItza() {
  const levels = 9
  const stepH = 0.12
  const shrink = 0.075 // 단마다 한쪽이 줄어드는 폭
  // 4면 방향 (회전각)
  const sides = [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2]

  return (
    <group position={[0, -0.35, 0]}>
      {range(levels).map((i) => {
        const size = 1.7 - i * shrink * 2
        const y = i * stepH + stepH / 2
        return (
          <group key={i}>
            {/* 단 */}
            <mesh position={[0, y, 0]}>
              <boxGeometry args={[size, stepH, size]} />
              <Mat color={i % 2 ? '#b8a588' : '#a8957a'} rough={1} />
            </mesh>
            {/* 4면 중앙 계단 (단과 단 사이 빈 공간을 채움) */}
            {sides.map((a) => (
              <group key={a} rotation={[0, a, 0]}>
                <mesh position={[0, y, size / 2 + shrink / 2]}>
                  <boxGeometry args={[0.3, stepH, shrink]} />
                  <Mat color="#d1c2a5" rough={1} />
                </mesh>
              </group>
            ))}
          </group>
        )
      })}

      {/* 꼭대기 신전 */}
      <mesh position={[0, levels * stepH + 0.16, 0]}>
        <boxGeometry args={[0.5, 0.32, 0.5]} />
        <Mat color="#c2b090" rough={1} />
      </mesh>
      <mesh position={[0, levels * stepH + 0.35, 0]}>
        <boxGeometry args={[0.56, 0.06, 0.56]} />
        <Mat color="#a8957a" rough={1} />
      </mesh>
      {/* 신전 입구 4면 */}
      {sides.map((a) => (
        <group key={a} rotation={[0, a, 0]}>
          <mesh position={[0, levels * stepH + 0.12, 0.251]}>
            <boxGeometry args={[0.14, 0.2, 0.01]} />
            <Mat color="#2b2118" />
          </mesh>
        </group>
      ))}

      {/* 북쪽 계단 아래 뱀(쿠쿨칸) 머리 장식 */}
      {[-0.17, 0.17].map((x) => (
        <mesh key={x} position={[x, 0.07, 0.95]}>
          <boxGeometry args={[0.08, 0.1, 0.12]} />
          <Mat color="#7c8f5a" rough={0.9} />
        </mesh>
      ))}
    </group>
  )
}

// 모아이 석상 하나: 몸통 + 길쭉한 머리 + 이마 + 코 + 귀 (+ 붉은 모자 푸카오)
function MoaiStatue({ x, h = 1, hat = false }) {
  const stone = '#968c82'
  const torsoH = 0.55 * h
  const headH = 0.5 * h
  const headY = 0.2 + torsoH + headH / 2
  return (
    <group position={[x, 0, 0]}>
      {/* 몸통 */}
      <mesh position={[0, 0.2 + torsoH / 2, 0]}>
        <boxGeometry args={[0.26, torsoH, 0.2]} />
        <Mat color={stone} rough={1} flatShading />
      </mesh>
      {/* 머리 */}
      <mesh position={[0, headY, 0.01]}>
        <boxGeometry args={[0.24, headH, 0.24]} />
        <Mat color={stone} rough={1} flatShading />
      </mesh>
      {/* 튀어나온 이마 */}
      <mesh position={[0, headY + headH * 0.22, 0.14]}>
        <boxGeometry args={[0.25, 0.06, 0.06]} />
        <Mat color="#7f766d" rough={1} />
      </mesh>
      {/* 길쭉한 코 */}
      <mesh position={[0, headY - headH * 0.02, 0.15]}>
        <boxGeometry args={[0.06, headH * 0.42, 0.07]} />
        <Mat color="#7f766d" rough={1} />
      </mesh>
      {/* 굳게 다문 입·턱 */}
      <mesh position={[0, headY - headH * 0.36, 0.14]}>
        <boxGeometry args={[0.16, 0.05, 0.05]} />
        <Mat color="#6f675f" rough={1} />
      </mesh>
      {/* 긴 귀 */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.13, headY, 0]}>
          <boxGeometry args={[0.03, headH * 0.6, 0.08]} />
          <Mat color="#7f766d" rough={1} />
        </mesh>
      ))}
      {/* 붉은 화산석 모자 (푸카오) */}
      {hat && (
        <mesh position={[0, headY + headH / 2 + 0.05, 0]}>
          <cylinderGeometry args={[0.12, 0.13, 0.1, 12]} />
          <Mat color="#9a3b2e" rough={1} />
        </mesh>
      )}
    </group>
  )
}

// ── 모아이 석상: 돌 제단(아후) 위에 나란히 선 5개의 석상 ──
export function Moai() {
  return (
    <group position={[0, -0.3, 0]}>
      {/* 아후(돌 제단) */}
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[2.0, 0.2, 0.5]} />
        <Mat color="#78716c" rough={1} />
      </mesh>
      <MoaiStatue x={-0.72} h={1.0} />
      <MoaiStatue x={-0.36} h={1.15} hat />
      <MoaiStatue x={0} h={1.25} />
      <MoaiStatue x={0.36} h={1.1} hat />
      <MoaiStatue x={0.72} h={0.95} />
    </group>
  )
}

// 예수상 옷 모양(옆에서 본 윤곽)을 돌려 깎아 만든 몸통 — 아래는 살짝 퍼지고 어깨에서 좁아짐
function useRobeGeometry() {
  return useMemo(() => {
    const profile = [
      [0.135, 0], [0.12, 0.12], [0.105, 0.4], [0.11, 0.62], [0.125, 0.78],
      [0.12, 0.85], [0.08, 0.9], [0.04, 0.93], [0, 0.93],
    ].map(([r, y]) => new THREE.Vector2(r, y))
    return new THREE.LatheGeometry(profile, 20)
  }, [])
}

// 팔 아래로 늘어진 소매 — 몸 쪽이 깊고 손목 쪽이 얕은 판 (오른쪽 기준, 왼쪽은 좌우 반전)
function useSleeveGeometry() {
  return useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(0, 0) // 겨드랑이
    shape.lineTo(0.36, 0) // 손목 쪽 위
    shape.lineTo(0.34, -0.05)
    shape.lineTo(0.06, -0.24) // 몸 쪽 아래 (가장 깊게 늘어짐)
    shape.lineTo(0, -0.22)
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: false })
    geo.translate(0, 0, -0.0175) // 두께 방향 가운데 정렬
    return geo
  }, [])
}

// ── 예수상(구세주 그리스도상): 코르코바두 산꼭대기에서 두 팔을 벌린 거대한 석상 ──
export function ChristRedeemer() {
  const robeGeo = useRobeGeometry()
  const sleeveGeo = useSleeveGeometry()
  const stone = '#e4e2d6' // 동석(soapstone) 타일로 덮인 밝은 회백색
  const statueY = 0 // 석상 그룹 안에서 발 위치
  const shoulderY = statueY + 0.84 // 어깨(팔) 높이
  // 산비탈의 나무 (고정값 → 매번 같은 모양)
  const trees = [
    [0.75, 0.15, 0.3], [-0.7, 0.14, 0.45], [0.35, 0.22, -0.65], [-0.45, 0.2, -0.6],
    [0.55, 0.11, 0.7], [-0.25, 0.16, 0.8], [0.85, 0.09, -0.35], [-0.85, 0.09, -0.15],
  ]
  return (
    <group position={[0, -0.45, 0]}>
      {/* 코르코바두 산 — 초록 숲 + 드러난 회색 바위 */}
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.3, 1.1, 0.5, 9]} />
        <Mat color="#3f7d3a" rough={1} flatShading />
      </mesh>
      <mesh position={[0.12, 0.27, -0.08]} rotation={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.27, 0.75, 0.54, 6]} />
        <Mat color="#7c7f7a" rough={1} flatShading />
      </mesh>
      {trees.map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]}>
          <coneGeometry args={[0.07, 0.16, 6]} />
          <Mat color="#2f6b2c" rough={1} />
        </mesh>
      ))}

      {/* 정상 전망대 */}
      <mesh position={[0, 0.525, 0]}>
        <cylinderGeometry args={[0.32, 0.32, 0.05, 20]} />
        <Mat color="#d6d3d1" rough={0.9} />
      </mesh>
      {/* 받침대 (안에 작은 예배당이 있음) */}
      <mesh position={[0, 0.65, 0]}>
        <boxGeometry args={[0.22, 0.2, 0.22]} />
        <Mat color="#cbc5b8" rough={0.85} />
      </mesh>
      <mesh position={[0, 0.75, 0]}>
        <boxGeometry args={[0.27, 0.04, 0.27]} />
        <Mat color="#bdb6a8" rough={0.85} />
      </mesh>

      {/* 석상 (받침대 위에서 1.45배로 키워 잘 보이게) */}
      <group position={[0, 0.77, 0]} scale={1.45}>
        {/* 긴 옷을 입은 몸통 (앞뒤로 살짝 납작하게) */}
        <mesh geometry={robeGeo} position={[0, statueY, 0]} scale={[1, 1, 0.75]}>
          <Mat color={stone} rough={0.6} side={THREE.DoubleSide} />
        </mesh>
        {/* 허리띠 */}
        <mesh position={[0, statueY + 0.5, 0]} scale={[1, 1, 0.75]}>
          <cylinderGeometry args={[0.109, 0.109, 0.025, 20]} />
          <Mat color="#cfccbf" rough={0.6} />
        </mesh>
        {/* 옷 앞자락의 세로 주름 */}
        {[-0.045, 0, 0.045].map((x) => (
          <mesh key={x} position={[x, statueY + 0.25, 0.082]}>
            <boxGeometry args={[0.012, 0.45, 0.012]} />
            <Mat color="#d2cfc2" rough={0.6} />
          </mesh>
        ))}

        {/* 양팔 + 늘어진 소매 + 손 (s = 1 오른쪽, -1 왼쪽) */}
        {[1, -1].map((s) => (
          <group key={s} position={[s * 0.09, shoulderY, 0]} scale={[s, 1, 1]}>
            {/* 팔 (몸 쪽이 굵고 손목 쪽이 가는 원기둥을 옆으로 눕힘) */}
            <mesh position={[0.21, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
              <cylinderGeometry args={[0.03, 0.045, 0.42, 10]} />
              <Mat color={stone} rough={0.6} />
            </mesh>
            {/* 소매 */}
            <mesh geometry={sleeveGeo} position={[0.02, 0.01, 0]}>
              <Mat color={stone} rough={0.6} side={THREE.DoubleSide} />
            </mesh>
            {/* 손 */}
            <mesh position={[0.45, -0.005, 0]}>
              <boxGeometry args={[0.05, 0.035, 0.06]} />
              <Mat color={stone} rough={0.6} />
            </mesh>
          </group>
        ))}

        {/* 머리 + 긴 머리카락 (살짝 앞으로 숙인 모습) */}
        <mesh position={[0, statueY + 1.0, 0.01]}>
          <sphereGeometry args={[0.065, 16, 12]} />
          <Mat color={stone} rough={0.6} />
        </mesh>
        <mesh position={[0, statueY + 0.975, -0.012]}>
          <cylinderGeometry args={[0.06, 0.07, 0.1, 12]} />
          <Mat color="#d9d6ca" rough={0.6} />
        </mesh>
      </group>
    </group>
  )
}

// ═══════════════════ 오세아니아 ═══════════════════

// ── 울루루: 사막 위에 솟은 거대한 붉은 바위 ──
export function Uluru() {
  // 주변 덤불 위치 (고정값 → 매번 같은 모양)
  const bushes = [
    [-1.0, 0.5], [-0.7, -0.75], [0.9, 0.6], [1.05, -0.4], [0.2, 0.85],
    [-0.3, -0.9], [0.6, -0.85], [-1.1, -0.1],
  ]
  return (
    <group position={[0, -0.25, 0]}>
      {/* 붉은 사막 땅 */}
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[1.3, 1.3, 0.04, 32]} />
        <Mat color="#d6a15a" rough={1} />
      </mesh>
      {/* 바위 본체 (낮게 눌린 타원체, 각진 면) */}
      <mesh position={[0, 0.04, 0]} scale={[1.15, 0.55, 0.6]}>
        <sphereGeometry args={[1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <Mat color="#b4532a" rough={1} flatShading />
      </mesh>
      {/* 바위 표면의 골(어두운 층) */}
      <mesh position={[0.08, 0.04, 0.02]} rotation={[0, 0.2, 0]} scale={[1.05, 0.58, 0.55]}>
        <sphereGeometry args={[1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <Mat color="#9c4423" rough={1} flatShading />
      </mesh>
      {/* 덤불 */}
      {bushes.map(([x, z], i) => (
        <mesh key={i} position={[x, 0.08, z]}>
          <sphereGeometry args={[0.06, 8, 6]} />
          <Mat color="#6b8e3a" rough={1} />
        </mesh>
      ))}
    </group>
  )
}
