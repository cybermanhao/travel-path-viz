import React, { useState, useRef, useCallback } from 'react'
import { Plus, Eye, EyeOff, Lock, Unlock, Trash2, Play, Pause, Settings } from 'lucide-react'
import { VideoTrack, TrackItem, TimelineState, DragData } from '../types/videoTrack'
import './VideoTracks.css'

interface VideoTracksProps {
  timelineState: TimelineState
  onTimelineChange: (state: Partial<TimelineState>) => void
  onPlayItem: (item: TrackItem) => void
  onRemoveItem: (trackId: string, itemId: string) => void
  onEditItem?: (item: TrackItem) => void
}

const VideoTracks: React.FC<VideoTracksProps> = ({
  timelineState,
  onTimelineChange,
  onPlayItem,
  onRemoveItem,
  onEditItem
}) => {
  const [draggedItem, setDraggedItem] = useState<TrackItem | null>(null)
  const [dragOverTrack, setDragOverTrack] = useState<string | null>(null)
  const tracksRef = useRef<HTMLDivElement>(null)

  // 时间转换为像素位置
  const timeToPixel = (time: number) => {
    const trackWidth = 800 // 轨道可视宽度
    return (time / timelineState.totalDuration) * trackWidth * timelineState.zoom
  }

  // 像素位置转换为时间
  const pixelToTime = (pixel: number) => {
    const trackWidth = 800
    return (pixel / (trackWidth * timelineState.zoom)) * timelineState.totalDuration
  }

  // 添加新轨道
  const addTrack = () => {
    const newTrack: VideoTrack = {
      id: `track-${Date.now()}`,
      name: `轨道 ${timelineState.tracks.length + 1}`,
      type: 'overlay',
      items: [],
      visible: true,
      locked: false,
      height: 60
    }

    onTimelineChange({
      tracks: [...timelineState.tracks, newTrack]
    })
  }

  // 删除轨道
  const removeTrack = (trackId: string) => {
    onTimelineChange({
      tracks: timelineState.tracks.filter(track => track.id !== trackId)
    })
  }

  // 切换轨道可见性
  const toggleTrackVisibility = (trackId: string) => {
    onTimelineChange({
      tracks: timelineState.tracks.map(track =>
        track.id === trackId ? { ...track, visible: !track.visible } : track
      )
    })
  }

  // 切换轨道锁定状态
  const toggleTrackLock = (trackId: string) => {
    onTimelineChange({
      tracks: timelineState.tracks.map(track =>
        track.id === trackId ? { ...track, locked: !track.locked } : track
      )
    })
  }

  // 处理拖拽开始
  const handleDragStart = (e: React.DragEvent, item: TrackItem) => {
    setDraggedItem(item)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', JSON.stringify({
      type: 'track-item',
      data: item
    }))
  }

  // 处理拖拽结束
  const handleDragEnd = () => {
    setDraggedItem(null)
    setDragOverTrack(null)
  }

  // 处理拖拽悬停
  const handleDragOver = (e: React.DragEvent, trackId: string) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDragOverTrack(trackId)
  }

  // 处理拖拽离开
  const handleDragLeave = () => {
    setDragOverTrack(null)
  }

  // 处理素材放置
  const handleDrop = (e: React.DragEvent, trackId: string) => {
    e.preventDefault()
    setDragOverTrack(null)

    const dropData = e.dataTransfer.getData('text/plain')
    let dragData: DragData

    try {
      dragData = JSON.parse(dropData)
    } catch {
      return
    }

    const rect = e.currentTarget.getBoundingClientRect()
    const dropX = e.clientX - rect.left - 120 // 减去左侧控制区域宽度
    const dropTime = Math.max(0, pixelToTime(dropX))

    // 创建新的轨道项
    let newItem: TrackItem

    if (dragData.type === 'path-animation') {
      newItem = {
        id: `item-${Date.now()}`,
        type: 'path-animation',
        name: dragData.data.name || '路径动画',
        startTime: dropTime,
        duration: dragData.data.duration || 30,
        data: dragData.data,
        color: dragData.data.settings?.color || '#4fc3f7'
      }
    } else if (dragData.type === 'element') {
      newItem = {
        id: `item-${Date.now()}`,
        type: dragData.data.elementType,
        name: dragData.data.name || '元素',
        startTime: dropTime,
        duration: dragData.data.duration || 5,
        data: dragData.data,
        color: '#66bb6a'
      }
    } else {
      return
    }

    // 添加到指定轨道
    onTimelineChange({
      tracks: timelineState.tracks.map(track =>
        track.id === trackId
          ? { ...track, items: [...track.items, newItem] }
          : track
      )
    })
  }

  // 格式化时间显示
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  // 生成时间刻度
  const generateTimeMarks = () => {
    const marks = []
    const interval = 5 // 5秒间隔
    const markCount = Math.ceil(timelineState.totalDuration / interval)

    for (let i = 0; i <= markCount; i++) {
      const time = i * interval
      if (time <= timelineState.totalDuration) {
        marks.push(time)
      }
    }
    return marks
  }

  return (
    <div className="video-tracks">
      {/* 轨道头部 - 时间刻度 */}
      <div className="tracks-header">
        <div className="track-controls-header">
          <span>视频轨道</span>
          <button
            onClick={() => {
              console.log('点击添加轨道按钮')
              addTrack()
            }}
            className="add-track-btn"
            title="添加轨道"
            style={{ backgroundColor: '#4fc3f7', border: 'none' }}
          >
            <Plus size={16} />
          </button>
        </div>
        <div className="timeline-ruler">
          {generateTimeMarks().map(time => (
            <div
              key={time}
              className="time-mark"
              style={{ left: `${timeToPixel(time)}px` }}
            >
              <div className="mark-line" />
              <div className="mark-label">{formatTime(time)}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 播放头 */}
      <div
        className="tracks-playhead"
        style={{ left: `${120 + timeToPixel(timelineState.currentTime)}px` }}
      >
        <div className="playhead-line" />
        <div className="playhead-handle" />
      </div>

      {/* 轨道列表 */}
      <div className="tracks-container" ref={tracksRef}>
        {timelineState.tracks.map(track => (
          <div
            key={track.id}
            className={`video-track ${dragOverTrack === track.id ? 'drag-over' : ''}`}
            style={{ height: `${track.height}px` }}
          >
            {/* 轨道控制区域 */}
            <div className="track-controls">
              <div className="track-info">
                <input
                  type="text"
                  value={track.name}
                  onChange={(e) =>
                    onTimelineChange({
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
                  {track.visible ? <Eye size={14} /> : <EyeOff size={14} />}
                </button>
                <button
                  onClick={() => toggleTrackLock(track.id)}
                  className={`track-btn ${track.locked ? 'active' : ''}`}
                  title={track.locked ? '解锁轨道' : '锁定轨道'}
                >
                  {track.locked ? <Lock size={14} /> : <Unlock size={14} />}
                </button>
                <button
                  onClick={() => removeTrack(track.id)}
                  className="track-btn delete-btn"
                  title="删除轨道"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            {/* 轨道内容区域 */}
            <div
              className="track-content"
              onDragOver={(e) => handleDragOver(e, track.id)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, track.id)}
            >
              {track.items.map(item => (
                <div
                  key={item.id}
                  className={`track-item ${item.type}`}
                  style={{
                    left: `${timeToPixel(item.startTime)}px`,
                    width: `${timeToPixel(item.duration)}px`,
                    backgroundColor: item.color
                  }}
                  draggable={!track.locked}
                  onDragStart={(e) => handleDragStart(e, item)}
                  onDragEnd={handleDragEnd}
                >
                  <div className="item-content">
                    <span className="item-name">{item.name}</span>
                    <div className="item-controls">
                      <button
                        onClick={() => onPlayItem(item)}
                        className="item-btn"
                        title="播放此项"
                      >
                        <Play size={12} />
                      </button>
                      {onEditItem && item.type === 'path-animation' && (
                        <button
                          onClick={() => onEditItem(item)}
                          className="item-btn edit-btn"
                          title="编辑设置"
                        >
                          <Settings size={12} />
                        </button>
                      )}
                      <button
                        onClick={() => onRemoveItem(track.id, item.id)}
                        className="item-btn delete-btn"
                        title="删除"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                  <div className="item-resize-handle" />
                </div>
              ))}
            </div>
          </div>
        ))}

        {/* 空轨道提示 */}
        {timelineState.tracks.length === 0 && (
          <div className="empty-tracks">
            <p>还没有轨道，点击上方的 + 按钮添加第一个轨道</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default VideoTracks