import { useState, useCallback, useRef } from 'react'
import * as Cesium from 'cesium'
import { TimelineKeyframe } from '../types/timeline'

export interface KeyframeEditMode {
  isEditing: boolean
  editingKeyframeId: string | null
  previewPosition?: Cesium.Cartesian3
  previewOrientation?: {
    heading: number
    pitch: number
    roll: number
  }
}

export const useKeyframeEditor = (viewer: Cesium.Viewer | null) => {
  const [editMode, setEditMode] = useState<KeyframeEditMode>({
    isEditing: false,
    editingKeyframeId: null
  })
  
  const originalCameraState = useRef<{
    position: Cesium.Cartesian3
    orientation: { heading: number; pitch: number; roll: number }
  } | null>(null)
  
  const previewEntity = useRef<Cesium.Entity | null>(null)

  // 开始编辑关键帧
  const startEditingKeyframe = useCallback((keyframe: TimelineKeyframe) => {
    if (!viewer) return

    // 保存当前相机状态
    originalCameraState.current = {
      position: viewer.camera.position.clone(),
      orientation: {
        heading: viewer.camera.heading,
        pitch: viewer.camera.pitch,
        roll: viewer.camera.roll
      }
    }

    // 跳转到关键帧位置
    viewer.camera.setView({
      destination: keyframe.position,
      orientation: keyframe.orientation
    })

    // 创建可视化预览标记
    createPreviewVisualization(keyframe)

    setEditMode({
      isEditing: true,
      editingKeyframeId: keyframe.id,
      previewPosition: keyframe.position,
      previewOrientation: keyframe.orientation
    })

    // 显示编辑提示
    showEditingHint()
  }, [viewer])

  // 创建预览可视化
  const createPreviewVisualization = (keyframe: TimelineKeyframe) => {
    if (!viewer) return

    // 移除之前的预览实体
    if (previewEntity.current) {
      viewer.entities.remove(previewEntity.current)
    }

    // 创建相机预览标记
    previewEntity.current = viewer.entities.add({
      position: keyframe.position,
      model: {
        uri: createCameraModel(),
        scale: 50,
        color: Cesium.Color.YELLOW.withAlpha(0.8),
        silhouetteColor: Cesium.Color.YELLOW,
        silhouetteSize: 2
      },
      label: {
        text: `🎥 编辑中的关键帧\n${keyframe.name || `关键帧 ${keyframe.time}s`}`,
        font: '14pt sans-serif',
        fillColor: Cesium.Color.YELLOW,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 2,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        pixelOffset: new Cesium.Cartesian2(0, -100),
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        scaleByDistance: new Cesium.NearFarScalar(1000, 1.0, 50000, 0.5)
      }
    })

    // 添加视线方向指示器
    addViewDirectionIndicator(keyframe)
  }

  // 创建简单的相机模型
  const createCameraModel = () => {
    // 这里应该返回一个相机3D模型的URI
    // 为了简化，我们使用一个简单的几何体
    return 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify({
      // 简化的相机模型数据
      type: 'box',
      dimensions: { x: 2, y: 1, z: 1 }
    }))
  }

  // 添加视线方向指示器
  const addViewDirectionIndicator = (keyframe: TimelineKeyframe) => {
    if (!viewer || !previewEntity.current) return

    const camera = keyframe
    const position = keyframe.position
    
    // 计算视线方向
    const direction = Cesium.Cartesian3.fromSpherical(new Cesium.Spherical(
      keyframe.orientation.heading,
      keyframe.orientation.pitch,
      1000 // 视线长度
    ))

    const endPosition = Cesium.Cartesian3.add(position, direction, new Cesium.Cartesian3())

    // 添加视线指示线
    viewer.entities.add({
      id: 'viewDirection',
      polyline: {
        positions: [position, endPosition],
        width: 3,
        material: Cesium.Color.YELLOW.withAlpha(0.8),
        clampToGround: false
      }
    })
  }

  // 实时更新预览
  const updatePreview = useCallback(() => {
    if (!viewer || !editMode.isEditing) return

    const camera = viewer.camera
    const newPosition = camera.position.clone()
    const newOrientation = {
      heading: camera.heading,
      pitch: camera.pitch,
      roll: camera.roll
    }

    setEditMode(prev => ({
      ...prev,
      previewPosition: newPosition,
      previewOrientation: newOrientation
    }))

    // 更新预览实体位置
    if (previewEntity.current) {
      previewEntity.current.position = newPosition
      
      // 更新视线方向指示器
      const directionEntity = viewer.entities.getById('viewDirection')
      if (directionEntity) {
        const direction = Cesium.Cartesian3.fromSpherical(new Cesium.Spherical(
          newOrientation.heading,
          newOrientation.pitch,
          1000
        ))
        const endPosition = Cesium.Cartesian3.add(newPosition, direction, new Cesium.Cartesian3())
        
        directionEntity.polyline!.positions = [newPosition, endPosition]
      }
    }
  }, [viewer, editMode.isEditing])

  // 确认编辑
  const confirmEdit = useCallback((onUpdate: (keyframeId: string, newPosition: Cesium.Cartesian3, newOrientation: any) => void) => {
    if (!viewer || !editMode.isEditing || !editMode.editingKeyframeId) return

    const newPosition = viewer.camera.position.clone()
    const newOrientation = {
      heading: viewer.camera.heading,
      pitch: viewer.camera.pitch,
      roll: viewer.camera.roll
    }

    // 更新关键帧
    onUpdate(editMode.editingKeyframeId, newPosition, newOrientation)

    // 清理编辑模式
    cleanupEditMode()
    
    setEditMode({
      isEditing: false,
      editingKeyframeId: null
    })
  }, [viewer, editMode])

  // 取消编辑
  const cancelEdit = useCallback(() => {
    if (!viewer || !originalCameraState.current) return

    // 恢复原始相机位置
    viewer.camera.setView({
      destination: originalCameraState.current.position,
      orientation: originalCameraState.current.orientation
    })

    cleanupEditMode()
    
    setEditMode({
      isEditing: false,
      editingKeyframeId: null
    })
  }, [viewer])

  // 清理编辑模式
  const cleanupEditMode = () => {
    if (!viewer) return

    // 移除预览实体
    if (previewEntity.current) {
      viewer.entities.remove(previewEntity.current)
      previewEntity.current = null
    }

    // 移除视线指示器
    const directionEntity = viewer.entities.getById('viewDirection')
    if (directionEntity) {
      viewer.entities.remove(directionEntity)
    }

    // 清除编辑提示
    hideEditingHint()
  }

  // 显示编辑提示
  const showEditingHint = () => {
    // 可以在这里添加编辑提示UI
    console.log('进入关键帧编辑模式 - 使用鼠标调整相机位置和角度')
  }

  // 隐藏编辑提示
  const hideEditingHint = () => {
    // 可以在这里隐藏编辑提示UI
    console.log('退出关键帧编辑模式')
  }

  return {
    editMode,
    startEditingKeyframe,
    updatePreview,
    confirmEdit,
    cancelEdit,
    cleanupEditMode
  }
}