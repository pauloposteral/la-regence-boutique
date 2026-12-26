import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";
import plugin from "tailwindcss/plugin";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        display: ['"La Regence Cartaz"', 'Impact', '"Arial Narrow"', 'sans-serif'],
        body: ['"Outfit"', 'system-ui', 'sans-serif'],
        accent: ['"La Regence Cartaz"', 'Impact', '"Arial Narrow"', 'sans-serif'],
        // WHY: prices use the text face with tabular figures; a code font made them look like a receipt.
        mono: ['"Outfit"', 'system-ui', 'sans-serif'],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        gold: {
          ink: "hsl(var(--gold-ink))",
          DEFAULT: "hsl(var(--gold))",
          light: "hsl(var(--gold-light))",
          dark: "hsl(var(--gold-dark))",
        },
        plum: { DEFAULT: "hsl(var(--plum) / <alpha-value>)", soft: "hsl(var(--plum-soft) / <alpha-value>)" },
        marigold: { DEFAULT: "hsl(var(--marigold) / <alpha-value>)", soft: "hsl(var(--marigold-soft) / <alpha-value>)" },
        cherry: { DEFAULT: "hsl(var(--cherry) / <alpha-value>)", soft: "hsl(var(--cherry-soft) / <alpha-value>)" },
        leaf: { DEFAULT: "hsl(var(--leaf) / <alpha-value>)", soft: "hsl(var(--leaf-soft) / <alpha-value>)" },
        label: "hsl(var(--label) / <alpha-value>)",
        paper: "hsl(var(--paper) / <alpha-value>)",
        photo: "hsl(var(--photo))",
        scrim: "hsl(var(--scrim))",
        cream: {
          50: "hsl(40 35% 99%)",
          100: "hsl(37 33% 97%)",
          200: "hsl(36 30% 94%)",
          300: "hsl(37 26% 91%)",
          400: "hsl(36 24% 87%)",
          500: "hsl(34 22% 80%)",
          600: "hsl(33 18% 68%)",
          700: "hsl(30 16% 48%)",
          800: "hsl(30 24% 36%)",
          900: "hsl(30 28% 15%)",
          DEFAULT: "hsl(var(--cream))",
          dark: "hsl(var(--cream-dark))",
        },
        espresso: {
          DEFAULT: "hsl(var(--espresso))",
          light: "hsl(var(--espresso-light))",
        },
        brown: {
          light: "hsl(30 20% 48%)",
          DEFAULT: "hsl(18 18% 28%)",
          dark: "hsl(345 18% 17%)",
          deep: "hsl(290 28% 9%)",
        },
        mocha: "hsl(var(--mocha))",
        latte: "hsl(var(--latte))",
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(20px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in-right": {
          from: { opacity: "0", transform: "translateX(40px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        "pulse-gold": {
          "0%, 100%": { boxShadow: "0 0 0 0 hsl(var(--gold) / 0.4)" },
          "50%": { boxShadow: "0 0 0 8px hsl(var(--gold) / 0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.6s ease-out forwards",
        "slide-in-right": "slide-in-right 0.5s ease-out forwards",
        "pulse-gold": "pulse-gold 2s ease-in-out infinite",
        shimmer: "shimmer 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [
    animate,
    // Phones by the height that the browser leaves free. `low:` is the iPhone SE in Safari (375 by 548);
    // `mid:` also takes the iPhone 12 to 16 (390 by 664) and the small Android, where a tall photo no longer fits beside the words.
    // WHY `:root &`: Tailwind prints the screen variants after these, and here they have to win over `max-lg:`.
    plugin(({ addVariant }) => {
      addVariant("mid", "@media (max-width: 1023px) and (max-height: 720px) { :root & }");
      addVariant("low", "@media (max-width: 1023px) and (max-height: 610px) { :root & }");
    }),
  ],
} satisfies Config;
