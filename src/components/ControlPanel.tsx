import React, { useState, useEffect } from 'react'
import { Upload, Play, Pause, Square, Plus, Trash2, Camera, MapPin, Mountain, Plane, Eye, Image, Type, ArrowRight, Star, Heart, Circle, Square as SquareIcon, Triangle, Move3D, Search } from 'lucide-react'
import { Keyframe } from '../types'
import { FlightMode } from '../hooks/useTrailAnimation'
import * as Cesium from 'cesium'

interface ControlPanelProps {
  onKMLUpload: (file: File) => void
  kmlLoading: boolean
  kmlError: string | null
  kmlData?: any
  viewer?: any
  onAddIcon?: (iconType: string, position: any) => void
  onAddText?: (text: string, position: any) => void
  onKMLVisibilityChange?: (visible: boolean) => void
  onAnimationSettingsChange?: (settings: PathAnimationSettings) => void
  onPreviewTrail?: () => void
  onStopPreview?: () => void
  onStopAndClear?: () => void
  onOpenSettings?: () => void
  isPreviewMode?: boolean
}

export type LineEffectType = 'glow' | 'solid' | 'dashed' | 'arrow' | 'gradient'

export interface PathAnimationSettings {
  lineWidth: number
  glowIntensity: number
  color: string
  duration: number
  smoothMode: boolean
  lineEffect: LineEffectType
}

