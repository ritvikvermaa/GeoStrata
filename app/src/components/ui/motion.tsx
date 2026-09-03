import type { ReactNode } from 'react'
import { motion, type Variants } from 'motion/react'

/**
 * Shared motion primitives for the landing page. Wrap the page in
 * <MotionConfig reducedMotion="user"> so these all collapse to opacity-only
 * (or nothing) when the visitor asks for reduced motion.
 */

export const EASE = [0.22, 1, 0.36, 1] as const

/** Single element that fades + rises into view once it is scrolled to. */
export function Reveal({
  children,
  className,
  as = 'div',
  y = 24,
  delay = 0,
  once = true,
}: {
  children: ReactNode
  className?: string
  as?: 'div' | 'section' | 'span' | 'li' | 'h2' | 'p'
  y?: number
  delay?: number
  once?: boolean
}) {
  const Comp = motion[as]
  return (
    <Comp
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, margin: '0px 0px -12% 0px' }}
      transition={{ duration: 0.6, ease: EASE, delay }}
    >
      {children}
    </Comp>
  )
}

/** Container that reveals its <Item> children one after another. */
export function Stagger({
  children,
  className,
  gap = 0.09,
  delay = 0,
  once = true,
}: {
  children: ReactNode
  className?: string
  gap?: number
  delay?: number
  once?: boolean
}) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once, margin: '0px 0px -12% 0px' }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: gap, delayChildren: delay } },
      }}
    >
      {children}
    </motion.div>
  )
}

export const item: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } },
}

/** A child of <Stagger>. */
export function Item({
  children,
  className,
  as = 'div',
}: {
  children: ReactNode
  className?: string
  as?: 'div' | 'li' | 'span'
}) {
  const Comp = motion[as]
  return (
    <Comp className={className} variants={item}>
      {children}
    </Comp>
  )
}
