import { useState, useCallback } from 'react'
import * as Cesium from 'cesium'
import { KMLData, PathPoint } from '../types'

export const useKMLLoader = (viewer: Cesium.Viewer | null) => {
  const [kmlData, setKmlData] = useState<KMLData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const parseKMLPath = (xmlDoc: Document): PathPoint[] => {
    const pathPoints: PathPoint[] = []
    const coordinates = xmlDoc.getElementsByTagName('coordinates')

    for (let i = 0; i < coordinates.length; i++) {
      const coordText = coordinates[i].textContent?.trim()
      if (coordText) {
        const points = coordText.split(/\s+/)
        for (const point of points) {
          const [lon, lat, alt] = point.split(',').map(Number)
          if (!isNaN(lon) && !isNaN(lat)) {
            pathPoints.push({
              longitude: lon,
              latitude: lat,
              altitude: alt || 0
            })
          }
        }
      }
    }

    return pathPoints
  }

  const loadKMLFile = useCallback(async (file: File) => {
    if (!viewer) {
      setError('Cesium viewer not ready')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      // 读取文件内容用于解析路径点
      const text = await file.text()
      const parser = new DOMParser()
      const xmlDoc = parser.parseFromString(text, 'text/xml')
      
      // 解析路径点
      const pathPoints = parseKMLPath(xmlDoc)
      
      // 加载 KML 数据源
      const dataSource = await Cesium.KmlDataSource.load(file)
      await viewer.dataSources.add(dataSource)
      
      // 飞到 KML 数据
      await viewer.flyTo(dataSource)
      
      const newKmlData: KMLData = {
        dataSource,
        pathPoints
      }
      
      setKmlData(newKmlData)
      console.log(`成功加载 KML 文件，包含 ${pathPoints.length} 个路径点`)
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '加载 KML 文件失败'
      setError(errorMessage)
      console.error('KML 加载错误:', err)
    } finally {
      setIsLoading(false)
    }
  }, [viewer])

  const clearKML = useCallback(() => {
    if (viewer && kmlData) {
      viewer.dataSources.remove(kmlData.dataSource)
      setKmlData(null)
    }
  }, [viewer, kmlData])

  return {
    kmlData,
    isLoading,
    error,
    loadKMLFile,
    clearKML
  }
}