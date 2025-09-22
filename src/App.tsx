import React, { useState, useCallback, useEffect } from 'react'
import * as Cesium from 'cesium'
import CesiumViewer from './components/CesiumViewer'
import ControlPanel, { PathAnimationSettings } from './components/ControlPanel'
import Timeline from './components/Timeline'
import CameraControls from './components/CameraControls'
import { useKMLLoader } from './hooks/useKMLLoader'
import { useKeyframes } from './hooks/useKeyframes'
import { useTrailAnimation } from './hooks/useTrailAnimation'
import { useTimeline } from './hooks/useTimeline'
import { useKeyframeEditor } from './hooks/useKeyframeEditor'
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
    currentFlightMode,
    flightModeConfigs,
    createGlowingTrail,
    clearTrail,
    stopAnimation: stopTrailAnimation,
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
    duration: 30
  })

  // 处理动画设置变化
  const handleAnimationSettingsChange = useCallback((settings: PathAnimationSettings) => {
    setCurrentAnimationSettings(settings)
    console.log('动画设置更新:', settings)
  }, [])

  const handlePlayTrail = useCallback((duration?: number, flightMode?: any) => {
    if (kmlData?.pathPoints) {
      // 将颜色字符串转换为Cesium颜色
      const cesiumColor = Cesium.Color.fromCssColorString(currentAnimationSettings.color).withAlpha(0.8)
      
      createGlowingTrail(kmlData.pathPoints, { 
        duration: (duration || currentAnimationSettings.duration) * 1000, // 转换为毫秒
        easingFunction: Cesium.EasingFunction.CUBIC_IN_OUT,
        showTrail: true,
        trailColor: cesiumColor,
        trailWidth: currentAnimationSettings.lineWidth,
        glowPower: currentAnimationSettings.glowIntensity
      }, flightMode)
    }
  }, [kmlData, createGlowingTrail, currentAnimationSettings])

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
        onPlayTrail={handlePlayTrail}
        onClearTrail={clearTrail}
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
        onSeekTo={timelineSeekTo}
        onPlay={timelinePlay}
        onPause={timelinePause}
        onStop={timelineStop}
        onSettingsChange={setTimelineSettings}
        onPlaybackChange={setTimelinePlayback}
        onEditKeyframe={handleEditKeyframe}
      />

    </div>
  )
}

export default App