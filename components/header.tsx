import React, { ReactNode } from "react"

type HeaderProps = {
  children: ReactNode
}

const Header: React.FC<HeaderProps> = ({ children }) => {
  return (
    <header className="sticky top-0 z-10 h-(--header-height) border-b-2 border-b-accent-foreground bg-background">
      {children}
    </header>
  )
}

export { Header }
