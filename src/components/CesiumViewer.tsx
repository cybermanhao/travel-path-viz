import React, { useEffect } from 'react'
import { useCesiumViewer } from '../hooks/useCesiumViewer'

interface CesiumViewerProps {
  onViewerReady: (viewer: any) => void
}

const CesiumViewer: React.FC<CesiumViewerProps> = ({ onViewerReady }) => {
  const { viewer, isReady } = useCesiumViewer('cesiumContainer')

  useEffect(() => {
    if (isReady && viewer) {
      onViewerReady(viewer)
      
      // 禁用Cesium容器上的浏览器默认右键行为
      const cesiumContainer = document.getElementById('cesiumContainer')
      if (cesiumContainer) {
        const preventContextMenu = (e: MouseEvent) => {
          e.preventDefault()
          return false
        }
        
        const preventMouseNavigation = (e: MouseEvent) => {
          // 阻止鼠标前进后退导航
          if (e.button === 3 || e.button === 4) {
            e.preventDefault()
            return false
          }
        }
        
        cesiumContainer.addEventListener('contextmenu', preventContextMenu)
        cesiumContainer.addEventListener('mousedown', preventMouseNavigation)
        
        // 确保Cesium的相机控制不受影响
        // Cesium会自动处理右键拖拽，我们只需要防止浏览器的默认行为
        
        return () => {
          cesiumContainer.removeEventListener('contextmenu', preventContextMenu)
          cesiumContainer.removeEventListener('mousedown', preventMouseNavigation)
        }
      }
    }
  }, [isReady, viewer, onViewerReady])

  return (
    <div 
      id="cesiumContainer" 
      style={{ 
        width: '100%', 
        height: '100vh',
        position: 'relative'
      }}
    />
  )
}

export default CesiumViewer