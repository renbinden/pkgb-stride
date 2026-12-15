"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { cn } from "cn"
import { Card, CardContent } from "@/components/ui/card"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel"
import Autoplay from "embla-carousel-autoplay"

const carouselImages = [
  {
    src: "/carousel/1.jpg",
    alt: "Stride 2026 group photo",
    width: 2317,
    height: 1303,
  },
  {
    src: "/carousel/2.jpg",
    alt: "Stride 2026 Tetrio practice",
    width: 2039,
    height: 1359,
  },
  {
    src: "/carousel/3.jpg",
    alt: "Stride 2026 spectators",
    width: 2039,
    height: 1359,
  },
  {
    src: "/carousel/4.jpg",
    alt: "Soup and coherent laughing",
    width: 2039,
    height: 1359,
  },
  {
    src: "/carousel/5.jpg",
    alt: "Busy staff members",
    width: 2039,
    height: 1359,
  },
  {
    src: "/carousel/6.jpg",
    alt: "Afterparty goers",
    width: 1812,
    height: 1359,
  },
  {
    src: "/carousel/7.jpg",
    alt: "Spectators at an intense moment",
    width: 1812,
    height: 1359,
  },
  {
    src: "/carousel/8.jpg",
    alt: "Soup amazed at the presence of Plusle, Schoell and Minun",
    width: 1021,
    height: 1359,
  },
  {
    src: "/carousel/9.jpg",
    alt: "Stride 2025 group photo",
    width: 2039,
    height: 1359,
  },
  {
    src: "/carousel/10.jpg",
    alt: "Commentator panel",
    width: 2039,
    height: 1359,
  },
  {
    src: "/carousel/11.jpg",
    alt: "Lunch time",
    width: 2317,
    height: 1303,
  },
  {
    src: "/carousel/12.jpg",
    alt: "Mystery locked in on jstris",
    width: 2039,
    height: 1359,
  },
  {
    src: "/carousel/13.jpg",
    alt: "Plusle sitting on a camera",
    width: 2039,
    height: 1359,
  },
  {
    src: "/carousel/14.jpg",
    alt: "Players practicing",
    width: 2039,
    height: 1359,
  },
  {
    src: "/carousel/15.jpg",
    alt: "Kuromi and Miku sitting next to each other",
    width: 2039,
    height: 1359,
  },
  {
    src: "/carousel/16.jpg",
    alt: "Players discussing strategy",
    width: 1812,
    height: 1359,
  },
]

export function PhotoCarousel() {
  const [plugins] = useState(() => [Autoplay({ delay: 3000 })])
  const [api, setApi] = useState<CarouselApi>()
  const [selected, setSelected] = useState(0)

  useEffect(() => {
    if (!api) return
    const onSelect = () => setSelected(api.selectedScrollSnap())
    onSelect()
    api.on("select", onSelect).on("reInit", onSelect)
    return () => {
      api.off("select", onSelect).off("reInit", onSelect)
    }
  }, [api])

  const disableAutoplay = () => {
    const autoplay = api?.plugins().autoplay
    if (!autoplay) return
    autoplay.options.playOnInit = false
    autoplay.stop()
  }

  return (
    <Carousel
      className="flex w-[min(100cqw,150cqh)] flex-col gap-4"
      opts={{ loop: true }}
      plugins={plugins}
      setApi={setApi}
    >
      <CarouselContent>
        {carouselImages.map((image, index) => (
          <CarouselItem key={image.src}>
            <Card className="py-0">
              <CardContent className="relative aspect-3/2 p-0">
                <Image
                  src={image.src}
                  alt={image.alt}
                  width={image.width}
                  height={image.height}
                  sizes="100vw"
                  loading={index === 0 ? "eager" : "lazy"}
                  className="absolute inset-0 size-full object-contain"
                />
              </CardContent>
            </Card>
          </CarouselItem>
        ))}
      </CarouselContent>
      <div className="flex h-10 items-center justify-center gap-4 md:justify-between">
        <CarouselPrevious
          variant="outline"
          size="icon"
          className="static hidden bg-background md:inline-flex [&_svg]:size-4"
          onClickCapture={disableAutoplay}
        />
        <div className="flex gap-1.5">
          {carouselImages.map((image, index) => (
            <button
              key={image.src}
              type="button"
              aria-label={`Go to slide ${index + 1}`}
              aria-current={index === selected}
              className={cn(
                "h-1.5 transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                index === selected ? "w-5 bg-sidebar-primary" : "w-1.5 bg-input"
              )}
              onClick={() => {
                disableAutoplay()
                api?.scrollTo(index)
              }}
            />
          ))}
        </div>
        <CarouselNext
          variant="outline"
          size="icon"
          className="static hidden bg-background md:inline-flex [&_svg]:size-4"
          onClickCapture={disableAutoplay}
        />
      </div>
    </Carousel>
  )
}
