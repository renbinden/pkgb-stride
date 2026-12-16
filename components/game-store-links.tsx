import { cn } from "cn"

import { buttonVariants } from "@/components/ui/button"
import { stores, type Game } from "@/lib/games"

export function GameStoreLinks({
  game,
  className,
}: {
  game: Game
  className?: string
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {game.stores?.map(({ store, href }) => {
        const { label, Icon } = stores[store]
        return (
          <a
            key={store}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${game.name} on ${label}`}
            title={label}
            className={buttonVariants({
              variant: "outline",
              size: "icon-sm",
            })}
          >
            <Icon className="size-5" />
          </a>
        )
      })}
    </div>
  )
}
