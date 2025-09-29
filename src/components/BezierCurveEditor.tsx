import React, { useRef, useEffect, useState, useCallback } from 'react'
import './BezierCurveEditor.css'

interface BezierPoint {
  x: number
  y: number
}

interface BezierCurveEditorProps {
  value: [number, number, number, number] // [x1, y1, x2, y2]
  onChange: (value: [number, number, number, number]) => void
  width?: number
  height?: number
  disabled?: boolean
}

const BezierCurveEditor: React.FC<BezierCurveEditorProps> = ({
  value,
  onChange,
  width = 200,
  height = 200,
  disabled = false
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDragging, setIsDragging] = useState<number | null>(null) // 0 for first control point, 1 for second
  const [controlPoints, setControlPoints] = useState<[BezierPoint, BezierPoint]>([
    { x: value[0], y: value[1] },
    { x: value[2], y: value[3] }
  ])

  // 将归一化坐标转换为画布坐标
  const normalizedToCanvas = useCallback((x: number, y: number): [number, number] => {
    const padding = 20
    const effectiveWidth = width - padding * 2
    const effectiveHeight = height - padding * 2
    return [
      padding + x * effectiveWidth,
      padding + (1 - y) * effectiveHeight // Y轴翻转
    ]
  }, [width, height])

  // 将画布坐标转换为归一化坐标
  const canvasToNormalized = useCallback((x: number, y: number): [number, number] => {
    const padding = 20
    const effectiveWidth = width - padding * 2
    const effectiveHeight = height - padding * 2
    return [
      Math.max(0, Math.min(1, (x - padding) / effectiveWidth)),
      Math.max(0, Math.min(1, 1 - (y - padding) / effectiveHeight)) // Y轴翻转
    ]
  }, [width, height])

  // 三次贝塞尔曲线计算
  const cubicBezier = useCallback((t: number, p0: number, p1: number, p2: number, p3: number): number => {
    const u = 1 - t
    return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3
  }, [])

  // 绘制贝塞尔曲线
  const drawCurve = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // 清空画布
    ctx.clearRect(0, 0, width, height)

    // 设置画布样式
    ctx.fillStyle = '#1a1a1a'
    ctx.fillRect(0, 0, width, height)

    const padding = 20
    const effectiveWidth = width - padding * 2
    const effectiveHeight = height - padding * 2

    // 绘制网格
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)'
    ctx.lineWidth = 1
    ctx.setLineDash([2, 2])

    // 垂直网格线
    for (let i = 1; i < 4; i++) {
      const x = padding + (i / 4) * effectiveWidth
      ctx.beginPath()
      ctx.moveTo(x, padding)
      ctx.lineTo(x, height - padding)
      ctx.stroke()
    }

    // 水平网格线
    for (let i = 1; i < 4; i++) {
      const y = padding + (i / 4) * effectiveHeight
      ctx.beginPath()
      ctx.moveTo(padding, y)
      ctx.lineTo(width - padding, y)
      ctx.stroke()
    }

    ctx.setLineDash([])

    // 绘制边框
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)'
    ctx.lineWidth = 1
    ctx.strokeRect(padding, padding, effectiveWidth, effectiveHeight)

    // 起点和终点
    const [startX, startY] = normalizedToCanvas(0, 0)
    const [endX, endY] = normalizedToCanvas(1, 1)
    const [cp1X, cp1Y] = normalizedToCanvas(controlPoints[0].x, controlPoints[0].y)
    const [cp2X, cp2Y] = normalizedToCanvas(controlPoints[1].x, controlPoints[1].y)

    // 绘制控制线
    ctx.strokeStyle = 'rgba(79, 195, 247, 0.5)'
    ctx.lineWidth = 1
    ctx.setLineDash([3, 3])

    ctx.beginPath()
    ctx.moveTo(startX, startY)
    ctx.lineTo(cp1X, cp1Y)
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(endX, endY)
    ctx.lineTo(cp2X, cp2Y)
    ctx.stroke()

    ctx.setLineDash([])

    // 绘制贝塞尔曲线
    ctx.strokeStyle = '#4fc3f7'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(startX, startY)

    for (let i = 0; i <= 100; i++) {
      const t = i / 100
      const x = cubicBezier(t, 0, controlPoints[0].x, controlPoints[1].x, 1)
      const y = cubicBezier(t, 0, controlPoints[0].y, controlPoints[1].y, 1)
      const [canvasX, canvasY] = normalizedToCanvas(x, y)
      ctx.lineTo(canvasX, canvasY)
    }
    ctx.stroke()

    // 绘制起点和终点
    ctx.fillStyle = '#4fc3f7'
    ctx.beginPath()
    ctx.arc(startX, startY, 4, 0, 2 * Math.PI)
    ctx.fill()

    ctx.beginPath()
    ctx.arc(endX, endY, 4, 0, 2 * Math.PI)
    ctx.fill()

    // 绘制控制点
    ctx.fillStyle = isDragging === 0 ? '#ff6b6b' : '#4fc3f7'
    ctx.beginPath()
    ctx.arc(cp1X, cp1Y, 6, 0, 2 * Math.PI)
    ctx.fill()

    ctx.fillStyle = isDragging === 1 ? '#ff6b6b' : '#4fc3f7'
    ctx.beginPath()
    ctx.arc(cp2X, cp2Y, 6, 0, 2 * Math.PI)
    ctx.fill()

    // 绘制控制点标签
    ctx.fillStyle = '#ffffff'
    ctx.font = '12px Arial'
    ctx.fillText('P1', cp1X + 10, cp1Y - 10)
    ctx.fillText('P2', cp2X + 10, cp2Y - 10)

  }, [width, height, controlPoints, isDragging, normalizedToCanvas, cubicBezier])

  // 处理鼠标按下
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (disabled) return

    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const mouseX = e.clientX - rect.left
    const mouseY = e.clientY - rect.top

    const [cp1X, cp1Y] = normalizedToCanvas(controlPoints[0].x, controlPoints[0].y)
    const [cp2X, cp2Y] = normalizedToCanvas(controlPoints[1].x, controlPoints[1].y)

    // 检查是否点击在控制点上
    const distance1 = Math.sqrt((mouseX - cp1X) ** 2 + (mouseY - cp1Y) ** 2)
    const distance2 = Math.sqrt((mouseX - cp2X) ** 2 + (mouseY - cp2Y) ** 2)

    if (distance1 <= 10) {
      setIsDragging(0)
    } else if (distance2 <= 10) {
      setIsDragging(1)
    }
  }, [disabled, controlPoints, normalizedToCanvas])

  // 处理鼠标移动
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDragging === null || disabled) return

    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const mouseX = e.clientX - rect.left
    const mouseY = e.clientY - rect.top

    const [normalizedX, normalizedY] = canvasToNormalized(mouseX, mouseY)

    const newControlPoints = [...controlPoints] as [BezierPoint, BezierPoint]
    newControlPoints[isDragging] = { x: normalizedX, y: normalizedY }

    setControlPoints(newControlPoints)
    onChange([newControlPoints[0].x, newControlPoints[0].y, newControlPoints[1].x, newControlPoints[1].y])
  }, [isDragging, disabled, controlPoints, canvasToNormalized, onChange])

  // 处理鼠标抬起
  const handleMouseUp = useCallback(() => {
    setIsDragging(null)
  }, [])

  // 监听全局鼠标事件
  useEffect(() => {
    if (isDragging !== null) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)

      return () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
      }
    }
  }, [isDragging, handleMouseMove, handleMouseUp])

  // 更新控制点当值改变时
  useEffect(() => {
    setControlPoints([
      { x: value[0], y: value[1] },
      { x: value[2], y: value[3] }
    ])
  }, [value])

  // 重绘曲线
  useEffect(() => {
    drawCurve()
  }, [drawCurve])

  return (
    <div className="bezier-curve-editor">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        onMouseDown={handleMouseDown}
        className={`bezier-canvas ${disabled ? 'disabled' : ''}`}
      />
      <div className="bezier-values">
        <span className="bezier-label">cubic-bezier(</span>
        <span className="bezier-value">{controlPoints[0].x.toFixed(2)}</span>,
        <span className="bezier-value">{controlPoints[0].y.toFixed(2)}</span>,
        <span className="bezier-value">{controlPoints[1].x.toFixed(2)}</span>,
        <span className="bezier-value">{controlPoints[1].y.toFixed(2)}</span>
        <span className="bezier-label">)</span>
      </div>
    </div>
  )
}

export default BezierCurveEditor