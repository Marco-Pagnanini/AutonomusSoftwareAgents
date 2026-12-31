import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Board, cells, type BoardProps } from './Board'
import type { Frame, Game } from '../../types'

function createScene(host: HTMLDivElement, map: Game['map']) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  host.append(renderer.domElement)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10000)
  camera.position.set(0, 100, 54)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.maxPolarAngle = Math.PI * 0.46
  controls.minZoom = 0.5
  controls.maxZoom = 8
  controls.update()
  const draw = () => renderer.render(scene, camera)
  controls.addEventListener('change', draw)
  const observer = new ResizeObserver(() => {
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    const scale = Math.max((map.width + 1) / w, (map.height + 1) / h) / 2
    Object.assign(camera, { left: -scale * w, right: scale * w, top: scale * h, bottom: -scale * h })
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    draw()
  })
  observer.observe(host)
  const sun = new THREE.DirectionalLight('white', 2)
  sun.position.set(5, 10, 6)
  scene.add(sun, new THREE.HemisphereLight('white', 'lightgray', 1.65))
  const cube = new THREE.BoxGeometry()
  const head = new THREE.SphereGeometry(0.28)
  const body = new THREE.CylinderGeometry(0.28, 0.4, 0.43, 18)
  const materials = new Map<string, THREE.MeshStandardMaterial>()
  const moving = new THREE.Group()
  scene.add(moving)

  function add(
    group: THREE.Group | THREE.Scene,
    shape: THREE.BufferGeometry,
    color: string,
    x: number,
    y: number,
    elevation: number,
  ) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial())
    const item = new THREE.Mesh(shape, materials.get(color))
    item.position.set(x - (map.width - 1) / 2, elevation, (map.height - 1) / 2 - y)
    group.add(item)
    return item
  }
  for (const { x, y, tile } of cells(map)) {
    const wall = tile === '0'
    const color = wall ? 'heat-2' : tile === '2' || tile === '9' ? 'mint' : tile === '1' ? 'lemon' : 'heat-0'
    add(scene, cube, color, x, map.height - 1 - y, wall ? 0.2 : -0.08).scale.set(
      0.96,
      wall ? 0.7 : 0.16,
      0.96,
    )
  }
  function updateColors() {
    const css = getComputedStyle(host)
    materials.forEach((m, key) => m.color.set(css.getPropertyValue('--cb-' + key).trim()))
    draw()
  }
  const changes = new MutationObserver(updateColors)
  const app = host.closest('.cb')
  if (app) changes.observe(app, { attributes: true })
  return {
    show(frame?: Frame) {
      moving.clear()
      frame?.agents.forEach(({ x, y }, i) => {
        const color = i === 0 ? 'pill' : i === 1 ? 'c1' : 'c3'
        const carrying = frame.parcels.some((p) => p.carriedBy === frame.agents[i].id)
        if (carrying) add(moving, cube, 'c4', x, y, 1.15).scale.set(0.4, 0.4, 0.4)
        add(moving, body, color, x, y, 0.23)
        add(moving, head, color, x, y, 0.67)
        add(moving, cube, 'on-pill', x, y, 0.67).scale.set(0.33, 0.09, 0.55)
      })
      for (const p of frame?.parcels ?? []) {
        if (p.carriedBy) continue
        add(moving, cube, 'c4', p.x, p.y, 0.22).scale.set(0.52, 0.44, 0.52)
        add(moving, cube, 'lemon', p.x, p.y, 0.22).scale.set(0.1, 0.45, 0.53)
      }
      frame?.crates.forEach(({ x, y }) => add(moving, cube, 'c5', x, y, 0.35).scale.set(0.8, 0.7, 0.8))
      updateColors()
    },
    dispose() {
      observer.disconnect()
      changes.disconnect()
      controls.dispose()
      materials.forEach((m) => m.dispose())
      for (const shape of [head, body, cube]) shape.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}

export default function Scene({ game, frame }: BoardProps) {
  // Socket updates can replace the game object while the same match is active.
  const map = useRef(game.map).current
  const host = useRef<HTMLDivElement>(null)
  const scene = useRef<ReturnType<typeof createScene> | null>(null)
  const [unavailable, setUnavailable] = useState(false)
  useEffect(() => {
    if (!host.current) return
    try {
      scene.current = createScene(host.current, map)
    } catch {
      setUnavailable(true)
    }
    return () => {
      scene.current?.dispose()
      scene.current = null
    }
  }, [map])
  useEffect(() => {
    scene.current?.show(frame)
  }, [frame, map])
  if (unavailable)
    return (
      <>
        <p>WebGL unavailable. Showing the 2D board.</p>
        <Board game={game} frame={frame} />
      </>
    )
  return (
    <div
      ref={host}
      className="board match-scene"
      role="img"
      aria-label="3D match board. Drag to rotate and scroll to zoom."
    />
  )
}
