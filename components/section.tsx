"use client"

import React, { ReactNode, useEffect, useRef } from "react"

type SectionProps = {
  id?: string
  background: ReactNode
  minHeight?: string
  children: ReactNode
}

const Section: React.FC<SectionProps> = ({
  id,
  background,
  minHeight = "min-h-[calc(100svh-var(--header-height))]",
  children,
}) => {
  const ref = useRef<HTMLElement>(null)

  // Sections taller than the screen scroll with the page and only stick once
  // their bottom edge is visible, which requires knowing their height.
  useEffect(() => {
    const section = ref.current
    if (!section) return
    const observer = new ResizeObserver(() => {
      section.style.setProperty(
        "--section-height",
        `${section.getBoundingClientRect().height}px`
      )
    })
    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  return (
    <>
      {id && <div id={id} />}
      <section
        ref={ref}
        className={`sticky top-[min(var(--header-height),calc(100svh-var(--section-height,0px)))] grid ${minHeight} grid-cols-[minmax(0,1fr)] overflow-clip`}
      >
        {background}
        <div className="flex flex-col justify-center px-4 py-12 md:py-16">
          {children}
        </div>
      </section>
    </>
  )
}

export { Section }
