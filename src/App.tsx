import React, { useState, useCallback, useEffect } from 'react'
import * as Cesium from 'cesium'
import CesiumViewer from './components/CesiumViewer'
import ControlPanel, { PathAnimationSettings } from './components/ControlPanel'
import Timeline from './components/Timeline'
import CameraControls from './components/CameraControls'
import PathAnimationSettingsPanel from './components/PathAnimationSettings'
import { useKMLLoader } from './hooks/useKMLLoader'
import { useKeyframes } from './hooks/useKeyframes'
import { useTrailAnimation } from './hooks/useTrailAnimation'
import { useTimeline } from './hooks/useTimeline'
import { useKeyframeEditor } from './hooks/useKeyframeEditor'
import { useVideoTracks } from './hooks/useVideoTracks'
import './App.css'
import './components/Timeline.css'
import './components/CameraControls.css'

function App() {
  const [viewer, setViewer] = useState<Cesium.Viewer | null>(null)
  
  // KML 加载功能
  const { kmlData, isLoading: kmlLoading, error: kmlError, loadKMLFile } = useKMLLoader(viewer)
  
  // 轨迹动画功能
  const {
    isAnimating: isTrailAnimating,
    progress: trailProgress,
    playbackMode,
    currentFlightMode,
    flightModeConfigs,
    createGlowingTrail,
    clearTrail,
    stopAnimation: stopTrailAnimation,
    pauseAnimation: pauseTrailAnimation,
    resumeAnimation: resumeTrailAnimation,
    seekToTime,
    setCurrentFlightMode
  } = useTrailAnimation(viewer)

  // 统一使用时间轴关键帧系统
  const {
    keyframes: timelineKeyframes,
    settings: timelineSettings,
    playback: timelinePlayback,
    addKeyframe: addTimelineKeyframe,
    removeKeyframe: removeTimelineKeyframe,
    moveKeyframe: moveTimelineKeyframe,
    updateKeyframe: updateTimelineKeyframe,
    updateKeyframeBezier: updateTimelineKeyframeBezier,
    seekTo: timelineSeekTo,
    play: timelinePlay,
    pause: timelinePause,
    stop: timelineStop,
    setSettings: setTimelineSettings,
    setPlayback: setTimelinePlayback
  } = useTimeline(viewer)

  // 关键帧编辑器
  const {
    editMode,
    startEditingKeyframe,
    updatePreview,
    confirmEdit,
    cancelEdit
  } = useKeyframeEditor(viewer)

  // 视频轨道管理
  const {
    timelineState,
    updateTimelineState,
    addTrackItem,
    playTrackItem,
    removeTrackItem,
    togglePlayback,
    seekTo
  } = useVideoTracks({
    onPlayPathAnimation: (pathPoints, settings, flightMode) => {
      console.log('轨道播放路径动画:', pathPoints.length, '个点')
      createGlowingTrail(pathPoints, settings, flightMode)
    }
  })

  // 为了兼容性，将时间轴关键帧转换为旧格式
  const legacyKeyframes = timelineKeyframes.map((kf, index) => ({
    id: kf.id,
    position: kf.position,
    orientation: kf.orientation,
    cartographic: Cesium.Cartographic.fromCartesian(kf.position),
    timestamp: Date.now() + index
  }))

  // 统一的关键帧操作函数
  const handleAddKeyframe = () => {
    return addTimelineKeyframe()
  }

  const handleRemoveKeyframe = (index: number) => {
    if (legacyKeyframes[index]) {
      removeTimelineKeyframe(legacyKeyframes[index].id)
    }
  }

  const handleClearKeyframes = () => {
    timelineKeyframes.forEach(kf => removeTimelineKeyframe(kf.id))
  }

  const handleGotoKeyframe = (index: number) => {
    if (legacyKeyframes[index]) {
      timelineSeekTo(timelineKeyframes[index].time)
    }
  }

  // 编辑关键帧相机信息
  const handleEditKeyframe = (keyframeId: string) => {
    const keyframe = timelineKeyframes.find(kf => kf.id === keyframeId)
    if (keyframe) {
      startEditingKeyframe(keyframe)
    }
  }

  // 确认关键帧编辑
  const handleConfirmEdit = () => {
    confirmEdit((keyframeId, newPosition, newOrientation) => {
      // 更新关键帧数据
      updateTimelineKeyframe(keyframeId, newPosition, newOrientation)
      
      // 更新地图上的关键帧标记
      if (viewer) {
        const entity = viewer.entities.getById(`timeline-marker-${keyframeId}`)
        if (entity) {
          entity.position = newPosition
        }
      }
      
      console.log('关键帧已更新:', keyframeId)
    })
  }

  const handleViewerReady = useCallback((cesiumViewer: Cesium.Viewer) => {
    setViewer(cesiumViewer)
  }, [])

  // 监听相机变化以更新编辑预览
  useEffect(() => {
    if (!viewer || !editMode.isEditing) return

    const handleCameraChange = () => {
      updatePreview()
    }

    // 监听相机变化事件
    const removeListener = viewer.camera.changed.addEventListener(handleCameraChange)

    return () => {
      if (removeListener) {
        removeListener()
      }
    }
  }, [viewer, editMode.isEditing, updatePreview])

  const handleKMLUpload = useCallback(async (file: File) => {
    await loadKMLFile(file)
  }, [loadKMLFile])

  // 添加图标到地图
  const handleAddIcon = useCallback((iconType: string, position: any) => {
    if (!viewer) return
    
    // 这里需要实现图标添加逻辑
    console.log('添加图标:', iconType, '位置:', position)
    // TODO: 实现图标在Cesium地图上的显示
  }, [viewer])

  // 添加文字到地图
  const handleAddText = useCallback((text: string, position: any) => {
    if (!viewer) return
    
    // 这里需要实现文字添加逻辑
    console.log('添加文字:', text, '位置:', position)
    // TODO: 实现文字在Cesium地图上的显示
  }, [viewer])

  // 处理KML显示控制
  const handleKMLVisibilityChange = useCallback((visible: boolean) => {
    if (!viewer || !kmlData?.dataSource) return
    
    // 直接控制KML数据源的显示状态
    kmlData.dataSource.show = visible
    
    console.log('KML显示状态:', visible)
  }, [viewer, kmlData])

  // 存储当前动画设置
  const [currentAnimationSettings, setCurrentAnimationSettings] = useState<PathAnimationSettings>({
    lineWidth: 8,
    glowIntensity: 0.3,
    color: '#00FFFF',
    duration: 30,
    smoothMode: false, // 默认为非平滑模式，平滑模式存在显示问题待修复
    lineEffect: 'glow'
  })

  // 设置面板状态
  const [isSettingsPanelOpen, setIsSettingsPanelOpen] = useState(false)

  // 预览模式状态
  const [isPreviewMode, setIsPreviewMode] = useState(false)

  // 停止预览（结束预览但保留已绘制的轨迹）
  const handleStopPreview = useCallback(() => {
    console.log('结束预览动画')
    setIsPreviewMode(false)
    // 暂停动画但保留已绘制的轨迹，用户可以看到预览的进度
    pauseTrailAnimation()
  }, [pauseTrailAnimation])

  // 停止动画并清除路径
  const handleStopAndClear = useCallback(() => {
    console.log('停止动画并清除路径')

    // 停止轨迹动画
    stopTrailAnimation()

    // 停止预览模式
    setIsPreviewMode(false)

    // 清除轨迹
    clearTrail()
  }, [stopTrailAnimation, clearTrail])

  // 处理动画设置变化
  const handleAnimationSettingsChange = useCallback((settings: PathAnimationSettings) => {
    setCurrentAnimationSettings(settings)
    console.log('动画设置更新:', settings)

    // 如果正在预览，暂停动画但保留已绘制的路径
    if (isPreviewMode) {
      setIsPreviewMode(false)
      pauseTrailAnimation()
    }
  }, [isPreviewMode, pauseTrailAnimation])

  // 打开设置面板
  const handleOpenSettings = useCallback(() => {
    setIsSettingsPanelOpen(true)
  }, [])

  // 关闭设置面板
  const handleCloseSettings = useCallback(() => {
    setIsSettingsPanelOpen(false)

    // 关闭设置面板时，如果正在预览，暂停动画但保留路径
    if (isPreviewMode) {
      setIsPreviewMode(false)
      pauseTrailAnimation()
    }
  }, [isPreviewMode, pauseTrailAnimation])



  const handlePlayTrail = useCallback((duration?: number, flightMode?: any) => {
    if (kmlData?.pathPoints) {
      console.log('开始时间轴同步播放轨迹动画，路径点数量:', kmlData.pathPoints.length)
      console.log('动画设置:', currentAnimationSettings)

      // 将颜色字符串转换为Cesium颜色
      const cesiumColor = Cesium.Color.fromCssColorString(currentAnimationSettings.color).withAlpha(0.8)

      createGlowingTrail(kmlData.pathPoints, {
        duration: (duration || currentAnimationSettings.duration) * 1000, // 转换为毫秒
        easingFunction: Cesium.EasingFunction.CUBIC_IN_OUT,
        showTrail: true,
        trailColor: cesiumColor,
        trailWidth: currentAnimationSettings.lineWidth,
        glowPower: currentAnimationSettings.glowIntensity,
        smoothMode: currentAnimationSettings.smoothMode,
        lineEffect: currentAnimationSettings.lineEffect
      }, flightMode || currentFlightMode, 'timeline')
    } else {
      console.warn('没有KML数据或路径点')
    }
  }, [kmlData, createGlowingTrail, currentAnimationSettings, currentFlightMode])


  // 同步的播放控制函数
  const handleTimelinePlay = useCallback(() => {
    console.log('主播放按钮：开始播放')
    // 播放时间轴关键帧动画
    timelinePlay()

    // 播放路径动画（如果有KML数据）
    if (kmlData?.pathPoints && playbackMode !== 'preview') {
      // 判断是恢复播放还是新开始
      if (playbackMode === 'timeline' && !isTrailAnimating) {
        // 如果已经是timeline模式且当前不在播放，则恢复播放
        console.log('恢复播放路径动画')
        resumeTrailAnimation()
      } else if (playbackMode === 'stopped') {
        // 如果是停止状态，则重新开始
        console.log('重新开始播放路径动画')
        handlePlayTrail()
      }
    }
  }, [timelinePlay, kmlData, playbackMode, isTrailAnimating, resumeTrailAnimation, handlePlayTrail])

  const handleTimelinePause = useCallback(() => {
    console.log('主播放按钮：暂停播放')
    // 暂停时间轴关键帧动画
    timelinePause()

    // 暂停路径动画（仅对时间轴模式）
    if (playbackMode === 'timeline') {
      pauseTrailAnimation()
    }
  }, [timelinePause, playbackMode, pauseTrailAnimation])

  const handleTimelineStop = useCallback(() => {
    console.log('主播放按钮：停止播放')
    // 停止时间轴关键帧动画
    timelineStop()

    // 停止路径动画（仅对时间轴模式）
    if (playbackMode === 'timeline') {
      stopTrailAnimation()
    }
  }, [timelineStop, playbackMode, stopTrailAnimation])

  // 同步的时间跳转函数
  const handleTimelineSeekTo = useCallback((time: number) => {
    console.log('时间轴跳转到:', time, '秒')
    // 跳转时间轴时间
    timelineSeekTo(time)

    // 如果有KML数据，始终显示对应时间的路径段
    if (kmlData?.pathPoints) {
      // 确保有路径数据，如果没有则先创建
      const cesiumColor = Cesium.Color.fromCssColorString(currentAnimationSettings.color).withAlpha(0.8)

      // 手动调用seekToTime，并确保有路径数据
      const duration = currentAnimationSettings.duration * 1000
      const progressRatio = Math.min(Math.max(time / (duration / 1000), 0), 1)

      // 清除当前路径
      clearTrail()

      // 计算要显示的路径段
      const positions = kmlData.pathPoints.map(point =>
        Cesium.Cartesian3.fromDegrees(
          point.longitude,
          point.latitude,
          point.altitude + (currentFlightMode === 'ground-level' ? 0 :
                          currentFlightMode === 'terrain-following' ? 10 :
                          currentFlightMode === 'underground' ? -5 : 50)
        )
      )

      const totalSegments = positions.length - 1
      const segmentsToShow = Math.floor(progressRatio * totalSegments)

      // 显示路径段
      if (viewer) {
        for (let i = 0; i < segmentsToShow && i < positions.length - 1; i++) {
          const currentPos = positions[i]
          const nextPos = positions[i + 1]

          if (currentPos && nextPos) {
            viewer.entities.add({
              polyline: {
                positions: [currentPos, nextPos],
                width: currentAnimationSettings.lineWidth,
                material: new Cesium.PolylineGlowMaterialProperty({
                  glowPower: currentAnimationSettings.glowIntensity,
                  taperPower: 0.8,
                  color: cesiumColor
                }),
                clampToGround: currentFlightMode === 'ground-level'
              }
            })
          }
        }
      }

      console.log(`手动显示路径段: ${segmentsToShow}/${totalSegments}, 进度: ${(progressRatio * 100).toFixed(1)}%`)
    }
  }, [timelineSeekTo, kmlData, currentAnimationSettings, currentFlightMode, clearTrail, viewer])

  // 处理轨道项目编辑
  const handleEditTrackItem = useCallback((item: any) => {
    console.log('编辑轨道项目:', item)
    if (item.type === 'path-animation' && item.settings) {
      // 更新设置面板的数据
      setCurrentAnimationSettings(item.settings)
    }
    // 打开设置面板
    setIsSettingsPanelOpen(true)
  }, [])

  // 监听动画状态变化，当动画完成时自动退出预览模式
  useEffect(() => {
    if (isPreviewMode && !isTrailAnimating) {
      // 动画完成，自动退出预览模式
      setIsPreviewMode(false)
    }
  }, [isPreviewMode, isTrailAnimating])

  // 同步路径动画状态到时间轴播放状态
  useEffect(() => {
    if (playbackMode === 'timeline') {
      // 当路径动画停止时，同步停止时间轴播放状态
      if (!isTrailAnimating && timelinePlayback.isPlaying) {
        console.log('路径动画停止，同步时间轴播放状态')
        setTimelinePlayback({ isPlaying: false })
      }
    }
  }, [playbackMode, isTrailAnimating, timelinePlayback.isPlaying, setTimelinePlayback])

  return (
    <div className="app">
      <CesiumViewer onViewerReady={handleViewerReady} />
      
      <ControlPanel
        onKMLUpload={handleKMLUpload}
        kmlLoading={kmlLoading}
        kmlError={kmlError}
        kmlData={kmlData}
        viewer={viewer}
        onAddIcon={handleAddIcon}
        onAddText={handleAddText}
        onKMLVisibilityChange={handleKMLVisibilityChange}
        onAnimationSettingsChange={handleAnimationSettingsChange}
        onStopAndClear={handleStopAndClear}
        onOpenSettings={handleOpenSettings}
      />

      {/* 专业相机控制面板 */}
      <CameraControls 
        viewer={viewer} 
        onAddKeyframe={handleAddKeyframe}
        editMode={editMode}
        onConfirmEdit={handleConfirmEdit}
        onCancelEdit={cancelEdit}
      />

      {/* 专业时间轴编辑器 */}
      <Timeline
        keyframes={timelineKeyframes}
        settings={timelineSettings}
        playback={timelinePlayback}
        onAddKeyframe={addTimelineKeyframe}
        onRemoveKeyframe={removeTimelineKeyframe}
        onMoveKeyframe={moveTimelineKeyframe}
        onUpdateKeyframeBezier={updateTimelineKeyframeBezier}
        onSeekTo={handleTimelineSeekTo}
        onPlay={handleTimelinePlay}
        onPause={handleTimelinePause}
        onStop={handleTimelineStop}
        onSettingsChange={setTimelineSettings}
        onPlaybackChange={setTimelinePlayback}
        onEditKeyframe={handleEditKeyframe}
        timelineState={timelineState}
        onTimelineChange={updateTimelineState}
        onPlayItem={playTrackItem}
        onRemoveItem={removeTrackItem}
        onEditItem={handleEditTrackItem}
      />


      {/* 路径动画设置面板 */}
      <PathAnimationSettingsPanel
        isOpen={isSettingsPanelOpen}
        onClose={handleCloseSettings}
        settings={currentAnimationSettings}
        onSettingsChange={handleAnimationSettingsChange}
        onPreview={(previewViewer) => {
          if (kmlData?.pathPoints) {
            console.log('开始预览模式播放')
            const cesiumColor = Cesium.Color.fromCssColorString(currentAnimationSettings.color).withAlpha(0.8)
            createGlowingTrail(kmlData.pathPoints, {
              duration: currentAnimationSettings.duration * 1000,
              easingFunction: Cesium.EasingFunction.CUBIC_IN_OUT,
              showTrail: true,
              trailColor: cesiumColor,
              trailWidth: currentAnimationSettings.lineWidth,
              glowPower: currentAnimationSettings.glowIntensity,
              smoothMode: currentAnimationSettings.smoothMode,
              lineEffect: currentAnimationSettings.lineEffect
            }, currentFlightMode, 'preview', previewViewer)
          }
        }}
        onPause={pauseTrailAnimation}
        onStop={stopTrailAnimation}
        isPreviewPlaying={isTrailAnimating && playbackMode === 'preview'}
        previewProgress={trailProgress}
        animationName="路径动画 1"
      />

    </div>
  )
}

export default App