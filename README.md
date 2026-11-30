# Vimal Ramu – Personal Website

Personal Page Development – Individual Assignment
Vimal A/L Ramu · Multimedia Technology, Year 3 · Universiti Malaysia Sabah Kampus Antarabangsa Labuan (UMSKAL)

A five-page personal website built with HTML, CSS and JavaScript.

| Page | File | What's on it |
|---|---|---|
| Homepage | `index.html` | Hero with a draggable lanyard ID badge, about me, skills, what I do, interest slingshot game, stats |
| My Biodata | `biodata.html` | Personal information, education, achievements and my weekly class **timetable** |
| My Portfolio | `portfolio.html` | Five projects with category filters, hover video previews and a details pop-up |
| My Video | `video.html` | My edited introduction **video** |
| Your Comments | `comments.html` | Comment **form** with validation and star rating, contact links, saved comments |

## Assignment criteria

1. **Originality** – custom design and code, dark and light themes.
2. **Animation** – done with modern CSS and JavaScript (Flash is no longer supported by browsers):
   - page transition panels between pages
   - an interactive warp grid that bends around the cursor and ripples on click
   - a lanyard ID badge with rope physics: it drops in, can be dragged and stretched, and hops when tapped
   - the Interest Slingshot game (physics by Matter.js): knock over blocks to unlock facts about me
   - tilt cards, magnetic buttons, typing text, scroll reveals, animated skill bars and counters
   - all motion switches off for visitors whose device is set to reduce motion
3. **Five pages** including the homepage
4. **Timetable** – `biodata.html`
5. **Form** – `comments.html`
6. **Images** – profile photos, project covers and photo cards
7. **Video** – `video.html`, plus project videos in the portfolio
8. **Free hosting** – see below
9. **Responsive** – tested at phone, tablet, laptop and large-desktop widths, with a menu button on small screens

## Folder structure

```
index.html  biodata.html  portfolio.html  video.html  comments.html
css/style.css       all styles
js/main.js          menu, theme switch, filters, form, video previews
js/fx.js            page transitions, warp grid and other effects
js/lanyard.js       lanyard badge physics
js/game.js          interest slingshot game
images/             photos and video cover images
videos/             introduction video and project videos
```

## Viewing it

Open `index.html` in a browser, or use the Live Server extension in VS Code. The slingshot game loads Matter.js from a CDN, so it needs an internet connection.

## Publishing (free hosting)

- **Netlify Drop:** go to https://app.netlify.com/drop and drag this whole folder onto the page.
- **GitHub Pages:** upload the files to a public repository, then turn on Pages in the repository settings (branch `main`, folder `/ (root)`).

Comments sent through the form are saved in the visitor's own browser (localStorage), because a free static host has no database.
