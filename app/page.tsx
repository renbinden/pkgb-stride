import { Section } from "@/components/section"
import Image from "next/image"
import { Header } from "@/components/header"
import {
  NavigationMenu,
  NavigationMenuButtonLink,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu"

export default function Page() {
  return (
    <>
      <Header>
        <div className="flex justify-center p-2">
          <Image
            src="/stride2027.png"
            alt="Stride logo"
            width={410}
            height={112}
          />
        </div>
        <div className="flex justify-center p-2">
          <NavigationMenu>
            <NavigationMenuList>
              <NavigationMenuItem>
                <NavigationMenuButtonLink>Tickets</NavigationMenuButtonLink>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuButtonLink>Location</NavigationMenuButtonLink>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuTrigger>Schedule</NavigationMenuTrigger>
                <NavigationMenuContent>
                  <NavigationMenuLink>Friday</NavigationMenuLink>
                  <NavigationMenuLink>Saturday</NavigationMenuLink>
                  <NavigationMenuLink>Sunday</NavigationMenuLink>
                </NavigationMenuContent>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuTrigger>Rules &amp; Info</NavigationMenuTrigger>
                <NavigationMenuContent>
                  <NavigationMenuLink>TETR.IO Tetra League  Season 2 1v1</NavigationMenuLink>
                  <NavigationMenuLink>TETR.IO Zenith Tower</NavigationMenuLink>
                  <NavigationMenuLink>Tetris Effect: Connected</NavigationMenuLink>
                  <NavigationMenuLink>Puyo Puyo Tetris 2 Mixed</NavigationMenuLink>
                  <NavigationMenuLink>Puyo Versus</NavigationMenuLink>
                  <NavigationMenuLink>Tetra eSports</NavigationMenuLink>
                </NavigationMenuContent>
              </NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>
        </div>
      </Header>
      <Section
        background={<div className="absolute inset-0 -z-10 bg-background" />}
      >
        test
      </Section>
      <Section
        background={
          <div
            className="absolute -inset-1/2 -z-10 rotate-[-17deg] bg-repeat"
            style={{ backgroundImage: 'url("/background1.png")' }}
          />
        }
      >
        test
      </Section>
    </>
  )
}