"use client";

import { type RefObject, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import type { DirectionalLight } from "three";
import { ReadySignal } from "@/components/three/ReadySignal";
import { getSceneQuality } from "@/components/three/earth/quality";
import { MapLabel } from "../MapLabel";
import { type SuiteId, suites } from "@/domain/mission";
import { ALTITUDE_KM, formatLatLon, landingSite, launchSite } from "../utils/orbit";
import { CameraRig } from "./CameraRig";
import { Globe } from "./Globe";
import { LabelProjector } from "./LabelProjector";
import { OrbitRing } from "./OrbitRing";
import { RouteArcs } from "./RouteArcs";
import { SiteMarker } from "./SiteMarker";
import { StationModel } from "./StationModel";
import { createTrack, type Track, updateTrack } from "./track";
import { FOV, type View } from "./views";

/** --color-bg: the canvas is opaque (see PlanetScene on why). */
const PAGE = "#050507";

export type PlannerSceneProps = {
  readonly suite: SuiteId;
  readonly view: View;
  /** False while off screen: the frame loop stops. */
  readonly active: boolean;
  readonly onReady: () => void;
};

/** Moves the station and the sun to the wall clock. Mounted first, so every later frame callback reads this frame's values. */
function TrackClock({ track }: { readonly track: RefObject<Track> }) {
  useFrame(() => updateTrack(track.current, Date.now()));
  return null;
}

/**
 * The planner's globe: Earth under the real sun, the station on its real
 * orbit with the chosen suite lit, the pad and the landing zone, and the
 * route between them. Loaded lazily; the static chart stands in until the
 * first frame is drawn.
 */
export default function PlannerScene({ suite, view, active, onReady }: PlannerSceneProps) {
  const [quality] = useState(getSceneQuality);
  const track = useRef<Track>(createTrack());
  const launchLabel = useRef<HTMLDivElement>(null);
  const landingLabel = useRef<HTMLDivElement>(null);
  const stationLabel = useRef<HTMLDivElement>(null);
  const chosen = suites.find((candidate) => candidate.id === suite) ?? suites[0];

  return (
    <div className="absolute inset-0">
      <Canvas
        aria-hidden
        dpr={[quality.dpr[0], quality.dpr[1]]}
        frameloop={active ? "always" : "never"}
        camera={{ fov: FOV, near: 0.002, far: 40, position: [0, 0, 6] }}
        gl={{ antialias: quality.antialias, alpha: false, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[PAGE]} />
        <TrackClock track={track} />
        <ambientLight intensity={0.5} />
        <SunLight track={track} />
        <Globe tier={quality.tier} segments={quality.segments} track={track} />
        <OrbitRing track={track} />
        <StationModel suite={suite} track={track} />
        <SiteMarker site={launchSite} />
        <SiteMarker site={landingSite} delay={1.3} />
        <RouteArcs track={track} />
        <CameraRig view={view} suite={suite} track={track} />
        <LabelProjector launch={launchLabel} landing={landingLabel} station={stationLabel} track={track} />
        <ReadySignal onReady={onReady} />
      </Canvas>

      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-clip">
        <MapLabel
          ref={launchLabel}
          side="left"
          title={`${launchSite.role} · ${launchSite.name}`}
          detail={formatLatLon(launchSite)}
          className="opacity-0 transition-opacity duration-500"
        />
        <MapLabel
          ref={landingLabel}
          side="below"
          title={`${landingSite.role} · ${landingSite.name}`}
          detail={formatLatLon(landingSite)}
          className="opacity-0 transition-opacity duration-500"
        />
        <MapLabel
          ref={stationLabel}
          title={chosen.name}
          detail={`Facing ${chosen.facing.toLowerCase()} · ${ALTITUDE_KM} km`}
          className="opacity-0 transition-opacity duration-500"
        />
      </div>
    </div>
  );
}

/** Sunlight for the station's metal: a directional light from the real sun. */
function SunLight({ track }: { readonly track: RefObject<Track> }) {
  const light = useRef<DirectionalLight>(null);
  useFrame(() => {
    light.current?.position.copy(track.current.sun).multiplyScalar(10);
  });
  return <directionalLight ref={light} intensity={2.4} />;
}
