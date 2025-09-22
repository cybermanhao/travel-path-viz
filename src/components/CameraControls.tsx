import React, { useState, useEffect } from 'react'
import { Camera, Eye, Target, RotateCw, Move, Maximize2, Edit3, Check, X } from 'lucide-react'
import * as Cesium from 'cesium'

interface CameraControlsProps {
  viewer: Cesium.Viewer | null
  onCameraChange?: (cameraInfo: CameraInfo) => void
  onAddKeyframe?: () => void
  editMode?: {
    isEditing: boolean
    editingKeyframeId: string | null
  }
  onConfirmEdit?: () => void
  onCancelEdit?: () => void
}

interface CameraInfo {
  position: {
    longitude: number
    latitude: number
    height: number
  }
  orientation: {
    heading: number
    pitch: number
    roll: number
  }
}

const CameraControls: React.FC<CameraControlsProps> = ({ 
  viewer, 
  onCameraChange, 
  onAddKeyframe, 
  editMode,
  onConfirmEdit,
  onCancelEdit 
}) => {
  const [cameraInfo, setCameraInfo] = useState<CameraInfo | null>(null)
  const [isExpanded, setIsExpanded] = useState(false)

  // 实时更新相机信息
  useEffect(() => {
    if (!viewer) return

    const updateCameraInfo = () => {
      const camera = viewer.camera
      const position = camera.position
      const cartographic = Cesium.Cartographic.fromCartesian(position)
      
      const info: CameraInfo = {
        position: {
          longitude: Cesium.Math.toDegrees(cartographic.longitude),
          latitude: Cesium.Math.toDegrees(cartographic.latitude),
          height: cartographic.height
        },
        orientation: {
          heading: Cesium.Math.toDegrees(camera.heading),
          pitch: Cesium.Math.toDegrees(camera.pitch),
          roll: Cesium.Math.toDegrees(camera.roll)
        }
      }
      
      setCameraInfo(info)
      onCameraChange?.(info)
    }

    // 监听相机变化
    const removeListener = viewer.camera.changed.addEventListener(updateCameraInfo)
    updateCameraInfo() // 初始更新

    return () => {
      removeListener()
    }
  }, [viewer, onCameraChange])

  // 格式化数值显示
  const formatNumber = (value: number, decimals: number = 2) => {
    return value.toFixed(decimals)
  }

  // 快速设置预设视角
  const setPresetView = (preset: string) => {
    if (!viewer) return

    const presets = {
      iceland_overview: {
        destination: Cesium.Cartesian3.fromDegrees(-19.0, 64.1, 300000),
        orientation: { heading: 0.0, pitch: -0.7, roll: 0.0 }
      },
      iceland_close: {
        destination: Cesium.Cartesian3.fromDegrees(-19.0, 64.1, 50000),
        orientation: { heading: 0.0, pitch: -0.3, roll: 0.0 }
      },
      reykjavik: {
        destination: Cesium.Cartesian3.fromDegrees(-21.8174, 64.1265, 5000),
        orientation: { heading: 0.0, pitch: -0.2, roll: 0.0 }
      },
      westfjords: {
        destination: Cesium.Cartesian3.fromDegrees(-23.5, 65.5, 20000),
        orientation: { heading: 0.0, pitch: -0.4, roll: 0.0 }
      }
    }

    viewer.camera.setView(presets[preset as keyof typeof presets])
  }

  // 微调相机位置
  const adjustCamera = (type: string, delta: number) => {
    if (!viewer || !cameraInfo) return

    const camera = viewer.camera
    
    switch (type) {
      case 'height':
        const currentPos = camera.position
        const cartographic = Cesium.Cartographic.fromCartesian(currentPos)
        const newHeight = Math.max(10, cartographic.height + delta)
        viewer.camera.setView({
          destination: Cesium.Cartesian3.fromDegrees(
            Cesium.Math.toDegrees(cartographic.longitude),
            Cesium.Math.toDegrees(cartographic.latitude),
            newHeight
          ),
          orientation: {
            heading: camera.heading,
            pitch: camera.pitch,
            roll: camera.roll
          }
        })
        break
        
      case 'heading':
        camera.setView({
          orientation: {
            heading: camera.heading + Cesium.Math.toRadians(delta),
            pitch: camera.pitch,
            roll: camera.roll
          }
        })
        break
        
      case 'pitch':
        const newPitch = Math.max(-Math.PI/2, Math.min(0, camera.pitch + Cesium.Math.toRadians(delta)))
        camera.setView({
          orientation: {
            heading: camera.heading,
            pitch: newPitch,
            roll: camera.roll
          }
        })
        break
    }
  }

  if (!cameraInfo) return null

  return (
    <div className={`camera-controls ${editMode?.isEditing ? 'editing-mode' : ''}`}>
      <div className="camera-header">
        <div className="camera-title">
          {editMode?.isEditing ? (
            <>
              <Edit3 size={16} />
              <span>编辑关键帧</span>
            </>
          ) : (
            <>
              <Camera size={16} />
              <span>相机控制</span>
            </>
          )}
        </div>
        {editMode?.isEditing ? (
          <div className="edit-actions">
            <button
              onClick={onCancelEdit}
              className="edit-btn cancel-btn"
              title="取消编辑"
            >
              <X size={14} />
            </button>
            <button
              onClick={onConfirmEdit}
              className="edit-btn confirm-btn"
              title="确认编辑"
            >
              <Check size={14} />
            </button>
          </div>
        ) : (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="expand-btn"
            title={isExpanded ? "收起" : "展开"}
          >
            <Maximize2 size={14} />
          </button>
        )}
      </div>

      {(isExpanded || editMode?.isEditing) && (
        <div className="camera-content">
          {/* 当前相机信息显示 */}
          <div className="camera-info">
            <div className="info-section">
              <h4><Move size={14} /> 位置</h4>
              <div className="info-grid">
                <div className="info-item">
                  <label>经度:</label>
                  <span>{formatNumber(cameraInfo.position.longitude, 4)}°</span>
                </div>
                <div className="info-item">
                  <label>纬度:</label>
                  <span>{formatNumber(cameraInfo.position.latitude, 4)}°</span>
                </div>
                <div className="info-item">
                  <label>高度:</label>
                  <span>{formatNumber(cameraInfo.position.height, 0)}m</span>
                </div>
              </div>
            </div>

            <div className="info-section">
              <h4><RotateCw size={14} /> 方向</h4>
              <div className="info-grid">
                <div className="info-item">
                  <label>航向:</label>
                  <span>{formatNumber(cameraInfo.orientation.heading, 1)}°</span>
                </div>
                <div className="info-item">
                  <label>俯仰:</label>
                  <span>{formatNumber(cameraInfo.orientation.pitch, 1)}°</span>
                </div>
                <div className="info-item">
                  <label>翻滚:</label>
                  <span>{formatNumber(cameraInfo.orientation.roll, 1)}°</span>
                </div>
              </div>
            </div>
          </div>

          {/* 预设视角 */}
          <div className="preset-views">
            <h4><Eye size={14} /> 预设视角</h4>
            <div className="preset-buttons">
              <button onClick={() => setPresetView('iceland_overview')} className="preset-btn">
                冰岛全景
              </button>
              <button onClick={() => setPresetView('iceland_close')} className="preset-btn">
                冰岛近景
              </button>
              <button onClick={() => setPresetView('reykjavik')} className="preset-btn">
                雷克雅未克
              </button>
              <button onClick={() => setPresetView('westfjords')} className="preset-btn">
                西峡湾
              </button>
            </div>
          </div>

          {/* 微调控制 */}
          <div className="fine-controls">
            <h4><Target size={14} /> 微调控制</h4>
            
            <div className="control-group">
              <label>高度调整:</label>
              <div className="control-buttons">
                <button onClick={() => adjustCamera('height', -1000)}>-1km</button>
                <button onClick={() => adjustCamera('height', -100)}>-100m</button>
                <button onClick={() => adjustCamera('height', 100)}>+100m</button>
                <button onClick={() => adjustCamera('height', 1000)}>+1km</button>
              </div>
            </div>

            <div className="control-group">
              <label>航向调整:</label>
              <div className="control-buttons">
                <button onClick={() => adjustCamera('heading', -45)}>-45°</button>
                <button onClick={() => adjustCamera('heading', -15)}>-15°</button>
                <button onClick={() => adjustCamera('heading', 15)}>+15°</button>
                <button onClick={() => adjustCamera('heading', 45)}>+45°</button>
              </div>
            </div>

            <div className="control-group">
              <label>俯仰调整:</label>
              <div className="control-buttons">
                <button onClick={() => adjustCamera('pitch', -15)}>向下</button>
                <button onClick={() => adjustCamera('pitch', -5)}>-5°</button>
                <button onClick={() => adjustCamera('pitch', 5)}>+5°</button>
                <button onClick={() => adjustCamera('pitch', 15)}>向上</button>
              </div>
            </div>
          </div>

          {/* 添加关键帧按钮 */}
          <div className="add-keyframe-section">
            <button
              onClick={onAddKeyframe}
              className="add-keyframe-btn"
              disabled={!onAddKeyframe}
            >
              <Camera size={16} />
              添加关键帧
            </button>
            <p className="keyframe-hint">在当前视角位置添加新的关键帧</p>
          </div>

          {/* 编辑模式特殊提示 */}
          {editMode?.isEditing && (
            <div className="edit-mode-tips">
              <h4>🎬 关键帧编辑模式</h4>
              <div className="edit-instructions">
                <p>正在编辑关键帧，使用地图操作调整相机位置：</p>
                <ul>
                  <li><strong>左键拖拽</strong>：平移视角</li>
                  <li><strong>右键拖拽</strong>：旋转视角</li>
                  <li><strong>滚轮</strong>：缩放距离</li>
                  <li><strong>中键拖拽</strong>：倾斜视角</li>
                  <li><strong>微调按钮</strong>：精确调整参数</li>
                </ul>
                <p className="confirm-hint">
                  调整完成后点击 <strong>✓ 确认</strong> 保存更改，或点击 <strong>✗ 取消</strong> 放弃编辑
                </p>
              </div>
            </div>
          )}

          {/* 操作提示 */}
          {!editMode?.isEditing && (
            <div className="camera-tips">
              <h4>💡 操作提示</h4>
              <ul>
                <li><strong>左键拖拽</strong>：平移视角</li>
                <li><strong>右键拖拽</strong>：旋转视角</li>
                <li><strong>滚轮</strong>：缩放距离</li>
                <li><strong>中键拖拽</strong>：倾斜视角</li>
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default CameraControls