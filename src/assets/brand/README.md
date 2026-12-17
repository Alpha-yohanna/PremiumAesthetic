# Brand assets

Drop the official Premium Skin files here. They are detected automatically
(see `src/config/brandAssets.js`) — no code changes needed.

| File name                         | Purpose                                             | Required |
| --------------------------------- | --------------------------------------------------- | -------- |
| `logo.svg` / `logo.png`           | Official logo (header, footer, favicon)             | Yes      |
| `logo-light.svg` / `.png`         | White/light version for the dark hero and footer    | Recommended |
| `hero.mp4` (or `hero.webm`)       | Homepage hero video                                 | Yes      |
| `hero-mobile.mp4`                 | Lighter / portrait cut for phones                   | Optional |
| `hero-poster.jpg` / `.webp`       | Still frame shown before the video plays            | Recommended |

Video tips: H.264 MP4, 1920×1080, no audio track, ideally under ~8 MB
(e.g. `ffmpeg -i in.mp4 -an -vcodec libx264 -crf 28 -preset slow -vf scale=1920:-2 -movflags +faststart hero.mp4`).
