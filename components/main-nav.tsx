"use client"

import { CaretDownIcon, ListIcon, XIcon } from "@phosphor-icons/react"
import { cn } from "cn"
import * as React from "react"

import { Button, buttonVariants } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTrigger,
} from "@/components/ui/drawer"
import {
  NavigationMenu,
  NavigationMenuButtonLink,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu"
import { useEffect } from "react"

type NavLink = {
  label: string
  href?: string
}

type NavItem = NavLink & {
  children?: NavLink[]
}

const navItems: NavItem[] = [
  { label: "Tickets", href: "#tickets" },
  { label: "Location", href: "#location" },
  { label: "Schedule", href: "#schedule" },
  {
    label: "Rules & Info",
    children: [
      { label: "TETR.IO Tetra League Season 2 1v1", href: "#rules-tetrio-tl" },
      { label: "TETR.IO Zenith Tower", href: "#rules-zenith" },
      { label: "Tetris Effect: Connected", href: "#rules-tec" },
      { label: "Puyo Puyo Tetris 2 Mixed", href: "#rules-ppt2-mixed" },
      { label: "Puyo Versus", href: "#rules-ppt2-puyo" },
      { label: "Tetra eSports", href: "#rules-tetra" },
    ],
  },
]

function DesktopNav() {
  return (
    <div className="hidden justify-center p-2 md:flex">
      <NavigationMenu>
        <NavigationMenuList>
          {navItems.map((item) => (
            <NavigationMenuItem key={item.label}>
              {item.children ? (
                <>
                  <NavigationMenuTrigger>{item.label}</NavigationMenuTrigger>
                  <NavigationMenuContent>
                    {item.children.map((child) => (
                      <NavigationMenuLink key={child.label} href={child.href}>
                        {child.label}
                      </NavigationMenuLink>
                    ))}
                  </NavigationMenuContent>
                </>
              ) : (
                <NavigationMenuButtonLink href={item.href}>
                  {item.label}
                </NavigationMenuButtonLink>
              )}
            </NavigationMenuItem>
          ))}
        </NavigationMenuList>
      </NavigationMenu>
    </div>
  )
}

const mobileRowStyle =
  "h-auto min-h-11 w-full justify-between px-4 py-2.5 text-left text-sm whitespace-normal"

function MobileNavLink({
  label,
  href,
  className,
  onSelect,
}: NavLink & { className?: string; onSelect: () => void }) {
  const rowClassName = cn(mobileRowStyle, className)

  if (href) {
    return (
      <a
        href={href}
        onClick={onSelect}
        className={cn(buttonVariants({ variant: "ghost" }), rowClassName)}
      >
        {label}
      </a>
    )
  }

  return (
    <Button variant="ghost" className={rowClassName} onClick={onSelect}>
      {label}
    </Button>
  )
}

function MobileNav() {
  const [open, setOpen] = React.useState(false)
  const close = () => setOpen(false)

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 48rem)")
    const onChange = () => {
      if (desktop.matches) setOpen(false)
    }
    desktop.addEventListener("change", onChange)
    return () => desktop.removeEventListener("change", onChange)
  }, [])

  return (
    <div className="absolute top-1/2 left-2 -translate-y-1/2 md:hidden">
      <Drawer open={open} onOpenChange={setOpen} swipeDirection="left">
        <DrawerTrigger
          render={
            <Button variant="ghost" size="icon-lg" aria-label="Open menu" />
          }
        >
          <ListIcon className="size-6" />
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader className="flex-row items-center justify-end pb-2">
            <DrawerClose
              render={
                <Button
                  variant="ghost"
                  size="icon-lg"
                  aria-label="Close menu"
                />
              }
            >
              <XIcon className="size-6" />
            </DrawerClose>
          </DrawerHeader>
          <nav
            aria-label="Main"
            className="min-h-0 flex-1 overflow-y-auto px-4 pb-4"
          >
            <ul className="flex flex-col gap-1">
              {navItems.map((item) => (
                <li key={item.label}>
                  {item.children ? (
                    <Collapsible>
                      <CollapsibleTrigger
                        render={
                          <Button
                            variant="ghost"
                            className={cn(mobileRowStyle, "group/nav-group")}
                          />
                        }
                      >
                        {item.label}
                        <CaretDownIcon
                          aria-hidden="true"
                          className="transition-transform duration-300 group-aria-expanded/nav-group:rotate-180"
                        />
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <ul className="ml-4 border-l-2 border-primary">
                          {item.children.map((child) => (
                            <li key={child.label}>
                              <MobileNavLink
                                {...child}
                                onSelect={close}
                                className="font-normal tracking-normal normal-case"
                              />
                            </li>
                          ))}
                        </ul>
                      </CollapsibleContent>
                    </Collapsible>
                  ) : (
                    <MobileNavLink
                      label={item.label}
                      href={item.href}
                      onSelect={close}
                    />
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </DrawerContent>
      </Drawer>
    </div>
  )
}

export { DesktopNav, MobileNav }
