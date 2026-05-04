import React, { useRef, useState } from "react"
import { motion } from "framer-motion"

interface MagneticButtonProps {
  children: React.ReactElement
  className?: string
  intensity?: number
}

export function MagneticButton({
  children,
  className = "",
  intensity = 0.4,
}: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ x: 0, y: 0 })

  const handleMouse = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return
    const { height, width, left, top } = ref.current.getBoundingClientRect()
    const middleX = e.clientX - (left + width / 2)
    const middleY = e.clientY - (top + height / 2)
    setPosition({ x: middleX * intensity, y: middleY * intensity })
  }

  const reset = () => setPosition({ x: 0, y: 0 })

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouse}
      onMouseLeave={reset}
      animate={{ x: position.x, y: position.y }}
      transition={{ type: "spring", stiffness: 350, damping: 25, mass: 0.5 }}
      style={{ display: "inline-block" }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
