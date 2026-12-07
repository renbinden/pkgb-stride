import React, { ReactNode } from "react"

type SectionProps = {
  background: ReactNode;
  children: ReactNode;
}

const Section: React.FC<SectionProps> = ({ background, children}) => {
  return (
    <section className="sticky top-0 h-svh overflow-hidden p-4">
      {background}
      {children}
    </section>
  )
}

export { Section };