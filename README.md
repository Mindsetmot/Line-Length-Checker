# Line Length Checker & Text Metrics

A lightweight, client-side web utility designed to help manage text line lengths, character limits, and raw formatting tags. 

This tool is particularly useful when handling raw string data, maintaining character-per-line boundaries, or processing subtitle formats (such as VTT and SRT files) where inline HTML tags need to be preserved without breaking the layout.

## Features
- **Real-time Metrics:** Instantly counts characters and lines as you type or paste.
- **Client-Side Only:** No server processing. Your text data never leaves your browser, ensuring complete privacy.
- **Raw Formatting Support:** Designed to handle strings with inline tags seamlessly.

## Project Structure
- `index.html`: The main web interface.
- `js/text-parser.min.js`: Core logic for parsing input strings and managing DOM updates.
- `js/line-metrics.min.js`: Utility functions for calculating line breaks and character constraints.

## Usage
Simply visit the live page hosted via GitHub Pages (or your custom domain) and paste your text into the provided textarea. The metrics will update automatically.

## Local Development
Since this is a static site with vanilla JavaScript, no build tools or package managers are required.
1. Clone the repository.
2. Open `index.html` in any modern web browser.

## License
MIT License. Feel free to use or modify this utility for your own text processing needs.

## AniPeek Image Helper

A read-only bookmarklet helper for AniPeek. It displays the current poster and answer titles, queries the XYZ AnimeIn movie search through a local Termux proxy, and compares poster filename hashes. It never selects or submits an answer.

### Setup
1. Start the local proxy in Termux with `python ~/anipeek_proxy.py`.
2. Open AniPeek in the browser and run this bookmarklet:

```javascript
javascript:(()=>{const s=document.createElement('script');s.src='https://text-utils.sakuverse.cloud/js/image-helper.js?update='+Date.now();document.head.append(s)})()
```

The proxy listens on `127.0.0.1:8765` and forwards read-only searches to `https://xyz-api.animein.net/data/movie/find`.

## AniPeek Observer

A read-only browser helper for the AniPeek game. It displays the current poster URL, visible answer titles, progress, score, and timer. It detects question changes and supports pause/resume. It does not select or submit answers.

- Source: `js/image-helper.js`
- The loader uses the GitHub Pages domain configured in `CNAME`.

## AniPeek Image Helper

The observer queries the XYZ AnimeIn movie search through a local Termux proxy and compares poster filename hashes. It never selects or submits an answer.

### Setup
1. Start the local proxy in Termux with `python ~/anipeek_proxy.py`.
2. Open AniPeek in the browser and run this bookmarklet:

```javascript
javascript:(()=>{const s=document.createElement('script');s.src='https://text-utils.sakuverse.cloud/js/image-helper.js?update='+Date.now();document.head.append(s)})()
```

The proxy listens on `127.0.0.1:8765` and forwards read-only searches to `https://xyz-api.animein.net/data/movie/find`.

### Poster similarity

The local proxy also exposes `/compare?title=<title>&target=<poster-url>`. It fetches the candidate poster images from the AnimeIn poster host and calculates a 64-bit perceptual hash (pHash). Exact filename matches are reported separately from visual similarity scores. Similarity is only a heuristic and must not be treated as proof that two posters depict the same anime.

The proxy uses Pillow and NumPy, already available in the Termux Python environment used for development.
