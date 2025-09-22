import { useEffect, useRef, useState } from 'react'
import * as Cesium from 'cesium'

export const useCesiumViewer = (containerId: string) => {
  const viewerRef = useRef<Cesium.Viewer | null>(null)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    // 🎉 使用您的个人 Cesium Ion 访问令牌！
    Cesium.Ion.defaultAccessToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiJhNGJkZTg2ZS0zYmY3LTQxZjAtYmRjOS0zNGVmOTMyMDNmNTYiLCJpZCI6MzQzNjYxLCJpYXQiOjE3NTg1NjU5Mzh9.SwlH3qJ2rdQglS_ARgPG73ca279YhO9OixX1JYdtcIo'

    if (!viewerRef.current) {
      // 创建高质量地形提供者（免费！）
      let terrainProvider
      try {
        terrainProvider = Cesium.createWorldTerrain({
          requestWaterMask: true,     // 水体遮罩，让海洋更真实
          requestVertexNormals: true  // 顶点法线，让光照更真实
        })
      } catch (error) {
        console.warn('无法加载 Cesium World Terrain，使用椭球体地形:', error)
        terrainProvider = new Cesium.EllipsoidTerrainProvider()
      }

      // 初始化 Cesium viewer
      const viewer = new Cesium.Viewer(containerId, {
        terrainProvider: terrainProvider,
        homeButton: false,
        sceneModePicker: false,
        baseLayerPicker: false,
        navigationHelpButton: false,
        animation: false,
        timeline: false,
        fullscreenButton: false,
        vrButton: false,
        geocoder: false,
        infoBox: false,
        selectionIndicator: false,
        shouldAnimate: true
      })

      // 配置场景 - 让地形看起来更震撼！
      viewer.scene.globe.enableLighting = true
      viewer.scene.globe.dynamicAtmosphereLighting = true
      viewer.scene.globe.atmosphereLightIntensity = 20.0
      
      // 启用地形深度测试，让对象正确遮挡
      viewer.scene.globe.depthTestAgainstTerrain = true
      
      // 设置地形夸张系数，让山峰更壮观（让地形更明显！）
      viewer.scene.globe.terrainExaggeration = 2.0
      
      // 优化地形渲染质量
      viewer.scene.globe.maximumScreenSpaceError = 1.0

      // 设置初始视角 (冰岛 - 更低的高度以便看到地形)
      viewer.camera.setView({
        destination: Cesium.Cartesian3.fromDegrees(-19.0, 64.1, 50000), // 降低高度
        orientation: {
          heading: 0.0,
          pitch: -0.3, // 调整俯仰角
          roll: 0.0
        }
      })

      // 添加一个示例地形可视化 - 冰岛最高峰
      viewer.entities.add({
        position: Cesium.Cartesian3.fromDegrees(-16.6810, 64.4201, 2000), // 华纳达尔斯赫努克火山
        point: {
          pixelSize: 20,
          color: Cesium.Color.RED,
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 3,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND
        },
        label: {
          text: '冰岛最高峰 🏔️\n华纳达尔斯赫努克火山\n海拔 2110m',
          font: '12pt sans-serif',
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(0, -50),
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM
        }
      })

      viewerRef.current = viewer
      setIsReady(true)
    }

    return () => {
      if (viewerRef.current) {
        viewerRef.current.destroy()
        viewerRef.current = null
        setIsReady(false)
      }
    }
  }, [containerId])

  return {
    viewer: viewerRef.current,
    isReady
  }
}