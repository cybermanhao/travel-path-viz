import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Play, Pause, Square, SkipBack, SkipForward, RotateCcw, Settings, Plus, ChevronDown, ChevronUp, Layers, X } from 'lucide-react'
import { TimelineKeyframe, TimelineSettings, PlaybackState } from '../types/timeline'
import { TimelineState, TrackItem } from '../types/videoTrack'
import BezierCurveEditor from './BezierCurveEditor'

interface TimelineProps {
  keyframes: TimelineKeyframe[]
  settings: TimelineSettings
  playback: PlaybackState
  onAddKeyframe: () => void
  onRemoveKeyframe: (keyframeId: string) => void
  onMoveKeyframe: (keyframeId: string, newTime: number) => void
  onUpdateKeyframeBezier?: (keyframeId: string, bezierCurve: [number, number, number, number]) => void
  onSeekTo: (time: number) => void
  onPlay: () => void
  onPause: () => void
  onStop: () => void
  onSettingsChange: (settings: Partial<TimelineSettings>) => void
  onPlaybackChange: (playback: Partial<PlaybackState>) => void
  onEditKeyframe?: (keyframeId: string) => void
  // 视频轨道相关属性
  timelineState?: TimelineState
  onTimelineChange?: (state: Partial<TimelineState>) => void
  onPlayItem?: (item: TrackItem) => void
  onRemoveItem?: (trackId: string, itemId: string) => void
  onEditItem?: (item: TrackItem) => void
}

