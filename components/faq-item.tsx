"use client"

import { CaretDownIcon } from "@phosphor-icons/react"
import { ReactNode } from "react"

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"

function FaqItem({
  question,
  children,
}: {
  question: string
  children: ReactNode
}) {
  return (
    <Collapsible className="border-b last:border-b-0">
      <CollapsibleTrigger className="group/faq flex w-full items-center justify-between gap-4 py-3 text-left font-heading font-semibold">
        {question}
        <CaretDownIcon
          aria-hidden="true"
          className="shrink-0 transition-transform duration-300 group-aria-expanded/faq:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="flex flex-col gap-4 pb-4">
        {children}
      </CollapsibleContent>
    </Collapsible>
  )
}

export { FaqItem }
