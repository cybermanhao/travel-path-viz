export interface TrackItem {
  id: string
  type: 'path-animation' | 'icon' | 'text' | 'arrow'
  name: string
  startTime: number // 开始时间（秒）
  duration: number // 持续时间（秒）
  data: any // 具体数据，如路径点、图标类型、文字内容等
  color?: string
  settings?: any // 动画设置等
}

export interface VideoTrack {
  id: string
  name: string
  type: 'main' | 'animation' | 'overlay'
  items: TrackItem[]
  visible: boolean
  locked: boolean
  height: number
}

export interface TimelineState {
  tracks: VideoTrack[]
  currentTime: number
  totalDuration: number
  zoom: number
  playbackRate: number
  isPlaying: boolean
  selectedTrackId?: string
  selectedItemId?: string
}

export interface DragData {
  type: string
  data: any
  sourceType: 'palette' | 'track'
  sourceId?: string
}