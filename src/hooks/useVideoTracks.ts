import { useState, useCallback } from 'react'
import * as Cesium from 'cesium'
import { VideoTrack, TrackItem, TimelineState } from '../types/videoTrack'

interface UseVideoTracksProps {
  onPlayPathAnimation?: (pathPoints: any[], settings: any, flightMode?: any) => void
}

export const useVideoTracks = (props?: UseVideoTracksProps) => {
  const [timelineState, setTimelineState] = useState<TimelineState>({
    tracks: [
      {
        id: 'track-main',
        name: '主轨道',
        type: 'main',
        items: [],
        visible: true,
        locked: false,
        height: 60
      }
    ],
    currentTime: 0,
    totalDuration: 120, // 默认2分钟
    zoom: 1.0,
    playbackRate: 1.0,
    isPlaying: false
  })

  // 更新时间轴状态
  const updateTimelineState = useCallback((updates: Partial<TimelineState>) => {
    setTimelineState(prev => ({ ...prev, ...updates }))
  }, [])

  // 添加轨道项目（从拖拽添加）
  const addTrackItem = useCallback((trackId: string, item: Omit<TrackItem, 'id'>) => {
    const newItem: TrackItem = {
      ...item,
      id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    }

    setTimelineState(prev => ({
      ...prev,
      tracks: prev.tracks.map(track =>
        track.id === trackId
          ? { ...track, items: [...track.items, newItem] }
          : track
      )
    }))

    console.log('添加轨道项目:', newItem.name, '到轨道:', trackId)
    return newItem.id
  }, [])

  // 播放指定项目
  const playTrackItem = useCallback((item: TrackItem) => {
    console.log('播放轨道项目:', item.name, item.type)

    // 跳转到项目开始时间
    updateTimelineState({ currentTime: item.startTime })

    // 根据项目类型执行相应的播放逻辑
    if (item.type === 'path-animation') {
      console.log('播放路径动画:', item.data)

      // 调用路径动画播放函数
      if (props?.onPlayPathAnimation && item.data?.pathPoints) {
        // 将轨道项的设置转换为动画设置格式
        const colorString = item.data.settings?.color || '#00FFFF'
        const trailColor = typeof colorString === 'string'
          ? Cesium.Color.fromCssColorString(colorString).withAlpha(0.8)
          : item.data.settings?.trailColor

        const animationSettings = {
          duration: item.duration * 1000, // 转换为毫秒
          easingFunction: item.data.settings?.easingFunction || Cesium.EasingFunction.CUBIC_IN_OUT,
          showTrail: true,
          trailColor: trailColor,
          trailWidth: item.data.settings?.lineWidth || 8,
          glowPower: item.data.settings?.glowIntensity || 0.3,
          smoothMode: item.data.settings?.smoothMode || false,
          lineEffect: item.data.settings?.lineEffect || 'glow'
        }

        props.onPlayPathAnimation(
          item.data.pathPoints,
          animationSettings,
          item.data.flightMode
        )

        console.log('轨道播放路径动画:', {
          pathPoints: item.data.pathPoints.length,
          duration: item.duration,
          settings: animationSettings
        })
      }
    }
  }, [updateTimelineState, props])

  // 删除轨道项目
  const removeTrackItem = useCallback((trackId: string, itemId: string) => {
    setTimelineState(prev => ({
      ...prev,
      tracks: prev.tracks.map(track =>
        track.id === trackId
          ? { ...track, items: track.items.filter(item => item.id !== itemId) }
          : track
      )
    }))
  }, [])

  // 播放/暂停时间轴
  const togglePlayback = useCallback(() => {
    setTimelineState(prev => {
      const newIsPlaying = !prev.isPlaying

      if (newIsPlaying) {
        // 开始播放：找到当前时间点应该播放的所有项目
        console.log('开始全局播放，当前时间:', prev.currentTime)

        prev.tracks.forEach(track => {
          track.items.forEach(item => {
            // 检查项目是否应该在当前时间播放
            const itemEndTime = item.startTime + item.duration
            if (item.startTime <= prev.currentTime && prev.currentTime < itemEndTime) {
              console.log(`播放轨道项目: ${item.name} (${item.startTime}s - ${itemEndTime}s)`)

              // 播放路径动画
              if (item.type === 'path-animation' && props?.onPlayPathAnimation && item.data?.pathPoints) {
                const colorString = item.data.settings?.color || '#00FFFF'
                const trailColor = typeof colorString === 'string'
                  ? Cesium.Color.fromCssColorString(colorString).withAlpha(0.8)
                  : item.data.settings?.trailColor

                const animationSettings = {
                  duration: item.duration * 1000,
                  easingFunction: item.data.settings?.easingFunction || Cesium.EasingFunction.CUBIC_IN_OUT,
                  showTrail: true,
                  trailColor: trailColor,
                  trailWidth: item.data.settings?.lineWidth || 8,
                  glowPower: item.data.settings?.glowIntensity || 0.3,
                  smoothMode: item.data.settings?.smoothMode || false,
                  lineEffect: item.data.settings?.lineEffect || 'glow'
                }

                props.onPlayPathAnimation(
                  item.data.pathPoints,
                  animationSettings,
                  item.data.flightMode
                )
              }
            }
          })
        })
      } else {
        console.log('暂停全局播放')
      }

      return { ...prev, isPlaying: newIsPlaying }
    })
  }, [props])

  // 跳转到指定时间
  const seekTo = useCallback((time: number) => {
    const clampedTime = Math.max(0, Math.min(time, timelineState.totalDuration))
    updateTimelineState({ currentTime: clampedTime })
  }, [timelineState.totalDuration, updateTimelineState])

  return {
    timelineState,
    updateTimelineState,
    addTrackItem,
    playTrackItem,
    removeTrackItem,
    togglePlayback,
    seekTo
  }
}