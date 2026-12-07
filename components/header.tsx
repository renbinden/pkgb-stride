import React, { ReactNode } from "react"

type HeaderProps = {
  children: ReactNode;
}

const Header: React.FC<HeaderProps> = ({ children }) => {
  return (
    <header className="sticky top-0 z-10 h-20 md:h-48 bg-background border-b-2 border-b-accent-foreground">
      {children}
    </header>
  )
}

export { Header }