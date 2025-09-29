import { useState, useCallback, useRef } from 'react'
import * as Cesium from 'cesium'
import { PathPoint, AnimationSettings } from '../types'
import { useTerrainSampling } from './useTerrainSampling'

export type FlightMode = 'above-terrain' | 'follow-terrain' | 'ground-level' | 'underground'

export type PlaybackMode = 'preview' | 'timeline' | 'stopped'

export const useTrailAnimation = (viewer: Cesium.Viewer | null) => {
  const [isAnimating, setIsAnimating] = useState(false)
  const [progress, setProgress] = useState(0)
  const [currentFlightMode, setCurrentFlightMode] = useState<FlightMode>('follow-terrain')
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>('stopped')
  const animationFrameRef = useRef<number>()
  const trailEntitiesRef = useRef<Cesium.Entity[]>([])
  const currentPathRef = useRef<{ pathPoints: any[], settings: any, flightMode: FlightMode } | null>(null)
  const animationStateRef = useRef<{
    currentIndex: number
    positions: Cesium.Cartesian3[]
    isPaused: boolean
    totalSteps: number
  } | null>(null)
  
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

  // 创建Catmull-Rom样条曲线的平滑插值点
  const createSmoothCurve = (points: Cesium.Cartesian3[], segments: number = 100): Cesium.Cartesian3[] => {
    if (points.length < 2) return points
    if (points.length === 2) {
      // 两点之间简单线性插值
      const smoothPoints: Cesium.Cartesian3[] = []
      for (let i = 0; i <= segments; i++) {
        const t = i / segments
        const interpolated = Cesium.Cartesian3.lerp(points[0], points[1], t, new Cesium.Cartesian3())
        smoothPoints.push(interpolated)
      }
      return smoothPoints
    }

    const smoothPoints: Cesium.Cartesian3[] = []

    // 为边界点创建虚拟控制点
    const extendedPoints = [points[0], ...points, points[points.length - 1]]

    for (let i = 1; i < extendedPoints.length - 2; i++) {
      const p0 = extendedPoints[i - 1]
      const p1 = extendedPoints[i]
      const p2 = extendedPoints[i + 1]
      const p3 = extendedPoints[i + 2]

      const segmentSteps = Math.max(10, Math.floor(segments / (extendedPoints.length - 3)))

      for (let t = 0; t < segmentSteps; t++) {
        const u = t / segmentSteps

        // Catmull-Rom样条插值
        const tt = u * u
        const ttt = tt * u

        const q1 = -ttt + 2 * tt - u
        const q2 = 3 * ttt - 5 * tt + 2
        const q3 = -3 * ttt + 4 * tt + u
        const q4 = ttt - tt

        const result = new Cesium.Cartesian3()
        Cesium.Cartesian3.multiplyByScalar(p0, q1 * 0.5, result)

        const temp = new Cesium.Cartesian3()
        Cesium.Cartesian3.multiplyByScalar(p1, q2 * 0.5, temp)
        Cesium.Cartesian3.add(result, temp, result)

        Cesium.Cartesian3.multiplyByScalar(p2, q3 * 0.5, temp)
        Cesium.Cartesian3.add(result, temp, result)

        Cesium.Cartesian3.multiplyByScalar(p3, q4 * 0.5, temp)
        Cesium.Cartesian3.add(result, temp, result)

        smoothPoints.push(result)
      }
    }

    // 确保包含最后一个点
    smoothPoints.push(points[points.length - 1])
    return smoothPoints
  }

  // 创建令人震撼的地形跟随轨迹动画！
  const createGlowingTrail = useCallback(async (
    pathPoints: PathPoint[],
    settings: AnimationSettings = defaultSettings,
    flightMode: FlightMode = currentFlightMode,
    mode: PlaybackMode = 'preview',
    previewViewer?: Cesium.Viewer
  ) => {
    if (pathPoints.length < 2) return

    // 根据模式选择正确的viewer
    const targetViewer = mode === 'preview' && previewViewer ? previewViewer : viewer
    if (!targetViewer) return

    // 清除之前的轨迹
    clearTrail(targetViewer)

    const config = flightModeConfigs[flightMode]
    const { duration } = settings

    // 🚀 这里是魔法！根据飞行模式获取地形适配的路径
    let positions: Cesium.Cartesian3[]

    try {
      console.log(`获取飞行路径，模式: ${flightMode}，高度偏移: ${config.heightOffset}`)

      // 暂时简化 - 直接使用基本坐标转换，不进行复杂的地形采样
      positions = pathPoints.map(point =>
        Cesium.Cartesian3.fromDegrees(
          point.longitude,
          point.latitude,
          point.altitude + config.heightOffset
        )
      )

      console.log(`成功生成${positions.length}个3D位置点`)
      console.log('第一个位置详情:', positions[0])

      if (positions.length === 0) {
        throw new Error('生成的位置点数组为空')
      }

    } catch (error) {
      console.error('路径生成失败:', error)
      positions = pathPoints.map(point =>
        Cesium.Cartesian3.fromDegrees(
          point.longitude,
          point.latitude,
          point.altitude + 1000
        )
      )
      console.log(`使用备用路径，生成${positions.length}个3D位置点`)
    }

    // 检查是否启用平滑模式
    const smoothMode = settings.smoothMode !== undefined ? settings.smoothMode : true

    // 获取线条特效类型
    const lineEffect = settings.lineEffect || 'glow'

    // 创建线条材质的函数
    const createLineMaterial = (color: Cesium.Color) => {
      switch (lineEffect) {
        case 'glow':
          return new Cesium.PolylineGlowMaterialProperty({
            glowPower: settings.glowPower || 0.4,
            taperPower: smoothMode ? 0.1 : 0.8,
            color: color
          })

        case 'solid':
          return new Cesium.ColorMaterialProperty(color)

        case 'dashed':
          return new Cesium.PolylineDashMaterialProperty({
            color: color,
            dashLength: 20.0,
            dashPattern: 255.0 // 实线部分长度
          })

        case 'arrow':
          return new Cesium.PolylineArrowMaterialProperty(color)

        case 'gradient':
          return new Cesium.PolylineGlowMaterialProperty({
            glowPower: settings.glowPower || 0.6,
            taperPower: 1.0, // 渐变效果
            color: color
          })

        default:
          return new Cesium.PolylineGlowMaterialProperty({
            glowPower: settings.glowPower || 0.4,
            taperPower: 0.8,
            color: color
          })
      }
    }

    // 统一的动画逻辑
    let currentIndex = 0

    // 保存动画状态
    animationStateRef.current = {
      currentIndex: 0,
      positions: positions,
      isPaused: false,
      totalSteps: positions.length - 1
    }

    const animateStep = () => {
      if (animationStateRef.current?.isPaused) return
      if (currentIndex >= positions.length - 1) {
        setIsAnimating(false)
        setProgress(100)
        console.log('轨迹动画完成')
        return
      }

      if (smoothMode) {
        // 平滑模式：逐步显示平滑路径，每次添加一小段
        const currentPos = positions[currentIndex]
        const nextPos = positions[currentIndex + 1]

        if (currentPos && nextPos) {
          // 创建当前段的轨迹
          const entity = targetViewer.entities.add({
            polyline: {
              positions: [currentPos, nextPos],
              width: settings.trailWidth || config.width,
              material: createLineMaterial(settings.trailColor || config.color),
              clampToGround: flightMode === 'ground-level',
              extrudedHeight: flightMode === 'underground' ? 0 : undefined
            }
          })

          trailEntitiesRef.current.push(entity)

          // 添加动态标记点（更少的频率以保持平滑）
          if (currentIndex % 30 === 0) {
            const markerColor = flightMode === 'underground'
              ? Cesium.Color.MAGENTA.withAlpha(0.9)
              : Cesium.Color.WHITE.withAlpha(0.9)

            const markerEntity = targetViewer.entities.add({
              position: currentPos,
              point: {
                pixelSize: flightMode === 'underground' ? 16 : 8,
                color: markerColor,
                outlineColor: config.color,
                outlineWidth: 2,
                scaleByDistance: new Cesium.NearFarScalar(1000, 1.0, 100000, 0.3)
              }
            })
            trailEntitiesRef.current.push(markerEntity)
          }
        }

        // 更新进度
        const currentProgress = (currentIndex / (positions.length - 1)) * 100
        setProgress(currentProgress)

        console.log(`平滑模式: 步骤 ${currentIndex}/${positions.length - 1}，进度: ${currentProgress.toFixed(1)}%`)
        currentIndex++
        if (animationStateRef.current) {
          animationStateRef.current.currentIndex = currentIndex
        }
      } else {
        // 离散模式：创建单个线段
        const currentPos = positions[currentIndex]
        const nextPos = positions[currentIndex + 1]

        console.log(`离散模式: 创建线段 ${currentIndex}/${positions.length - 1}，进度: ${((currentIndex / (positions.length - 1)) * 100).toFixed(1)}%`)

        const entity = targetViewer.entities.add({
          polyline: {
            positions: [currentPos, nextPos],
            width: settings.trailWidth || config.width,
            material: createLineMaterial(settings.trailColor || config.color),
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
        if (animationStateRef.current) {
          animationStateRef.current.currentIndex = currentIndex
        }
      }

      // 统一的延迟计算
      const totalSteps = positions.length - 1
      const stepDelay = duration / totalSteps
      const modeMultiplier = flightMode === 'ground-level' ? 0.5 : 1.0
      // 平滑模式使用更快的刷新率以确保流畅显示
      const smoothMultiplier = smoothMode ? 0.8 : 1.0
      const actualDelay = stepDelay * modeMultiplier * smoothMultiplier

      console.log(`延迟: ${actualDelay}ms (总时长: ${duration}ms, 总步数: ${totalSteps})`)
      animationFrameRef.current = window.setTimeout(animateStep, actualDelay)
    }

    // 预处理路径点：根据模式调整positions
    if (smoothMode) {
      // 平滑模式：创建Catmull-Rom样条曲线
      const maxSegments = Math.min(duration / 30, 1000) // 每30ms一段，最多1000段
      positions = createSmoothCurve(positions, maxSegments)
      console.log(`平滑模式: 创建${positions.length}个平滑插值点`)
    } else {
      // 离散模式：对路径点进行采样
      const maxSegments = duration / 50 // 每50ms一段，确保可见
      let sampledPositions = positions

      if (positions.length > maxSegments) {
        sampledPositions = []
        const step = positions.length / maxSegments
        for (let i = 0; i < positions.length; i += step) {
          sampledPositions.push(positions[Math.floor(i)])
        }
        // 确保包含最后一个点
        if (sampledPositions[sampledPositions.length - 1] !== positions[positions.length - 1]) {
          sampledPositions.push(positions[positions.length - 1])
        }
        console.log(`离散模式: 原始${positions.length}点 -> 采样${sampledPositions.length}点`)
      }
      positions = sampledPositions
    }

    console.log(`开始轨迹动画 (${smoothMode ? '平滑' : '离散'}模式, 播放模式: ${mode})`)
    console.log(`创建发光轨迹，模式: ${flightMode}，路径点数: ${positions.length}`)
    console.log('第一个位置:', positions[0])
    console.log('最后一个位置:', positions[positions.length - 1])

    // 设置播放模式和存储当前路径信息
    setPlaybackMode(mode)
    setIsAnimating(true)
    setProgress(0)

    // 存储当前路径信息，用于时间轴同步播放
    currentPathRef.current = { pathPoints, settings, flightMode }

    // 预览模式：自动设置相机到合适位置
    if (mode === 'preview' && targetViewer && positions.length >= 2) {
      // 计算路径边界
      const boundingSphere = Cesium.BoundingSphere.fromPoints(positions)

      // 设置相机视角，留出适当边距
      const distance = boundingSphere.radius * 3 // 3倍半径作为观察距离
      const center = boundingSphere.center

      // 计算一个斜上方的观察位置
      const offset = new Cesium.Cartesian3(
        boundingSphere.radius * 0.5,
        boundingSphere.radius * 0.5,
        boundingSphere.radius * 1.5
      )

      const cameraPosition = Cesium.Cartesian3.add(center, offset, new Cesium.Cartesian3())

      targetViewer.camera.setView({
        destination: cameraPosition,
        orientation: {
          direction: Cesium.Cartesian3.subtract(center, cameraPosition, new Cesium.Cartesian3()),
          up: Cesium.Cartesian3.UNIT_Z
        }
      })

      console.log(`预览模式: 自动设置相机视角，观察距离: ${distance.toFixed(0)}m`)
    }

    animateStep()
  }, [viewer, isAnimating, currentFlightMode, createTerrainFollowingPath, createGroundPath, createUndergroundPath])

  const clearTrail = useCallback((targetViewer?: Cesium.Viewer) => {
    const viewerToUse = targetViewer || viewer
    if (viewerToUse) {
      trailEntitiesRef.current.forEach(entity => {
        viewerToUse.entities.remove(entity)
      })
      trailEntitiesRef.current = []
    }
  }, [viewer])

  const stopAnimation = useCallback(() => {
    setIsAnimating(false)
    setPlaybackMode('stopped')
    if (animationFrameRef.current) {
      clearTimeout(animationFrameRef.current)
    }
  }, [])

  const pauseAnimation = useCallback(() => {
    console.log('暂停动画，保存当前状态')
    setIsAnimating(false)

    // 暂停时不改变playbackMode，保持为'timeline'
    // setPlaybackMode('stopped') // 注释掉这行

    if (animationFrameRef.current) {
      clearTimeout(animationFrameRef.current)
    }

    // 标记为暂停状态
    if (animationStateRef.current) {
      animationStateRef.current.isPaused = true
      console.log('保存暂停状态，当前索引:', animationStateRef.current.currentIndex)
    }
  }, [])

  // 恢复播放函数
  const resumeAnimation = useCallback(() => {
    if (!animationStateRef.current || playbackMode !== 'timeline') return

    console.log('恢复播放，当前进度:', animationStateRef.current.currentIndex)
    setIsAnimating(true)
    animationStateRef.current.isPaused = false

    // 继续动画循环
    const continueAnimation = () => {
      if (!animationStateRef.current || animationStateRef.current.isPaused) return

      const { currentIndex, positions, totalSteps } = animationStateRef.current
      const targetViewer = viewer

      if (!targetViewer || currentIndex >= positions.length - 1) {
        setIsAnimating(false)
        setPlaybackMode('stopped')
        setProgress(100)
        animationStateRef.current = null
        return
      }

      // 创建线段逻辑（简化版，重用之前的逻辑）
      const currentPos = positions[currentIndex]
      const nextPos = positions[currentIndex + 1]

      if (currentPos && nextPos && currentPathRef.current) {
        const { settings, flightMode } = currentPathRef.current
        const config = flightModeConfigs[flightMode]

        // 创建材质
        const color = settings.trailColor || config.color
        let material

        switch (settings.lineEffect) {
          case 'solid':
            material = new Cesium.ColorMaterialProperty(color)
            break
          case 'dashed':
            material = new Cesium.PolylineDashMaterialProperty({
              color: color,
              dashLength: 20.0,
              dashPattern: 255.0
            })
            break
          case 'arrow':
            material = new Cesium.PolylineArrowMaterialProperty(color)
            break
          case 'gradient':
            material = new Cesium.PolylineGlowMaterialProperty({
              glowPower: settings.glowPower || 0.6,
              taperPower: 1.0,
              color: color
            })
            break
          default:
            material = new Cesium.PolylineGlowMaterialProperty({
              glowPower: settings.glowPower || 0.4,
              taperPower: 0.8,
              color: color
            })
            break
        }

        const entity = targetViewer.entities.add({
          polyline: {
            positions: [currentPos, nextPos],
            width: settings.trailWidth || config.width,
            material: material,
            clampToGround: flightMode === 'ground-level',
            extrudedHeight: flightMode === 'underground' ? 0 : undefined
          }
        })

        trailEntitiesRef.current.push(entity)
      }

      // 更新进度和索引
      animationStateRef.current.currentIndex++
      const currentProgress = (animationStateRef.current.currentIndex / totalSteps) * 100
      setProgress(currentProgress)

      // 继续下一步
      const stepDelay = currentPathRef.current.settings.duration * 1000 / totalSteps
      animationFrameRef.current = window.setTimeout(continueAnimation, stepDelay)
    }

    continueAnimation()
  }, [playbackMode, viewer, flightModeConfigs])

  // 根据时间轴位置显示路径段（用于时间轴同步播放）
  const seekToTime = useCallback((time: number) => {
    if (!currentPathRef.current) return

    const { pathPoints, settings, flightMode } = currentPathRef.current
    const targetViewer = viewer
    if (!targetViewer) return

    console.log('时间轴跳转到:', time, '秒')

    // 清除当前显示的路径
    clearTrail(targetViewer)

    // 计算应该显示到哪个位置
    const totalDuration = settings.duration || 30
    const progressRatio = Math.min(Math.max(time / totalDuration, 0), 1)

    // 根据进度比例计算应该显示的路径段数
    const positions = pathPoints.map(point =>
      Cesium.Cartesian3.fromDegrees(
        point.longitude,
        point.latitude,
        point.altitude + flightModeConfigs[flightMode].heightOffset
      )
    )

    const totalSegments = positions.length - 1
    const segmentsToShow = Math.floor(progressRatio * totalSegments)

    // 显示从开始到当前时间的所有路径段
    for (let i = 0; i < segmentsToShow; i++) {
      const currentPos = positions[i]
      const nextPos = positions[i + 1]

      if (currentPos && nextPos) {
        const config = flightModeConfigs[flightMode]
        const entity = targetViewer.entities.add({
          polyline: {
            positions: [currentPos, nextPos],
            width: settings.trailWidth || config.width,
            material: createLineMaterial(settings.trailColor || config.color, settings),
            clampToGround: flightMode === 'ground-level',
            extrudedHeight: flightMode === 'underground' ? 0 : undefined
          }
        })

        trailEntitiesRef.current.push(entity)
      }
    }

    // 更新动画状态
    if (animationStateRef.current) {
      animationStateRef.current.currentIndex = segmentsToShow
      setProgress(progressRatio * 100)
    }

    console.log(`显示路径段: ${segmentsToShow}/${totalSegments}, 进度: ${(progressRatio * 100).toFixed(1)}%`)
  }, [viewer, flightModeConfigs, clearTrail])

  // 创建线条材质的辅助函数
  const createLineMaterial = useCallback((color: Cesium.Color, settings: any) => {
    const lineEffect = settings.lineEffect || 'glow'

    switch (lineEffect) {
      case 'glow':
        return new Cesium.PolylineGlowMaterialProperty({
          glowPower: settings.glowPower || 0.4,
          taperPower: 0.8,
          color: color
        })
      case 'solid':
        return new Cesium.ColorMaterialProperty(color)
      case 'dashed':
        return new Cesium.PolylineDashMaterialProperty({
          color: color,
          dashLength: 20.0,
          dashPattern: 255.0
        })
      case 'arrow':
        return new Cesium.PolylineArrowMaterialProperty(color)
      default:
        return new Cesium.PolylineGlowMaterialProperty({
          glowPower: settings.glowPower || 0.4,
          taperPower: 0.8,
          color: color
        })
    }
  }, [])

  return {
    isAnimating,
    progress,
    playbackMode,
    currentFlightMode,
    flightModeConfigs,
    createGlowingTrail,
    clearTrail,
    stopAnimation,
    pauseAnimation,
    resumeAnimation,
    seekToTime,
    setCurrentFlightMode
  }
}