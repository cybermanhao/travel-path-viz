import { useState, useCallback, useRef } from 'react'
import * as Cesium from 'cesium'
import { PathPoint, AnimationSettings } from '../types'
import { useTerrainSampling } from './useTerrainSampling'

export type FlightMode = 'above-terrain' | 'follow-terrain' | 'ground-level' | 'underground'

export const useTrailAnimation = (viewer: Cesium.Viewer | null) => {
  const [isAnimating, setIsAnimating] = useState(false)
  const [progress, setProgress] = useState(0)
  const [currentFlightMode, setCurrentFlightMode] = useState<FlightMode>('follow-terrain')
  const animationFrameRef = useRef<number>()
  const trailEntitiesRef = useRef<Cesium.Entity[]>([])
  
  // 使用地形采样功能
  const {
    createTerrainFollowingPath,
    createGroundPath,
    createUndergroundPath
  } = useTerrainSampling(viewer)

  const defaultSettings: AnimationSettings = {
    duration: 10000, // 10秒
    easingFunction: Cesium.EasingFunction.CUBIC_IN_OUT,
    showTrail: true,
    trailColor: Cesium.Color.CYAN.withAlpha(0.8),
    trailWidth: 8,
    glowPower: 0.3
  }

  // 飞行模式配置
  const flightModeConfigs = {
    'above-terrain': {
      name: '高空飞行',
      heightOffset: 5000,
      color: Cesium.Color.CYAN.withAlpha(0.8),
      width: 8
    },
    'follow-terrain': {
      name: '地形跟随',
      heightOffset: 200,
      color: Cesium.Color.YELLOW.withAlpha(0.9),
      width: 10
    },
    'ground-level': {
      name: '贴地飞行',
      heightOffset: 0,
      color: Cesium.Color.LIME.withAlpha(0.8),
      width: 6
    },
    'underground': {
      name: '地下探索',
      heightOffset: -500,
      color: Cesium.Color.MAGENTA.withAlpha(0.7),
      width: 12
    }
  }

  // 创建令人震撼的地形跟随轨迹动画！
  const createGlowingTrail = useCallback(async (
    pathPoints: PathPoint[], 
    settings: AnimationSettings = defaultSettings,
    flightMode: FlightMode = currentFlightMode
  ) => {
    if (!viewer || pathPoints.length < 2) return

    // 清除之前的轨迹
    clearTrail()

    const config = flightModeConfigs[flightMode]
    const { duration } = settings

    // 🚀 这里是魔法！根据飞行模式获取地形适配的路径
    let positions: Cesium.Cartesian3[]
    
    try {
      switch (flightMode) {
        case 'follow-terrain':
          positions = await createTerrainFollowingPath(pathPoints, config.heightOffset)
          break
        case 'ground-level':
          positions = await createGroundPath(pathPoints)
          break
        case 'underground':
          positions = await createUndergroundPath(pathPoints, config.heightOffset)
          break
        case 'above-terrain':
        default:
          positions = pathPoints.map(point => 
            Cesium.Cartesian3.fromDegrees(
              point.longitude, 
              point.latitude, 
              point.altitude + config.heightOffset
            )
          )
      }
    } catch (error) {
      console.warn('地形采样失败，使用默认路径:', error)
      positions = pathPoints.map(point => 
        Cesium.Cartesian3.fromDegrees(
          point.longitude, 
          point.latitude, 
          point.altitude + 1000
        )
      )
    }

    let currentIndex = 0
    
    const animateSegment = () => {
      if (currentIndex >= positions.length - 1 || !isAnimating) {
        setIsAnimating(false)
        setProgress(100)
        return
      }

      const currentPos = positions[currentIndex]
      const nextPos = positions[currentIndex + 1]

      // 创建令人惊艳的发光线段，使用用户自定义设置
      const entity = viewer.entities.add({
        polyline: {
          positions: [currentPos, nextPos],
          width: settings.trailWidth || config.width,
          material: new Cesium.PolylineGlowMaterialProperty({
            glowPower: settings.glowPower || 0.4,
            taperPower: 0.8,
            color: settings.trailColor || config.color
          }),
          clampToGround: flightMode === 'ground-level',
          extrudedHeight: flightMode === 'underground' ? 0 : undefined
        }
      })

      trailEntitiesRef.current.push(entity)

      // 添加动态标记点
      if (currentIndex % 15 === 0) {
        const markerColor = flightMode === 'underground' 
          ? Cesium.Color.MAGENTA.withAlpha(0.9)
          : Cesium.Color.WHITE.withAlpha(0.9)
          
        const markerEntity = viewer.entities.add({
          position: currentPos,
          point: {
            pixelSize: flightMode === 'underground' ? 20 : 12,
            color: markerColor,
            outlineColor: config.color,
            outlineWidth: 3,
            scaleByDistance: new Cesium.NearFarScalar(1000, 1.0, 100000, 0.3)
          }
        })
        trailEntitiesRef.current.push(markerEntity)
      }

      // 更新进度
      const currentProgress = (currentIndex / (positions.length - 1)) * 100
      setProgress(currentProgress)

      currentIndex++

      // 继续下一段，速度根据飞行模式调整
      const baseDelay = duration / positions.length
      const modeMultiplier = flightMode === 'ground-level' ? 0.5 : 1.0
      animationFrameRef.current = window.setTimeout(animateSegment, baseDelay * modeMultiplier)
    }

    setIsAnimating(true)
    setProgress(0)
    animateSegment()
  }, [viewer, isAnimating, currentFlightMode, createTerrainFollowingPath, createGroundPath, createUndergroundPath])

  const clearTrail = useCallback(() => {
    if (viewer) {
      trailEntitiesRef.current.forEach(entity => {
        viewer.entities.remove(entity)
      })
      trailEntitiesRef.current = []
    }
  }, [viewer])

  const stopAnimation = useCallback(() => {
    setIsAnimating(false)
    if (animationFrameRef.current) {
      clearTimeout(animationFrameRef.current)
    }
  }, [])

  const pauseAnimation = useCallback(() => {
    setIsAnimating(false)
    if (animationFrameRef.current) {
      clearTimeout(animationFrameRef.current)
    }
  }, [])

  return {
    isAnimating,
    progress,
    currentFlightMode,
    flightModeConfigs,
    createGlowingTrail,
    clearTrail,
    stopAnimation,
    pauseAnimation,
    setCurrentFlightMode
  }
}