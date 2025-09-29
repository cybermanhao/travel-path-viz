import React, { useRef, useEffect } from 'react'
import { X, Play, Pause, Square, Palette, Settings, Zap, Brush } from 'lucide-react'
import * as Cesium from 'cesium'
import { PathAnimationSettings as AnimationSettings, LineEffectType } from './ControlPanel'
import './PathAnimationSettings.css'

interface PathAnimationSettingsProps {
  isOpen: boolean
  onClose: () => void
  settings: AnimationSettings
  onSettingsChange: (settings: AnimationSettings) => void
  onPreview?: (previewViewer?: Cesium.Viewer) => void
  onPause?: () => void
  onStop?: () => void
  animationName?: string
  isPreviewPlaying?: boolean
  previewProgress?: number
}

const PathAnimationSettings: React.FC<PathAnimationSettingsProps> = ({
  isOpen,
  onClose,
  settings,
  onSettingsChange,
  onPreview,
  onPause,
  onStop,
  animationName = '路径动画',
  isPreviewPlaying = false,
  previewProgress = 0
}) => {
  const previewViewerRef = useRef<HTMLDivElement>(null)
  const cesiumViewerRef = useRef<Cesium.Viewer | null>(null)

  // 初始化预览Cesium视窗
  useEffect(() => {
    if (isOpen && previewViewerRef.current && !cesiumViewerRef.current) {
      try {
        cesiumViewerRef.current = new Cesium.Viewer(previewViewerRef.current, {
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
          creditContainer: document.createElement('div'),
          // 移除地形和影像
          terrainProvider: undefined,
          imageryProvider: false
        })

        // 设置深色背景，移除地球
        cesiumViewerRef.current.scene.backgroundColor = Cesium.Color.fromCssColorString('#1a1a1a')
        cesiumViewerRef.current.scene.globe.show = false // 隐藏地球
        cesiumViewerRef.current.scene.skyBox.show = false // 隐藏天空盒
        cesiumViewerRef.current.scene.sun.show = false // 隐藏太阳
        cesiumViewerRef.current.scene.moon.show = false // 隐藏月亮
        cesiumViewerRef.current.scene.skyAtmosphere.show = false // 隐藏大气层

        console.log('设置面板预览窗口初始化完成 - 纯黑背景模式')
      } catch (error) {
        console.error('预览窗口初始化失败:', error)
      }
    }

    // 清理资源
    return () => {
      if (!isOpen && cesiumViewerRef.current) {
        cesiumViewerRef.current.destroy()
        cesiumViewerRef.current = null
      }
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleSettingChange = (key: keyof AnimationSettings, value: number | string | boolean) => {
    const newSettings = { ...settings, [key]: value }
    onSettingsChange(newSettings)
  }

  const presetColors = [
    { name: '青色', value: '#00FFFF' },
    { name: '红色', value: '#FF0000' },
    { name: '绿色', value: '#00FF00' },
    { name: '蓝色', value: '#0000FF' },
    { name: '黄色', value: '#FFFF00' },
    { name: '紫色', value: '#FF00FF' },
    { name: '橙色', value: '#FF8000' },
    { name: '白色', value: '#FFFFFF' }
  ]

  return (
    <div className="animation-settings-overlay">
      <div className="animation-settings-panel">
        {/* 头部 */}
        <div className="settings-header">
          <div className="header-title">
            <Settings size={20} />
            <h3>{animationName} 设置</h3>
          </div>
          <button onClick={onClose} className="close-btn">
            <X size={18} />
          </button>
        </div>

        {/* 设置内容 */}
        <div className="settings-content">
          {/* 基本设置 */}
          <div className="settings-section">
            <h4 className="section-title">
              <Zap size={16} />
              基本设置
            </h4>

            {/* 线宽设置 */}
            <div className="setting-group">
              <label>线宽: {settings.lineWidth}px</label>
              <input
                type="range"
                min="1"
                max="20"
                step="1"
                value={settings.lineWidth}
                onChange={(e) => handleSettingChange('lineWidth', Number(e.target.value))}
                className="range-input"
              />
              <div className="range-marks">
                <span>1px</span>
                <span>20px</span>
              </div>
            </div>


            {/* 动画时长设置 */}
            <div className="setting-group">
              <label>动画时长: {settings.duration}秒</label>
              <input
                type="range"
                min="5"
                max="120"
                step="5"
                value={settings.duration}
                onChange={(e) => handleSettingChange('duration', Number(e.target.value))}
                className="range-input"
              />
              <div className="range-marks">
                <span>5秒</span>
                <span>120秒</span>
              </div>
            </div>

            {/* 平滑模式设置 */}
            <div className="setting-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={settings.smoothMode}
                  onChange={(e) => handleSettingChange('smoothMode', e.target.checked)}
                  className="checkbox-input"
                />
                <span className="checkbox-text">平滑模式</span>
              </label>
              <div className="setting-description">
                启用平滑模式将创建连续的曲线轨迹，而不是离散的点连接
              </div>
            </div>

            {/* 线条特效设置 */}
            <div className="setting-group">
              <label>线条特效:</label>
              <select
                value={settings.lineEffect}
                onChange={(e) => handleSettingChange('lineEffect', e.target.value as LineEffectType)}
                className="select-input"
              >
                <option value="glow">发光效果</option>
                <option value="solid">实线</option>
                <option value="dashed">虚线</option>
                <option value="arrow">箭头线</option>
                <option value="gradient">渐变线</option>
              </select>
              <div className="setting-description">
                选择不同的线条视觉效果
              </div>
            </div>
          </div>

          {/* 特效设置 */}
          <div className="settings-section">
            <h4 className="section-title">
              <Brush size={16} />
              特效设置
            </h4>

            {/* 发光强度设置 - 仅在发光或渐变模式下显示 */}
            {(settings.lineEffect === 'glow' || settings.lineEffect === 'gradient') && (
              <div className="setting-group">
                <label>辉光强度: {(settings.glowIntensity * 100).toFixed(0)}%</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={settings.glowIntensity}
                  onChange={(e) => handleSettingChange('glowIntensity', Number(e.target.value))}
                  className="range-input"
                />
                <div className="range-marks">
                  <span>0%</span>
                  <span>100%</span>
                </div>
              </div>
            )}
          </div>

          {/* 颜色设置 */}
          <div className="settings-section">
            <h4 className="section-title">
              <Palette size={16} />
              颜色设置
            </h4>

            {/* 自定义颜色 */}
            <div className="setting-group">
              <label>自定义颜色:</label>
              <div className="color-picker-group">
                <input
                  type="color"
                  value={settings.color}
                  onChange={(e) => handleSettingChange('color', e.target.value)}
                  className="color-input"
                />
                <span className="color-value">{settings.color}</span>
              </div>
            </div>

            {/* 预设颜色 */}
            <div className="setting-group">
              <label>快速选择:</label>
              <div className="preset-colors">
                {presetColors.map(color => (
                  <button
                    key={color.value}
                    onClick={() => handleSettingChange('color', color.value)}
                    className={`preset-color ${settings.color === color.value ? 'active' : ''}`}
                    style={{ backgroundColor: color.value }}
                    title={color.name}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* 预览窗口 */}
          <div className="settings-section">
            <h4 className="section-title">
              <Play size={16} />
              预览窗口
              {isPreviewPlaying && (
                <div className="preview-status">
                  <div className="preview-indicator">
                    <div className="preview-dot" />
                    正在播放预览
                  </div>
                </div>
              )}
            </h4>

            <div className="preview-container">
              {/* Cesium预览窗口 */}
              <div
                ref={previewViewerRef}
                className="preview-viewer"
                style={{
                  width: '100%',
                  height: '200px',
                  backgroundColor: '#1a1a1a',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '4px'
                }}
              />

              {/* 预览进度条 */}
              {isPreviewPlaying && (
                <div className="preview-progress">
                  <div
                    className="preview-progress-bar"
                    style={{ width: `${previewProgress}%` }}
                  />
                  <div className="preview-progress-text">
                    {previewProgress.toFixed(1)}%
                  </div>
                </div>
              )}

              {/* 预览控制按钮 */}
              <div className="preview-controls">
                <button
                  onClick={isPreviewPlaying ? onPause : () => onPreview?.(cesiumViewerRef.current || undefined)}
                  className="preview-control-btn primary"
                  title={isPreviewPlaying ? "暂停预览" : "开始预览"}
                  disabled={!onPreview}
                >
                  {isPreviewPlaying ? <Pause size={16} /> : <Play size={16} />}
                  {isPreviewPlaying ? "暂停预览" : "开始预览"}
                </button>

                {isPreviewPlaying && onStop && (
                  <button
                    onClick={onStop}
                    className="preview-control-btn"
                    title="停止预览"
                  >
                    <Square size={16} />
                    停止
                  </button>
                )}
              </div>

              {/* 设置信息 */}
              <div className="preview-info">
                <div className="preview-info-grid">
                  <div className="preview-info-item">
                    <span>线宽:</span>
                    <strong>{settings.lineWidth}px</strong>
                  </div>
                  <div className="preview-info-item">
                    <span>辉光:</span>
                    <strong>{(settings.glowIntensity * 100).toFixed(0)}%</strong>
                  </div>
                  <div className="preview-info-item">
                    <span>时长:</span>
                    <strong>{settings.duration}秒</strong>
                  </div>
                  <div className="preview-info-item">
                    <span>颜色:</span>
                    <div className="color-info">
                      <span
                        className="color-preview"
                        style={{ backgroundColor: settings.color }}
                      />
                      <strong>{settings.color}</strong>
                    </div>
                  </div>
                  <div className="preview-info-item">
                    <span>模式:</span>
                    <strong>{settings.smoothMode ? '平滑曲线' : '离散连接'}</strong>
                  </div>
                  <div className="preview-info-item">
                    <span>特效:</span>
                    <strong>
                      {settings.lineEffect === 'glow' && '发光效果'}
                      {settings.lineEffect === 'solid' && '实线'}
                      {settings.lineEffect === 'dashed' && '虚线'}
                      {settings.lineEffect === 'arrow' && '箭头线'}
                      {settings.lineEffect === 'gradient' && '渐变线'}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 底部操作 */}
        <div className="settings-footer">
          <button
            onClick={onClose}
            className="btn btn-secondary"
          >
            完成设置
          </button>
        </div>
      </div>
    </div>
  )
}

export default PathAnimationSettings