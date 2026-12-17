# AI Usage - Nikita Van

## Tools Used

- Gemini

## Prompts Used

### feat(layout): add MainLayout component with Navbar and optional DrawerLayout
- **PR:** #124
- **Prompt:** "Can you provide two views with placeholder divs that would allow me to demonstrate the optional sidebar component in the DrawerLayout. Based on these two screenshots and the `MainLayout.jsx` file?"
- **Context Attached:**
  - Low-res screenshot of "Home Page with Search and Filters"
  - Low-res screenshot of "Property Details Page"
  - `MainLayout.jsx`
- **Usage:** Used the generated placeholder views strictly in the PR testing instructions for reviewers to visualize and interact with the sidebar component. Not included in the codebase

### Creating issues for Challenge: Implement a Map View for Property Listings
**Prompt:** "Can you separate this into three github issues:
- Integrate a mapping library (e.g., Leaflet or Google Maps) to display property locations on a map.
- Show property markers on the map based on their address or geolocation data."
**Usage:** This prompt was used to break down the map view feature into three structured and manageable GitHub issues, giving clear insight into what needed to be completed.

### Using openfreemap.org for customizing the map component base layer
**Prompt:** "I am installing leaflet maplibre-gl @maplibre/maplibre-gl-leaflet and this is the code that it tells me to use:
import * as L from 'leaflet'
import { maplibreGL } from '@maplibre/maplibre-gl-leaflet'
import { setWorkerUrl } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'leaflet/dist/leaflet.css'
import 'maplibre-gl/dist/maplibre-gl.css'

// Vite worker setup
setWorkerUrl(workerUrl)

const map = L.map('map').setView([52.517, 13.388], 10)
maplibreGL({ style: 'https://tiles.openfreemap.org/styles/liberty' }).addTo(map)

How do I use this in my react component?
"
**Usage:** I was not familiar with how to integrate the boilerplate code from https://openfreemap.org/quick_start/ into a React project, so I used this prompt to see how it would work inside the component that renders the map.

### Changing backend to convert addresses to coordinates using geopy package
**Prompt:** "I need to get coordinates for addresses using geopy, how can I integrate it into my backend?"
- **Context Attached:**
- `booking_app/models.py`
- `booking_app/serializers.py`

**Usage:** I was looking for a way to convert my property addresses and tack on coordinates using geopy through the backend. The response gave me ways to revise my `models.py` and `serializers.py` and provided me with a management command file.
