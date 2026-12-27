import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// Teaches tailwind-merge the depth levels from globals.css; without this it
// reads "shadow-raised" as a shadow colour and keeps both conflicting classes.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      shadow: ["sunken", "raised", "key", "floating", "top"],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
