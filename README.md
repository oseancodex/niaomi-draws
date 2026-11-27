# Coloring & Drawing Book (iPad Web App / PWA)

A kid-friendly coloring and drawing application modeled directly after Apple App Store's **Coloring & Drawing Book** (id6772065881). Runs full-screen on iPad without needing an Apple Developer Account or dealing with 7-day provisioning expirations.

---

### Features Matching the Reference App:
1. **Line Art Templates & Freehand:**
   - Pre-made line art coloring templates (Happy Dinosaur, Rocket in Space, Playful Puppy, Sea Turtle & Fish, Magic Castle & Rainbow).
   - Blank canvas for freehand drawing.
2. **Kid-Friendly Art Tools:**
   - **Crayon**: Textured waxy stroke mimicking real crayons.
   - **Paint**: Smooth fluid paintbrush.
   - **Marker**: Semi-translucent watercolor highlighter.
   - **Pencil**: Fine graphite pencil with pressure response.
   - **Rainbow Magic Brush**: Continuously shifts hues with sparkling star particles!
   - **Glow / Neon**: Glowing neon brush.
   - **Tap to Fill (Paint Bucket)**: High-performance 32-bit flood-fill algorithm that stays cleanly inside line art boundaries.
   - **Eraser**: Clean erasing with adjustable size.
3. **Apple Pencil & Multi-Touch Mastery:**
   - Hardware pressure sensitivity (`e.pressure`).
   - **Pencil Only Mode** toggle (`✏️`) for full palm rejection (rest your hand on the screen without triggering accidental marks).
   - High-frequency coalesced events (`e.getCoalescedEvents()`) for jitter-free, ultra-smooth strokes.
4. **Photo to Coloring Page Converter (📷 Photo Page):**
   - Import any photo or picture from your iPad camera roll or files.
   - Built-in Sobel edge detection instantly turns photos into high-contrast black-and-white coloring pages ready for tap-to-fill or brush coloring!
5. **Digital Sketchbook Portfolio:**
   - Automatically saves every drawing locally in IndexedDB.
   - Browse previous artworks, resume coloring, or export high-res PNG images to iPad Photos.
6. **Tactile Feedback:**
   - Procedural Web Audio API sound effects (brush strokes, fill pops, rainbow sparkles, ascending chimes).

---

### How to Run on Your iPad (No 7-Day Reloading Ever)

#### Option A: Quick Local Network Run (Mac to iPad)
1. In your terminal on your Mac, navigate to this folder and start a local server:
   ```bash
   cd "Coloring and Drawing Book"
   python3 -m http.server 8080
   ```
2. Find your Mac's local IP address (e.g. `192.168.1.50`).
3. On your iPad connected to the same Wi-Fi, open Safari and go to:
   ```
   http://192.168.1.50:8080
   ```
4. In Safari, tap the **Share** button (box with an arrow pointing up) and tap **Add to Home Screen**.
5. The app icon will appear on your iPad home screen. Tap it to launch full-screen! Thanks to the Service Worker (`sw.js`), it will work offline even when away from your Mac.

#### Option B: 100% Free Cloud Hosting (GitHub Pages / Cloudflare Pages)
1. Push this folder to a GitHub repository or drag-and-drop to Cloudflare Pages.
2. Visit the URL in Safari on your iPad and tap **Share → Add to Home Screen**.
3. It will stay on your iPad indefinitely with zero maintenance.
