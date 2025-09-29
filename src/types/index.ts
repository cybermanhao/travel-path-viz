import * as Cesium from 'cesium'

export interface Keyframe {
  id: number
  position: Cesium.Cartesian3
  orientation: {
    heading: number
    pitch: number
    roll: number
  }
  cartographic: Cesium.Cartographic
  timestamp?: number
}

export interface PathPoint {
  longitude: number
  latitude: number
  altitude: number
}

export type LineEffectType = 'glow' | 'solid' | 'dashed' | 'arrow' | 'gradient'

export interface AnimationSettings {
  duration: number
  easingFunction: Cesium.EasingFunction
  showTrail: boolean
  trailColor: Cesium.Color
  trailWidth: number
  glowPower: number
  smoothMode?: boolean
  lineEffect?: LineEffectType
}

export interface KMLData {
  dataSource: Cesium.KmlDataSource
  pathPoints: PathPoint[]
  bounds?: Cesium.Rectangle
}

export interface TrailEntity {
  entity: Cesium.Entity
  startTime: number
  duration: number
  progress: number
}