import { useState, useCallback } from 'react'
import * as Cesium from 'cesium'
import { terrainProviders, TerrainOption, createCustomTerrainProvider } from '../utils/terrainProviders'

export const useTerrainManager = (viewer: Cesium.Viewer | null) => {
  const [currentTerrain, setCurrentTerrain] = useState<TerrainOption>(terrainProviders[0])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 切换地形提供者
  const switchTerrain = useCallback(async (terrainOption: TerrainOption) => {
    if (!viewer) return

    setIsLoading(true)
    setError(null)

    try {
      const newProvider = terrainOption.provider()
      
      // 等待地形提供者准备就绪
      if ('readyPromise' in newProvider) {
        await (newProvider as any).readyPromise
      }

      // 切换地形
      viewer.terrainProvider = newProvider
      
      // 更新全局设置以匹配新地形
      viewer.scene.globe.depthTestAgainstTerrain = true
      
      setCurrentTerrain(terrainOption)
      console.log(`已切换到地形: ${terrainOption.name}`)
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '地形加载失败'
      setError(errorMessage)
      console.error('地形切换失败:', err)
    } finally {
      setIsLoading(false)
    }
  }, [viewer])

  // 从URL加载自定义地形
  const loadCustomTerrain = useCallback(async (url: string, name: string) => {
    if (!viewer) return

    setIsLoading(true)
    setError(null)

    try {
      const customProvider = createCustomTerrainProvider({
        url,
        waterMask: true,
        vertexNormals: true
      })

      await (customProvider as any).readyPromise
      viewer.terrainProvider = customProvider

      const customOption: TerrainOption = {
        id: 'custom',
        name: name || '自定义地形',
        description: '用户提供的地形数据',
        provider: () => customProvider,
        isFree: false,
        coverage: '自定义区域',
        resolution: '未知'
      }

      setCurrentTerrain(customOption)
      console.log('自定义地形加载成功')

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '自定义地形加载失败'
      setError(errorMessage)
      console.error('自定义地形加载失败:', err)
    } finally {
      setIsLoading(false)
    }
  }, [viewer])

  // 上传本地地形文件（需要预处理）
  const uploadTerrainFile = useCallback(async (file: File) => {
    if (!viewer) return

    setIsLoading(true)
    setError(null)

    try {
      // 这里需要根据文件类型进行不同处理
      const fileExtension = file.name.split('.').pop()?.toLowerCase()

      switch (fileExtension) {
        case 'tif':
        case 'tiff':
          // GeoTIFF 高程数据
          setError('GeoTIFF 格式需要服务器端处理，请联系开发者')
          break
          
        case 'dem':
          // DEM 文件
          setError('DEM 格式需要转换为 Cesium 地形瓦片')
          break
          
        case 'hgt':
          // SRTM HGT 文件
          setError('HGT 格式需要转换为 Cesium 地形瓦片')
          break
          
        default:
          setError('不支持的地形文件格式')
      }

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '地形文件处理失败'
      setError(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }, [viewer])

  // 获取当前位置的地形高度
  const getTerrainHeight = useCallback(async (longitude: number, latitude: number): Promise<number> => {
    if (!viewer) return 0

    try {
      const cartographic = Cesium.Cartographic.fromDegrees(longitude, latitude)
      const sampledPositions = await Cesium.sampleTerrain(
        viewer.terrainProvider,
        11,
        [cartographic]
      )
      
      return sampledPositions[0].height || 0
    } catch (error) {
      console.warn('获取地形高度失败:', error)
      return 0
    }
  }, [viewer])

  return {
    currentTerrain,
    availableTerrains: terrainProviders,
    isLoading,
    error,
    switchTerrain,
    loadCustomTerrain,
    uploadTerrainFile,
    getTerrainHeight
  }
}