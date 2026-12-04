# Starlight & Velvet — Master Engineering & Design Blueprint

## 1. Product Vision
A private, multi-user personal writing workspace disguised as a luxury, modern 3D interactive book.
- **Landing Experience:** A massive, studio-lit 3D hardcover book floating over a deep starry backdrop. Clicking the book (or the sleek "Open Book" button) triggers a smooth 3D opening + rapid curved page-flip animation that seamlessly crossfades into an interactive, razor-sharp 2-page React workspace.
- **Privacy:** Strictly private user vaults (like personal Microsoft Word / Notion accounts). Users log in and only ever see their own stories, characters, and plot charts.
- **Budget:** ₹0 / 100% free & open-source tech stack.

## 2. Tech Stack (Strict — Do Not Substitute)
- **Framework:** React 18 + Vite + TypeScript + Tailwind CSS
- **3D & Motion:** `three`, `@types/three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, `postprocessing`, `gsap`, `framer-motion`
- **Icons:** `lucide-react`
- **Writing Editor:** `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-placeholder`, `@tiptap/extension-character-count`, `@tiptap/extension-underline`, `@tiptap/extension-text-align`
- **Drag & Drop:** `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`
- **Plot Chart:** `@xyflow/react`
- **Exporting:** `docx`, `jspdf`, `file-saver`
- **Backend (Auth, DB, Storage):** `@supabase/supabase-js` (Free Tier)
- **State Management:** `zustand`

## 3. Visual Identity & 3-Theme Engine
Every UI component must use CSS custom properties (`var(--bg-canvas)`, `var(--surface-page)`, etc.) so switching themes updates the entire app instantly.

### Theme A: Starlight Purple (Default)
- Deep Midnight Canvas: `#090514`
- Dark Plum Surface: `#160D29`
- Royal Aubergine Elevated: `#241542`
- Electric Amethyst Accent: `#7C3AED`
- Dusty Lavender Soft Accent: `#C4B5FD`
- Starlight Text & Multi-Shape Stars: `#FFFFFF` (4-point ✦, 6-point ✶, pinprick dots, subtle shooting stars at 15–30% opacity)
- Muted Text: `#A79BBF`

### Theme B: Book Lover Parchment
- Deep Forest/Espresso Canvas: `#0E1A18`
- Warm Parchment Page: `#F4EBD9`
- Aged Paper Accent: `#E6D7BC`
- Antique Gold Accent: `#C89B3C`
- Ink Text: `#231A14`
- Muted Ink: `#6B5B4B`

### Theme C: Modern Midnight Teal
- Abyssal Slate Canvas: `#060D14`
- Deep Ocean Surface: `#0D1B2A`
- Cyan-Violet Accent: `#2DD4BF` / `#8B5CF6`
- Crisp White Text: `#F8FAFC`
- Muted Text: `#94A3B8`

## 4. Folder Structure
```text
src/
├── components/
│   ├── book3d/          # Three.js 3D Book, CurvedPages, Starfield, Lighting, BookScene
│   ├── layout/          # BookSpread, RibbonTabs, TopBar, ThemeSwitcher, MobileFallback
│   ├── auth/            # BookClaspAuthModal (Login / Sign Up)
│   ├── library/         # StoryGrid, StoryCard, StoryModal, StoryOverview
│   ├── studio/          # TiptapEditor, ChapterSidebar, FocusMode, SnapshotDrawer, ExportMenu
│   ├── characters/      # CharacterList, CharacterProfile, VisionBoardUploader, RelationshipTags
│   ├── constellation/   # ConstellationBoard, PlotNode, PlotEdge, ThreadLegend
│   └── extras/          # SplitScreenReference, ShootingStarScratchpad, WordGoalBar
├── lib/
│   ├── supabase.ts      # Supabase client
│   ├── sound.ts         # Procedural Web Audio API page-flip sound (no external mp3 needed)
│   └── exportUtils.ts   # .docx, .pdf, .txt export helpers
├── store/
│   └── useAppStore.ts   # Zustand store (bookState, activeTab, theme, activeStoryId, activeChapterId)
├── types/
│   └── database.ts      # Strict TypeScript interfaces matching Supabase schema
└── styles/
    └── themes.css       # CSS variables for all 3 themes + paper spine shadows + starfield animations
```

## 5. Engineering Rules
- **Zero External Broken Assets:** All 3D textures (leather grain, paper noise, gold/lavender foil embossing) must be generated procedurally via HTML5 CanvasTexture or shaders.
- **60fps Performance:** Dispose Three.js geometries/materials properly; unmount or pause the 3D WebGL loop (`frameloop="demand"` or hidden) once the 2-page React spread is active.
- **Strict TypeScript:** No `any` types. Run `npm run build` at the end of every phase and fix all errors before finishing.
