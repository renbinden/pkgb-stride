"use client"

import { useState } from "react"
import Image from "next/image"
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

  const disableAutoplay = () => {
    const autoplay = api?.plugins().autoplay
    if (!autoplay) return
    // Embla re-inits plugins on resize, which would restart autoplay
    autoplay.options.playOnInit = false
    autoplay.stop()
  }

  return (
    <Carousel
      className="w-[min(100%,calc((100svh-var(--header-height)-2rem)*1.5))]"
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
      <CarouselPrevious
        variant="secondary"
        className="left-2"
        onClickCapture={disableAutoplay}
      />
      <CarouselNext
        variant="secondary"
        className="right-2"
        onClickCapture={disableAutoplay}
      />
    </Carousel>
  )
}
