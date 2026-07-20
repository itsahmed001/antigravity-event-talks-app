# BigQuery Release Notes Hub 🚀

A high-fidelity, real-time dashboard built using **Python Flask** and **plain vanilla HTML, CSS, and JavaScript** that fetches, parses, and organizes Google Cloud BigQuery release notes. It parses multi-topic daily entries into atomic, filterable updates and provides instant sharing capabilities to X (Twitter).

---

## 🛠️ Architecture & Core Features

1. **Intelligent RSS Parser (`app.py`)**:
   - Fetches the official feed from `https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`.
   - Utilizes standard library `xml.etree.ElementTree` and regular expressions to parse XML safely and quickly.
   - Automatically parses complex HTML in daily entries, splitting multi-note days (which combine features, announcements, security notices, etc.) into **atomic release updates**.
   - Filters and cleans HTML tags to generate a clean, markdown-formatted `plain_text` representation, ideal for search indexing and Twitter drafts.
   - Employs **in-memory caching** (10-minute lifetime) to ensure instantaneous page loads.

2. **Frontend Engine (`static/js/app.js`)**:
   - 100% vanilla JavaScript with zero third-party dependencies, minimizing load times.
   - Implements local keyword searching across dates, categories, and descriptions.
   - Provides instantaneous filter chips to isolate specific update types (`Feature`, `Security`, `Announcement`, `Change`, `Deprecation`).
   - Supports bi-directional date sorting (Newest/Oldest).
   - Manages state, loading skeletons, error fallbacks, and a countdown-based circular progress ring for character limits.

3. **Premium Visual System (`static/css/style.css` & `templates/index.html`)**:
   - Modern dark theme layout using premium deep space grays, subtle glassmorphic elements, and glowing neon accents.
   - Responsive CSS Grid layout with card components corresponding to parsed atomic release notes.
   - Dynamic hover micro-animations and status sync indicators.
   - Custom loading skeletons with pulse animations to simulate modern single-page apps.

4. **Twitter/X Integration & Sharing**:
   - Fully custom **Tweet Composer Modal** containing an interactive editor, real-time character limit countdown (280 characters), and an animated SVG progress ring.
   - Pre-populated tweet content including relevant emojis matching the category, truncated release note body text, hashtags (`#GoogleCloud`, `#BigQuery`), and direct source links.
   - Integrates **Twitter/X Web Intent API** to securely pass drafted text to a new browser window for posting.
   - Incorporates quick "Copy to Clipboard" fallback buttons for both the raw description and draft tweet.

---

## 📂 Project Directory Structure

```text
bq-releases-notes/
├── app.py                  # Flask Web Server & XML Parser
├── test_feed.py            # Diagnostic script to test feed parser
├── templates/
│   └── index.html          # Dashboard HTML Structure
└── static/
    ├── css/
    │   └── style.css       # Premium Dark-themed stylesheet
    └── js/
        └── app.js          # Controller logic (Search, Filters, Modals)
```

---

## 🚀 How to Run the Application

### 1. Prerequisites
Ensure you have Python 3 installed. Then, install Flask (if not already installed):
```bash
pip install Flask
```

### 2. Start the Server
Run the Flask server:
```bash
python app.py
```

### 3. Open the Dashboard
Open your web browser and navigate to:
```text
http://127.0.0.1:5000/
```

---

## 📖 How to Use the Application

- **Search**: Start typing in the search bar. Press `/` from anywhere on the page to instantly focus the search bar.
- **Filter**: Click on type filters (e.g., *Feature*, *Security*) to narrow down updates.
- **Refresh**: Click the **Refresh** button in the header to force-bypass the in-memory cache and fetch the very latest notes from the live Google Cloud feed. A loading spinner will indicate the process.
- **Share**:
  - Click the **X (Twitter)** button on any card to open the **Tweet Composer Modal**.
  - Review or edit the drafted text. The progress ring turns orange and then red if you approach or exceed 280 characters.
  - Click **Post to X** to tweet, or **Copy Text** to copy your draft to the clipboard.
- **Copy Text**: Click the **Copy** icon on any card to copy the raw text description. A green confirmation toast will notify you of success.
