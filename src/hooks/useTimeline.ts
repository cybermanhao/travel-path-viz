import { useState, useCallback, useRef, useEffect } from 'react'
import * as Cesium from 'cesium'
import { TimelineKeyframe, TimelineSettings, PlaybackState, CameraPath } from '../types/timeline'

export const useTimeline = (viewer: Cesium.Viewer | null) => {
  const [keyframes, setKeyframes] = useState<TimelineKeyframe[]>([])
  const [settings, setSettings] = useState<TimelineSettings>({
    totalDuration: 60, // 60秒默认时长
    fps: 30,
    zoom: 1.0,
    playbackRate: 1.0,
    snapToGrid: true,
    gridInterval: 1.0 // 1秒网格
  })
  
  const [playback, setPlayback] = useState<PlaybackState>({
    isPlaying: false,
    currentTime: 0,
    isLooping: false,
    playDirection: 'forward'
  })

  const animationFrameRef = useRef<number>()
  const lastTimestamp = useRef<number>(0)

  // 添加关键帧（从当前相机位置）
  const addKeyframe = useCallback((time?: number) => {
    if (!viewer) return

    const camera = viewer.camera
    
    // 使用当前播放头位置作为默认时间
    let currentTime = time ?? playback.currentTime
    
    console.log('添加关键帧的时间位置:', currentTime)
    
    // 如果启用了网格吸附，调整时间到最近的网格点
    const adjustedTime = settings.snapToGrid 
      ? Math.round(currentTime / settings.gridInterval) * settings.gridInterval
      : currentTime

    const newKeyframe: TimelineKeyframe = {
      id: `keyframe-${Date.now()}`,
      time: adjustedTime,
      position: camera.position.clone(),
      orientation: {
        heading: camera.heading,
        pitch: camera.pitch,
        roll: camera.roll
      },
      bezierCurve: [0, 0, 1, 1], // 默认线性贝塞尔曲线
      name: `关键帧 ${keyframes.length + 1}`,
      color: `hsl(${(keyframes.length * 60) % 360}, 70%, 60%)`
    }

    console.log('添加关键帧:', newKeyframe)

    setKeyframes(prev => {
      const newKeyframes = [...prev, newKeyframe]
      // 按时间排序
      const sortedKeyframes = newKeyframes.sort((a, b) => a.time - b.time)
      console.log('当前关键帧列表:', sortedKeyframes.map(kf => `${kf.name}: ${kf.time}s`))
      return sortedKeyframes
    })

    // 在地图上添加可视化标记
    viewer.entities.add({
      id: `timeline-marker-${newKeyframe.id}`,
      position: newKeyframe.position,
      billboard: {
        image: createKeyframeMarker(adjustedTime, newKeyframe.color),
        scale: 0.8,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND
      }
    })

    return newKeyframe.id
  }, [viewer, playback.currentTime, settings])

  // 创建关键帧标记图标
  const createKeyframeMarker = (time: number, color?: string) => {
    const canvas = document.createElement('canvas')
    canvas.width = 48
    canvas.height = 60
    const ctx = canvas.getContext('2d')!

    // 绘制针形标记
    ctx.fillStyle = color || '#4fc3f7'
    ctx.beginPath()
    ctx.moveTo(24, 50)
    ctx.lineTo(8, 20)
    ctx.lineTo(8, 8)
    ctx.arcTo(8, 0, 16, 0, 8)
    ctx.lineTo(32, 0)
    ctx.arcTo(40, 0, 40, 8, 8)
    ctx.lineTo(40, 20)
    ctx.closePath()
    ctx.fill()

    // 边框
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2
    ctx.stroke()

    // 时间文字
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 10px Arial'
    ctx.textAlign = 'center'
    ctx.fillText(`${time.toFixed(1)}s`, 24, 15)

    return canvas
  }

  // 删除关键帧
  const removeKeyframe = useCallback((keyframeId: string) => {
    if (!viewer) return

    setKeyframes(prev => prev.filter(kf => kf.id !== keyframeId))
    
    // 删除地图标记
    const entity = viewer.entities.getById(`timeline-marker-${keyframeId}`)
    if (entity) {
      viewer.entities.remove(entity)
    }
  }, [viewer])

  // 移动关键帧到新时间
  const moveKeyframe = useCallback((keyframeId: string, newTime: number) => {
    const adjustedTime = settings.snapToGrid 
      ? Math.round(newTime / settings.gridInterval) * settings.gridInterval
      : newTime

    setKeyframes(prev => {
      const updated = prev.map(kf => 
        kf.id === keyframeId 
          ? { ...kf, time: Math.max(0, Math.min(adjustedTime, settings.totalDuration)) }
          : kf
      )
      return updated.sort((a, b) => a.time - b.time)
    })
  }, [settings])

  // 更新关键帧的位置和方向
  const updateKeyframe = useCallback((keyframeId: string, newPosition: Cesium.Cartesian3, newOrientation: any) => {
    setKeyframes(prev => prev.map(kf =>
      kf.id === keyframeId
        ? {
            ...kf,
            position: newPosition,
            orientation: newOrientation
          }
        : kf
    ))
  }, [])

  // 更新关键帧的贝塞尔曲线
  const updateKeyframeBezier = useCallback((keyframeId: string, bezierCurve: [number, number, number, number]) => {
    setKeyframes(prev => prev.map(kf =>
      kf.id === keyframeId
        ? {
            ...kf,
            bezierCurve: bezierCurve
          }
        : kf
    ))
    console.log('贝塞尔曲线已更新:', keyframeId, bezierCurve)
  }, [])

  // 跳转到指定时间
  const seekTo = useCallback((time: number) => {
    const clampedTime = Math.max(0, Math.min(time, settings.totalDuration))
    setPlayback(prev => ({ ...prev, currentTime: clampedTime }))
    
    // 根据时间插值相机位置
    interpolateCameraAtTime(clampedTime)
  }, [settings.totalDuration])

  // 在指定时间插值相机位置
  const interpolateCameraAtTime = useCallback((time: number) => {
    if (!viewer || keyframes.length === 0) return

    // 找到时间前后的关键帧
    const beforeKeyframe = keyframes.filter(kf => kf.time <= time).pop()
    const afterKeyframe = keyframes.find(kf => kf.time > time)

    if (!beforeKeyframe) {
      // 时间在第一个关键帧之前
      if (keyframes[0]) {
        viewer.camera.setView({
          destination: keyframes[0].position,
          orientation: keyframes[0].orientation
        })
      }
      return
    }

    if (!afterKeyframe) {
      // 时间在最后一个关键帧之后
      viewer.camera.setView({
        destination: beforeKeyframe.position,
        orientation: beforeKeyframe.orientation
      })
      return
    }

    // 计算插值因子
    const factor = (time - beforeKeyframe.time) / (afterKeyframe.time - beforeKeyframe.time)
    const easedFactor = applyCubicBezier(factor, beforeKeyframe.bezierCurve)

    // 位置插值
    const interpolatedPosition = Cesium.Cartesian3.lerp(
      beforeKeyframe.position,
      afterKeyframe.position,
      easedFactor,
      new Cesium.Cartesian3()
    )

    // 方向插值
    const interpolatedOrientation = {
      heading: Cesium.Math.lerp(beforeKeyframe.orientation.heading, afterKeyframe.orientation.heading, easedFactor),
      pitch: Cesium.Math.lerp(beforeKeyframe.orientation.pitch, afterKeyframe.orientation.pitch, easedFactor),
      roll: Cesium.Math.lerp(beforeKeyframe.orientation.roll, afterKeyframe.orientation.roll, easedFactor)
    }

    viewer.camera.setView({
      destination: interpolatedPosition,
      orientation: interpolatedOrientation
    })
  }, [viewer, keyframes])

  // 应用缓动函数
  // 三次贝塞尔曲线插值函数
  const applyCubicBezier = (t: number, controlPoints: [number, number, number, number]): number => {
    const [x1, y1, x2, y2] = controlPoints

    // 使用牛顿-拉夫逊法求解 x 对应的 t 值
    const cubicBezierX = (t: number): number => {
      const u = 1 - t
      return 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t
    }

    const cubicBezierXDerivative = (t: number): number => {
      const u = 1 - t
      return 3 * u * u * x1 + 6 * u * t * (x2 - x1) + 3 * t * t * (1 - x2)
    }

    // 牛顿-拉夫逊迭代
    let tForX = t // 初始猜测
    for (let i = 0; i < 8; i++) {
      const x = cubicBezierX(tForX)
      const dx = x - t
      if (Math.abs(dx) < 1e-6) break
      const derivative = cubicBezierXDerivative(tForX)
      if (Math.abs(derivative) < 1e-6) break
      tForX = tForX - dx / derivative
    }

    // 计算对应的 Y 值
    const u = 1 - tForX
    return 3 * u * u * tForX * y1 + 3 * u * tForX * tForX * y2 + tForX * tForX * tForX
  }

  // 播放动画
  const play = useCallback(() => {
    setPlayback(prev => ({ ...prev, isPlaying: true }))
  }, [])

  // 暂停动画
  const pause = useCallback(() => {
    setPlayback(prev => ({ ...prev, isPlaying: false }))
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
    }
  }, [])

  // 停止动画
  const stop = useCallback(() => {
    setPlayback(prev => ({ ...prev, isPlaying: false, currentTime: 0 }))
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
    }
    seekTo(0)
  }, [seekTo])

  // 动画循环
  useEffect(() => {
    if (!playback.isPlaying) return

    const animate = (timestamp: number) => {
      if (lastTimestamp.current === 0) {
        lastTimestamp.current = timestamp
      }

      const deltaTime = (timestamp - lastTimestamp.current) / 1000 * settings.playbackRate
      lastTimestamp.current = timestamp

      setPlayback(prev => {
        let newTime = prev.currentTime + deltaTime

        if (newTime >= settings.totalDuration) {
          if (prev.isLooping) {
            newTime = 0
          } else {
            newTime = settings.totalDuration
            return { ...prev, isPlaying: false, currentTime: newTime }
          }
        }

        return { ...prev, currentTime: newTime }
      })

      if (playback.isPlaying) {
        animationFrameRef.current = requestAnimationFrame(animate)
      }
    }

    animationFrameRef.current = requestAnimationFrame(animate)

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
      lastTimestamp.current = 0
    }
  }, [playback.isPlaying, settings.playbackRate, settings.totalDuration])

  // 实时更新相机位置
  useEffect(() => {
    interpolateCameraAtTime(playback.currentTime)
  }, [playback.currentTime, interpolateCameraAtTime])

  return {
    keyframes,
    settings,
    playback,
    addKeyframe,
    removeKeyframe,
    moveKeyframe,
    updateKeyframe,
    updateKeyframeBezier,
    seekTo,
    play,
    pause,
    stop,
    setSettings,
    setPlayback
  }
}