import React, { useState, useRef, useEffect } from 'react'
import { Play, Pause, Square, SkipBack, SkipForward, RotateCcw, Settings, Plus } from 'lucide-react'
import { TimelineKeyframe, TimelineSettings, PlaybackState } from '../types/timeline'

interface TimelineProps {
  keyframes: TimelineKeyframe[]
  settings: TimelineSettings
  playback: PlaybackState
  onAddKeyframe: () => void
  onRemoveKeyframe: (keyframeId: string) => void
  onMoveKeyframe: (keyframeId: string, newTime: number) => void
  onSeekTo: (time: number) => void
  onPlay: () => void
  onPause: () => void
  onStop: () => void
  onSettingsChange: (settings: Partial<TimelineSettings>) => void
  onPlaybackChange: (playback: Partial<PlaybackState>) => void
  onEditKeyframe?: (keyframeId: string) => void
}

const Timeline: React.FC<TimelineProps> = ({
  keyframes,
  settings,
  playback,
  onAddKeyframe,
  onRemoveKeyframe,
  onMoveKeyframe,
  onSeekTo,
  onPlay,
  onPause,
  onStop,
  onSettingsChange,
  onPlaybackChange,
  onEditKeyframe
}) => {
  const timelineRef = useRef<HTMLDivElement>(null)
  const [isDragging, setIsDragging] = useState<string | null>(null)
  const [dragOffset, setDragOffset] = useState(0)
  const [showSettings, setShowSettings] = useState(false)

  // 将时间转换为像素位置
  const timeToPixel = (time: number) => {
    if (!timelineRef.current || isNaN(time) || time < 0) return 0
    const width = timelineRef.current.clientWidth - 40 // 减去左右边距
    if (width <= 0 || settings.totalDuration <= 0) return 0
    
    const pixelPosition = (time / settings.totalDuration) * width
    console.log(`时间 ${time}s 转换为像素位置: ${pixelPosition}px (容器宽度: ${width}px, 总时长: ${settings.totalDuration}s)`)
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
    const interval = settings.gridInterval
    const totalMarks = Math.ceil(settings.totalDuration / interval)
    
    for (let i = 0; i <= totalMarks; i++) {
      const time = i * interval
      if (time <= settings.totalDuration) {
        marks.push(time)
      }
    }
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
    if (isDragging) return
    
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
  }

  // 监听全局鼠标事件
  useEffect(() => {
    if (isDragging) {
      const handleGlobalMouseMove = (e: MouseEvent) => {
        const rect = timelineRef.current?.getBoundingClientRect()
        if (!rect) return
        
        const x = e.clientX - rect.left - 20 - dragOffset
        const time = pixelToTime(x)
        onMoveKeyframe(isDragging, time)
      }

      const handleGlobalMouseUp = () => {
        setIsDragging(null)
        setDragOffset(0)
      }

      document.addEventListener('mousemove', handleGlobalMouseMove)
      document.addEventListener('mouseup', handleGlobalMouseUp)

      return () => {
        document.removeEventListener('mousemove', handleGlobalMouseMove)
        document.removeEventListener('mouseup', handleGlobalMouseUp)
      }
    }
  }, [isDragging, dragOffset, onMoveKeyframe])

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
            onClick={playback.isPlaying ? onPause : onPlay}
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

        {/* 轨道区域 */}
        <div
          ref={timelineRef}
          className="timeline-track"
          onClick={handleTimelineClick}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
        >
          {/* 播放头 */}
          <div
            className="playhead"
            style={{ left: `${20 + timeToPixel(playback.currentTime)}px` }}
          >
            <div className="playhead-line" />
            <div className="playhead-handle" />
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
              />
            )
          })}
        </div>

        {/* 时间轴底部信息 */}
        <div className="timeline-info">
          <span>关键帧: {keyframes.length}</span>
          <span>|</span>
          <span>帧率: {settings.fps} fps</span>
          <span>|</span>
          <span>缩放: {(settings.zoom * 100).toFixed(0)}%</span>
        </div>
      </div>
    </div>
  )
}

export default Timeline