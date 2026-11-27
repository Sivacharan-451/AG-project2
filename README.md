# 🇮🇳 Bharat / India — Interactive Geospatial Map Explorer

An attractive, interactive frontend web application for exploring India's map, state boundaries, major metropolitan cities, and iconic heritage monuments.

---

## ✨ Features

- **🗺️ Complete Interactive Map of India**:
  - Accurate boundaries for all **28 States** and **8 Union Territories**.
  - Interactive polygon hover with boundary neon glow effects and floating metadata tooltips.
  - Smooth pan & zoom animations when selecting states.

- **🎨 Modern Glassmorphic UI & Theme Modes**:
  - **Dark Luxe** (default) with deep charcoal tones and glowing neon accents.
  - **Clean Light** mode with crisp typography.
  - High-precision Ashoka Chakra animation in header.
  - Translucent glassmorphic control surfaces with backdrop blur.

- **🌐 Multiple Basemap Styles**:
  - **Dark Luxe**: CartoDB Dark Matter
  - **Explorer**: CartoDB Voyager
  - **Light**: CartoDB Positron
  - **Satellite**: Esri World Imagery (high-resolution satellite view)

- **📍 Interactive Layers & Points of Interest (POIs)**:
  - **Major Metros**: Pulsing radar beacons for 14 major cities (Delhi, Mumbai, Bengaluru, Kolkata, Chennai, Hyderabad, etc.).
  - **Iconic Monuments**: Golden badges for world wonders & heritage sites (Taj Mahal, Golden Temple, Statue of Unity, Hawa Mahal, Konark Sun Temple, etc.).
  - Toggle layer visibility on/off anytime.

- **📑 Detailed State Profile Drawer**:
  - Capital city, population, land area, official languages.
  - Animated Literacy Rate progress gauge.
  - Regional geography and landscape description.
  - Top attractions and clickable landmark tags.
  - Famous regional cuisine and delicacies.
  - One-click **"Copy Summary"** and **"Focus State"** actions.

- **🔍 Smart Search & Regional Filters**:
  - Real-time search across state names, capitals, and landmarks.
  - Zone filters: **Northern**, **Southern**, **Western**, **Eastern**, **Central**, **North-Eastern**, and **Union Territories**.
  - Bottom quick-jump carousel for instant navigation.
  - Live GPS cursor coordinates display.

---

## 🚀 How to Run

### Method 1: Instant Direct Launch (No installation required)
Simply double-click `index.html` in Windows Explorer or open it in any modern browser:
```
c:\Users\chara\Desktop\basic\index.html
```

### Method 2: Local HTTP Server (Python)
```bash
python -m http.server 3000
```
Then visit [http://localhost:3000](http://localhost:3000) in your browser.

### Method 3: Node / npx
```bash
npm start
```
or
```bash
npx serve .
```

---

## 📁 File Structure

```
basic/
├── index.html              # Main HTML5 layout & floating glassmorphic panels
├── style.css               # Styling, animations, themes, and Leaflet overrides
├── app.js                  # Map logic, GeoJSON styling, events & interactions
├── data/
│   ├── india_states.js     # Optimized GeoJSON boundaries (zero CORS block)
│   ├── india_states.geojson# Standard GeoJSON format
│   └── states_data.js      # Metadata for all 36 States/UTs, cities & monuments
├── package.json            # Node configuration & start script
└── README.md               # Documentation
```
