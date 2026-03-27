# Spider Solitaire

Static mobile-first Spider Solitaire built for iPhone Safari home-screen use.

## Run

Serve the folder over HTTP. For example:

```bash
python3 -m http.server 8080
```

Then open `http://<your-mac-ip>:8080` on the iPhone in Safari and use `Share -> Add to Home Screen`.

For the full installable/offline PWA behavior, host the same files on HTTPS.

## GitHub Pages

This repo is set up to deploy automatically with GitHub Actions when you push to `main`.

1. Create a new public repository on your personal `github.com` account.
2. Push this project to that repo's `main` branch.
3. In the GitHub repo, go to `Settings -> Pages`.
4. Set `Source` to `GitHub Actions`.
5. After the first push, GitHub will publish the site at `https://<your-github-username>.github.io/<repo-name>/`.

Because the app uses relative asset paths, it works correctly from a project Pages URL.

## Features

- 1-suit, 2-suit, and 4-suit Spider
- Saved game state and statistics
- Undo, redo, hints, auto-finish, and detailed settings
- Offline support through a service worker
