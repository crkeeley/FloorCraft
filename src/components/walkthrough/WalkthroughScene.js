import * as THREE from 'three'

const SCALE = 0.05       // 1px → 0.05m  (same as Viewer3D)
const WALL_H = 2.4       // metres
const WALL_T = 0.15      // metres
const EYE_H = 1.6        // metres
const MOVE_SPEED = 4.0   // m/s
const LOOK_SENS = 0.0022 // rad/px

/**
 * Raw Three.js first-person walkthrough scene (not React-based).
 * Owns the renderer, camera, pointer-lock, and game loop.
 * Communicates back to React via callbacks.
 */
export class WalkthroughScene {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas
    this.callbacks = callbacks  // { onLockChange, onSelectFurniture }
    this.isLocked = false
    this.yaw = 0
    this.pitch = 0
    this.keys = {}
    this.furnitureMeshes = new Map()   // pieceId → THREE.Mesh
    this.selectedId = null
    this.wallMeshes = []
    this.floorMesh = null
    this.ceilMesh = null
    this.clock = new THREE.Clock()
    this._destroyed = false

    this._setup()
    this._addEventListeners()
    this._startLoop()
  }

  // ── Init ─────────────────────────────────────────────────────────────────────

  _setup() {
    const w = this.canvas.clientWidth  || this.canvas.width  || 800
    const h = this.canvas.clientHeight || this.canvas.height || 600

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setSize(w, h, false)
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.0
    this.renderer.setClearColor(0x1a1a1a)

    // Scene
    this.scene = new THREE.Scene()
    this.scene.fog = new THREE.FogExp2(0x1a1a1a, 0.025)

    // Camera
    this.camera = new THREE.PerspectiveCamera(75, w / h, 0.05, 60)
    this.camera.position.set(5, EYE_H, 5)

    // Ambient light
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.4)
    this.scene.add(this.ambientLight)

    // Key directional light (sun)
    this.sunLight = new THREE.DirectionalLight(0xfff8e7, 0.9)
    this.sunLight.position.set(6, 10, 8)
    this.sunLight.castShadow = true
    this.sunLight.shadow.mapSize.set(1024, 1024)
    this.sunLight.shadow.camera.near = 0.5
    this.sunLight.shadow.camera.far = 40
    this.sunLight.shadow.camera.left = -15
    this.sunLight.shadow.camera.right = 15
    this.sunLight.shadow.camera.top = 15
    this.sunLight.shadow.camera.bottom = -15
    this.scene.add(this.sunLight)
    this.scene.add(this.sunLight.target)

    // Fill light
    const fill = new THREE.PointLight(0xc8e0ff, 0.3)
    fill.position.set(-5, 2, -5)
    this.scene.add(fill)

    // Invisible ground plane for placement raycasting
    const gGeo = new THREE.PlaneGeometry(300, 300)
    const gMat = new THREE.MeshBasicMaterial({ visible: false })
    this.groundPlane = new THREE.Mesh(gGeo, gMat)
    this.groundPlane.rotation.x = -Math.PI / 2
    this.groundPlane.position.y = 0.001
    this.scene.add(this.groundPlane)

    // Raycaster
    this.raycaster = new THREE.Raycaster()
  }

  // ── Room geometry ─────────────────────────────────────────────────────────────

  buildRoom(points, wallColor = '#d4c9b8', floorColor = '#8b7355', ceilColor = '#f5f0eb') {
    // Dispose old room geometry
    this._disposeRoomMeshes()

    const scaledPts = []
    for (let i = 0; i < points.length; i += 2) {
      scaledPts.push({ x: points[i] * SCALE, z: points[i + 1] * SCALE })
    }

    // THREE.Shape lives in XY-plane; we'll rotate the floor mesh to XZ
    const shape = new THREE.Shape()
    shape.moveTo(scaledPts[0].x, scaledPts[0].z)
    for (let i = 1; i < scaledPts.length; i++) shape.lineTo(scaledPts[i].x, scaledPts[i].z)
    shape.closePath()

    // Floor
    const floorGeo = new THREE.ShapeGeometry(shape)
    this.floorMesh = new THREE.Mesh(
      floorGeo,
      new THREE.MeshStandardMaterial({ color: floorColor, roughness: 0.85, metalness: 0.0 })
    )
    this.floorMesh.rotation.x = -Math.PI / 2
    this.floorMesh.receiveShadow = true
    this.scene.add(this.floorMesh)

    // Ceiling (back-side so it's visible from inside)
    const ceilGeo = new THREE.ShapeGeometry(shape)
    this.ceilMesh = new THREE.Mesh(
      ceilGeo,
      new THREE.MeshStandardMaterial({ color: ceilColor, roughness: 1.0, side: THREE.BackSide })
    )
    this.ceilMesh.rotation.x = -Math.PI / 2
    this.ceilMesh.position.y = WALL_H
    this.scene.add(this.ceilMesh)

    // Walls along polygon edges
    this.wallMeshes = []
    for (let i = 0; i < scaledPts.length; i++) {
      const a = scaledPts[i]
      const b = scaledPts[(i + 1) % scaledPts.length]
      const mesh = this._buildWallSegment(a.x, a.z, b.x, b.z, wallColor)
      this.scene.add(mesh)
      this.wallMeshes.push(mesh)
    }

    // Center camera in room
    const xs = scaledPts.map(p => p.x)
    const zs = scaledPts.map(p => p.z)
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2
    const cz = (Math.min(...zs) + Math.max(...zs)) / 2
    this.camera.position.set(cx, EYE_H, cz)
    this.yaw = 0
    this.pitch = 0

    // Aim shadow at room center
    this.sunLight.target.position.set(cx, 0, cz)
    this.roomCenter = { x: cx, z: cz }
  }

  _buildWallSegment(x1, z1, x2, z2, color) {
    const dx = x2 - x1, dz = z2 - z1
    const length = Math.hypot(dx, dz)
    if (length < 0.01) return new THREE.Object3D()  // degenerate edge
    const angle = Math.atan2(dz, dx)
    const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2
    const geo = new THREE.BoxGeometry(length, WALL_H, WALL_T)
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9 })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(mx, WALL_H / 2, mz)
    mesh.rotation.y = -angle
    mesh.castShadow = true
    mesh.receiveShadow = true
    return mesh
  }

  updateWallColor(color) {
    this.wallMeshes.forEach(m => {
      if (m.material) m.material.color.set(color)
    })
  }

  updateFloorColor(color) {
    if (this.floorMesh) this.floorMesh.material.color.set(color)
  }

  updateAmbientIntensity(intensity, color = 0xffffff) {
    this.ambientLight.intensity = intensity
    this.ambientLight.color.set(color)
  }

  // ── Furniture ────────────────────────────────────────────────────────────────

  /** Full resync — clear everything and re-add from pieces array */
  syncFurniture(pieces, catalog) {
    this.furnitureMeshes.forEach(mesh => {
      this.scene.remove(mesh)
      mesh.geometry.dispose()
      mesh.material.dispose()
    })
    this.furnitureMeshes.clear()

    pieces.forEach(piece => {
      const cat = catalog.find(c => c.type === piece.type)
      if (!cat) return
      this._addFurnitureMesh(piece, cat)
    })

    // Restore selection highlight
    if (this.selectedId) this._applySelectionHighlight(this.selectedId)
  }

  _addFurnitureMesh(piece, cat) {
    const { w, h, d, color } = cat
    const geo = new THREE.BoxGeometry(w, h, d)
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.05 })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(piece.x, h / 2, piece.z)
    mesh.rotation.y = piece.rotY || 0
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.userData = { furnitureId: piece.id, type: piece.type, h, w, d }
    this.scene.add(mesh)
    this.furnitureMeshes.set(piece.id, mesh)
    return mesh
  }

  selectFurniturePiece(pieceId) {
    // Reset all
    this.furnitureMeshes.forEach(mesh => {
      mesh.material.emissive.set(0x000000)
      mesh.material.emissiveIntensity = 0
    })
    this.selectedId = pieceId
    if (pieceId) this._applySelectionHighlight(pieceId)
  }

  _applySelectionHighlight(pieceId) {
    const mesh = this.furnitureMeshes.get(pieceId)
    if (mesh) {
      mesh.material.emissive.set(0x6366f1)
      mesh.material.emissiveIntensity = 0.45
    }
  }

  // ── Raycasting ───────────────────────────────────────────────────────────────

  getFloorPoint(clientX, clientY) {
    const ndc = this._clientToNDC(clientX, clientY)
    this.raycaster.setFromCamera(ndc, this.camera)
    const hits = this.raycaster.intersectObject(this.groundPlane)
    return hits.length > 0 ? hits[0].point : null
  }

  getFurnitureAtPoint(clientX, clientY) {
    const ndc = this._clientToNDC(clientX, clientY)
    this.raycaster.setFromCamera(ndc, this.camera)
    const meshes = [...this.furnitureMeshes.values()]
    const hits = this.raycaster.intersectObjects(meshes)
    return hits.length > 0 ? hits[0].object.userData.furnitureId : null
  }

  _clientToNDC(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect()
    return {
      x:  ((clientX - rect.left)  / rect.width)  * 2 - 1,
      y: -((clientY - rect.top) / rect.height) * 2 + 1,
    }
  }

  // ── Game loop ─────────────────────────────────────────────────────────────────

  _startLoop() {
    const loop = () => {
      if (this._destroyed) return
      this._rafId = requestAnimationFrame(loop)
      const dt = Math.min(this.clock.getDelta(), 0.1)
      this._processMovement(dt)
      this._syncCameraRotation()
      this.renderer.render(this.scene, this.camera)
    }
    loop()
  }

  _processMovement(dt) {
    if (!this.isLocked) return
    const speed = MOVE_SPEED * dt
    const fwd   = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw))
    const right = new THREE.Vector3( Math.cos(this.yaw), 0, -Math.sin(this.yaw))
    if (this.keys['KeyW'] || this.keys['ArrowUp'])    this.camera.position.addScaledVector(fwd,   speed)
    if (this.keys['KeyS'] || this.keys['ArrowDown'])  this.camera.position.addScaledVector(fwd,  -speed)
    if (this.keys['KeyA'] || this.keys['ArrowLeft'])  this.camera.position.addScaledVector(right, -speed)
    if (this.keys['KeyD'] || this.keys['ArrowRight']) this.camera.position.addScaledVector(right,  speed)
    this.camera.position.y = EYE_H   // lock vertical position
  }

  _syncCameraRotation() {
    this.camera.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'))
  }

  // ── Pointer lock + input ──────────────────────────────────────────────────────

  _addEventListeners() {
    this._onKD = e => { this.keys[e.code] = true }
    this._onKU = e => { this.keys[e.code] = false }
    window.addEventListener('keydown', this._onKD)
    window.addEventListener('keyup',   this._onKU)

    this._onMM = e => {
      if (!this.isLocked) return
      this.yaw -= e.movementX * LOOK_SENS
      this.pitch = Math.max(
        -Math.PI / 2 + 0.01,
        Math.min(Math.PI / 2 - 0.01, this.pitch - e.movementY * LOOK_SENS)
      )
    }
    document.addEventListener('mousemove', this._onMM)

    this._onPLC = () => {
      this.isLocked = document.pointerLockElement === this.canvas
      this.callbacks.onLockChange?.(this.isLocked)
    }
    document.addEventListener('pointerlockchange', this._onPLC)
  }

  // ── Public API ────────────────────────────────────────────────────────────────

  requestLock() {
    try { this.canvas.requestPointerLock() } catch {}
  }

  releaseLock() {
    if (document.pointerLockElement) document.exitPointerLock()
  }

  resize(w, h) {
    if (w < 1 || h < 1) return
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }

  captureScreenshot() {
    this.renderer.render(this.scene, this.camera)
    return this.canvas.toDataURL('image/png')
  }

  _disposeRoomMeshes() {
    const dispose = (mesh) => {
      if (!mesh) return
      if (mesh.geometry) mesh.geometry.dispose()
      if (mesh.material) mesh.material.dispose()
      this.scene.remove(mesh)
    }
    dispose(this.floorMesh)
    dispose(this.ceilMesh)
    this.wallMeshes.forEach(dispose)
    this.floorMesh = null
    this.ceilMesh = null
    this.wallMeshes = []
  }

  destroy() {
    this._destroyed = true
    cancelAnimationFrame(this._rafId)
    window.removeEventListener('keydown', this._onKD)
    window.removeEventListener('keyup',   this._onKU)
    document.removeEventListener('mousemove', this._onMM)
    document.removeEventListener('pointerlockchange', this._onPLC)
    this.releaseLock()
    this._disposeRoomMeshes()
    this.furnitureMeshes.forEach(mesh => {
      mesh.geometry.dispose()
      mesh.material.dispose()
    })
    this.renderer.dispose()
  }
}