const Timeline: React.FC<TimelineProps> = ({
  keyframes,
  settings,
  playback,
  onAddKeyframe,
  onRemoveKeyframe,
  onMoveKeyframe,
  onUpdateKeyframeBezier,
  onSeekTo,
  onPlay,
  onPause,
  onStop,
  onSettingsChange,
  onPlaybackChange,
  onEditKeyframe,
  timelineState,
  onTimelineChange,
  onPlayItem,
  onRemoveItem,
  onEditItem
}) => {
  const timelineRef = useRef<HTMLDivElement>(null)
  const [isDragging, setIsDragging] = useState<string | null>(null)
  const [dragOffset, setDragOffset] = useState(0)
  const [showSettings, setShowSettings] = useState(false)
  const [showVideoTracks, setShowVideoTracks] = useState(false)
  const [isDraggingItem, setIsDraggingItem] = useState<string | null>(null)
  const [dragItemOffset, setDragItemOffset] = useState(0)
  const [timelineWidth, setTimelineWidth] = useState(0)
  const [isDraggingPlayhead, setIsDraggingPlayhead] = useState(false)
  const [isBezierModalOpen, setIsBezierModalOpen] = useState(false)
  const [editingKeyframeId, setEditingKeyframeId] = useState<string | null>(null)

  // 监听时间轴容器大小变化
  useEffect(() => {
    const updateTimelineWidth = () => {
      if (timelineRef.current) {
        const width = timelineRef.current.clientWidth
        setTimelineWidth(width)
        console.log('时间轴宽度更新:', width)
      }
    }

    // 初始化时间轴宽度
    updateTimelineWidth()

    // 监听窗口大小变化
    const handleResize = () => {
      setTimeout(updateTimelineWidth, 100) // 延迟确保DOM已更新
    }

    window.addEventListener('resize', handleResize)

    // 使用 ResizeObserver 监听容器大小变化
    let resizeObserver: ResizeObserver | null = null
    if (timelineRef.current && window.ResizeObserver) {
      resizeObserver = new ResizeObserver(updateTimelineWidth)
      resizeObserver.observe(timelineRef.current)
    }

    return () => {
      window.removeEventListener('resize', handleResize)
      if (resizeObserver) {
        resizeObserver.disconnect()
      }
    }
  }, [])

  // 调试时间轴配置
  useEffect(() => {
    console.log('Timeline配置更新:', {
      totalDuration: settings.totalDuration,
      gridInterval: settings.gridInterval,
      timelineWidth,
      keyframes: keyframes.length
    })
  }, [settings.totalDuration, settings.gridInterval, timelineWidth, keyframes.length])

  // 将时间转换为像素位置
  const timeToPixel = (time: number) => {
    if (isNaN(time) || time < 0) return 0

    // 使用缓存的宽度或实时获取
    let width = timelineWidth - 40 // 减去左右边距
    if (width <= 0 && timelineRef.current) {
      width = timelineRef.current.clientWidth - 40
    }

    if (width <= 0 || settings.totalDuration <= 0) return 0

    const pixelPosition = (time / settings.totalDuration) * width
    return Math.max(0, pixelPosition)
  }

  // 将像素位置转换为时间
  const pixelToTime = (pixel: number) => {
    if (!timelineRef.current) return 0
    const width = timelineRef.current.clientWidth - 40
    return (pixel / width) * settings.totalDuration
  }

  // 生成时间刻度
  const generateTimemarks = () => {
    const marks = []
    const interval = settings.gridInterval || 5 // 默认5秒间隔
    const duration = settings.totalDuration || 60 // 默认60秒
    const totalMarks = Math.ceil(duration / interval)

    console.log('生成时间刻度:', { duration, interval, totalMarks })

    for (let i = 0; i <= totalMarks; i++) {
      const time = i * interval
      if (time <= duration) {
        marks.push(time)
      }
    }

    console.log('时间刻度标记:', marks)
    return marks
  }

  // 格式化时间显示
  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds < 0) {
      return '00:00.00'
    }
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    const ms = Math.floor((seconds % 1) * 100)
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`
  }

  // 处理时间轴点击
  const handleTimelineClick = (e: React.MouseEvent) => {
    if (isDragging || isDraggingPlayhead) return
    
    const rect = timelineRef.current?.getBoundingClientRect()
    if (!rect) return
    
    const x = e.clientX - rect.left - 20 // 减去左边距
    const time = pixelToTime(x)
    const clampedTime = Math.max(0, Math.min(time, settings.totalDuration))
    console.log('点击时间轴，移动播放头到:', clampedTime, 's')
    onSeekTo(clampedTime)
  }

  // 处理关键帧拖拽开始
  const handleKeyframeDragStart = (e: React.MouseEvent, keyframeId: string) => {
    e.stopPropagation()
    setIsDragging(keyframeId)
    
    const rect = timelineRef.current?.getBoundingClientRect()
    if (!rect) return
    
    const keyframe = keyframes.find(kf => kf.id === keyframeId)
    if (!keyframe) return
    
    const keyframeX = timeToPixel(keyframe.time)
    const mouseX = e.clientX - rect.left - 20
    setDragOffset(mouseX - keyframeX)
  }

  // 处理拖拽移动
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return
    
    const rect = timelineRef.current?.getBoundingClientRect()
    if (!rect) return
    
    const x = e.clientX - rect.left - 20 - dragOffset
    const time = pixelToTime(x)
    onMoveKeyframe(isDragging, time)
  }

  // 处理拖拽结束
  const handleMouseUp = () => {
    setIsDragging(null)
    setDragOffset(0)
    setIsDraggingPlayhead(false)
  }

  // 处理播放头拖拽开始
  const handlePlayheadDragStart = (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsDraggingPlayhead(true)
    console.log('开始拖拽播放头')
  }

  // 处理关键帧连线点击，打开贝塞尔编辑器
  const handleConnectionClick = (keyframeId: string) => {
    setEditingKeyframeId(keyframeId)
    setIsBezierModalOpen(true)
    console.log('打开贝塞尔编辑器，关键帧:', keyframeId)
  }

  // 关闭贝塞尔编辑器
  const closeBezierModal = () => {
    setIsBezierModalOpen(false)
    setEditingKeyframeId(null)
  }

  // 更新关键帧的贝塞尔曲线
  const updateKeyframeBezier = (newBezierCurve: [number, number, number, number]) => {
    if (!editingKeyframeId || !onUpdateKeyframeBezier) return

    console.log('更新关键帧贝塞尔曲线:', editingKeyframeId, newBezierCurve)
    onUpdateKeyframeBezier(editingKeyframeId, newBezierCurve)
  }

  // 监听全局鼠标事件
  useEffect(() => {
    if (isDragging || isDraggingPlayhead) {
      const handleGlobalMouseMove = (e: MouseEvent) => {
        const rect = timelineRef.current?.getBoundingClientRect()
        if (!rect) return

        if (isDragging) {
          const x = e.clientX - rect.left - 20 - dragOffset
          const time = pixelToTime(x)
          onMoveKeyframe(isDragging, time)
        }

        if (isDraggingPlayhead) {
          const x = e.clientX - rect.left - 20
          const time = pixelToTime(x)
          const clampedTime = Math.max(0, Math.min(time, settings.totalDuration))
          console.log('拖拽播放头到:', clampedTime, 's')
          onSeekTo(clampedTime)
        }
      }

      const handleGlobalMouseUp = () => {
        setIsDragging(null)
        setDragOffset(0)
        setIsDraggingPlayhead(false)
      }

      document.addEventListener('mousemove', handleGlobalMouseMove)
      document.addEventListener('mouseup', handleGlobalMouseUp)

      return () => {
        document.removeEventListener('mousemove', handleGlobalMouseMove)
        document.removeEventListener('mouseup', handleGlobalMouseUp)
      }
    }
  }, [isDragging, isDraggingPlayhead, dragOffset, onMoveKeyframe, onSeekTo, settings.totalDuration])

  // 视频轨道处理函数
  const addTrack = () => {
    if (!onTimelineChange || !timelineState) return

    const newTrack = {
      id: `track-${Date.now()}`,
      name: `轨道 ${timelineState.tracks.length + 1}`,
      type: 'overlay' as const,
      items: [],
      visible: true,
      locked: false,
      height: 60
    }

    onTimelineChange({
      tracks: [...timelineState.tracks, newTrack]
    })
  }

  const removeTrack = (trackId: string) => {
    if (!onTimelineChange || !timelineState) return

    onTimelineChange({
      tracks: timelineState.tracks.filter(track => track.id !== trackId)
    })
  }

  const toggleTrackVisibility = (trackId: string) => {
    if (!onTimelineChange || !timelineState) return

    onTimelineChange({
      tracks: timelineState.tracks.map(track =>
        track.id === trackId ? { ...track, visible: !track.visible } : track
      )
    })
  }

  // 处理拖拽放置
  const handleDrop = (e: React.DragEvent, trackId: string) => {
    e.preventDefault()
    if (!onTimelineChange || !timelineState) return

    const dropData = e.dataTransfer.getData('text/plain')
    let dragData: any

    try {
      dragData = JSON.parse(dropData)
    } catch {
      return
    }

    const rect = e.currentTarget.getBoundingClientRect()
    const dropX = e.clientX - rect.left - 20
    const dropTime = Math.max(0, pixelToTime(dropX))

    if (dragData.type === 'path-animation') {
      const newItem: TrackItem = {
        id: `item-${Date.now()}`,
        type: 'path-animation',
        name: dragData.data.name || '路径动画',
        startTime: dropTime,
        duration: dragData.data.duration || 30,
        data: dragData.data,
        color: dragData.data.settings?.color || '#4fc3f7'
      }

      onTimelineChange({
        tracks: timelineState.tracks.map(track =>
          track.id === trackId
            ? { ...track, items: [...track.items, newItem] }
            : track
        )
      })
    }
  }

  // 轨道项目拖拽处理
  const handleItemDragStart = (e: React.MouseEvent, itemId: string) => {
    e.preventDefault()
    setIsDraggingItem(itemId)

    const rect = e.currentTarget.getBoundingClientRect()
    setDragItemOffset(e.clientX - rect.left)
  }

  const handleItemDragMove = useCallback((e: MouseEvent) => {
    if (!isDraggingItem || !timelineState || !onTimelineChange) return

    const timelineElement = document.querySelector('.timeline-ruler')
    if (!timelineElement) return

    const rect = timelineElement.getBoundingClientRect()
    const x = e.clientX - rect.left - dragItemOffset
    const newTime = Math.max(0, pixelToTime(x))

    // 找到被拖拽的项目并更新其时间
    onTimelineChange({
      tracks: timelineState.tracks.map(track => ({
        ...track,
        items: track.items.map(item =>
          item.id === isDraggingItem
            ? { ...item, startTime: newTime }
            : item
        )
      }))
    })
  }, [isDraggingItem, timelineState, onTimelineChange, dragItemOffset, pixelToTime])

  const handleItemDragEnd = useCallback(() => {
    setIsDraggingItem(null)
    setDragItemOffset(0)
  }, [])

  // 设置全局拖拽监听器
  useEffect(() => {
    if (!isDraggingItem) return

    const handleGlobalMouseMove = (e: MouseEvent) => {
      handleItemDragMove(e)
    }

    const handleGlobalMouseUp = () => {
      handleItemDragEnd()
    }

    document.addEventListener('mousemove', handleGlobalMouseMove)
    document.addEventListener('mouseup', handleGlobalMouseUp)

    return () => {
      document.removeEventListener('mousemove', handleGlobalMouseMove)
      document.removeEventListener('mouseup', handleGlobalMouseUp)
    }
  }, [isDraggingItem, handleItemDragMove, handleItemDragEnd])

  return (
    <div className="timeline-container">
      {/* 播放控制 */}
      <div className="timeline-controls">
        <div className="playback-controls">
          <button
            onClick={onStop}
            className="control-btn"
            title="停止"
          >
            <Square size={16} />
          </button>
          
          <button
            onClick={() => onSeekTo(Math.max(0, playback.currentTime - 5))}
            className="control-btn"
            title="后退5秒"
          >
            <SkipBack size={16} />
          </button>
          
          <button
            onClick={() => {
              // 控制时间轴关键帧播放
              if (playback.isPlaying) {
                onPause()
              } else {
                onPlay()
              }

              // 同时控制视频轨道播放
              if (timelineState && onTimelineChange) {
                onTimelineChange({ isPlaying: !timelineState.isPlaying })

                // 如果开始播放，触发当前时间的轨道项目
                if (!timelineState.isPlaying) {
                  console.log('主播放按钮：开始播放，当前时间:', timelineState.currentTime)

                  timelineState.tracks.forEach(track => {
                    track.items.forEach(item => {
                      const itemEndTime = item.startTime + item.duration
                      if (item.startTime <= timelineState.currentTime && timelineState.currentTime < itemEndTime) {
                        console.log(`主播放按钮播放轨道项目: ${item.name}`)
                        onPlayItem?.(item)
                      }
                    })
                  })
                }
              }
            }}
            className="control-btn primary"
            title={playback.isPlaying ? "暂停" : "播放"}
          >
            {playback.isPlaying ? <Pause size={18} /> : <Play size={18} />}
          </button>
          
          <button
            onClick={() => onSeekTo(Math.min(settings.totalDuration, playback.currentTime + 5))}
            className="control-btn"
            title="前进5秒"
          >
            <SkipForward size={16} />
          </button>
          
          <button
            onClick={() => onPlaybackChange({ isLooping: !playback.isLooping })}
            className={`control-btn ${playback.isLooping ? 'active' : ''}`}
            title="循环播放"
          >
            <RotateCcw size={16} />
          </button>
        </div>

        <div className="time-display">
          <span className="current-time">{formatTime(playback.currentTime)}</span>
          <span className="separator">/</span>
          <span className="total-time">{formatTime(settings.totalDuration)}</span>
        </div>

        <div className="timeline-actions">
          <button
            onClick={onAddKeyframe}
            className="control-btn add-keyframe"
            title="在当前时间添加关键帧"
          >
            <Plus size={16} />
            关键帧
          </button>

          {/* 视频轨道切换按钮 */}
          {timelineState && (
            <button
              onClick={() => setShowVideoTracks(!showVideoTracks)}
              className="control-btn tracks-toggle"
              title={showVideoTracks ? "隐藏视频轨道" : "显示视频轨道"}
            >
              <Layers size={16} />
              {showVideoTracks ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          )}
          
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="control-btn"
            title="时间轴设置"
          >
            <Settings size={16} />
          </button>
        </div>
      </div>

      {/* 设置面板 */}
      {showSettings && (
        <div className="timeline-settings">
          <div className="setting-group">
            <label>总时长 (秒):</label>
            <input
              type="number"
              value={settings.totalDuration}
              onChange={(e) => onSettingsChange({ totalDuration: Number(e.target.value) })}
              min="10"
              max="600"
            />
          </div>
          
          <div className="setting-group">
            <label>播放速度:</label>
            <select
              value={settings.playbackRate}
              onChange={(e) => onSettingsChange({ playbackRate: Number(e.target.value) })}
            >
              <option value="0.25">0.25x</option>
              <option value="0.5">0.5x</option>
              <option value="1">1x</option>
              <option value="1.5">1.5x</option>
              <option value="2">2x</option>
            </select>
          </div>
          
          <div className="setting-group">
            <label>网格间隔 (秒):</label>
            <select
              value={settings.gridInterval}
              onChange={(e) => onSettingsChange({ gridInterval: Number(e.target.value) })}
            >
              <option value="0.1">0.1s</option>
              <option value="0.5">0.5s</option>
              <option value="1">1s</option>
              <option value="5">5s</option>
            </select>
          </div>
          
          <div className="setting-group">
            <label>
              <input
                type="checkbox"
                checked={settings.snapToGrid}
                onChange={(e) => onSettingsChange({ snapToGrid: e.target.checked })}
              />
              吸附到网格
            </label>
          </div>
        </div>
      )}

      {/* 时间轴主体 */}
      <div className="timeline-main">
        {/* 时间刻度 */}
        <div className="timeline-ruler">
          {generateTimemarks().map(time => (
            <div
              key={time}
              className="time-mark"
              style={{ left: `${20 + timeToPixel(time)}px` }}
            >
              <div className="mark-line" />
              <div className="mark-label">{formatTime(time)}</div>
            </div>
          ))}
        </div>

        {/* 主轨道区域 */}
        <div className="main-track-container">
          <div className="main-track-controls">
            <div className="track-info">
              <div className="track-name">主轨道</div>
              <div className="track-type">关键帧</div>
            </div>
          </div>
          <div
            ref={timelineRef}
            className="timeline-track main-track-content"
            onClick={handleTimelineClick}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              // 为主轨道添加拖拽支持
              const mainTrack = timelineState?.tracks.find(track => track.type === 'main')
              if (mainTrack) {
                handleDrop(e, mainTrack.id)
              }
            }}
          >
          {/* 播放头 */}
          <div
            className="playhead"
            style={{ left: `${20 + timeToPixel(playback.currentTime)}px` }}
          >
            <div className="playhead-line" />
            <div
              className="playhead-handle"
              onMouseDown={handlePlayheadDragStart}
              style={{ cursor: isDraggingPlayhead ? 'grabbing' : 'grab' }}
            />
          </div>

          {/* 关键帧 */}
          {/* 调试信息：关键帧数量: {keyframes.length} */}
          {keyframes.map((keyframe, index) => {
            const baseLeft = Math.max(20, 20 + timeToPixel(keyframe.time))
            
            // 检测重叠：查找在相似时间位置的其他关键帧
            const overlapCount = keyframes.filter((other, otherIndex) => {
              if (otherIndex >= index) return false // 只考虑之前的关键帧
              const otherLeft = Math.max(20, 20 + timeToPixel(other.time))
              return Math.abs(baseLeft - otherLeft) < 25 // 25px 范围内认为重叠
            }).length
            
            // 堆叠偏移
            const stackOffset = overlapCount * 8 // 每个重叠关键帧向右偏移8px
            const stackZIndex = 50 + overlapCount // 后面的关键帧层级更高
            
            return (
              <div
                key={keyframe.id}
                className={`keyframe ${isDragging === keyframe.id ? 'dragging' : ''} ${overlapCount > 0 ? 'stacked' : ''}`}
                style={{ 
                  left: `${baseLeft + stackOffset}px`,
                  backgroundColor: keyframe.color || '#4fc3f7',
                  zIndex: stackZIndex,
                  transform: overlapCount > 0 ? `rotate(${overlapCount * 3}deg)` : 'none' // 轻微旋转显示堆叠
                }}
                onMouseDown={(e) => handleKeyframeDragStart(e, keyframe.id)}
                onDoubleClick={() => onRemoveKeyframe(keyframe.id)}
                onContextMenu={(e) => {
                  e.preventDefault()
                  if (onEditKeyframe) {
                    onEditKeyframe(keyframe.id)
                  }
                }}
                title={`${keyframe.name} - ${formatTime(keyframe.time)}\n双击删除\n右键编辑${overlapCount > 0 ? `\n(堆叠 ${overlapCount + 1})` : ''}`}
              >
                <div className="keyframe-handle" />
                <div className="keyframe-label">{Math.floor(keyframe.time || 0)}s</div>
                {overlapCount > 0 && (
                  <div className="stack-indicator">{overlapCount + 1}</div>
                )}
              </div>
            )
          })}

          {/* 关键帧之间的连接线 */}
          {keyframes.slice(0, -1).map((keyframe, index) => {
            const nextKeyframe = keyframes[index + 1]
            const startX = 20 + timeToPixel(keyframe.time)
            const endX = 20 + timeToPixel(nextKeyframe.time)

            return (
              <div
                key={`connection-${keyframe.id}`}
                className="keyframe-connection"
                style={{
                  left: `${startX + 10}px`,
                  width: `${endX - startX - 20}px`
                }}
                onClick={() => handleConnectionClick(keyframe.id)}
                title="点击编辑运镜曲线"
              />
            )
          })}

          {/* 主轨道中的路径动画项目 */}
          {timelineState?.tracks.find(track => track.type === 'main')?.items.map(item => (
            <div
              key={item.id}
              className={`track-item ${item.type} main-track-item ${isDraggingItem === item.id ? 'dragging' : ''}`}
              style={{
                left: `${20 + timeToPixel(item.startTime)}px`,
                width: `${timeToPixel(item.duration)}px`,
                backgroundColor: item.color,
                top: '80px', // 放在关键帧下方
                height: '40px'
              }}
              onMouseDown={(e) => handleItemDragStart(e, item.id)}
            >
              <div className="item-content">
                <span className="item-name">{item.name}</span>
                <div className="item-controls">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onPlayItem?.(item)
                    }}
                    onMouseDown={(e) => e.stopPropagation()}
                    className="item-btn"
                    title="播放此项"
                  >
                    ▶
                  </button>
                  {onEditItem && item.type === 'path-animation' && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onEditItem(item)
                      }}
                      onMouseDown={(e) => e.stopPropagation()}
                      className="item-btn edit-btn"
                      title="编辑设置"
                    >
                      ⚙
                    </button>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      const mainTrack = timelineState?.tracks.find(track => track.type === 'main')
                      if (mainTrack) {
                        onRemoveItem?.(mainTrack.id, item.id)
                      }
                    }}
                    onMouseDown={(e) => e.stopPropagation()}
                    className="item-btn delete-btn"
                    title="删除"
                  >
                    🗑
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
        </div>

        {/* 时间轴底部信息 */}
        <div className="timeline-info">
          <div className="timeline-stats">
            <span>关键帧: {keyframes.length}</span>
            <span>|</span>
            <span>帧率: {settings.fps} fps</span>
            <span>|</span>
            <span>缩放: {(settings.zoom * 100).toFixed(0)}%</span>
          </div>
        </div>
      </div>

      {/* 其他视频轨道面板 */}
      {showVideoTracks && timelineState && (
        <div className="additional-tracks-panel">
          {/* 轨道头部 */}
          <div className="tracks-header">
            <div className="track-controls-header">
              <span>其他轨道</span>
              <button onClick={addTrack} className="add-track-btn" title="添加轨道">
                <Plus size={16} />
              </button>
            </div>
            <div className="timeline-ruler">
              {/* 与主轨道共享时间刻度 - 保持一致 */}
              <div className="shared-timeline-ruler" />
            </div>
          </div>

          {/* 轨道列表 - 排除主轨道 */}
          <div className="tracks-container">
            {timelineState.tracks.filter(track => track.type !== 'main').map(track => (
              <div
                key={track.id}
                className="video-track"
                style={{ height: `${track.height}px` }}
              >
                {/* 轨道控制区域 */}
                <div className="track-controls">
                  <div className="track-info">
                    <input
                      type="text"
                      value={track.name}
                      onChange={(e) =>
                        onTimelineChange?.({
                          tracks: timelineState.tracks.map(t =>
                            t.id === track.id ? { ...t, name: e.target.value } : t
                          )
                        })
                      }
                      className="track-name-input"
                    />
                    <div className="track-type">{track.type}</div>
                  </div>
                  <div className="track-buttons">
                    <button
                      onClick={() => toggleTrackVisibility(track.id)}
                      className={`track-btn ${track.visible ? 'active' : ''}`}
                      title={track.visible ? '隐藏轨道' : '显示轨道'}
                    >
                      👁
                    </button>
                    <button
                      onClick={() => removeTrack(track.id)}
                      className="track-btn delete-btn"
                      title="删除轨道"
                    >
                      🗑
                    </button>
                  </div>
                </div>

                {/* 轨道内容区域 */}
                <div
                  className="track-content"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleDrop(e, track.id)}
                >
                  {track.items.map(item => (
                    <div
                      key={item.id}
                      className={`track-item ${item.type} ${isDraggingItem === item.id ? 'dragging' : ''}`}
                      style={{
                        left: `${timeToPixel(item.startTime)}px`,
                        width: `${timeToPixel(item.duration)}px`,
                        backgroundColor: item.color
                      }}
                      onMouseDown={(e) => handleItemDragStart(e, item.id)}
                    >
                      <div className="item-content">
                        <span className="item-name">{item.name}</span>
                        <div className="item-controls">
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              onPlayItem?.(item)
                            }}
                            onMouseDown={(e) => e.stopPropagation()}
                            className="item-btn"
                            title="播放此项"
                          >
                            ▶
                          </button>
                          {onEditItem && item.type === 'path-animation' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                onEditItem(item)
                              }}
                              onMouseDown={(e) => e.stopPropagation()}
                              className="item-btn edit-btn"
                              title="编辑设置"
                            >
                              ⚙
                            </button>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              onRemoveItem?.(track.id, item.id)
                            }}
                            onMouseDown={(e) => e.stopPropagation()}
                            className="item-btn delete-btn"
                            title="删除"
                          >
                            🗑
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {/* 空轨道提示 */}
            {timelineState.tracks.filter(track => track.type !== 'main').length === 0 && (
              <div className="empty-tracks">
                <p>还没有其他轨道，点击上方的 + 按钮添加轨道</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 贝塞尔曲线编辑器 Modal */}
      {isBezierModalOpen && editingKeyframeId && (
        <div className="bezier-modal-overlay" onClick={closeBezierModal}>
          <div className="bezier-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="bezier-modal-header">
              <h3>编辑运镜曲线</h3>
              <button onClick={closeBezierModal} className="bezier-close-btn">
                <X size={18} />
              </button>
            </div>
            <div className="bezier-modal-body">
              <BezierCurveEditor
                value={
                  keyframes.find(kf => kf.id === editingKeyframeId)?.bezierCurve || [0, 0, 1, 1]
                }
                onChange={updateKeyframeBezier}
                width={300}
                height={300}
              />
            </div>
            <div className="bezier-modal-footer">
              <button onClick={closeBezierModal} className="bezier-save-btn">
                保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Timeline