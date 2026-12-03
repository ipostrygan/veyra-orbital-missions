"use client"

import { type RefObject, useEffect, useRef } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import { MathUtils, Quaternion, Vector3 } from "three"
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js"
import type { SuiteId } from "@/domain/mission"
import type { Track } from "./track"
import { entrancePosition, type Pose, poseFor, type View } from "./views"

/** Seconds per camera move. */
const FLIGHT = 1.4
/** power4.out: fast away, long settle, no overshoot. */
const easeOut = (t: number): number => 1 - (1 - t) ** 4

type Flight = { elapsed: number, from: Pose | null }

/** Scratch objects for the frame loop, so it allocates nothing. */
const scratch = {
  from: new Vector3(),
  to: new Vector3(),
  drift: new Vector3(),
  turn: new Quaternion(),
  partial: new Quaternion(),
  identity: new Quaternion(),
}

type CameraRigProps = {
  readonly view: View
  readonly suite: SuiteId
  readonly track: RefObject<Track>
}

/**
 * OrbitControls (rotate only, damped) plus camera moves. Changing the view,
 * or the suite while looking at the station, flies the camera to the new
 * pose; grabbing the globe mid-flight hands control straight back. At the
 * station the camera rides along with it.
 *
 * Moves interpolate the camera's direction from Earth's centre and its
 * distance separately, so even a move to the far side arcs around the
 * planet instead of passing through it.
 *
 * On touch screens the canvas keeps vertical panning for the page and
 * turns the globe only with sideways drags; there is no zoom, so the wheel
 * always scrolls the page.
 */
export function CameraRig({ view, suite, track }: CameraRigProps) {
  const camera = useThree((state) => state.camera)
  const element = useThree((state) => state.gl.domElement)
  const size = useThree((state) => state.size)
  const controls = useRef<OrbitControls | null>(null)
  const flight = useRef<Flight | null>(null)
  const goal = useRef<Pose>({ position: new Vector3(), target: new Vector3() })
  const lastStation = useRef<Vector3 | null>(null)
  const aspect = size.width / Math.max(1, size.height)
  const aspectRef = useRef(aspect)

  useEffect(() => {
    aspectRef.current = aspect
  }, [aspect])

  useEffect(() => {
    camera.position.copy(entrancePosition(aspectRef.current))
    camera.lookAt(0, 0, 0)
    const orbit = new OrbitControls(camera, element)
    orbit.enableDamping = true
    orbit.dampingFactor = 0.06
    orbit.rotateSpeed = 0.45
    orbit.enableZoom = false
    orbit.enablePan = false
    orbit.minPolarAngle = 0.15
    orbit.maxPolarAngle = Math.PI - 0.15
    // OrbitControls sets touch-action: none on its element; give vertical panning back to the page.
    const canvas = orbit.domElement
    const setCursor = (cursor: string) => {
      if (canvas) canvas.style.cursor = cursor
    }
    if (canvas) canvas.style.touchAction = "pan-y"
    setCursor("grab")

    const grab = () => {
      flight.current = null
      setCursor("grabbing")
    }
    const release = () => setCursor("grab")
    orbit.addEventListener("start", grab)
    orbit.addEventListener("end", release)
    controls.current = orbit
    return () => {
      orbit.removeEventListener("start", grab)
      orbit.removeEventListener("end", release)
      orbit.dispose()
      controls.current = null
    }
  }, [camera, element])

  useEffect(() => {
    flight.current = { elapsed: 0, from: null }
  }, [view, suite])

  useFrame((_, delta) => {
    const orbit = controls.current
    if (!orbit) return
    const station = track.current.position
    const move = flight.current

    if (move) {
      if (!move.from) move.from = { position: camera.position.clone(), target: orbit.target.clone() }
      move.elapsed += Math.min(delta, 0.1)
      const k = easeOut(Math.min(1, move.elapsed / FLIGHT))
      poseFor(view, suite, track.current, aspectRef.current, goal.current)
      orbit.target.lerpVectors(move.from.target, goal.current.target, k)
      const { from, to, turn, partial, identity } = scratch
      from.copy(move.from.position).normalize()
      to.copy(goal.current.position).normalize()
      turn.setFromUnitVectors(from, to)
      partial.slerpQuaternions(identity, turn, k)
      const radius = MathUtils.lerp(move.from.position.length(), goal.current.position.length(), k)
      camera.position.copy(from).applyQuaternion(partial).multiplyScalar(radius)
      if (k >= 1) flight.current = null
    } else if (view === "station" && lastStation.current) {
      // Ride along with the station (7.7 km/s: its own drawn length every few seconds).
      scratch.drift.copy(station).sub(lastStation.current)
      camera.position.add(scratch.drift)
      orbit.target.add(scratch.drift)
    }

    if (lastStation.current) lastStation.current.copy(station)
    else lastStation.current = station.clone()
    orbit.update(delta)
  })

  return null
}
