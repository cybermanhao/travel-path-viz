import { useCallback } from 'react'
import * as Cesium from 'cesium'
import { PathPoint } from '../types'

export const useTerrainSampling = (viewer: Cesium.Viewer | null) => {
  
  // 采样地形高度的核心函数
  const sampleTerrainHeights = useCallback(async (pathPoints: PathPoint[]): Promise<PathPoint[]> => {
    if (!viewer || !pathPoints.length) {
      console.log('地形采样跳过：无viewer或路径点')
      return pathPoints
    }

    try {
      console.log(`开始地形采样，输入${pathPoints.length}个路径点`)

      // 转换为 Cesium 坐标格式
      const positions = pathPoints.map(point =>
        Cesium.Cartographic.fromDegrees(point.longitude, point.latitude)
      )

      // 使用 Cesium 的地形采样服务（免费！）
      const sampledPositions = await Cesium.sampleTerrain(
        viewer.terrainProvider,
        11, // 细节级别 (0-20, 越高越精确)
        positions
      )

      console.log(`地形采样完成，获得${sampledPositions.length}个采样点`)

      // 将结果转换回我们的格式
      const result = sampledPositions.map((pos, index) => ({
        longitude: Cesium.Math.toDegrees(pos.longitude),
        latitude: Cesium.Math.toDegrees(pos.latitude),
        altitude: pos.height || pathPoints[index].altitude || 0
      }))

      return result

    } catch (error) {
      console.warn('地形采样失败，使用原始高度:', error)
      return pathPoints
    }
  }, [viewer])

  // 创建地形跟随路径
  const createTerrainFollowingPath = useCallback(async (
    pathPoints: PathPoint[], 
    heightOffset: number = 100
  ): Promise<Cesium.Cartesian3[]> => {
    const sampledPoints = await sampleTerrainHeights(pathPoints)
    
    return sampledPoints.map(point => 
      Cesium.Cartesian3.fromDegrees(
        point.longitude,
        point.latitude,
        point.altitude + heightOffset // 在地形高度基础上添加偏移
      )
    )
  }, [sampleTerrainHeights])

  // 创建贴地路径（完全贴合地形）
  const createGroundPath = useCallback(async (pathPoints: PathPoint[]): Promise<Cesium.Cartesian3[]> => {
    const sampledPoints = await sampleTerrainHeights(pathPoints)
    
    return sampledPoints.map(point => 
      Cesium.Cartesian3.fromDegrees(
        point.longitude,
        point.latitude,
        point.altitude + 2 // 稍微高于地面以避免z-fighting
      )
    )
  }, [sampleTerrainHeights])

  // 创建地下路径（用于显示地质结构）
  const createUndergroundPath = useCallback(async (
    pathPoints: PathPoint[], 
    depthOffset: number = -500
  ): Promise<Cesium.Cartesian3[]> => {
    const sampledPoints = await sampleTerrainHeights(pathPoints)
    
    return sampledPoints.map(point => 
      Cesium.Cartesian3.fromDegrees(
        point.longitude,
        point.latitude,
        point.altitude + depthOffset // 负偏移创建地下路径
      )
    )
  }, [sampleTerrainHeights])

  // 获取路径的高度剖面数据
  const getElevationProfile = useCallback(async (pathPoints: PathPoint[]) => {
    const sampledPoints = await sampleTerrainHeights(pathPoints)
    
    return sampledPoints.map((point, index) => ({
      distance: index * 1000, // 简化的距离计算
      elevation: point.altitude,
      longitude: point.longitude,
      latitude: point.latitude
    }))
  }, [sampleTerrainHeights])

  return {
    sampleTerrainHeights,
    createTerrainFollowingPath,
    createGroundPath,
    createUndergroundPath,
    getElevationProfile
  }
}