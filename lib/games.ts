import {
  EpicGamesIcon,
  NintendoSwitchIcon,
  SteamIcon,
  WebLinkIcon,
} from "@/components/brand-icons"

export const stores = {
  steam: { label: "Steam", Icon: SteamIcon },
  epic: { label: "Epic Games Store", Icon: EpicGamesIcon },
  switch: { label: "Nintendo eShop", Icon: NintendoSwitchIcon },
  web: { label: "Website", Icon: WebLinkIcon },
}

export type Game = {
  name: string
  href?: string
  stores?: { store: keyof typeof stores; href: string }[]
}

export const games: Game[] = [
  {
    name: "TETR.IO",
    href: "https://tetr.io",
    stores: [{ store: "web", href: "https://tetr.io" }],
  },
  {
    name: "Tetris Effect: Connected",
    stores: [
      {
        store: "steam",
        href: "https://store.steampowered.com/app/1003590/Tetris_Effect_Connected/",
      },
      { store: "epic", href: "https://store.epicgames.com/p/tetris-effect" },
      {
        store: "switch",
        href: "https://www.nintendo.com/en-gb/Games/Nintendo-Switch-download-software/Tetris-Effect-Connected-2018258.html",
      },
    ],
  },
  {
    name: "Puyo Puyo Tetris 2",
    stores: [
      {
        store: "steam",
        href: "https://store.steampowered.com/app/1259790/Puyo_Puyo_Tetris_2/",
      },
    ],
  },
  {
    name: "Tetra eSports",
    href: "https://tetraesports.com",
    stores: [{ store: "web", href: "https://tetraesports.com" }],
  },
  {
    name: "Lumines Arise",
    stores: [
      {
        store: "steam",
        href: "https://store.steampowered.com/app/2370000/Lumines_Arise/",
      },
    ],
  },
  {
    name: "Panel Attack",
    href: "https://panelattack.com/",
    stores: [{ store: "web", href: "https://panelattack.com/" }],
  },
]
