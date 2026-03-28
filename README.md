# FloorCraft

An AI-powered interior design and floor planning app built with React. Draw rooms in 2D, visualize them in 3D, generate mood boards, track budgets, and get AI design suggestions — all in the browser.

## Features

- **2D Canvas Editor** — Draw and arrange rooms, walls, and furniture on an interactive canvas
- **3D Viewer** — Switch to a real-time 3D view of your floor plan
- **Walkthrough Mode** — First-person walkthrough of your designed space
- **Mood Board** — Generate and organize visual inspiration for your design
- **Sun Simulation** — Visualize natural light based on room orientation
- **Budget Tracker** — Track estimated costs for furniture and materials
- **PDF Export** — Export your floor plan as a PDF
- **AI Design Assistant** — Get design suggestions powered by Claude AI

## Tech Stack

- **React 19** with Vite
- **react-konva** — 2D canvas drawing
- **Three.js** + **@react-three/fiber** + **@react-three/drei** — 3D rendering
- **Zustand** — state management
- **Tailwind CSS** — styling
- **Claude API** (Anthropic) — AI design suggestions
- **jsPDF** + **html2canvas** — PDF export
- **IndexedDB (idb)** — local storage persistence

## Getting Started

```bash
npm install
npm run dev
```

To use the AI features, you'll need an Anthropic API key from [console.anthropic.com](https://console.anthropic.com).

Create a `.env` file in the root:
```
VITE_ANTHROPIC_API_KEY=your_api_key_here
```
