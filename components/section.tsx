import React, { ReactNode } from "react"

type SectionProps = {
  id?: string;
  background: ReactNode;
  children: ReactNode;
}

const Section: React.FC<SectionProps> = ({ id, background, children }) => {
  return (
    <>
      {id && <div id={id} />}
      <section className="sticky top-(--header-height) h-[calc(100svh-var(--header-height))] overflow-clip">
        {background}
        <div className="h-full overflow-y-auto p-4">{children}</div>
      </section>
    </>
  )
}

export { Section };