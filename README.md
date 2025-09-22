# KML 行程动画制作工具

一个基于 Web 技术的 3D 地图可视化工具，使用 Cesium 实现从 KML 文件生成发光轨迹动画和关键帧相机运镜效果。

## 功能特性

### 🗺️ KML 文件支持
- 加载和解析 KML 文件
- 自动提取路径坐标数据
- 3D 地图可视化

### ✨ 发光轨迹动画
- 动态生成发光轨迹效果
- 可自定义动画时长和颜色
- 平滑的轨迹绘制动画
- 路径点标记显示

### 🎥 关键帧相机系统
- 添加和管理相机关键帧
- 平滑的相机运镜动画
- 可视化关键帧标记
- 自定义动画时长

### 🎛️ 直观的用户界面
- 现代化的控制面板
- 实时动画进度显示
- 响应式设计
- 中文界面

## 技术栈

- **前端框架**: React 18 + TypeScript
- **构建工具**: Vite
- **3D 引擎**: Cesium
- **UI 图标**: Lucide React
- **样式**: 原生 CSS

## 快速开始

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

访问 http://localhost:3000

### 构建生产版本

```bash
npm run build
```

### 预览生产版本

```bash
npm run preview
```

## 使用方法

1. **加载 KML 文件**
   - 点击「选择 KML 文件」按钮
   - 选择您的 KML 路径文件
   - 系统将自动解析并在 3D 地图上显示

2. **播放轨迹动画**
   - 在「轨迹动画」区域设置动画时长
   - 点击「播放轨迹」按钮开始动画
   - 观看发光轨迹的动态生成效果

3. **设置关键帧**
   - 在 3D 地图中调整到理想的相机视角
   - 点击「添加关键帧」保存当前视角
   - 重复此过程添加多个关键帧

4. **播放关键帧动画**
   - 设置关键帧动画时长
   - 点击「播放动画」开始相机运镜
   - 享受平滑的相机过渡效果

## 项目结构

```
src/
├── components/          # React 组件
│   ├── CesiumViewer.tsx # Cesium 3D 视图组件
│   └── ControlPanel.tsx # 控制面板组件
├── hooks/              # 自定义 React Hooks
│   ├── useCesiumViewer.ts    # Cesium 视图管理
│   ├── useKMLLoader.ts       # KML 文件加载
│   ├── useKeyframes.ts       # 关键帧管理
│   └── useTrailAnimation.ts  # 轨迹动画
├── types/              # TypeScript 类型定义
└── utils/              # 工具函数
```

## 主要功能模块

### KML 文件处理
- 支持标准 KML 格式
- 自动解析坐标数据
- 错误处理和用户反馈

### 轨迹动画系统
- 发光材质效果
- 分段动画绘制
- 可配置的动画参数

### 关键帧相机系统
- 相机位置和方向保存
- 平滑插值算法
- 可视化标记管理

## 开发指南

### 添加新功能

1. 在 `src/types/` 中定义相关类型
2. 在 `src/hooks/` 中实现业务逻辑
3. 在 `src/components/` 中创建 UI 组件
4. 在 `App.tsx` 中整合功能

### 自定义样式

编辑 `src/App.css` 文件来修改界面样式。项目使用原生 CSS 和 CSS 变量来保持灵活性。

## 浏览器兼容性

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

注意：由于使用了 WebGL 和现代 JavaScript 特性，不支持 IE 浏览器。

## 许可证

MIT License

## 贡献

欢迎提交 Issue 和 Pull Request！