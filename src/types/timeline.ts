import * as Cesium from 'cesium'

export interface TimelineKeyframe {
  id: string
  time: number // 时间（秒）
  position: Cesium.Cartesian3
  orientation: {
    heading: number
    pitch: number
    roll: number
  }
  easing: 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'cubic-bezier'
  duration?: number // 到下一个关键帧的持续时间
  name?: string
  color?: string
}

export interface TimelineSettings {
  totalDuration: number // 总时长（秒）
  fps: number // 帧率
  zoom: number // 时间轴缩放级别
  playbackRate: number // 播放速度倍率
  snapToGrid: boolean // 是否吸附到网格
  gridInterval: number // 网格间隔（秒）
}

export interface PlaybackState {
  isPlaying: boolean
  currentTime: number
  isLooping: boolean
  playDirection: 'forward' | 'reverse'
}

export interface CameraPath {
  keyframes: TimelineKeyframe[]
  settings: TimelineSettings
  playback: PlaybackState
}

export interface TimelineEvent {
  type: 'keyframe-add' | 'keyframe-remove' | 'keyframe-move' | 'playback-change'
  data: any
}