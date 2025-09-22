import * as Cesium from 'cesium'

export interface TerrainOption {
  id: string
  name: string
  description: string
  provider: () => Cesium.TerrainProvider
  isFree: boolean
  coverage: string
  resolution: string
}

export const terrainProviders: TerrainOption[] = [
  {
    id: 'cesium-world',
    name: 'Cesium World Terrain',
    description: '全球高质量地形数据，包含海底地形',
    provider: () => new Cesium.CesiumTerrainProvider({
      url: Cesium.IonResource.fromAssetId(1),
      requestWaterMask: true,
      requestVertexNormals: true
    }),
    isFree: true,
    coverage: '全球',
    resolution: '30米'
  },
  
  {
    id: 'ellipsoid',
    name: '椭球体地形',
    description: '平滑椭球体，适合海洋场景',
    provider: () => new Cesium.EllipsoidTerrainProvider(),
    isFree: true,
    coverage: '全球',
    resolution: '平滑'
  },

  // 以下是一些免费的地形数据源示例
  {
    id: 'aster-gdem',
    name: 'ASTER GDEM',
    description: 'NASA/METI 全球数字高程模型',
    provider: () => new Cesium.CesiumTerrainProvider({
      url: 'https://elevation3d.arcgis.com/arcgis/rest/services/WorldElevation3D/Terrain3D/ImageServer',
    }),
    isFree: true,
    coverage: '全球',
    resolution: '30米'
  },

  {
    id: 'srtm',
    name: 'SRTM 90m',
    description: 'NASA Shuttle Radar Topography Mission',
    provider: () => new Cesium.CesiumTerrainProvider({
      // 这是一个示例URL，实际使用时需要有效的服务端点
      url: 'https://cloud.sdfe.dk/tegola/data/skraaning'
    }),
    isFree: true,
    coverage: '全球（60°S - 60°N）',
    resolution: '90米'
  }
]

// 创建自定义地形提供者的工厂函数
export const createCustomTerrainProvider = (config: {
  url: string
  heightmapTerrainQuality?: number
  waterMask?: boolean
  vertexNormals?: boolean
}) => {
  return new Cesium.CesiumTerrainProvider({
    url: config.url,
    requestWaterMask: config.waterMask ?? true,
    requestVertexNormals: config.vertexNormals ?? true
  })
}

// 从本地DEM文件创建地形（需要预处理）
export const createHeightmapTerrain = (
  heightmapUrl: string,
  bounds: Cesium.Rectangle,
  width: number,
  height: number
) => {
  return new Cesium.HeightmapTerrainData({
    buffer: new ArrayBuffer(width * height * 4), // 实际应该从图像加载
    width: width,
    height: height,
    childTileMask: 0,
    structure: {
      heightScale: 1.0,
      heightOffset: 0.0,
      elementsPerHeight: 1,
      stride: 1,
      elementMultiplier: 256.0,
      isBigEndian: false
    }
  })
}

// 获取特定区域的最佳地形提供者
export const getBestTerrainForRegion = (longitude: number, latitude: number): TerrainOption => {
  // 根据地理位置返回最佳地形数据源
  
  // 冰岛区域 - 使用高质量地形
  if (longitude >= -25 && longitude <= -13 && latitude >= 63 && latitude <= 67) {
    return terrainProviders[0] // Cesium World Terrain
  }
  
  // 其他区域
  return terrainProviders[0] // 默认使用 Cesium World Terrain
}