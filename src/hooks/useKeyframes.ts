import { useState, useCallback } from 'react'
import * as Cesium from 'cesium'
import { Keyframe } from '../types'

export const useKeyframes = (viewer: Cesium.Viewer | null) => {
  const [keyframes, setKeyframes] = useState<Keyframe[]>([])
  const [isAnimating, setIsAnimating] = useState(false)

  const createKeyframeIcon = (index: number): HTMLCanvasElement => {
    const canvas = document.createElement('canvas')
    canvas.width = 64
    canvas.height = 64
    const ctx = canvas.getContext('2d')!

    // 绘制圆形背景
    ctx.fillStyle = '#4488bb'
    ctx.beginPath()
    ctx.arc(32, 32, 28, 0, 2 * Math.PI)
    ctx.fill()

    // 绘制边框
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 3
    ctx.stroke()

    // 绘制序号
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 20px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(index.toString(), 32, 32)

    return canvas
  }

  const addKeyframe = useCallback(() => {
    if (!viewer) return

    const camera = viewer.camera
    const position = camera.position.clone()
    const orientation = {
      heading: camera.heading,
      pitch: camera.pitch,
      roll: camera.roll
    }

    const keyframe: Keyframe = {
      id: Date.now(),
      position,
      orientation,
      cartographic: Cesium.Cartographic.fromCartesian(position),
      timestamp: Date.now()
    }

    setKeyframes(prev => {
      const newKeyframes = [...prev, keyframe]
      
      // 添加可视化标记
      viewer.entities.add({
        id: `keyframe-${keyframe.id}`,
        position: keyframe.position,
        billboard: {
          image: createKeyframeIcon(newKeyframes.length),
          scale: 0.7,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND,
          disableDepthTestDistance: Number.POSITIVE_INFINITY
        }
      })

      return newKeyframes
    })
  }, [viewer])

  const removeKeyframe = useCallback((index: number) => {
    if (!viewer || index < 0 || index >= keyframes.length) return

    const keyframe = keyframes[index]
    
    // 删除可视化标记
    const entity = viewer.entities.getById(`keyframe-${keyframe.id}`)
    if (entity) {
      viewer.entities.remove(entity)
    }

    setKeyframes(prev => {
      const newKeyframes = prev.filter((_, i) => i !== index)
      
      // 重新编号剩余的关键帧标记
      newKeyframes.forEach((kf, newIndex) => {
        const entity = viewer.entities.getById(`keyframe-${kf.id}`)
        if (entity && entity.billboard) {
          entity.billboard.image = createKeyframeIcon(newIndex + 1)
        }
      })

      return newKeyframes
    })
  }, [viewer, keyframes])

  const clearKeyframes = useCallback(() => {
    if (!viewer) return

    // 删除所有可视化标记
    keyframes.forEach(keyframe => {
      const entity = viewer.entities.getById(`keyframe-${keyframe.id}`)
      if (entity) {
        viewer.entities.remove(entity)
      }
    })

    setKeyframes([])
  }, [viewer, keyframes])

  const gotoKeyframe = useCallback((index: number) => {
    if (!viewer || index < 0 || index >= keyframes.length) return

    const keyframe = keyframes[index]
    viewer.camera.setView({
      destination: keyframe.position,
      orientation: keyframe.orientation
    })
  }, [viewer, keyframes])

  const playKeyframeAnimation = useCallback(async (duration: number = 30) => {
    if (!viewer || keyframes.length < 2 || isAnimating) return

    setIsAnimating(true)

    try {
      const segmentDuration = duration / (keyframes.length - 1)

      // 先跳转到第一个关键帧
      viewer.camera.setView({
        destination: keyframes[0].position,
        orientation: keyframes[0].orientation
      })

      // 依次飞行到每个关键帧
      for (let i = 1; i < keyframes.length; i++) {
        if (!isAnimating) break

        const keyframe = keyframes[i]
        
        await new Promise<void>((resolve) => {
          viewer.camera.flyTo({
            destination: keyframe.position,
            orientation: keyframe.orientation,
            duration: segmentDuration,
            easingFunction: Cesium.EasingFunction.CUBIC_IN_OUT,
            complete: () => resolve()
          })
        })

        // 在关键帧之间添加短暂停留
        await new Promise(resolve => setTimeout(resolve, 200))
      }
    } finally {
      setIsAnimating(false)
    }
  }, [viewer, keyframes, isAnimating])

  const stopAnimation = useCallback(() => {
    setIsAnimating(false)
    if (viewer) {
      viewer.camera.cancelFlight()
    }
  }, [viewer])

  return {
    keyframes,
    isAnimating,
    addKeyframe,
    removeKeyframe,
    clearKeyframes,
    gotoKeyframe,
    playKeyframeAnimation,
    stopAnimation
  }
}