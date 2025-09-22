import React from 'react'
import { Check, X, Eye, Move, RotateCw } from 'lucide-react'
import { KeyframeEditMode } from '../hooks/useKeyframeEditor'
import * as Cesium from 'cesium'
import './KeyframeEditDialog.css'

interface KeyframeEditDialogProps {
  editMode: KeyframeEditMode
  onConfirm: () => void
  onCancel: () => void
  currentPosition?: Cesium.Cartesian3
  currentOrientation?: {
    heading: number
    pitch: number
    roll: number
  }
}

const KeyframeEditDialog: React.FC<KeyframeEditDialogProps> = ({
  editMode,
  onConfirm,
  onCancel,
  currentPosition,
  currentOrientation
}) => {
  if (!editMode.isEditing) return null

  // 格式化坐标显示
  const formatCoordinate = (position?: Cesium.Cartesian3) => {
    if (!position) return { longitude: 0, latitude: 0, height: 0 }
    
    const cartographic = Cesium.Cartographic.fromCartesian(position)
    return {
      longitude: Cesium.Math.toDegrees(cartographic.longitude),
      latitude: Cesium.Math.toDegrees(cartographic.latitude),
      height: cartographic.height
    }
  }

  // 格式化角度显示
  const formatAngle = (radians: number) => {
    return Cesium.Math.toDegrees(radians).toFixed(1)
  }

  const coords = formatCoordinate(currentPosition)
  const orientation = currentOrientation

  return (
    <div className="keyframe-edit-overlay">
      <div className="keyframe-edit-dialog">
        <div className="edit-header">
          <h3>
            <Eye size={18} />
            关键帧相机设定
          </h3>
          <p>使用鼠标在地图上调整相机位置和角度</p>
        </div>

        <div className="edit-content">
          {/* 实时相机信息显示 */}
          <div className="camera-preview">
            <div className="preview-section">
              <h4>
                <Move size={16} />
                当前位置
              </h4>
              <div className="coord-grid">
                <div className="coord-item">
                  <label>经度:</label>
                  <span>{coords.longitude.toFixed(6)}°</span>
                </div>
                <div className="coord-item">
                  <label>纬度:</label>
                  <span>{coords.latitude.toFixed(6)}°</span>
                </div>
                <div className="coord-item">
                  <label>高度:</label>
                  <span>{coords.height.toFixed(0)}m</span>
                </div>
              </div>
            </div>

            {orientation && (
              <div className="preview-section">
                <h4>
                  <RotateCw size={16} />
                  相机角度
                </h4>
                <div className="coord-grid">
                  <div className="coord-item">
                    <label>航向:</label>
                    <span>{formatAngle(orientation.heading)}°</span>
                  </div>
                  <div className="coord-item">
                    <label>俯仰:</label>
                    <span>{formatAngle(orientation.pitch)}°</span>
                  </div>
                  <div className="coord-item">
                    <label>翻滚:</label>
                    <span>{formatAngle(orientation.roll)}°</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 操作提示 */}
          <div className="edit-instructions">
            <h4>📝 操作指南</h4>
            <ul>
              <li><strong>左键拖拽</strong>: 平移相机位置</li>
              <li><strong>右键拖拽</strong>: 旋转相机角度</li>
              <li><strong>滚轮</strong>: 调整相机高度</li>
              <li><strong>中键拖拽</strong>: 倾斜视角</li>
            </ul>
          </div>
        </div>

        <div className="edit-actions">
          <button 
            className="action-btn cancel-btn"
            onClick={onCancel}
          >
            <X size={16} />
            取消
          </button>
          <button 
            className="action-btn confirm-btn"
            onClick={onConfirm}
          >
            <Check size={16} />
            确认设定
          </button>
        </div>
      </div>
    </div>
  )
}

export default KeyframeEditDialog