const ControlPanel: React.FC<ControlPanelProps> = ({
  onKMLUpload,
  kmlLoading,
  kmlError,
  kmlData,
  viewer,
  onAddIcon,
  onAddText,
  onKMLVisibilityChange,
  onAnimationSettingsChange,
  onPreviewTrail,
  onStopPreview,
  onStopAndClear,
  onOpenSettings,
  isPreviewMode = false
}) => {
  const [selectedTool, setSelectedTool] = useState<'none' | 'icon' | 'text' | 'arrow'>('none')
  const [selectedIcon, setSelectedIcon] = useState<string>('star')
  const [textInput, setTextInput] = useState<string>('')
  const [kmlVisible, setKmlVisible] = useState<boolean>(false) // 默认隐藏KML，使用自定义动画
  const [animationSettings, setAnimationSettings] = useState<PathAnimationSettings>({
    lineWidth: 8,
    glowIntensity: 0.3,
    color: '#00FFFF',
    duration: 30,
    smoothMode: false, // 默认为非平滑模式，平滑模式存在显示问题待修复
    lineEffect: 'glow'
  })

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      onKMLUpload(file)
    }
  }

  const handleMapClick = (position: Cesium.Cartesian3) => {
    if (selectedTool === 'icon' && onAddIcon) {
      onAddIcon(selectedIcon, position)
      setSelectedTool('none')
    } else if (selectedTool === 'text' && onAddText && textInput.trim()) {
      onAddText(textInput, position)
      setTextInput('')
      setSelectedTool('none')
    } else if (selectedTool === 'arrow' && onAddIcon) {
      onAddIcon('arrow', position)
      setSelectedTool('none')
    }
  }

  // 处理KML显示切换
  const handleKMLVisibilityChange = (visible: boolean) => {
    setKmlVisible(visible)
    onKMLVisibilityChange?.(visible)
  }

  // 处理动画设置变化
  const handleAnimationSettingChange = (key: keyof PathAnimationSettings, value: number | string) => {
    const newSettings = { ...animationSettings, [key]: value }
    setAnimationSettings(newSettings)
    onAnimationSettingsChange?.(newSettings)
  }

  // 当KML数据加载时，自动隐藏原始KML显示
  useEffect(() => {
    if (kmlData && onKMLVisibilityChange) {
      onKMLVisibilityChange(kmlVisible)
    }
  }, [kmlData, kmlVisible, onKMLVisibilityChange])

  const iconOptions = [
    { id: 'star', icon: Star, name: '星星' },
    { id: 'heart', icon: Heart, name: '心形' },
    { id: 'circle', icon: Circle, name: '圆形' },
    { id: 'square', icon: SquareIcon, name: '方形' },
    { id: 'triangle', icon: Triangle, name: '三角形' },
    { id: 'camera', icon: Camera, name: '相机' },
    { id: 'plane', icon: Plane, name: '飞机' },
    { id: 'mountain', icon: Mountain, name: '山峰' }
  ]


  return (
    <div className="control-panel">
      {/* KML 文件上传 */}
      <div className="section">
        <h3 className="section-title">
          <Upload size={18} />
          KML 文件
        </h3>
        <div className="file-input-wrapper">
          <input
            type="file"
            accept=".kml"
            onChange={handleFileUpload}
            className="file-input"
            id="kml-file-input"
          />
          <label htmlFor="kml-file-input" className="file-input-label">
            {kmlLoading ? '加载中...' : '选择 KML 文件'}
          </label>
        </div>
        {kmlError && (
          <div className="error-message">
            {kmlError}
          </div>
        )}
      </div>

      {/* KML 内容显示 */}
      {kmlData && (
        <div className="section">
          <h3 className="section-title">
            <MapPin size={18} />
            KML 内容
          </h3>
          <div className="kml-info">
            <div className="info-item">
              <label>路径点数量:</label>
              <span>{kmlData.pathPoints.length}</span>
            </div>
            
            {/* KML显示控制 */}
            <div className="kml-controls">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={kmlVisible}
                  onChange={(e) => handleKMLVisibilityChange(e.target.checked)}
                  className="visibility-checkbox"
                />
                <span>显示KML路径</span>
              </label>
            </div>
            
            <div className="controls-row">
              <button
                onClick={() => {
                  if (viewer && kmlData.dataSource) {
                    viewer.flyTo(kmlData.dataSource)
                  }
                }}
                className="btn btn-secondary"
              >
                <Eye size={16} />
                查看全部
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 路径动画列表 */}
      {kmlData && (
        <div className="section">
          <h3 className="section-title">
            <Play size={18} />
            路径动画
          </h3>

          <div className="animation-list">
            <div className="animation-item">
              <div className="item-info">
                <div className="item-name">路径动画 1</div>
                <div className="item-details">
                  <span className="duration">{animationSettings.duration}秒</span>
                  <span className="color-indicator" style={{ backgroundColor: animationSettings.color }}></span>
                  <span className="point-count">{kmlData.pathPoints.length}点</span>
                </div>
              </div>

              <div className="item-actions">
                {/* 预览/停止按钮 */}
                {!isPreviewMode ? (
                  <button
                    onClick={onPreviewTrail}
                    className="action-btn preview-btn"
                    title="预览动画"
                  >
                    <Search size={14} />
                  </button>
                ) : (
                  <button
                    onClick={onStopPreview}
                    className="action-btn stop-preview-btn"
                    title="结束预览"
                  >
                    <Square size={14} />
                  </button>
                )}

                {/* 拖拽句柄 */}
                <div
                  draggable={true}
                  onDragStart={(e) => {
                    const dragData = {
                      type: 'path-animation',
                      data: {
                        pathPoints: kmlData?.pathPoints || [],
                        settings: animationSettings,
                        duration: animationSettings.duration,
                        name: '路径动画 1'
                      }
                    }
                    e.dataTransfer.setData('text/plain', JSON.stringify(dragData))
                    e.dataTransfer.effectAllowed = 'copy'
                  }}
                  className="action-btn drag-handle"
                  title="拖拽到轨道"
                >
                  <Move3D size={14} />
                </div>

                {/* 设置按钮 */}
                <button
                  onClick={onOpenSettings}
                  className="action-btn settings-btn"
                  title="编辑设置"
                  disabled={!onOpenSettings}
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            {/* 快速操作 */}
            <div className="quick-actions">
              <button
                onClick={onStopAndClear}
                className="btn btn-secondary btn-xs"
                disabled={!onStopAndClear}
              >
                <Square size={12} />
                停止并清除
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 元素插入工具 */}
      <div className="section">
        <h3 className="section-title">
          <Plus size={18} />
          元素插入
        </h3>
        
        {/* 工具选择 */}
        <div className="tool-selector">
          <button
            onClick={() => setSelectedTool(selectedTool === 'icon' ? 'none' : 'icon')}
            className={`tool-btn ${selectedTool === 'icon' ? 'active' : ''}`}
            title="插入图标"
          >
            <Image size={16} />
            图标
          </button>
          
          <button
            onClick={() => setSelectedTool(selectedTool === 'text' ? 'none' : 'text')}
            className={`tool-btn ${selectedTool === 'text' ? 'active' : ''}`}
            title="插入文字"
          >
            <Type size={16} />
            文字
          </button>
          
          <button
            onClick={() => setSelectedTool(selectedTool === 'arrow' ? 'none' : 'arrow')}
            className={`tool-btn ${selectedTool === 'arrow' ? 'active' : ''}`}
            title="插入箭头"
          >
            <ArrowRight size={16} />
            箭头
          </button>
        </div>

        {/* 图标选择器 */}
        {selectedTool === 'icon' && (
          <div className="icon-selector">
            <label>选择图标:</label>
            <div className="icon-grid">
              {iconOptions.map(option => {
                const IconComponent = option.icon
                return (
                  <button
                    key={option.id}
                    onClick={() => setSelectedIcon(option.id)}
                    className={`icon-option ${selectedIcon === option.id ? 'selected' : ''}`}
                    title={option.name}
                  >
                    <IconComponent size={20} />
                  </button>
                )
              })}
            </div>
            <div className="tool-hint">点击地图添加图标</div>
          </div>
        )}

        {/* 文字输入 */}
        {selectedTool === 'text' && (
          <div className="text-input-area">
            <label>输入文字:</label>
            <textarea
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="输入要添加的文字..."
              className="text-input"
              rows={3}
            />
            <div className="tool-hint">
              {textInput.trim() ? '点击地图添加文字' : '请先输入文字内容'}
            </div>
          </div>
        )}

        {/* 箭头提示 */}
        {selectedTool === 'arrow' && (
          <div className="arrow-hint">
            <div className="tool-hint">点击地图添加箭头</div>
          </div>
        )}
      </div>

      {/* 简化提示 */}
      <div className="section">
        <div className="usage-tips">
          <h4>📖 使用说明</h4>
          <ul>
            <li>🗺️ <strong>上传 KML</strong>：选择您的行程文件</li>
            <li>🎥 <strong>设置关键帧</strong>：使用右上角相机面板</li>
            <li>⏯️ <strong>编辑动画</strong>：使用底部时间轴编辑器</li>
            <li>🎬 <strong>播放预览</strong>：在时间轴中播放相机动画</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

export default ControlPanel