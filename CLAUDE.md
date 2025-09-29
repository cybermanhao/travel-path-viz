# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

KML 行程动画制作工具 is a 3D geospatial visualization tool that creates animated glowing trails and cinematic camera movements from KML files using Cesium.js. The application features a professional timeline editor, keyframe-based camera controls, and sophisticated animation systems for creating flight path visualizations.

## Commands

### Development
```bash
npm run dev          # Start development server on port 3000
npm run build        # TypeScript compilation + Vite build
npm run lint         # ESLint with TypeScript support
npm run preview      # Preview production build
```

### Dependencies Management
```bash
npm install          # Install all dependencies
```

## Architecture

### Core Technology Stack
- **Frontend**: React 18 + TypeScript
- **3D Engine**: Cesium.js with custom terrain providers
- **Build Tool**: Vite with vite-plugin-cesium
- **Styling**: Native CSS with CSS variables

### Hook-Based Architecture
The application uses a sophisticated custom hooks architecture for state management:

#### Core Hooks
- `useCesiumViewer`: Manages Cesium viewer initialization with terrain providers and lighting
- `useKMLLoader`: Handles KML file parsing and path point extraction
- `useTimeline`: Professional timeline system with keyframe management and interpolation
- `useTrailAnimation`: Creates animated glowing trails with customizable materials
- `useKeyframes`: Legacy keyframe system (being migrated to timeline)
- `useKeyframeEditor`: Real-time keyframe editing with camera preview
- `useTerrainManager`: Terrain provider management and sampling

#### Data Flow
1. KML files are loaded and parsed into path points
2. Timeline keyframes capture camera positions with interpolation settings
3. Trail animations render glowing paths with Cesium materials
4. Camera movements are smoothly interpolated between keyframes

### Component Structure
- `App.tsx`: Main application orchestrating all hooks and components
- `CesiumViewer.tsx`: Cesium 3D viewer wrapper component
- `ControlPanel.tsx`: File upload and animation controls
- `Timeline.tsx`: Professional timeline editor with drag-and-drop keyframes
- `CameraControls.tsx`: Real-time camera manipulation and keyframe editing
- `KeyframeEditDialog.tsx`: Modal for editing keyframe properties

### Type System
- `types/index.ts`: Core interfaces for Keyframe, PathPoint, AnimationSettings, KMLData
- `types/timeline.ts`: Timeline-specific types including TimelineKeyframe, PlaybackState
- `types/videoTrack.ts`: Video track and composition types

### Key Features Implementation

#### Timeline System
The timeline uses a time-based keyframe system where:
- Keyframes are positioned at specific time points (seconds)
- Camera interpolation occurs between keyframes using Cesium's built-in interpolation
- Supports multiple easing functions and custom durations
- Real-time playback with scrubbing support

#### Animation System
Trail animations use Cesium's dynamic geometry:
- Progressive polyline creation with glowing materials
- Customizable colors, widths, and glow intensity
- Flight mode configurations for different animation styles
- Real-time progress tracking and control

#### Terrain Integration
Advanced terrain features:
- Cesium World Terrain with water masks and vertex normals
- Terrain exaggeration for dramatic mountain visualization
- Depth testing for proper occlusion
- Terrain sampling for accurate altitude placement

## Development Guidelines

### Adding New Features
1. Create types in `src/types/` for new data structures
2. Implement business logic as custom hooks in `src/hooks/`
3. Build UI components in `src/components/`
4. Integrate in `App.tsx` following existing patterns

### Cesium Integration
- Always check for viewer availability before Cesium operations
- Use Cesium's built-in interpolation for smooth animations
- Leverage Cesium's entity system for 3D markers and labels
- Follow Cesium's memory management patterns (destroy entities when done)

### State Management
- Use custom hooks for feature-specific state
- Pass viewer instance down to hooks that need Cesium access
- Maintain separation between UI state and 3D scene state
- Use React's built-in state management (no external stores)

### Performance Considerations
- Cesium chunks are separated in build configuration
- Dynamic imports for large Cesium operations
- Entity pooling for repeated 3D objects
- Efficient timeline rendering with virtualization

## Configuration Notes

### Vite Configuration
- Uses vite-plugin-cesium for proper Cesium.js integration
- Custom chunk splitting for optimal bundle sizes
- Development server configured for port 3000 with host access

### Cesium Token
The application uses a hardcoded Cesium Ion access token in `useCesiumViewer.ts` for terrain and imagery access.

### Browser Compatibility
Requires modern browsers with WebGL support (Chrome 80+, Firefox 75+, Safari 13+, Edge 80+).