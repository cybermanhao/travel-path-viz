import React, { useEffect, useRef } from 'react'
import * as Cesium from 'cesium'
import { X, Play, Pause, Square } from 'lucide-react'
import './PreviewModal.css'

interface PreviewModalProps {
  isOpen: boolean
  onClose: () => void
  isPlaying: boolean
  progress: number
  onPlay: () => void
  onPause: () => void
  onStop: () => void
  animationName?: string
}

const PreviewModal: React.FC<PreviewModalProps> = ({
  isOpen,
  onClose,
  isPlaying,
  progress,
  onPlay,
  onPause,
  onStop,
  animationName = "路径动画预览"
}) => {
  const viewerRef = useRef<HTMLDivElement>(null)
  const cesiumViewerRef = useRef<Cesium.Viewer | null>(null)

  // 初始化Cesium预览视窗
  useEffect(() => {
    if (isOpen && viewerRef.current && !cesiumViewerRef.current) {
      try {
        cesiumViewerRef.current = new Cesium.Viewer(viewerRef.current, {
          animation: false,
          baseLayerPicker: false,
          fullscreenButton: false,
          geocoder: false,
          homeButton: false,
          sceneModePicker: false,
          selectionIndicator: false,
          timeline: false,
          navigationHelpButton: false,
          navigationInstructionsInitiallyVisible: false,
          creditContainer: document.createElement('div') // 隐藏版权信息
        })

        // 设置深色背景
        cesiumViewerRef.current.scene.backgroundColor = Cesium.Color.fromCssColorString('#1a1a1a')

        console.log('预览视窗初始化完成')
      } catch (error) {
        console.error('预览视窗初始化失败:', error)
      }
    }

    return () => {
      if (cesiumViewerRef.current && !isOpen) {
        cesiumViewerRef.current.destroy()
        cesiumViewerRef.current = null
      }
    }
  }, [isOpen])

  // 清理资源
  useEffect(() => {
    return () => {
      if (cesiumViewerRef.current) {
        cesiumViewerRef.current.destroy()
        cesiumViewerRef.current = null
      }
    }
  }, [])

  if (!isOpen) return null

  return (
    <div className="preview-modal-overlay">
      <div className="preview-modal">
        <div className="preview-header">
          <div className="preview-title">
            <div className="preview-indicator">
              <div className="preview-dot" />
              <span>正在播放预览</span>
            </div>
            <h3>{animationName}</h3>
          </div>
          <button
            onClick={onClose}
            className="preview-close-btn"
            title="关闭预览"
            disabled={isPlaying}
          >
            <X size={20} />
          </button>
        </div>

        <div className="preview-content">
          <div
            ref={viewerRef}
            className="preview-viewer"
          />

          <div className="preview-progress">
            <div
              className="preview-progress-bar"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="preview-controls">
            <button
              onClick={isPlaying ? onPause : onPlay}
              className="preview-control-btn primary"
              title={isPlaying ? "暂停" : "播放"}
            >
              {isPlaying ? <Pause size={16} /> : <Play size={16} />}
            </button>

            <button
              onClick={onStop}
              className="preview-control-btn"
              title="停止"
            >
              <Square size={16} />
            </button>

            <div className="preview-progress-text">
              {progress.toFixed(1)}%
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PreviewModal